#!/usr/bin/env python3
"""Produce a single-file, offline, review-only camera/scale laboratory."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from validate_foundation import check_data, read  # noqa: E402


def produce():
    s, a, g, m = [read(name) for name in
                  ("standards-v2.json", "assets-v2.json", "golden-scene-v2.json", "build-modules-v2.json")]
    errors = check_data(s, a, g, m)
    if errors:
        raise SystemExit("Golden scene data invalid: " + "; ".join(errors))
    template = (ROOT / "tools" / "foundation" / "shell.html").read_text(encoding="utf-8")
    replacements = {
        "/*GOLDEN_STYLE*/": (ROOT / "tools" / "foundation" / "style.css").read_text(encoding="utf-8"),
        "/*FOUNDATION_GEOMETRY*/": (ROOT / "src" / "foundation" / "geometry.js").read_text(encoding="utf-8"),
        "/*GOLDEN_APP*/": (ROOT / "tools" / "foundation" / "app.js").read_text(encoding="utf-8"),
        "/*FOUNDATION_STANDARDS*/null": json.dumps(s, ensure_ascii=True, separators=(",", ":")),
        "/*FOUNDATION_SCENE*/null": json.dumps(g, ensure_ascii=True, separators=(",", ":")),
        "/*FOUNDATION_ASSETS*/null": json.dumps(a, ensure_ascii=True, separators=(",", ":")),
    }
    for key, value in replacements.items():
        if template.count(key) != 1:
            raise SystemExit(f"Expected one build placeholder {key}")
        template = template.replace(key, value)
    if "/*FOUNDATION_" in template or "/*GOLDEN_APP*/" in template:
        raise SystemExit("Unresolved golden scene placeholders")
    target = ROOT / "tools" / "golden-scene.html"
    target.write_text(template, encoding="utf-8")
    print(f"Golden scene generated: {target.relative_to(ROOT)} ({target.stat().st_size} bytes)")
    return target


if __name__ == "__main__":
    produce()
