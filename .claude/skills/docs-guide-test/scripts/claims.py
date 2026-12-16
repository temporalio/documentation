#!/usr/bin/env python3
"""Claims check: does the guide's code do what its prose says it does?

A guide's claims ledger lives in manifests/claims/<guide-id>.json. Each claim
quotes a sentence from the guide about what the guide's own code does, and says
how it's checked:

  runtime       the run prints a line that proves it (`expect`); true when the
                driver's output contains that line, false when the driver
                finished without printing it.
  code          judged by reading the extracted code; the ledger records the
                verdict, the reason, the files it was judged against, and a hash
                of those files.
  unverifiable  can't be checked here (code the guide never shows, live
                services); recorded with the reason.

The harness can't find claims itself; that takes reading the guide. What it does
is re-check runtime claims on every run and flag claims that have gone stale:
when the quoted text is no longer in the guide, or when the code a `code`
verdict was judged against has changed. A stale claim needs re-reading, and its
entry needs updating.

Statuses: true, false, cant_verify, stale, not_run. A false claim fails the run;
the rest are advisory. See references/authoring-claims.md.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

METHODS = ("runtime", "code", "unverifiable")

_LINK_RE = re.compile(r"\[([^\]]*)\]\([^)]*\)")
_MARKUP_RE = re.compile(r"[`*_]")
_SPACE_RE = re.compile(r"\s+")


def normalize(text: str) -> str:
    """Lowercase and drop Markdown formatting so quotes survive restyling.

    Keeps link text, drops link targets, backticks, and emphasis markers, and
    collapses whitespace (so a quote may span source lines).
    """
    text = _LINK_RE.sub(r"\1", text)
    text = _MARKUP_RE.sub("", text)
    return _SPACE_RE.sub(" ", text).strip().lower()


def code_hash(sources: dict[str, str], files: list[str]) -> str | None:
    """Short hash of the named extracted files, or None if any is missing.

    `files` entries match an extracted path exactly or by bare filename.
    """
    h = hashlib.sha256()
    for name in files:
        match = next(
            (rel for rel in sources if rel == name or Path(rel).name == name),
            None,
        )
        if match is None:
            return None
        h.update(match.encode())
        h.update(b"\0")
        h.update(sources[match].encode())
        h.update(b"\0")
    return h.hexdigest()[:12]


def load_claims(claims_dir: Path, guide_id: str) -> dict | None:
    path = claims_dir / f"{guide_id}.json"
    if not path.is_file():
        return None
    doc = json.loads(path.read_text(encoding="utf-8"))
    for c in doc.get("claims", []):
        if c.get("method") not in METHODS:
            raise SystemExit(f"error: claim {c.get('id')!r} in {path.name} has unknown method {c.get('method')!r}")
    return doc


def evaluate(
    doc: dict,
    guide_text: str,
    sources: dict[str, str],
    driver_out: str | None,
    driver_finished: bool,
) -> list[dict]:
    """Return one result per claim: {id, where, quote, method, status, detail}.

    `driver_out` is None when the driver never ran (a skipped guide, or a run that
    failed before the driver). `driver_finished` is True when every driver command
    exited 0, so a missing `expect` line means the claim is false rather than
    that the driver stopped before reaching it.
    """
    guide_norm = normalize(guide_text)
    results = []
    for c in doc.get("claims", []):
        method = c["method"]
        status, detail = _judge(c, method, sources, driver_out, driver_finished)
        quote = c.get("quote", "")
        if quote and normalize(quote) not in guide_norm:
            detail = f"quoted text is no longer in the guide; re-read and update the quote ({status}: {detail})"
            status = "stale"
        results.append(
            {
                "id": c.get("id", "?"),
                "where": c.get("where", ""),
                "quote": quote,
                "method": method,
                "status": status,
                "detail": detail,
            }
        )
    return results


def _judge(c: dict, method: str, sources: dict[str, str], driver_out: str | None, driver_finished: bool):
    if method == "runtime":
        expect = c.get("expect", "")
        if not expect:
            return "stale", "runtime claim has no `expect` line"
        if driver_out is None:
            return "not_run", "the driver didn't run"
        if expect in driver_out:
            return "true", f"output contains {expect!r}"
        if driver_finished:
            return "false", f"driver finished without printing {expect!r}"
        return "not_run", f"driver stopped before printing {expect!r}"

    if method == "code":
        verdict = c.get("verdict")
        reason = c.get("reason", "")
        files = c.get("code_files", [])
        if verdict not in ("true", "false"):
            return "stale", "code claim needs a verdict of true or false"
        current = code_hash(sources, files) if files else None
        if files and current is None:
            return "stale", f"code files not found in the extracted project: {', '.join(files)}"
        if files and c.get("code_hash") != current:
            return "stale", (
                f"code changed since the verdict was recorded; re-judge it and set code_hash to {current} "
                f"(recorded verdict {verdict}: {reason})"
            )
        return verdict, reason

    return "cant_verify", c.get("reason", "")


ORDER = ("false", "stale", "not_run", "cant_verify", "true")
LABEL = {"true": "TRUE", "false": "FALSE", "cant_verify": "CAN'T VERIFY", "stale": "STALE", "not_run": "NOT RUN"}


def report(results: list[dict]) -> dict[str, int]:
    """Print the CLAIMS section, worst first, and return counts by status."""
    counts = {s: 0 for s in ORDER}
    for r in results:
        counts[r["status"]] += 1
    print("\n" + "=" * 60)
    print("CLAIMS")
    print("=" * 60)
    for r in sorted(results, key=lambda r: ORDER.index(r["status"])):
        print(f"  [{LABEL[r['status']]}] {r['id']} ({r['method']}) {r['where']}")
        if r["quote"]:
            print(f"      \"{r['quote']}\"")
        if r["detail"]:
            print(f"      {r['detail']}")
    print("-" * 60)
    print(
        "CLAIMS: "
        + ", ".join(f"{counts[s]} {LABEL[s].lower()}" for s in ("true", "false", "cant_verify", "stale", "not_run"))
    )
    print("=" * 60)
    return counts
