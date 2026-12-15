"""Read-only SHA-256 coverage audit of a ZIP; optionally compare a subtree to disk."""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path, PurePosixPath
from zipfile import ZipFile, BadZipFile


def clean(name):
    if not name or name == "." or re.match(r"^[A-Za-z]:", name) or name.startswith("/") or "\\" in name or ".." in PurePosixPath(name).parts:
        raise ValueError(f"unsafe entry: {name!r}")
    return PurePosixPath(name).as_posix()


def sha(stream):
    h = hashlib.sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b""):
        h.update(block)
    return h.hexdigest()


def audit(archive, manifest="MANIFEST.sha256", subtree=None, root=None):
    """Never extract, execute or edit supplied files. Inputs must be trusted archives."""
    if bool(subtree) != bool(root):
        raise ValueError("provide both --subtree and --root or neither")
    manifest = clean(manifest)
    with ZipFile(archive) as source:
        names = {}
        for info in source.infolist():
            if info.is_dir():
                continue
            key = clean(info.filename)
            if key in names:
                raise ValueError(f"duplicate entry: {key}")
            names[key] = info
        base = PurePosixPath(manifest).parent
        prefix = "" if str(base) == "." else str(base) + "/"
        expected = {}
        if manifest not in names:
            raise ValueError(f"missing {manifest}")
        for row in source.read(names[manifest]).decode("utf-8-sig").splitlines():
            if not row.strip():
                continue
            match = re.fullmatch(r"([A-Fa-f0-9]{64}) [ *](.+)", row)
            if not match:
                raise ValueError(f"not sha256sum format: {row[:80]}")
            key = prefix + clean(match[2])
            if key in expected:
                raise ValueError(f"duplicate manifest record: {key}")
            expected[key] = match[1].lower()
        if not expected:
            raise ValueError("empty manifest")
        actual = {}
        for key, info in names.items():
            if key.startswith(prefix) and key != manifest:
                with source.open(info) as stream:
                    actual[key] = sha(stream)
        wrong = sorted(k for k in expected.keys() & actual.keys() if expected[k] != actual[k])
        out = dict(entries=len(actual), declared=len(expected), missing=sorted(expected.keys()-actual.keys()),
                   unlisted=sorted(actual.keys()-expected.keys()), mismatched=wrong)
        if root:
            folder = Path(root)
            if folder.is_symlink() or not folder.is_dir():
                raise ValueError("root must be a directory")
            scope = clean(subtree).rstrip("/") + "/"
            selected = {k[len(scope):]: v for k,v in actual.items() if k.startswith(scope)}
            if not selected:
                raise ValueError("empty archive subtree")
            disk = {}
            for p in folder.rglob("*"):
                if p.is_symlink():
                    raise ValueError(f"cannot compare symlink: {p}")
                if p.is_file():
                    with p.open("rb") as stream:
                        disk[p.relative_to(folder).as_posix()] = sha(stream)
            out.update(compared=len(selected), disk_only=sorted(disk.keys()-selected.keys()),
                       zip_only=sorted(selected.keys()-disk.keys()),
                       disk_mismatched=sorted(k for k in selected.keys() & disk.keys() if selected[k] != disk[k]))
        out["ok"] = not any(v for v in out.values() if isinstance(v, list))
        return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive")
    parser.add_argument("--manifest", default="MANIFEST.sha256")
    parser.add_argument("--subtree", help="ZIP prefix to compare, e.g. runtime/dist")
    parser.add_argument("--root", help="directory that should exactly match the subtree")
    try:
        result = audit(**vars(parser.parse_args()))
    except (ValueError, OSError, BadZipFile, RuntimeError, NotImplementedError, EOFError) as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(2)
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result["ok"] else 1)
