#!/usr/bin/env python3
"""Extract runnable source files from a Temporal guide's inline code blocks.

Temporal guides under docs/guides/ show their code as fenced blocks, one file at a
time, with the file's name as a comment on the first line (for example `# worker.py`).
This script pulls those blocks back out into real files so the guide can be run.

A filename may carry a subdirectory (`# activities/payment.py`): the path is
preserved, so a guide that splits its code into subpackages reconstructs its real
layout instead of being flattened to bare filenames (which would break imports
like `from activities.payment import charge`). For Python, an empty `__init__.py`
is created in each reconstructed subdirectory that holds a `.py` file but doesn't
already ship one, so those packages import.

Default mode ("concat-header"): the Code Sandwich convention the guides are moving to,
where one file is shown as a `# name.ext` header block followed by many header-less
continuation blocks interleaved with prose. A `# name.ext` header starts (or switches)
the current file, and every following header-less block in the target language is
appended to it until the next header. It only works when a guide presents each file's
blocks contiguously and at the right indentation (method blocks shown indented under
their class, not dedented to column 0). Excluded files and their continuation blocks are
skipped together. A header for a file already opened earlier is treated as a restatement
(an "Assemble the complete file" block) and skipped along with its continuation blocks,
so it doesn't duplicate the file the incremental snippets already assembled.

In every mode, a block whose fence carries the `excerpt` marker (```typescript excerpt)
is left out: it shows a change or a variant, not part of a file the reader builds.

In every mode, a block synced by Snipsync is named by the source link Snipsync writes
on the line above its fence (`[python-sandbox/guides/x/worker.py](https://github.com/...)`).
The link's basename is the filename, as if the block's first line were `# worker.py`.
Consecutive synced blocks from the same file are appended to it.

Alternate mode ("comment-header"): a fenced block in the target language whose first
non-empty line is a `# name.ext` (or `// name.ext`) comment is treated as a complete
file. The first block for a given filename wins; later blocks with the same name are
skipped, which keeps optional or alternative snippets (a "change this line to ..."
variant shown later) from clobbering the real file, and blocks with no filename header
are ignored entirely. Use it for guides not yet rewritten in Code Sandwich form, where
concatenating the header-less variant blocks would corrupt the file.

Alternate mode ("prose-filename"): some guides name each file in the prose just above
the block ("Create a file named `models.py`:") instead of in a comment on the first
line. In this mode the filename is taken from the nearest backtick-quoted `name.ext`
in the few non-empty lines preceding the fence. The same first-block-wins and exclude
rules apply. Use this only for guides that follow the prose convention.

Usage:
    extract_guide.py GUIDE.mdx OUT_DIR [--lang python]
                      [--mode comment-header|prose-filename|concat-header]
                      [--exclude a.py,b.py]

Prints a JSON summary of what it wrote to stdout.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path, PurePosixPath

# A filename header comment: "# models.py", "// client.ts", "# sub/dir/file.go".
# The name must have an extension so prose comments aren't mistaken for filenames.
_HEADER_RE = re.compile(r"^(?:#|//)\s*([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)\s*$")

# The source link Snipsync writes above a synced block:
# [python-sandbox/guides/x/worker.py](https://github.com/temporalio/repo/blob/main/...)
_SOURCE_LINK_RE = re.compile(r"^\[([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)\]\(https://github\.com/[^)]+\)\s*$")

# A backtick-quoted filename in prose: `models.py`, `worker/main.py`.
_PROSE_NAME_RE = re.compile(r"`([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)`")

# How many non-empty prose lines above a fence prose-filename mode will look back
# for a filename hint. Guides that use this convention put the name on the line
# right above the block, so a small window avoids picking up an unrelated mention.
_PROSE_LOOKBACK = 8


# Fence tags that name the same language, so a manifest's `python` also matches a
# guide's ```py block and `typescript` matches ```ts.
LANG_ALIASES = {
    "python": {"python", "py"},
    "py": {"python", "py"},
    "typescript": {"typescript", "ts"},
    "ts": {"typescript", "ts"},
}

# Fence metadata word marking a block as an excerpt: code shown to explain a
# change or a variant, not part of any file the reader builds. Excerpt blocks are
# never extracted, in any mode, so they can't be appended to the file before them.
# Docusaurus ignores the word when rendering: ```typescript excerpt
EXCERPT_MARKER = "excerpt"


def _parse_info(info: str) -> tuple[str, list[str]]:
    """Split a fence info string into (language tag, metadata words).

    "py {12}" -> ("py", ["{12}"]); "typescript excerpt" -> ("typescript", ["excerpt"]).
    """
    parts = info.split()
    return (parts[0] if parts else ""), parts[1:]


def _block_kind(info: str, lang: str) -> str:
    """'code' for a block to extract, 'excerpt' for a marked excerpt, '' otherwise."""
    tag, meta = _parse_info(info)
    if tag not in LANG_ALIASES.get(lang, {lang}):
        return ""
    return "excerpt" if EXCERPT_MARKER in meta else "code"


def _iter_code_blocks(text: str):
    """Yield (info_string, block_lines, open_index) for each fenced block.

    `open_index` is the index in `text.splitlines()` of the opening fence, so a
    caller can look at the prose preceding the block.
    """
    lines = text.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.lstrip()
        if stripped.startswith("```"):
            open_index = i
            info = stripped[3:].strip()
            fence_indent = len(line) - len(stripped)
            block: list[str] = []
            i += 1
            while i < len(lines):
                closing = lines[i].lstrip()
                if closing.startswith("```"):
                    break
                # Strip the fence's own indentation so nested/indented fences
                # still produce correctly-dedented source.
                block.append(lines[i][fence_indent:] if lines[i][:fence_indent].isspace() else lines[i])
                i += 1
            yield info, block, open_index
        i += 1


def _name_from_comment_header(block: list[str]) -> str | None:
    """Return the filename from a `# name.ext` first line, or None."""
    first = next((ln for ln in block if ln.strip()), "")
    m = _HEADER_RE.match(first.strip())
    return m.group(1) if m else None


def _name_from_source_link(lines: list[str], open_index: int) -> str | None:
    """Return the basename from a Snipsync source link right above the fence, or None."""
    if open_index == 0:
        return None
    m = _SOURCE_LINK_RE.match(lines[open_index - 1].strip())
    return PurePosixPath(m.group(1)).name if m else None


def _safe_relpath(name: str) -> str | None:
    """Normalize a header/prose filename to a safe relative path under out_dir.

    Preserves subdirectories so a multi-package guide keeps its layout, but
    refuses anything that would write outside out_dir: an absolute path, or one
    that climbs out with `..`. Returns a POSIX-style relative path, or None if the
    name is unusable.
    """
    p = PurePosixPath(name.strip().replace("\\", "/"))
    if p.is_absolute():
        return None
    parts: list[str] = []
    for part in p.parts:
        if part in ("", "."):
            continue
        if part == "..":
            return None  # don't let a header escape the output directory
        parts.append(part)
    return str(PurePosixPath(*parts)) if parts else None


def _is_excluded(rel: str, exclude: set[str]) -> bool:
    """True if `rel` (a relative path) matches an exclude entry.

    Matches either the full relative path (`activities/payment.py`) or the bare
    filename (`payment.py`), so manifests can keep listing basenames.
    """
    return rel in exclude or PurePosixPath(rel).name in exclude


def _create_packages(out_dir: Path, written: list[str]) -> list[str]:
    """Add an empty `__init__.py` to each reconstructed subdirectory of .py files.

    A guide that splits code into subpackages (`activities/`, `workflows/`) needs
    those directories to be importable. Walk every written `.py` path up to the
    output root and create an `__init__.py` in each directory that doesn't already
    have one (the guide may ship its own). Returns the paths created.
    """
    existing = set(written)
    dirs: set[PurePosixPath] = set()
    for w in written:
        if not w.endswith(".py"):
            continue
        parent = PurePosixPath(w).parent
        while parent != PurePosixPath("."):  # stop at the output root itself
            dirs.add(parent)
            parent = parent.parent

    created: list[str] = []
    for d in sorted(dirs):
        init_rel = str(d / "__init__.py")
        if init_rel in existing:
            continue
        dest = out_dir / init_rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text("", encoding="utf-8")
        created.append(init_rel)
    return created


def _append_block(lines: list[str], block: list[str]) -> None:
    """Append a block to a file's accumulating lines, with a blank separator."""
    if lines:
        lines.append("")
    lines.extend(block)


def _name_from_prose(lines: list[str], open_index: int) -> str | None:
    """Return the filename named in the prose just above the fence, or None.

    Looks back up to `_PROSE_LOOKBACK` non-empty lines for a backtick-quoted
    `name.ext`, taking the closest one to the fence.
    """
    seen = 0
    for j in range(open_index - 1, -1, -1):
        line = lines[j]
        if line.lstrip().startswith("```"):
            # Don't read across into an earlier code block.
            break
        if not line.strip():
            continue
        seen += 1
        m = _PROSE_NAME_RE.search(line)
        if m:
            return m.group(1)
        if seen >= _PROSE_LOOKBACK:
            break
    return None


def extract(guide: Path, out_dir: Path, lang: str, exclude: set[str], mode: str = "comment-header") -> dict:
    text = guide.read_text(encoding="utf-8")
    all_lines = text.splitlines()
    out_dir.mkdir(parents=True, exist_ok=True)

    # Build an ordered map of filename -> accumulated lines, then write once.
    files: dict[str, list[str]] = {}
    skipped_duplicate: list[str] = []
    excluded: list[str] = []
    excerpts = 0  # blocks marked `excerpt` and left out

    if mode == "concat-header":
        current: str | None = None  # file the current run of blocks belongs to
        current_excluded = False
        current_restated = False  # current run restates a file already built; skip it
        for info, block, open_index in _iter_code_blocks(text):
            kind = _block_kind(info, lang)
            if kind == "excerpt":
                excerpts += 1
                continue
            if kind != "code":
                continue
            linked = _name_from_source_link(all_lines, open_index)
            header = linked or _name_from_comment_header(block)
            if header:
                rel = _safe_relpath(header)
                if rel is None:  # unusable/escaping header: don't start a file
                    continue
                if linked and rel == current and not current_excluded and not current_restated:
                    # Another synced snippet from the file being built: keep building it.
                    _append_block(files[current], block)
                    continue
                current = rel
                current_excluded = _is_excluded(rel, exclude)
                current_restated = False
                if current_excluded:
                    if rel not in excluded:
                        excluded.append(rel)
                    continue
                if rel in files:
                    # The header for this file already opened it earlier. By Code
                    # Sandwich convention the file-path comment appears once and a
                    # file's snippets are contiguous, so a second header is the guide
                    # restating the whole file (an "Assemble the complete file" block),
                    # not resuming the build. Appending it would duplicate every line,
                    # so skip the restatement and its continuation blocks. The file
                    # stays as the incremental snippets assembled it — and if the two
                    # diverge, the run fails, which is a real finding about the guide.
                    current_restated = True
                    if rel not in skipped_duplicate:
                        skipped_duplicate.append(rel)
                    continue
                _append_block(files.setdefault(rel, []), block)
            elif current is not None and not current_excluded and not current_restated:
                _append_block(files[current], block)
    else:
        for info, block, open_index in _iter_code_blocks(text):
            kind = _block_kind(info, lang)
            if kind == "excerpt":
                excerpts += 1
                continue
            if kind != "code":
                continue
            name = _name_from_source_link(all_lines, open_index)
            if name:
                pass
            elif mode == "prose-filename":
                name = _name_from_prose(all_lines, open_index)
            else:
                name = _name_from_comment_header(block)
            if not name:
                continue
            rel = _safe_relpath(name)  # preserve any subdirectory in the name
            if rel is None:
                continue
            if _is_excluded(rel, exclude):
                if rel not in excluded:
                    excluded.append(rel)
                continue
            if rel in files:  # first block per filename wins
                skipped_duplicate.append(rel)
                continue
            files[rel] = list(block)

    written: list[str] = []
    for rel, lines in files.items():
        dest = out_dir / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
        written.append(rel)

    packages = _create_packages(out_dir, written) if lang == "python" else []

    return {
        "guide": str(guide),
        "out_dir": str(out_dir),
        "lang": lang,
        "mode": mode,
        "written": written,
        "packages": packages,
        "skipped_duplicate": skipped_duplicate,
        "excluded": excluded,
        "excerpts": excerpts,
    }


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("guide", type=Path, help="Path to the guide .mdx file")
    p.add_argument("out_dir", type=Path, help="Directory to write extracted files into")
    p.add_argument("--lang", default="python", help="Fenced-block language tag to extract (default: python)")
    p.add_argument(
        "--mode",
        default="concat-header",
        choices=["comment-header", "prose-filename", "concat-header"],
        help="How to find each block's filename (default: concat-header, for Code Sandwich guides)",
    )
    p.add_argument("--exclude", default="", help="Comma-separated filenames to extract-skip (e.g. test_determinism.py)")
    args = p.parse_args(argv)

    if not args.guide.is_file():
        print(f"error: guide not found: {args.guide}", file=sys.stderr)
        return 2

    exclude = {s.strip() for s in args.exclude.split(",") if s.strip()}
    result = extract(args.guide, args.out_dir, args.lang, exclude, args.mode)
    if not result["written"]:
        print(
            f"error: no {args.lang} files with a '# filename' header found in {args.guide}",
            file=sys.stderr,
        )
        print(json.dumps(result, indent=2))
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
