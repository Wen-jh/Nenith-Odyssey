"""Deterministic offline game build with an explicit compatibility/module manifest.

V2 preproduction keeps working v1.x gameplay, but the build order no longer
lives inside an undocumented string in Python. New production content is gated
separately by data/foundation and may not silently join this monolithic game.
"""
from base64 import b64encode
from pathlib import Path
from tempfile import NamedTemporaryFile
import json
import os
import sys

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
MANIFEST = ROOT / "data" / "foundation" / "build-modules-v2.json"


def module_names():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    groups = manifest.get("groups", [])
    allowed_stages = {"LEGACY_SANDBOX", "INTEGRATION", "NON_PRODUCTION_REFERENCE", "LEGACY_COMPATIBILITY", "PRODUCTION_RUNTIME"}
    if any(g.get("stage") not in allowed_stages for g in groups):
        raise RuntimeError("Unknown runtime group stage. Classify the module before bundling.")
    if any(g.get("stage") == "PRODUCTION_RUNTIME" for g in groups):
        from tools.validate_foundation import gate_reasons, read
        pending = gate_reasons("M3", read("standards-v2.json"), read("assets-v2.json"),
                               read("acceptance-v2.json"), read("production-assets-v2.json"))
        if pending:
            raise RuntimeError("M3 gate blocks production runtime modules: " + "; ".join(pending))
    names = [name for group in groups for name in group["modules"]]
    if len(names) != len(set(names)) or not names:
        raise RuntimeError("Build manifest has missing or duplicate modules")
    for name in names:
        if not name.replace("-", "").isalpha() or not (SRC / (name + ".js")).is_file():
            raise RuntimeError("Missing or invalid runtime module: " + name)
    return names


def bundle(names=None):
    names = module_names() if names is None else names
    return "\n".join((SRC / (name + ".js")).read_text(encoding="utf-8") for name in names)


def atlas_json(directory):
    atlas = ROOT / "character" / directory
    data = json.loads((atlas / "frames.json").read_text(encoding="utf-8"))
    data["images"] = [
        "data:image/webp;base64," + b64encode((atlas / f"{i:02}.webp").read_bytes()).decode("ascii")
        for i in range(len(data["frames"]))
    ]
    return json.dumps(data, separators=(",", ":"))


def inject_exactly_once(haystack, marker, content):
    occurrences = haystack.count(marker)
    if occurrences != 1:
        raise RuntimeError(f"Build marker {marker!r} occurred {occurrences} times (expected 1)")
    return haystack.replace(marker, content)


def atomic_text(target, text):
    # Protect the last playable build from truncated output on build failure.
    tmp_path = None
    try:
        with NamedTemporaryFile("w", encoding="utf-8", dir=target.parent,
                                prefix=".gmzh-build-", suffix=".tmp", delete=False) as stream:
            stream.write(text)
            tmp_path = Path(stream.name)
        # mkstemp defaults to 0600; playable offline outputs must be readable
        # by another local user/process (and by the delivery packager).
        os.chmod(tmp_path, 0o644)
        os.replace(tmp_path, target)
    finally:
        if tmp_path and tmp_path.exists():
            tmp_path.unlink()


def build(legacy_atlas=False, no_rig=False):
    script = bundle()
    # Rendered characters are still a gameplay prototype. No new art can be
    # promoted by adding an entry to this hardcoded legacy sheet list.
    assets = {}
    if not no_rig:
        for name in ("gon", "killua", "kurapika", "leorio", "resident",
                     "courier", "walker", "stretcher"):
            path = ROOT / "character" / "studio" / "output" / (name + ".webp")
            if not path.is_file():
                raise RuntimeError("Missing legacy sheet: " + str(path))
            assets[name] = "data:image/webp;base64," + b64encode(path.read_bytes()).decode("ascii")
    script = inject_exactly_once(script, "/*RIG_ATLASES*/null",
                                 json.dumps(assets, separators=(",", ":")))
    visual_dir = ROOT / "art" / "whale_visuals"
    visuals = json.loads((visual_dir / "frames.json").read_text(encoding="utf-8"))
    visuals["images"] = {
        name: "data:image/webp;base64," + b64encode((visual_dir / (name + ".webp")).read_bytes()).decode("ascii")
        for name in ("gon_idle", "gon_walk", "gon_run", "scenery")
    }
    script = inject_exactly_once(script, "/*WHALE_VISUAL_PACK*/null",
                                 json.dumps(visuals, separators=(",", ":")))
    bindings = {
        "WORLD_DATA": "world-v1.23.json",
        "CANON_DATA": "canon-world-v1.24.json",
        "WHALE_DATA": "whale-island-v1.25.json",
    }
    for key, filename in bindings.items():
        data = json.loads((ROOT / "data" / filename).read_text(encoding="utf-8"))
        script = inject_exactly_once(script, f"/*{key}*/null",
                                     json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    if legacy_atlas:
        for marker, directory in (("GON_ATLAS", "atlas"), ("GON_JABS", "atlas-jabs"),
                                  ("GON_DODGE", "atlas-dodge")):
            script = inject_exactly_once(script, f"/*{marker}*/null", atlas_json(directory))
    html = (SRC / "shell.html").read_text(encoding="utf-8")
    html = inject_exactly_once(html, "/*STYLE*/", (SRC / "style.css").read_text(encoding="utf-8"))
    html = inject_exactly_once(html, "/*GAME*/", script)
    out = ROOT / ("gmzh-tide-isle-legacy.html" if legacy_atlas else "gmzh-tide-isle.html")
    atomic_text(out, html)
    return out


if __name__ == "__main__":
    unknown = set(sys.argv[1:]) - {"--legacy-atlas", "--no-rig"}
    if unknown:
        raise SystemExit("Usage: python3 build.py [--legacy-atlas] [--no-rig]")
    print(build("--legacy-atlas" in sys.argv, "--no-rig" in sys.argv))
    if "--legacy-atlas" not in sys.argv:
        from tools.build_golden_scene import produce
        produce()
