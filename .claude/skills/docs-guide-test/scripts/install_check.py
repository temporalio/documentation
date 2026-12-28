"""Compare a guide's install commands with what its code imports and what the manifest installs.

The harness installs dependencies from the manifest, not from the guide. If the two
drift apart, the test passes while a reader's build fails, or the test runs with a
package the reader never installs. This check reads the install commands the guide
shows the reader and reports:

  install_none          the guide never tells the reader to install anything
  install_missing       the extracted code imports a package no install command installs
  install_manifest_only the manifest installs a package the guide doesn't
  install_guide_only    the guide installs a package the manifest doesn't
  install_version       the guide and the manifest pin different versions

Install commands are read from the guide's shell blocks and from inline code in the
prose (prerequisites often say "`pip install temporalio`"). Only npm/yarn/pnpm and
pip/uv/poetry commands are recognized.
"""
from __future__ import annotations

import ast
import re
import shlex
import shutil
import subprocess
import sys

import extract_guide

SHELL_FENCES = {"bash", "sh", "shell", "zsh", "console"}

# Command prefixes (as token lists) that install packages, by ecosystem.
NPM_INSTALLERS = [["npm", "install"], ["npm", "i"], ["npm", "add"], ["yarn", "add"], ["pnpm", "add"], ["pnpm", "install"]]
PIP_INSTALLERS = [
    ["pip", "install"],
    ["pip3", "install"],
    ["python", "-m", "pip", "install"],
    ["python3", "-m", "pip", "install"],
    ["uv", "pip", "install"],
    ["uv", "add"],
    ["poetry", "add"],
]
NPM_DEV_FLAGS = {"-D", "--save-dev", "--dev"}

# Python import name -> distribution name, where they differ.
PY_IMPORT_TO_DIST = {
    "yaml": "pyyaml",
    "PIL": "pillow",
    "dotenv": "python-dotenv",
    "sklearn": "scikit-learn",
    "bs4": "beautifulsoup4",
    "dateutil": "python-dateutil",
    "google.protobuf": "protobuf",
    "jwt": "pyjwt",
}

_INLINE_CODE_RE = re.compile(r"`([^`\n]+)`")
_TS_IMPORT_RE = re.compile(r"""(?:\bfrom\s+|\bimport\s+|\brequire\(\s*)['"]([^'"]+)['"]""")


# --------------------------------------------------------------------------- #
# reading install commands
# --------------------------------------------------------------------------- #
def _commands(guide_text: str) -> list[str]:
    """Shell commands from the guide's shell blocks and inline code, one per line or `&&` segment."""
    texts = []
    for info, lines, _ in extract_guide._iter_code_blocks(guide_text):
        tag, meta = extract_guide._parse_info(info)
        if tag in SHELL_FENCES and extract_guide.EXCERPT_MARKER not in meta:
            texts.append("\n".join(lines).replace("\\\n", " "))
    # Inline code outside fenced blocks, such as a prerequisite's `pip install temporalio`.
    prose = re.sub(r"^\s*```.*?^\s*```", "", guide_text, flags=re.S | re.M)
    texts += _INLINE_CODE_RE.findall(prose)
    commands = []
    for text in texts:
        for line in text.splitlines():
            line = line.split(" #", 1)[0].strip()
            if line.startswith("#"):
                continue
            commands += [c.strip() for c in re.split(r"&&|;|\|\|", line) if c.strip()]
    return commands


def _match_prefix(tokens: list[str], prefixes: list[list[str]]) -> int:
    for prefix in prefixes:
        if tokens[: len(prefix)] == prefix:
            return len(prefix)
    return 0


def _split_npm(spec: str) -> tuple[str, str]:
    """'express@^4' -> ('express', '^4'); '@types/node@22' -> ('@types/node', '22')."""
    at = spec.find("@", 1)
    return (spec, "") if at == -1 else (spec[:at], spec[at + 1 :])


def _split_pip(spec: str) -> tuple[str, str]:
    """'temporalio>=1.7.0' -> ('temporalio', '>=1.7.0'); extras are dropped from the name."""
    m = re.match(r"^([A-Za-z0-9][A-Za-z0-9._-]*)(\[[^\]]*\])?\s*(.*)$", spec)
    if not m:
        return spec, ""
    return m.group(1), m.group(3).strip()


def _norm_pip(name: str) -> str:
    return re.sub(r"[-_.]+", "-", name).lower()


def guide_installs(guide_text: str, language: str) -> dict[str, dict]:
    """Packages the guide's install commands install: {name: {"version": str, "dev": bool}}."""
    installers = NPM_INSTALLERS if language == "typescript" else PIP_INSTALLERS
    found: dict[str, dict] = {}
    for command in _commands(guide_text):
        try:
            tokens = shlex.split(command)
        except ValueError:
            continue
        n = _match_prefix(tokens, installers)
        if not n:
            continue
        dev = any(t in NPM_DEV_FLAGS for t in tokens[n:])
        skip_next = False
        for token in tokens[n:]:
            if skip_next:
                skip_next = False
                continue
            if token in ("-r", "--requirement", "-c", "--constraint", "-e", "--editable"):
                skip_next = True
                continue
            if token.startswith("-"):
                continue
            if language == "typescript":
                name, version = _split_npm(token)
                found[name] = {"version": version, "dev": dev}
            else:
                name, version = _split_pip(token)
                found[_norm_pip(name)] = {"version": version, "dev": False}
    return found


# --------------------------------------------------------------------------- #
# reading imports
# --------------------------------------------------------------------------- #
def _node_builtins() -> set[str]:
    if shutil.which("node"):
        r = subprocess.run(
            ["node", "-e", "console.log(require('module').builtinModules.join('\\n'))"],
            capture_output=True,
            text=True,
        )
        if r.returncode == 0:
            return set(r.stdout.split())
    return {"fs", "path", "os", "http", "https", "url", "crypto", "events", "stream", "util", "child_process", "assert"}


def ts_imported_packages(sources: dict[str, str]) -> dict[str, str]:
    """Packages the TypeScript sources import: {package: "file imports package"}."""
    builtins = _node_builtins()
    found: dict[str, str] = {}
    for rel, text in sources.items():
        if not rel.endswith((".ts", ".tsx", ".js", ".mjs", ".cjs")):
            continue
        for spec in _TS_IMPORT_RE.findall(text):
            if spec.startswith((".", "/", "node:")):
                continue
            parts = spec.split("/")
            package = "/".join(parts[:2]) if spec.startswith("@") else parts[0]
            if package in builtins:
                continue
            found.setdefault(package, f"{rel} imports {package}")
    return found


# A Python file the guide names in inline code, such as `distributed_lock/config.py`
# or `models.py`. The first group is the top-level module that file belongs to.
_PY_FILE_NAMED_RE = re.compile(r"`([A-Za-z_]\w*)(?:/[\w/]*)?\.py`")


def py_imported_packages(sources: dict[str, str], guide_text: str = "") -> dict[str, str]:
    """Distributions the Python sources import: {distribution: "file imports name"}.

    A module counts as the guide's own, not a dependency, if the extracted sources
    contain it or the guide names one of its files (`pkg/mod.py`). The second case
    covers guides whose file names are in the prose, which the default extraction
    mode doesn't read.
    """
    stdlib = set(getattr(sys, "stdlib_module_names", ())) | {"__future__"}
    local = {rel.split("/")[0].removesuffix(".py") for rel in sources}
    local |= set(_PY_FILE_NAMED_RE.findall(guide_text))
    found: dict[str, str] = {}
    for rel, text in sources.items():
        if not rel.endswith(".py"):
            continue
        try:
            tree = ast.parse(text)
        except SyntaxError:
            continue
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                names = [a.name for a in node.names]
            elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
                names = [node.module]
            else:
                continue
            for name in names:
                top = name.split(".")[0]
                if top in stdlib or top in local:
                    continue
                dist = PY_IMPORT_TO_DIST.get(name) or PY_IMPORT_TO_DIST.get(top) or top
                found.setdefault(_norm_pip(dist), f"{rel} imports {top}" + (f" (package {dist})" if _norm_pip(dist) != _norm_pip(top) else ""))
    return found


# --------------------------------------------------------------------------- #
# the check
# --------------------------------------------------------------------------- #
def manifest_installs(manifest: dict, language: str) -> dict[str, str]:
    """Packages the manifest installs: {name: version}."""
    if language == "typescript":
        return {**manifest.get("npm", {}), **manifest.get("npm_dev", {})}
    out = {}
    for spec in manifest.get("pip", []):
        name, version = _split_pip(spec)
        out[_norm_pip(name)] = version
    return out


def check(guide_text: str, manifest: dict, language: str, sources: dict[str, str]) -> list[dict]:
    """Findings, each {"check", "message"}, in the same shape as the static checks."""
    findings: list[dict] = []
    guide = guide_installs(guide_text, language)
    pinned = manifest_installs(manifest, language)
    imported = ts_imported_packages(sources) if language == "typescript" else py_imported_packages(sources, guide_text)

    if not guide:
        findings.append({
            "check": "install_none",
            "message": "the guide shows no install command; the reader isn't told to install "
            + (", ".join(sorted(imported)) or "the SDK"),
        })
        return findings

    for package, where in sorted(imported.items()):
        if package not in guide:
            findings.append({
                "check": "install_missing",
                "message": f"{where}, which no install command in the guide installs and no file in the guide defines",
            })
    if manifest.get("skip"):
        return findings  # a skipped guide's manifest installs nothing to compare
    for package in sorted(set(pinned) - set(guide)):
        if package in imported:
            continue  # already reported as install_missing
        findings.append({
            "check": "install_manifest_only",
            "message": f"the manifest installs {package}, but the guide's install commands don't",
        })
    for package in sorted(set(guide) - set(pinned)):
        findings.append({
            "check": "install_guide_only",
            "message": f"the guide installs {package}, but the manifest doesn't, so the test runs without it",
        })
    for package in sorted(set(guide) & set(pinned)):
        g, m = guide[package]["version"], pinned[package]
        if g and m and g != m:
            findings.append({
                "check": "install_version",
                "message": f"{package}: the guide installs {g}, the manifest {m}",
            })
    return findings


def report(findings: list[dict]) -> None:
    print("\n" + "=" * 60)
    print("INSTALL CHECK (guide install commands vs imports and manifest)")
    print("=" * 60)
    if not findings:
        print("  [OK] no findings")
    for f in findings:
        print(f"  [{f['check']}] {f['message']}")
