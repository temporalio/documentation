#!/usr/bin/env python3
"""Run a Temporal guide end to end against a local dev server and check its output.

Given a manifest (or a guide id that resolves to manifests/<id>.json), this:
  1. ensures the Temporal CLI and uv are installed (auto-installs via Homebrew),
  2. rebuilds the guide's project from its inline code blocks,
  3. starts a fresh `temporal server start-dev` on 7233,
  4. runs the guide's worker (background) and driver (foreground, output captured),
  5. asserts the driver's output contains what the manifest expects,
  6. tears everything down and reports.

Exit code 0 means every assertion passed. See references/authoring-manifests.md for
the manifest schema.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shlex
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path, PurePosixPath

import claims  # scripts/claims.py, alongside this file
import install_check  # scripts/install_check.py

SKILL_DIR = Path(__file__).resolve().parent.parent
MANIFESTS_DIR = SKILL_DIR / "manifests"
EXTRACT_SCRIPT = SKILL_DIR / "scripts" / "extract_guide.py"
STATIC_SCRIPT = SKILL_DIR / "scripts" / "static_checks.py"
CLAIMS_DIR = MANIFESTS_DIR / "claims"

ALL_STATIC_CHECKS = (
    "unused_imports",
    "unhandled_failures",
    "undefined_names",
    "nondeterminism",
)

TEMPORAL_HOST = "127.0.0.1"
TEMPORAL_PORT = 7233


# --------------------------------------------------------------------------- #
# small helpers
# --------------------------------------------------------------------------- #
def log(msg: str) -> None:
    print(f"[guide-test] {msg}", flush=True)


def find_repo_root(start: Path) -> Path:
    """Walk up from `start` to the git repo root (where docs/ lives)."""
    cur = start.resolve()
    for parent in [cur, *cur.parents]:
        if (parent / ".git").exists() and (parent / "docs").is_dir():
            return parent
    # Fall back to the skill's repo root (…/.claude/skills/docs-guide-test -> repo).
    return SKILL_DIR.parents[2]


def port_open(host: str, port: int, timeout: float = 0.5) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(timeout)
        return s.connect_ex((host, port)) == 0


def ensure_tool(name: str, brew_formula: str, auto_install: bool) -> None:
    """Make sure a CLI is on PATH, installing it with Homebrew if allowed."""
    if shutil.which(name):
        return
    if not auto_install:
        raise SystemExit(f"error: `{name}` is not installed and auto-install is off.")
    if not shutil.which("brew"):
        raise SystemExit(
            f"error: `{name}` is missing and Homebrew isn't available to install it. "
            f"Install `{name}` and re-run."
        )
    log(f"installing {name} via Homebrew…")
    r = subprocess.run(["brew", "install", brew_formula])
    if r.returncode != 0 or not shutil.which(name):
        raise SystemExit(f"error: failed to install `{name}`.")


def terminate(proc: subprocess.Popen | None) -> None:
    """Stop a background process and its group, politely then firmly."""
    if proc is None or proc.poll() is not None:
        return
    try:
        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
    except ProcessLookupError:
        return
    try:
        proc.wait(timeout=10)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
        except ProcessLookupError:
            pass


def run_setup_steps(steps: list[str], verbose: bool) -> bool:
    """Run one-time setup commands against the ready server.

    Used for things a guide expects to exist before its Worker starts but that a
    fresh `temporal server start-dev` does not create on its own: custom Search
    Attributes, extra Namespaces, and the like. Each step is a shell-style command
    string (for example, `temporal operator search-attribute create --name Foo
    --type Keyword`). A failing step fails the run, since the guide's code depends
    on it. Steps are expected to be idempotent-friendly but need not be.
    """
    for step in steps:
        log(f"setup: {step}")
        r = subprocess.run(
            shlex.split(step),
            capture_output=not verbose,
            text=True,
            timeout=60,
        )
        if r.returncode != 0:
            log(f"setup step failed (exit {r.returncode}): {step}")
            if not verbose:
                print(r.stdout or "")
                print(r.stderr or "", file=sys.stderr)
            return False
    return True


def run_env(src_dir: Path, language: str = "python") -> dict:
    """Environment for the worker and driver.

    Python: prepends the reconstructed source dir to PYTHONPATH so a guide split
    into subpackages imports cleanly however it's launched — `python -m
    pkg.worker`, or a script inside a subdirectory — not just when the entrypoint
    sits at the project root. `cwd` is already `src_dir`; this covers the rest.

    TypeScript: prepends the project's `node_modules/.bin` to PATH so manifest
    commands can name `ts-node` (or any other installed CLI) directly, the way
    an npm script would.
    """
    if language == "typescript":
        bin_dir = str(src_dir / "node_modules" / ".bin")
        return {**os.environ, "PATH": bin_dir + os.pathsep + os.environ.get("PATH", "")}
    existing = os.environ.get("PYTHONPATH", "")
    pythonpath = str(src_dir) + (os.pathsep + existing if existing else "")
    return {**os.environ, "PYTHONUNBUFFERED": "1", "PYTHONPATH": pythonpath}


def build_cmd(cmd: str, python: Path | None) -> list[str]:
    """Split a manifest command; run a leading `python` under the guide's venv."""
    parts = shlex.split(cmd)
    if python is not None and parts and parts[0] == "python":
        return [str(python), *parts[1:]]
    return parts


def tail(path: Path, n: int = 40) -> str:
    if not path.is_file():
        return "(no output)"
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    return "\n".join(lines[-n:]) or "(empty)"


# --------------------------------------------------------------------------- #
# static checks
# --------------------------------------------------------------------------- #
def run_static_checks(src_dir: Path, checks_cfg: dict) -> tuple[list[dict], bool]:
    """Run the static source checks and print their section. Returns (findings, fatal).

    `fatal` is True only when the manifest opted in with `checks.fail_on_findings`
    and at least one finding was reported. By default these checks are advisory:
    they surface defects a passing end-to-end run can't (dead imports, unhandled
    failure paths) without turning a working guide red.
    """
    # Which checks to run. Each defaults on; set a check to false in the manifest
    # to turn it off. `fail_on_findings` and `exclude` are config, not checks.
    enabled = [
        name for name in ALL_STATIC_CHECKS if checks_cfg.get(name, True)
    ]
    if not enabled:
        return [], False

    exclude = ",".join(checks_cfg.get("exclude", []))
    cmd = [sys.executable, str(STATIC_SCRIPT), str(src_dir), "--checks", ",".join(enabled)]
    if exclude:
        cmd += ["--exclude", exclude]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        log("static checks could not run:")
        print(res.stderr or res.stdout)
        return [], False

    data = json.loads(res.stdout)
    findings = data.get("findings", [])
    errors = data.get("errors", [])

    print("\n" + "=" * 60)
    print("STATIC CHECKS")
    print("=" * 60)
    if not findings and not errors:
        print("  [OK] no findings")
    for err in errors:
        print(f"  [SKIP] {err['file']}: {err['message']}")
    for f in findings:
        print(f"  [{f['check']}] {f['file']}:{f['line']}  {f['message']}")

    fatal = bool(findings) and bool(checks_cfg.get("fail_on_findings", False))
    if findings and not fatal:
        print("  (advisory: these do not fail the run; set checks.fail_on_findings to change that)")
    return findings, fatal


# --------------------------------------------------------------------------- #
# manifest
# --------------------------------------------------------------------------- #
def load_manifest(arg: str) -> tuple[Path, dict]:
    candidate = Path(arg)
    if candidate.is_file():
        path = candidate
    else:
        path = MANIFESTS_DIR / (arg if arg.endswith(".json") else f"{arg}.json")
    if not path.is_file():
        raise SystemExit(f"error: no manifest at {path}")
    return path, json.loads(path.read_text(encoding="utf-8"))


# --------------------------------------------------------------------------- #
# python runner (via uv)
# --------------------------------------------------------------------------- #
def setup_python_env(workdir: Path, manifest: dict, verbose: bool) -> Path:
    """Create an isolated venv with the guide's deps; return the python executable."""
    py_version = str(manifest.get("python", "3.12"))
    deps = manifest.get("pip", [])
    venv = workdir / ".venv"

    log(f"creating venv (python {py_version}) with uv…")
    subprocess.run(
        ["uv", "venv", "--python", py_version, str(venv)],
        check=True,
        capture_output=not verbose,
    )
    python = venv / "bin" / "python"
    if deps:
        log(f"installing: {', '.join(deps)}")
        subprocess.run(
            ["uv", "pip", "install", "--python", str(python), *deps],
            check=True,
            capture_output=not verbose,
        )
    return python


# --------------------------------------------------------------------------- #
# typescript runner (via npm)
# --------------------------------------------------------------------------- #
# Compiler settings for the project the harness scaffolds around a TypeScript
# guide. Guides show `src/*.ts` files but rarely the project files around them,
# so the harness supplies a conventional Node/CommonJS setup like the one
# `npx @temporalio/create` generates. A manifest can override any option with
# `tsconfig`. Unused-local checking is left off here (ts-node would refuse to run
# the guide over an unused import) and turned on only for the advisory type check.
DEFAULT_TSCONFIG = {
    "compilerOptions": {
        "target": "es2021",
        "module": "commonjs",
        "moduleResolution": "node",
        "lib": ["es2021"],
        "strict": True,
        "esModuleInterop": True,
        "skipLibCheck": True,
        "resolveJsonModule": True,
        "outDir": "lib",
    },
    "include": ["src/**/*.ts"],
}

# tsc diagnostics that mean "declared but never used" — reported as
# unused_imports to match the Python check's name; everything else is typecheck.
TS_UNUSED_CODES = {"TS6133", "TS6192", "TS6196", "TS6198"}


def setup_node_env(src_dir: Path, manifest: dict, verbose: bool) -> None:
    """Write package.json and tsconfig.json around the extracted source, then npm install.

    The guide's own files win: if the guide shows a tsconfig.json, extract_ts_project_files
    already copied it and it's left alone. A package.json the guide shows keeps its
    scripts and versions; the manifest only adds dependencies it doesn't list, since
    a reader's `npm install` step would have added them.
    """
    pkg_path = src_dir / "package.json"
    if pkg_path.exists():
        pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
        for field, extra in (("dependencies", manifest.get("npm", {})), ("devDependencies", manifest.get("npm_dev", {}))):
            for name, version in extra.items():
                if name not in pkg.get("dependencies", {}) and name not in pkg.get("devDependencies", {}):
                    pkg.setdefault(field, {})[name] = version
        pkg_path.write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")
    else:
        pkg = {
            "name": "guide-test",
            "version": "0.0.0",
            "private": True,
            "dependencies": dict(manifest.get("npm", {})),
            "devDependencies": dict(manifest.get("npm_dev", {})),
        }
        pkg_path.write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")
    ts_path = src_dir / "tsconfig.json"
    if not ts_path.exists():
        cfg = json.loads(json.dumps(DEFAULT_TSCONFIG))
        cfg["compilerOptions"].update(manifest.get("tsconfig", {}))
        ts_path.write_text(json.dumps(cfg, indent=2) + "\n", encoding="utf-8")

    log(f"node {subprocess.run(['node', '--version'], capture_output=True, text=True).stdout.strip()}; npm install…")
    r = subprocess.run(
        ["npm", "install", "--no-audit", "--no-fund", "--loglevel=error"],
        cwd=src_dir,
        capture_output=not verbose,
        text=True,
    )
    if r.returncode != 0:
        if not verbose:
            print(r.stdout or "")
            print(r.stderr or "", file=sys.stderr)
        raise SystemExit("error: npm install failed.")


def run_ts_typecheck(src_dir: Path, checks_cfg: dict) -> tuple[list[dict], bool]:
    """Advisory type check for a TypeScript guide: `tsc --noEmit --noUnusedLocals`.

    This is the TypeScript counterpart to the Python static checks. The compiler
    already knows about undefined names and unused imports, plus type mismatches
    the Python checks can't see, so one run covers them. Findings are advisory
    unless the manifest sets `checks.fail_on_findings`; set `checks.typecheck`
    to false to skip it.
    """
    if not checks_cfg.get("typecheck", True):
        return [], False
    tsc = src_dir / "node_modules" / ".bin" / "tsc"
    if not tsc.exists():
        log("type check skipped: `typescript` isn't in the manifest's npm_dev dependencies.")
        return [], False
    res = subprocess.run(
        [str(tsc), "--noEmit", "-p", "tsconfig.json", "--noUnusedLocals", "--pretty", "false"],
        cwd=src_dir,
        capture_output=True,
        text=True,
    )
    exclude = set(checks_cfg.get("exclude", []))
    findings = []
    # Lines look like: src/client.ts(3,1): error TS6133: 'x' is declared but its value is never read.
    pattern = re.compile(r"^(?P<file>[^(\s][^(]*)\((?P<line>\d+),\d+\): error (?P<code>TS\d+): (?P<msg>.*)$")
    for line in (res.stdout + res.stderr).splitlines():
        m = pattern.match(line.strip())
        if not m:
            continue
        rel = m["file"]
        if rel in exclude or Path(rel).name in exclude:
            continue
        check = "unused_imports" if m["code"] in TS_UNUSED_CODES else "typecheck"
        findings.append({"check": check, "file": rel, "line": int(m["line"]), "message": f"{m['code']}: {m['msg']}"})

    print("\n" + "=" * 60)
    print("STATIC CHECKS (tsc --noEmit --noUnusedLocals)")
    print("=" * 60)
    if not findings:
        print("  [OK] no findings")
    for f in findings:
        print(f"  [{f['check']}] {f['file']}:{f['line']}  {f['message']}")
    fatal = bool(findings) and bool(checks_cfg.get("fail_on_findings", False))
    if findings and not fatal:
        print("  (advisory: these do not fail the run; set checks.fail_on_findings to change that)")
    return findings, fatal


def copy_driver_files(src_dir: Path, mapping: dict) -> None:
    """Copy harness-owned helper files (for example a driver script) into the project.

    Keys are destination paths inside the project; values are paths relative to
    the skill's manifests/ directory. Use this when the guide has no program that
    exercises the behavior it describes, so the test needs one of its own.
    """
    for dest, source in mapping.items():
        rel = PurePosixPath(dest)
        if rel.is_absolute() or ".." in rel.parts:
            raise SystemExit(f"error: driver_files destination escapes the project: {dest}")
        src = (MANIFESTS_DIR / source).resolve()
        if not src.is_file():
            raise SystemExit(f"error: driver file not found: {src}")
        target = src_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, target)
        log(f"added driver file {dest} (from manifests/{source})")


# --------------------------------------------------------------------------- #
# main run
# --------------------------------------------------------------------------- #
def extract_project(
    guide_path: Path, src_dir: Path, manifest: dict, language: str, mode_override: str | None
) -> dict | None:
    """Rebuild the guide's files into `src_dir`. Returns the extractor's result, or None on failure."""
    extract = manifest.get("extract", {})
    exclude = ",".join(extract.get("exclude", []))
    mode = mode_override or extract.get("mode", "concat-header")
    if mode_override:
        log(f"extract mode override: {mode}")
    # The fenced-block tag to extract. Defaults to the language name; a guide
    # that fences TypeScript as `ts` sets extract.lang.
    fence_lang = extract.get("lang", language)
    cmd = [sys.executable, str(EXTRACT_SCRIPT), str(guide_path), str(src_dir), "--lang", fence_lang, "--mode", mode]
    if exclude:
        cmd += ["--exclude", exclude]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        log("extraction failed:")
        print(res.stdout)
        print(res.stderr, file=sys.stderr)
        return None
    extracted = json.loads(res.stdout)
    log(f"extracted {len(extracted['written'])} files: {', '.join(extracted['written'])}")
    if extracted.get("excerpts"):
        log(f"skipped {extracted['excerpts']} block(s) marked excerpt")
    packages = extracted.get("packages", [])
    if packages:
        log(f"created {len(packages)} package marker(s): {', '.join(packages)}")
    return extracted


# Project files a TypeScript guide may show in a ```json block, named in the
# prose above it ("Create a file named `tsconfig.json`:"). JSON has no comments,
# so these can't carry the `// name` header the source files use.
TS_PROJECT_FILES = ("tsconfig.json", "package.json")


def extract_ts_project_files(guide_path: Path, src_dir: Path) -> list[str]:
    """Copy the guide's own tsconfig.json and package.json into the project, if it shows them.

    A reader builds with the guide's files, so the test should too: a guide whose
    tsconfig targets es2022 compiles code the harness's es2021 default rejects.
    setup_node_env only scaffolds the files the guide doesn't show.
    """
    with tempfile.TemporaryDirectory() as tmp:
        res = subprocess.run(
            [sys.executable, str(EXTRACT_SCRIPT), str(guide_path), tmp, "--lang", "json", "--mode", "prose-filename"],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            return []
        found = []
        for name in TS_PROJECT_FILES:
            path = Path(tmp) / name
            if path.is_file():
                shutil.copyfile(path, src_dir / name)
                found.append(name)
    if found:
        log(f"using the guide's own {', '.join(found)}")
    return found


def read_sources(src_dir: Path, written: list[str]) -> dict[str, str]:
    """The extracted files' text, kept in memory so claims can be checked after cleanup."""
    return {rel: (src_dir / rel).read_text(encoding="utf-8") for rel in written}


def run_skipped(guide_id: str, manifest: dict, guide_path: Path, language: str, mode_override: str | None, state: dict) -> int:
    """For a guide that can't run locally: extract the code and run what needs no server.

    That's the static checks and the code and unverifiable claims. A skip
    doesn't hide defects a reader would hit, such as an unused import or a
    retry count the prose gets wrong.
    """
    log(f"SKIP run for {guide_id}: {manifest['skip']}")
    log("still extracting the code for static checks and claims")
    workdir = Path(tempfile.mkdtemp(prefix=f"guide-test-{guide_id}-"))
    try:
        src_dir = workdir / "src"
        extracted = extract_project(guide_path, src_dir, manifest, language, mode_override)
        if extracted is None:
            return 1
        state["sources"] = read_sources(src_dir, extracted["written"])
        if language == "python":
            _, static_fatal = run_static_checks(src_dir, manifest.get("checks", {}))
        else:
            log("type check skipped: it needs the npm install, which a skipped guide doesn't do.")
            static_fatal = False
        return 1 if static_fatal else 0
    finally:
        shutil.rmtree(workdir, ignore_errors=True)


def run(
    manifest_arg: str,
    keep: bool,
    verbose: bool,
    auto_install: bool,
    guide_override: str | None = None,
    mode_override: str | None = None,
) -> int:
    manifest_path, manifest = load_manifest(manifest_arg)
    guide_id = manifest_path.stem

    language = manifest.get("language", "python")
    if language not in ("python", "typescript"):
        raise SystemExit(f"error: language '{language}' is not supported yet (python and typescript are).")

    repo_root = find_repo_root(Path(manifest.get("repo_root", "."))) if manifest.get("repo_root") else find_repo_root(Path.cwd())
    if guide_override:
        # Test a different copy of the guide (for example a revised draft from the
        # structural pass) with this manifest's dependencies, setup, driver, and
        # assertions. A relative path resolves against the current directory.
        guide_path = Path(guide_override).expanduser().resolve()
        log(f"guide override: {guide_path}")
    else:
        guide_path = (repo_root / manifest["guide"]).resolve()
    if not guide_path.is_file():
        raise SystemExit(f"error: guide not found: {guide_path}")

    claims_doc = claims.load_claims(CLAIMS_DIR, guide_id)
    state: dict = {"sources": {}, "driver_out": None, "driver_finished": False}

    if manifest.get("skip"):
        rc = run_skipped(guide_id, manifest, guide_path, language, mode_override, state)
    else:
        rc = _run_project(
            guide_id, manifest, guide_path, language, keep, verbose, auto_install, mode_override, state
        )

    # Install check: the guide's install commands against the code's imports and
    # the manifest. Needs only the extracted sources, so it runs for skipped guides too.
    checks_cfg = manifest.get("checks", {})
    install_fatal = False
    if checks_cfg.get("install", True) and state["sources"]:
        install_findings = install_check.check(
            guide_path.read_text(encoding="utf-8"), manifest, language, state["sources"]
        )
        install_check.report(install_findings)
        install_fatal = bool(install_findings) and bool(checks_cfg.get("fail_on_findings", False))
        if install_findings and not install_fatal:
            print("  (advisory: these do not fail the run; set checks.fail_on_findings to change that)")

    # Claims check. Runs whatever happened above: claims the run couldn't reach
    # report not_run, and code and unverifiable claims don't need the run.
    false_claims = 0
    if claims_doc is None:
        log(f"no claims ledger at manifests/claims/{guide_id}.json; claims check not run")
    else:
        results = claims.evaluate(
            claims_doc,
            guide_path.read_text(encoding="utf-8"),
            state["sources"],
            state["driver_out"],
            state["driver_finished"],
        )
        false_claims = claims.report(results)["false"]

    reasons = []
    if rc != 0:
        reasons.append("the run or its checks failed")
    if install_fatal:
        reasons.append("install check findings (checks.fail_on_findings is set)")
    if false_claims:
        reasons.append(f"{false_claims} claim(s) the code contradicts")
    if manifest.get("skip"):
        reasons.append("run skipped")
    final = 1 if (rc != 0 or false_claims or install_fatal) else 0
    print(f"\nRESULT: {'FAIL ❌' if final else 'PASS ✅'}" + (f" ({'; '.join(reasons)})" if reasons else ""))
    return final


def _run_project(
    guide_id: str,
    manifest: dict,
    guide_path: Path,
    language: str,
    keep: bool,
    verbose: bool,
    auto_install: bool,
    mode_override: str | None,
    state: dict,
) -> int:
    """Extract, check, and run one guide end to end. Fills `state` for the claims check."""
    # Prerequisites.
    ensure_tool("temporal", "temporal", auto_install)
    if language == "python":
        ensure_tool("uv", "uv", auto_install)
    else:
        ensure_tool("node", "node", auto_install)
        ensure_tool("npm", "node", auto_install)

    workdir = Path(tempfile.mkdtemp(prefix=f"guide-test-{guide_id}-"))
    log(f"workdir: {workdir}")
    server_proc: subprocess.Popen | None = None
    worker_proc: subprocess.Popen | None = None
    server_log = workdir / "server.log"
    worker_log = workdir / "worker.log"

    try:
        # 1. Reconstruct the project from the guide's code blocks.
        src_dir = workdir / "src"
        extracted = extract_project(guide_path, src_dir, manifest, language, mode_override)
        if extracted is None:
            return 1
        state["sources"] = read_sources(src_dir, extracted["written"])
        if language == "typescript":
            extract_ts_project_files(guide_path, src_dir)

        copy_driver_files(src_dir, manifest.get("driver_files", {}))

        # 1b + 2. Static checks and the language environment. Python's checks read
        # the source with `ast` and need nothing installed, so they run first.
        # TypeScript's check is the compiler, which needs the npm install.
        python: Path | None = None
        if language == "python":
            static_findings, static_fatal = run_static_checks(src_dir, manifest.get("checks", {}))
            python = setup_python_env(workdir, manifest, verbose)
        else:
            setup_node_env(src_dir, manifest, verbose)
            static_findings, static_fatal = run_ts_typecheck(src_dir, manifest.get("checks", {}))
        env = run_env(src_dir, language)

        # 3. Fresh local server on 7233.
        if port_open(TEMPORAL_HOST, TEMPORAL_PORT):
            log(
                f"error: port {TEMPORAL_PORT} is already in use. Stop the running "
                f"Temporal server and re-run so the test gets a clean, isolated server."
            )
            return 1
        log("starting temporal server start-dev…")
        with open(server_log, "w") as slog:
            server_proc = subprocess.Popen(
                ["temporal", "server", "start-dev"],
                stdout=slog,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )
        deadline = time.time() + 30
        while time.time() < deadline and not port_open(TEMPORAL_HOST, TEMPORAL_PORT):
            if server_proc.poll() is not None:
                log("server exited early:")
                print(tail(server_log))
                return 1
            time.sleep(0.3)
        if not port_open(TEMPORAL_HOST, TEMPORAL_PORT):
            log("server did not become ready in time:")
            print(tail(server_log))
            return 1
        log("server ready.")

        # 3b. One-time setup against the ready server (Search Attributes,
        # extra Namespaces) that the guide's code expects to exist.
        setup_steps = manifest.get("setup", [])
        if setup_steps and not run_setup_steps(setup_steps, verbose):
            print(tail(server_log))
            return 1

        # 4a. Worker in the background.
        worker_cmd = manifest["worker"]
        log(f"starting worker: {worker_cmd}")
        with open(worker_log, "w") as wlog:
            worker_proc = subprocess.Popen(
                build_cmd(worker_cmd, python),
                cwd=src_dir,
                stdout=wlog,
                stderr=subprocess.STDOUT,
                start_new_session=True,
                env=env,
            )
        time.sleep(float(manifest.get("startup_wait_seconds", 4)))
        if worker_proc.poll() is not None:
            log("worker exited before the driver ran:")
            print(tail(worker_log))
            return 1

        # 4b. Driver in the foreground, output captured. `driver` may be a list of
        # commands run in order (for example the guide's own client, then a
        # harness-owned checker); output is concatenated, and the first command
        # to exit non-zero stops the sequence and sets the exit code.
        driver_cmds = manifest["driver"]
        if isinstance(driver_cmds, str):
            driver_cmds = [driver_cmds]
        driver_out = ""
        driver_rc = 0
        for driver_cmd in driver_cmds:
            log(f"running driver: {driver_cmd}")
            driver = subprocess.run(
                build_cmd(driver_cmd, python),
                cwd=src_dir,
                capture_output=True,
                text=True,
                timeout=int(manifest.get("driver_timeout_seconds", 120)),
                env=env,
            )
            driver_out += driver.stdout + driver.stderr
            if driver.returncode != 0:
                driver_rc = driver.returncode
                break
        if verbose:
            print(driver_out)
        state["driver_out"] = driver_out
        state["driver_finished"] = driver_rc == 0

        # 5. Assertions.
        checks = manifest.get("assert", {})
        expected = checks.get("stdout_contains", [])
        results = [(needle, needle in driver_out) for needle in expected]
        exit_ok = (not checks.get("driver_exit_zero", True)) or driver_rc == 0

        print("\n" + "=" * 60)
        print(f"GUIDE: {guide_id}")
        print("=" * 60)
        for needle, ok in results:
            print(f"  [{'PASS' if ok else 'FAIL'}] output contains: {needle!r}")
        if checks.get("driver_exit_zero", True):
            print(f"  [{'PASS' if driver_rc == 0 else 'FAIL'}] driver exited 0 (got {driver_rc})")

        run_pass = exit_ok and all(ok for _, ok in results)
        if static_fatal:
            print(f"  [FAIL] static checks reported {len(static_findings)} finding(s) "
                  f"(checks.fail_on_findings is set)")
        all_pass = run_pass and not static_fatal
        print("-" * 60)
        print("RUN:", "PASS ✅" if all_pass else "FAIL ❌")
        print("=" * 60)

        if not run_pass:
            print("\n--- driver output ---\n" + (driver_out or "(none)"))
            print("\n--- worker log (tail) ---\n" + tail(worker_log))
            print("\n--- server log (tail) ---\n" + tail(server_log))
        return 0 if all_pass else 1

    except subprocess.TimeoutExpired:
        log("driver timed out.")
        print("\n--- worker log (tail) ---\n" + tail(worker_log))
        return 1
    finally:
        if keep:
            log(f"--keep set: leaving workdir and servers up. workdir={workdir}")
        else:
            terminate(worker_proc)
            terminate(server_proc)
            shutil.rmtree(workdir, ignore_errors=True)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("manifest", help="Guide id (manifests/<id>.json) or a path to a manifest file")
    p.add_argument("--keep", action="store_true", help="Leave the scratch dir and servers running for inspection")
    p.add_argument("--verbose", action="store_true", help="Stream dependency install and driver output")
    p.add_argument("--no-install", action="store_true", help="Do not auto-install missing prerequisites")
    p.add_argument(
        "--guide",
        help="Test this guide file instead of the manifest's `guide` (for example a revised draft); "
        "everything else comes from the manifest",
    )
    p.add_argument(
        "--mode",
        choices=["comment-header", "prose-filename", "concat-header"],
        help="Override the manifest's extract.mode (for example concat-header for a Code Sandwich revision)",
    )
    args = p.parse_args(argv)
    return run(
        args.manifest,
        keep=args.keep,
        verbose=args.verbose,
        auto_install=not args.no_install,
        guide_override=args.guide,
        mode_override=args.mode,
    )


if __name__ == "__main__":
    raise SystemExit(main())
