#!/usr/bin/env python3
"""Data-only preproduction QA. Never conflates proxy checks with art approval."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "foundation"


def read(name: str) -> dict:
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def check_data(standards: dict, registry: dict, scene: dict, modules: dict) -> list[str]:
    errors: list[str] = []

    def need(condition: bool, label: str) -> None:
        if not condition:
            errors.append(label)

    for label, obj in [("standards", standards), ("registry", registry),
                       ("scene", scene), ("modules", modules)]:
        need(obj.get("schema_version") == "2.0.0", f"{label}: schema version")

    phase = standards.get("status")
    need(phase in ("CANDIDATE_PENDING_VISUAL_ACCEPTANCE",
                   "FROZEN_AFTER_VISUAL_ACCEPTANCE"),
         "standards: unrecognized freeze state")
    units = standards.get("world_units", {})
    need(units.get("unit") == "meter" and units.get("meters_per_unit") == 1,
         "world units: meter reference is required")
    need(units.get("legacy_tide_wu_to_m") is None and
         units.get("legacy_whale_wu_to_m") is None,
         "legacy map units cannot be silently converted")
    camera = standards.get("camera", {})
    need(camera.get("projection") == "orthographic" and
         camera.get("runtime_rotation") is False and
         camera.get("asset_camera_override_allowed") is False,
         "camera: single orthographic projection policy")
    need(camera.get("freeze_status") ==
         ("FROZEN" if phase == "FROZEN_AFTER_VISUAL_ACCEPTANCE" else "UNFROZEN"),
         "camera: freeze state disagrees with standards")
    candidates = camera.get("trial_elevations_deg", [])
    need(isinstance(candidates, list) and len(candidates) >= 3 and
         len(candidates) == len(set(candidates)) and
         all(isinstance(n, (int, float)) and 15 <= n <= 75 for n in candidates),
         "camera: invalid trial elevation range")
    need(camera.get("candidate_elevation_deg") in candidates,
         "camera: default candidate outside trial options")
    need(camera.get("azimuth_deg") == 45, "camera: unexpected trial azimuth")
    ppm = camera.get("pixels_per_meter_reference")
    need(isinstance(ppm, (int, float)) and 20 <= ppm <= 200,
         "camera: pixels per meter outside candidate range")
    origin = camera.get("origin_normalized", [])
    need(len(origin) == 2 and all(0.1 <= float(v) <= 0.9 for v in origin),
         "camera: origin must be on screen")

    classes = standards.get("human_classes", {})
    heights = [classes.get(c, {}).get("standing_height_m", 0) for c in
               ("child", "adolescent", "adult")]
    need(all(isinstance(h, (int, float)) for h in heights) and
         0.8 < heights[0] < heights[1] < heights[2] < 2.2,
         "scale: child, adolescent and adult height must increase")
    arch = standards.get("architecture", {})
    door_h = arch.get("standard_door_clear_height_m", 0)
    adult_h = classes.get("adult", {}).get("standing_height_m", math.inf)
    need(door_h >= adult_h * arch.get("minimum_adult_door_ratio", math.inf),
         "door clearance: below required adult ratio")
    need(arch.get("minimum_walkway_width_m", 0) >= 1.3,
         "walkway: reference width too narrow")
    render = standards.get("rendering", {})
    need(render.get("ground_anchor") == "foot_contact" and
         render.get("depth_sort") == "projected_ground_y",
         "rendering: foot anchor and depth policy")
    need(len(render.get("palette", {})) in range(6, 10),
         "rendering: palette must have 6 to 9 colors")
    req_vp = standards.get("quality_gates", {}).get("required_viewports", [])
    need([1280, 720] in req_vp and [390, 844] in req_vp and [844, 390] in req_vp,
         "quality: required desktop and mobile targets missing")
    need(standards.get("migration_policy", {}).get("legacy_area_isolated") is True,
         "migration: legacy sandbox isolation disabled")
    need(set(standards.get("migration_policy", {}).get("preserve_save_keys", [])) ==
         {"gmzh.whale-island.v1", "gmzh.tide-isle.v1"},
         "migration: save compatibility contract changed")

    items = registry.get("assets", [])
    ids = [a.get("asset_id") for a in items]
    need(len(items) >= 9 and len(ids) == len(set(ids)),
         "assets: reference library must have unique IDs and cover 9 proxies")
    indexed = {a.get("asset_id"): a for a in items}
    for a in items:
        aid = str(a.get("asset_id"))
        need(a.get("source_class") == "G", f"{aid}: reference art is not canon")
        need(a.get("qa_status") == "PROXY_ONLY" and
             a.get("production_source_path") is None,
             f"{aid}: proxy must not claim completed Blender/production art")
        need(a.get("camera_profile") == camera.get("id"),
             f"{aid}: camera override would break the art style")
        dims = a.get("dimensions_m", [])
        need(len(dims) == 3 and
             all(isinstance(v, (int, float)) and 0 < v < 100 for v in dims),
             f"{aid}: invalid three-axis world dimensions")
        allowed = {"foot_contact", "ground_footprint_center"}
        need(a.get("pivot") in allowed, f"{aid}: bad ground pivot")
        if a.get("asset_type") in ("character", "npc"):
            need(a.get("pivot") == "foot_contact", f"{aid}: human foot pivot missing")
            c = a.get("scale_class")
            need(c in classes and abs(dims[2] - classes.get(c, {}).get("standing_height_m", -99)) < 0.001,
                 f"{aid}: mismatch with reference human scale")
    need("REF_ADULT" in indexed and "REF_DOOR" in indexed,
         "assets: adult and door comparison pair missing")
    if "REF_DOOR" in indexed:
        need(abs(indexed["REF_DOOR"]["dimensions_m"][2] - door_h) < .001,
             "assets: door height disagrees with standards")

    need(scene.get("location_claim") == "NON_CANONICAL_SCALE_TEST_ONLY" and
         scene.get("source_class") == "G" and
         scene.get("status") == "REFERENCE_GRAYBOX_NOT_PRODUCTION",
         "scene: must be a disclosed non-canon reference prototype")
    ground = scene.get("ground", {})
    need(ground.get("width_m", 0) >= 10 and ground.get("depth_m", 0) >= 8,
         "scene: insufficient reference ground")
    nodes = scene.get("objects", [])
    node_ids = [node.get("id") for node in nodes]
    need(len(node_ids) == len(set(node_ids)), "scene: duplicate placed object")
    for n in nodes:
        nid = str(n.get("id"))
        a = indexed.get(n.get("asset_id"))
        need(a is not None, f"scene: missing asset for {nid}")
        need(all(isinstance(n.get(k), (int, float)) and math.isfinite(n[k])
                 for k in ("x_m", "y_m")), f"scene: non-finite position {nid}")
        if a and all(isinstance(n.get(k), (int, float)) for k in ("x_m", "y_m")):
            w, d, _ = a["dimensions_m"]
            need(abs(n["x_m"]) + w / 2 <= ground.get("width_m", 0) / 2 + .02 and
                 abs(n["y_m"]) + d / 2 <= ground.get("depth_m", 0) / 2 + .02,
                 f"scene: {nid} footprint outside reference surface")
        parent = n.get("attached_to")
        if parent:
            need(parent in node_ids and parent != nid,
                 f"scene: attachment target missing for {nid}")
    required_assets = {"REF_HOUSE", "REF_DOOR", "REF_ADULT", "REF_TEEN", "REF_CHILD",
                       "REF_TREE", "REF_CRATE", "REF_FENCE", "REF_LAMP"}
    need(required_assets.issubset({n.get("asset_id") for n in nodes}),
         "scene: mandatory character, building, nature or prop comparison missing")
    need(len(scene.get("review_tasks", [])) >= 4, "scene: visual review list absent")

    groups = modules.get("groups", [])
    module_names = [mod for group in groups for mod in group.get("modules", [])]
    allowed_stages = {"LEGACY_SANDBOX", "INTEGRATION", "NON_PRODUCTION_REFERENCE", "LEGACY_COMPATIBILITY", "PRODUCTION_RUNTIME"}
    need(all(group.get("stage") in allowed_stages for group in groups),
         "build manifest: unknown runtime approval stage")
    need(len(groups) >= 3 and len(module_names) == len(set(module_names)),
         "build manifest: groups missing or duplicate module")
    for name in module_names:
        need(isinstance(name, str) and name.replace("-", "").isalpha() and
             (ROOT / "src" / (name + ".js")).is_file(),
             f"build manifest: module missing or invalid: {name}")
    required_modules = {"game", "ui", "render", "world-systems", "canon-world",
                        "whale-island", "whale-interior", "whale-visuals"}
    need(required_modules.issubset(set(module_names)),
         "build manifest: dropped working world/game module")
    need("whale-navigation" in module_names and module_names.index("whale-navigation") < module_names.index("whale-island")
         if "whale-island" in module_names else False,
         "build manifest: shared Whale Island navigation must precede scene")
    need(module_names.index("whale-island") < module_names.index("whale-interior") <
         module_names.index("whale-visuals") < module_names.index("game") < module_names.index("ui")
         if required_modules.issubset(set(module_names)) else False,
         "build manifest: dependency order changed")
    return errors


def check_production_evidence(item: dict, standards: dict) -> list[str]:
    """Hardening: mere paths/reviewer strings must not silently approve art.

    Humans must keep Blender sources and all six target clips. Source files and
    screenshots are byte-hashed; their physical scale still requires visual QA.
    """
    errors: list[str] = []
    aid = str(item.get("asset_id", ""))
    prefix = "M3 production evidence " + (aid or "UNNAMED") + ": "

    def need(ok: bool, reason: str) -> None:
        if not ok:
            errors.append(prefix + reason)

    category = item.get("asset_type")
    need(aid.startswith("PROD_") and not aid.startswith("REF_"), "asset must have a production ID")
    need(item.get("qa_status") == "ACCEPTED_PRODUCTION", "asset not formally accepted")
    need(category in {"character", "npc", "building", "terrain", "prop"}, "unknown production category")
    need(item.get("source_class") in {"C1", "C2", "G", "F"}, "missing provenance class")
    need(item.get("camera_profile") == standards["camera"]["id"], "camera does not match frozen world standard")
    need(item.get("metric_scale_verified") is True, "metric scale not verified")
    need(item.get("foot_or_ground_anchor") == ("foot_contact" if category in {"character", "npc"} else "ground_footprint_center"),
         "ground anchor mismatch")
    dims = item.get("dimensions_m")
    need(isinstance(dims, list) and len(dims) == 3 and
         all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and 0 < v < 100
             for v in dims) if isinstance(dims, list) else False, "missing positive metric dimensions")
    need(bool(item.get("visual_reviewer") and item.get("approved_at_utc")), "missing visual reviewer/date")
    if category in {"character", "npc"}:
        need({"idle", "walk", "run", "turn", "interact", "hurt"}.issubset(set(item.get("animation_clips", []))),
             "missing six minimum animation clips")
    for key, expected_sha_key in (("source_path", "source_sha256"), ("runtime_path", "runtime_sha256")):
        raw = item.get(key)
        if not isinstance(raw, str) or not raw or raw.startswith("/") or ".." in Path(raw).parts or "\\" in raw:
            errors.append(prefix + "unsafe or missing " + key)
            continue
        path = ROOT / raw
        if not path.is_file():
            errors.append(prefix + "file missing: " + key)
            continue
        if key == "source_path":
            permitted = {".blend"} if category in {"character", "npc", "building"} else {".blend", ".svg", ".kra", ".psd", ".aseprite"}
            need(path.suffix.lower() in permitted, "source is not an editable art source")
        else:
            need(path.suffix.lower() in {".glb", ".webp", ".png", ".svg"}, "runtime export format invalid")
        digest = item.get(expected_sha_key)
        need(isinstance(digest, str) and len(digest) == 64 and digest == hashlib.sha256(path.read_bytes()).hexdigest(),
             key + " hash mismatch or missing")
    evidence = item.get("evidence_images")
    need(isinstance(evidence, list) and len(evidence) >= 2, "desktop/mobile visual evidence missing")
    if isinstance(evidence, list):
        for pathstr in evidence:
            if not isinstance(pathstr, str) or pathstr.startswith("/") or ".." in Path(pathstr).parts or "\\" in pathstr:
                errors.append(prefix + "unsafe evidence path")
                continue
            filename = ROOT / pathstr
            if not filename.is_file() or filename.suffix.lower() != ".png" or filename.read_bytes()[:8] != b"\x89PNG\r\n\x1a\n":
                errors.append(prefix + "visual evidence file missing/corrupt: " + pathstr)
    return errors


def gate_reasons(stage: str, standards: dict, registry: dict, acceptance: dict,
                 production: dict) -> list[str]:
    errors: list[str] = []
    if acceptance.get("status") != "ACCEPTED" or not acceptance.get("reference_images_reviewed"):
        errors.append("M2 needs visual comparison and explicit reviewer sign-off")
    else:
        for field in ("reference_screenshot_desktop", "reference_screenshot_mobile"):
            image_path = acceptance.get(field)
            if not image_path or not (ROOT / image_path).is_file():
                errors.append("M2 required image evidence is missing: " + field)
    if acceptance.get("approved_camera_profile") != standards["camera"]["id"]:
        errors.append("M2 camera profile is not signed off")
    if not acceptance.get("reviewer") or not acceptance.get("approved_at_utc"):
        errors.append("M2 reviewer and approval timestamp are missing")
    if standards.get("status") != "FROZEN_AFTER_VISUAL_ACCEPTANCE" or \
       standards["camera"].get("freeze_status") != "FROZEN":
        errors.append("M2 standards still candidates (do not freeze before review)")
    if stage == "M3":
        accepted = production.get("assets", [])
        mandatory_types = {"character", "npc", "building", "terrain", "prop"}
        covered = {item.get("asset_type") for item in accepted
                   if item.get("qa_status") == "ACCEPTED_PRODUCTION"}
        for kind in sorted(mandatory_types - covered):
            errors.append("M3 accepted production art missing category: " + kind)
        seen = set()
        for item in accepted:
            if item.get("asset_id") in seen:
                errors.append("M3 duplicate approved asset ID: " + str(item.get("asset_id")))
            seen.add(item.get("asset_id"))
            errors.extend(check_production_evidence(item, standards))
    return errors


def run(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--gate", choices=["M2", "M3"], help="Refuse to clear unfinished stage")
    parser.add_argument("--json", action="store_true", help="Print result as machine-readable JSON")
    args = parser.parse_args(argv)
    s, a, g, m = [read(name) for name in
                  ("standards-v2.json", "assets-v2.json", "golden-scene-v2.json", "build-modules-v2.json")]
    errors = check_data(s, a, g, m)
    acceptance = read("acceptance-v2.json")
    production = read("production-assets-v2.json")
    production_requested = any(group.get("stage") == "PRODUCTION_RUNTIME" for group in m.get("groups", []))
    stage_check = "M3" if production_requested else (args.gate or "M2")
    reasons = gate_reasons(stage_check, s, a, acceptance, production) if (args.gate or production_requested or s.get("status") == "FROZEN_AFTER_VISUAL_ACCEPTANCE") and not errors else []
    result = {"ok": not errors, "stage_gate_open": not errors and not reasons,
              "stage": "M2_PROTOTYPE_UNFROZEN", "assets": len(a["assets"]),
              "errors": errors, "blockers": reasons}
    if args.json:
        print(json.dumps(result, ensure_ascii=True, indent=2))
    else:
        if errors:
            for error in errors:
                print("FAIL:", error)
        else:
            print(f"PASS foundation reference data: {len(a['assets'])} proxy assets, "
                  f"{len(g['objects'])} reference objects, one candidate camera profile.")
        for reason in reasons:
            print("BLOCKED:", reason)
        if not args.gate:
            print("NOTICE: M2 visual acceptance NOT granted; M3 production NOT started.")
    return 1 if errors or reasons else 0


if __name__ == "__main__":
    raise SystemExit(run())
