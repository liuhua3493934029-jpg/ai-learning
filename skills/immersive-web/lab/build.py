#!/usr/bin/env python3
"""Build the single-file immersive lab from owned HTML fragments."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
MODULES = ["motion", "world", "story", "game", "mobile"]

def build() -> Path:
    shell = (SRC / "shell.template.html").read_text(encoding="utf-8")
    scripts = []
    for name in MODULES:
        path = SRC / f"{name}.partial.html"
        if not path.is_file():
            raise FileNotFoundError(f"Missing module: {path}")
        fragment = path.read_text(encoding="utf-8")
        found = re.findall(r"<script\b[^>]*>([\s\S]*?)</script>", fragment, flags=re.I)
        markup = re.sub(r"<script\b[^>]*>[\s\S]*?</script>", "", fragment, flags=re.I)
        token = f"<!--MODULE:{name.upper()}-->"
        if token not in shell:
            raise ValueError(f"Missing shell token: {token}")
        shell = shell.replace(token, markup)
        scripts.extend(f"/* module:{name} */\n{code}" for code in found)
    shell = shell.replace("<!--MODULE_SCRIPTS-->", "\n".join(f"<script>\n{s}\n</script>" for s in scripts))
    unresolved = re.findall(r"<!--MODULE(?::|_)[^>]*-->", shell)
    if unresolved:
        raise ValueError(f"Unresolved placeholders: {unresolved}")
    ids = re.findall(r'\bid="([^"]+)"', shell)
    duplicates = sorted({x for x in ids if ids.count(x) > 1})
    if duplicates:
        raise ValueError(f"Duplicate HTML ids: {duplicates}")
    out = ROOT / "index.html"
    out.write_text(shell, encoding="utf-8")
    return out

if __name__ == "__main__":
    try:
        result = build()
        print(f"Built {result} ({result.stat().st_size:,} bytes)")
    except Exception as exc:
        print(f"BUILD ERROR: {exc}", file=sys.stderr)
        raise
