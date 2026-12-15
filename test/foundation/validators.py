#!/usr/bin/env python3
"""Negative tests: impossible scales and premature production claims must fail."""
import copy
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tools"))
from validate_foundation import read, check_data, gate_reasons  # noqa: E402

s, a, g, m = [read(n) for n in
              ("standards-v2.json", "assets-v2.json", "golden-scene-v2.json", "build-modules-v2.json")]
assert check_data(s, a, g, m) == []

def wrong(spec, assets=a, scene=g, modules=m):
    errors = check_data(spec, assets, scene, modules)
    assert errors, "A deliberately invalid build/art input was accepted"
    return errors

mod = copy.deepcopy(s)
mod["architecture"]["standard_door_clear_height_m"] = 1.1
assert any("door clearance" in msg for msg in wrong(mod))

mod = copy.deepcopy(a)
mod["assets"][2]["camera_profile"] = "ONE_OFF_PERSONAL_CAMERA"
assert any("camera override" in msg for msg in wrong(s, assets=mod))

mod = copy.deepcopy(a)
mod["assets"][3]["pivot"] = "nose"
assert any("human foot pivot" in msg for msg in wrong(s, assets=mod))

mod = copy.deepcopy(g)
mod["location_claim"] = "OFFICIAL_WHALE_ISLAND_LAYOUT"
assert any("non-canon" in msg for msg in wrong(s, scene=mod))

mod = copy.deepcopy(g)
mod["objects"][0]["x_m"] = 2000
assert any("outside reference" in msg for msg in wrong(s, scene=mod))

mod = copy.deepcopy(m)
mod["groups"][0]["modules"].append("game")
assert any("duplicate module" in msg for msg in wrong(s, modules=mod))

# A build manifest trying to include production code before M3 must fail at build time.
import tempfile
import importlib
import build as old_build
with tempfile.TemporaryDirectory() as temporary:
    target = Path(temporary) / "modules.json"
    blocked = copy.deepcopy(m)
    blocked["groups"][2]["stage"] = "PRODUCTION_RUNTIME"
    target.write_text(json.dumps(blocked), encoding="utf-8")
    original = old_build.MANIFEST
    try:
        old_build.MANIFEST = target
        try:
            old_build.module_names()
        except RuntimeError as error:
            assert "M3 gate blocks" in str(error)
        else:
            raise AssertionError("Production module slipped through unfinished M3 gate")
    finally:
        old_build.MANIFEST = original

approval = read("acceptance-v2.json")
production = read("production-assets-v2.json")
assert gate_reasons("M2", s, a, approval, production), "unreviewed M2 accidentally passed"
assert gate_reasons("M3", s, a, approval, production), "uncreated production art passed"
for stage in ("M2", "M3"):
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "validate_foundation.py"),
                        "--gate", stage, "--json"], capture_output=True, text=True)
    assert r.returncode == 1 and json.loads(r.stdout)["blockers"], (stage,r.stdout,r.stderr)

print("PASS foundation validator: 7 injected failures blocked; M2 and M3 remain closed by design.")

# Even if a production record has plausible existing paths and a fake reviewer,
# incomplete/historical assets cannot pass the stronger physical-art evidence gate.
from validate_foundation import check_production_evidence
fake = {
    'asset_id': 'PROD_FAKE', 'asset_type': 'character',
    'qa_status': 'ACCEPTED_PRODUCTION', 'source_class': 'G',
    'source_path': 'character/studio/output/gon.glb',
    'runtime_path': 'character/studio/output/gon.glb',
    'camera_profile': s['camera']['id'], 'metric_scale_verified': True,
    'dimensions_m': [.5,.5,1.47], 'foot_or_ground_anchor': 'foot_contact',
    'visual_reviewer': 'fake', 'approved_at_utc': '2026-12-15',
    'animation_clips': ['idle','walk','run'],
    'evidence_images': ['docs/golden-scene-v2-desktop.png']
}
reasons=check_production_evidence(fake,s)
assert len(reasons)>=5, reasons
assert any('source is not an editable' in x for x in reasons)
assert any('animation clips' in x for x in reasons)
assert any('hash' in x for x in reasons)
assert any('visual evidence' in x for x in reasons)
print('PASS M3 evidence hardening: prototype files and forged sign-offs cannot pass production.')
