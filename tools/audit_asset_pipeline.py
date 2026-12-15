#!/usr/bin/env python3
"""Deterministic legacy GLB/WebP inventory; NEVER awards production approval.

The meshes are still in *unverified authoring units*. Vertex POSITION bounds
are only a diagnostic; they cannot be compared to metres without a verified
scale/conversion and deformation/rig QA. No Blender process is required.
"""
from __future__ import annotations
import argparse
import hashlib
import html
import json
import math
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CFG = ROOT / 'data/foundation/asset-pipeline-v2.json'
JSON_OUT = ROOT / 'docs/asset-gap-report-v2.json'
MD_OUT = ROOT / 'docs/ASSET_GAPS_V2.md'
HTML_OUT = ROOT / 'tools/asset-readiness.html'
MAGIC_JSON = 0x4E4F534A
MAGIC_BIN = 0x004E4942


class AuditError(ValueError):
    pass


def load_config(path: Path = CFG) -> dict:
    data = json.loads(path.read_text(encoding='utf-8'))
    if data.get('reference_policy') != 'PROTOTYPE_ONLY_NEVER_AUTO_PROMOTE' or data.get('legacy_asset_units') != 'UNVERIFIED_ART_UNITS_NOT_METRES':
        raise AuditError('prototype/units safety policy changed')
    roster = data.get('legacy_roster')
    slots = data.get('production_slots')
    if not isinstance(roster, list) or len(roster) != 8 or not isinstance(slots, list):
        raise AuditError('must explicitly register eight legacy models and production plan')
    stems = [a.get('stem') for a in roster]
    if len(set(stems)) != 8 or any(not isinstance(s, str) or not s.isascii() or not s.isalnum() for s in stems):
        raise AuditError('unsafe or duplicated legacy stem')
    ids = [a.get('id') for a in roster + slots]
    if len(ids) != len(set(ids)):
        raise AuditError('duplicate asset ids')
    for item in roster:
        if item.get('art_units_to_meters') is not None or item.get('source_blend') is not None:
            raise AuditError('legacy authoring scale/source is unverified; do not claim approved data')
    categories = {a.get('category') for a in slots}
    if not {'character', 'npc', 'building', 'terrain', 'prop'}.issubset(categories):
        raise AuditError('production plan is missing essential categories')
    if any(a.get('status') != 'PLANNED_BLOCKED_BY_M2' for a in slots):
        raise AuditError('unreviewed production slot promoted')
    if not {'idle', 'walk', 'run', 'turn', 'interact', 'hurt'}.issubset(data.get('required_humanoid_clips', [])):
        raise AuditError('minimum animation contract incomplete')
    return data


def parse_glb_bytes(data: bytes) -> dict:
    if len(data) < 28 or data[:4] != b'glTF':
        raise AuditError('invalid GLB magic / truncated header')
    version, total = struct.unpack_from('<II', data, 4)
    if version != 2 or total != len(data):
        raise AuditError('GLB v2 byte count mismatch')
    offset, chunks = 12, []
    while offset < total:
        if total - offset < 8:
            raise AuditError('truncated GLB chunk')
        length, kind = struct.unpack_from('<II', data, offset)
        offset += 8
        if length % 4 or offset + length > total:
            raise AuditError('invalid GLB chunk alignment / length')
        chunks.append((kind, data[offset:offset + length]))
        offset += length
    if not chunks or chunks[0][0] != MAGIC_JSON or not any(t == MAGIC_BIN for t, _ in chunks):
        raise AuditError('missing GLB JSON or BIN data')
    try:
        doc = json.loads(chunks[0][1])
    except (ValueError, UnicodeDecodeError) as exc:
        raise AuditError('invalid GLB JSON') from exc
    if doc.get('asset', {}).get('version') != '2.0':
        raise AuditError('unsupported glTF asset version')
    skins = doc.get('skins', [])
    nodes = doc.get('nodes', [])
    meshes = doc.get('meshes', [])
    if len(skins) != 1 or not isinstance(skins[0].get('joints'), list):
        raise AuditError('legacy model must contain exactly one skin')
    try:
        bone_names = [nodes[j].get('name', '') for j in skins[0]['joints']]
        accessors = doc['accessors']
        bounds = []
        for mesh in meshes:
            for primitive in mesh.get('primitives', []):
                position = accessors[primitive['attributes']['POSITION']]
                lo, hi = position['min'], position['max']
                if position.get('type') != 'VEC3' or len(lo) != 3 or len(hi) != 3 or not all(math.isfinite(t) for t in lo + hi):
                    raise AuditError('invalid 3D POSITION bounds')
                bounds.append((lo, hi))
    except (KeyError, IndexError, TypeError) as exc:
        raise AuditError('invalid joints or mesh POSITION accessor') from exc
    if not bounds:
        raise AuditError('no mesh POSITION bounds')
    minimum = [round(min(a[0][i] for a in bounds), 4) for i in range(3)]
    maximum = [round(max(a[1][i] for a in bounds), 4) for i in range(3)]
    animations = [a.get('name', '') for a in doc.get('animations', [])]
    return {'bones': len(bone_names), 'bone_names': bone_names,
            'clips': animations, 'mesh_count': len(meshes),
            'raw_mesh_bounds': {'min': minimum, 'max': maximum,
                                'z_span_authoring_units': round(maximum[2] - minimum[2], 4)},
            'mesh_node_has_transform': any(('matrix' in n or 'translation' in n or 'scale' in n or 'rotation' in n)
                                           for n in nodes if 'mesh' in n)}


def parse_webp_bytes(data: bytes) -> tuple[int, int]:
    if len(data) < 30 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        raise AuditError('invalid WebP header')
    total = struct.unpack_from('<I', data, 4)[0] + 8
    if total != len(data):
        raise AuditError('WebP RIFF length mismatch')
    if data[12:16] != b'VP8X' or data[16:20] != b'\x0a\x00\x00\x00':
        raise AuditError('expected VP8X sprite atlas header')
    width = 1 + int.from_bytes(data[24:27], 'little')
    height = 1 + int.from_bytes(data[27:30], 'little')
    if width < 1 or height < 1:
        raise AuditError('invalid atlas dimensions')
    return width, height


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def inspect_one(item: dict, root: Path, required: set[str], expected_bones: list[str]) -> dict:
    stem = item['stem']
    rel = 'character/studio/output/'
    model = root / rel / (stem + '.glb')
    atlas = root / rel / (stem + '.webp')
    turntable = root / rel / (stem + '-turntable.png')
    errors = []
    for file in (model, atlas, turntable):
        if not file.is_file():
            errors.append('missing: ' + file.relative_to(root).as_posix())
    info = {}
    if model.is_file():
        try:
            content = model.read_bytes()
            info = parse_glb_bytes(content)
            info['glb_sha256'] = sha(content)
            info['glb_bytes'] = len(content)
        except AuditError as error:
            errors.append(f'{stem} GLB: {error}')
    if atlas.is_file():
        try:
            content = atlas.read_bytes()
            w, h = parse_webp_bytes(content)
            info['atlas_px'] = [w, h]
            info['atlas_bytes'] = len(content)
            info['atlas_sha256'] = sha(content)
        except AuditError as error:
            errors.append(f'{stem} WebP: {error}')
    if turntable.is_file():
        data = turntable.read_bytes()
        if data[:8] != b'\x89PNG\r\n\x1a\n':
            errors.append(f'{stem} turntable: invalid PNG signature')
    missing = sorted(required - set(info.get('clips', [])))
    bones_ok = info.get('bone_names', []) == expected_bones
    if not bones_ok:
        errors.append(f'{stem}: skeleton differs from legacy 17-bone standard')
    # Art-unit bounds are not physical sizes. No auto-rescale or claimed QA pass.
    return {
        'id': item['id'], 'category': item['category'], 'status': 'PROTOTYPE_ONLY',
        'glb_path': (rel + stem + '.glb'), 'atlas_path': (rel + stem + '.webp'),
        'turntable_path': (rel + stem + '-turntable.png'),
        'editable_blend_source_verified': False, 'metric_conversion_verified': False,
        'legacy_skeleton_match': bones_ok,
        'observed_clips': info.get('clips', []), 'missing_required_clips': missing,
        'mesh_count': info.get('mesh_count'), 'bone_count': info.get('bones'),
        'raw_mesh_bounds': info.get('raw_mesh_bounds'),
        'atlas_dimensions_px': info.get('atlas_px'),
        'glb_bytes': info.get('glb_bytes'), 'atlas_bytes': info.get('atlas_bytes'),
        'glb_sha256': info.get('glb_sha256'), 'atlas_sha256': info.get('atlas_sha256'),
        'errors': errors,
        'blockers': ['UNVERIFIED_UNITS', 'NO_PER_CHARACTER_EDITABLE_BLEND',
                     *(['MISSING_' + clip.upper() for clip in missing]), 'NO_VISUAL_APPROVAL']
    }


def make_report(root: Path = ROOT, config_path: Path = CFG) -> dict:
    config = load_config(config_path)
    old = json.loads((root / 'data/art-rules-v1.0.json').read_text(encoding='utf-8'))
    names = old['human_rig']['base_bones']
    required = set(config['required_humanoid_clips'])
    models = [inspect_one(item, root, required, names) for item in config['legacy_roster']]
    production = json.loads((root / 'data/foundation/production-assets-v2.json').read_text(encoding='utf-8'))
    if production['assets']:
        raise AuditError('asset audit handles only empty/unapproved production pipeline; separately verify new asset releases')
    total = sum(int(m.get('glb_bytes') or 0) + int(m.get('atlas_bytes') or 0) for m in models)
    return {
        'schema_version': '2.0.2', 'phase': 'M2_NOT_FROZEN',
        'source': 'actual files in character/studio/output; see SHA256 per asset',
        'units_warning': 'GLB POSITION bounds are authoring-unit raw mesh bounds, NOT metres or final posed height.',
        'summary': {'legacy_glb': sum(bool(m['glb_bytes']) for m in models),
                    'legacy_webp_atlases': sum(bool(m['atlas_bytes']) for m in models),
                    'legacy_turntables': sum((root / m['turntable_path']).is_file() for m in models),
                    'legacy_bytes_glb_and_atlas': total,
                    'legacy_models_with_all_six_clips': sum(not m['missing_required_clips'] for m in models),
                    'per_character_editable_blends_verified': 0,
                    'metric_scale_mappings_verified': 0,
                    'approved_production_assets': len(production['assets']),
                    'planned_production_slots': len(config['production_slots']),
                    'structural_errors': sum(len(m['errors']) for m in models)},
        'required_clips': sorted(required),
        'models': models,
        'production_slots': config['production_slots'],
        'stage_reasons': [
            'M2 camera/elevation and human-scale candidate await visual acceptance.',
            'No verified mapping from old GLB authoring units to metres.',
            'All eight old rigs lack required turn/interact/hurt clips.',
            'No per-character editable .blend source verified for the eight studio GLBs.',
            'No production character, NPC, building, terrain or prop approved.'
        ]
    }


def markdown_report(report: dict) -> str:
    s = report['summary']
    lines = [
        '# Nenith Odyssey / V2.0 M2 resource audit', '',
        '> Automatically generated. This is an inventory, **not** an art-quality sign-off.', '',
        '## Resource status', '',
        '| Check | Actual state |', '|---|---|',
        f"| Existing GLB / WebP / turntable previews | {s['legacy_glb']} / {s['legacy_webp_atlases']} / {s['legacy_turntables']} |",
        f"| Models with all 6 target clips | {s['legacy_models_with_all_six_clips']} / {s['legacy_glb']} |",
        f"| Per-character editable .blend sources verified | {s['per_character_editable_blends_verified']} / {s['legacy_glb']} |",
        f"| Verified old-model-unit to metre mapping | {s['metric_scale_mappings_verified']} / {s['legacy_glb']} |",
        f"| Approved M3 assets | {s['approved_production_assets']} |",
        f"| Planned M3 categories | {s['planned_production_slots']} |",
        f"| Structural file errors | {s['structural_errors']} |", '',
        '## GLB structural diagnostics', '',
        'Raw POSITION-Z data below is measured in **unverified model authoring units**. It is not a Blender height or a world-space human height.', '',
        '| Model | Bones | Available | Missing | Raw Z extent (art units) | Status |',
        '|---|---:|---|---|---:|---|'
    ]
    for m in report['models']:
        b = m['raw_mesh_bounds']
        height = f"{b['z_span_authoring_units']:.3f}" if b else 'unknown'
        lines.append(f"| {m['id']} | {m['bone_count']} | {', '.join(m['observed_clips'])} | {', '.join(m['missing_required_clips'])} | {height} | PROTOTYPE_ONLY |")
    lines += ['', '## Planned production slots (not released)', '', '| ID | Category | State | Mandatory evidence |', '|---|---|---|---|']
    for a in report['production_slots']:
        lines.append(f"| {a['id']} | {a['category']} | {a['status']} | {', '.join(a['requirements'])} |")
    lines += ['', '## Blockers before beginning production', '']
    lines += [f'{i}. {reason}' for i, reason in enumerate(report['stage_reasons'], 1)]
    lines += ['', '## Repeatable commands', '', '```bash',
              'python3 tools/audit_asset_pipeline.py --check',
              'python3 tools/validate_foundation.py --gate M2  # expected BLOCKED until art approval',
              'python3 tools/validate_foundation.py --gate M3  # expected BLOCKED until production QA',
              '```', '', 'Do not multiply model vertices by a guessed scale, rename proxy files to production, or count structural GLB inspection as manual visual approval.', '']
    return '\n'.join(lines)


def html_dashboard(report: dict) -> str:
    s = report['summary']
    rows = []
    for model in report['models']:
        u = model['raw_mesh_bounds']
        rows.append('<tr>' + ''.join(f'<td>{html.escape(str(x))}</td>' for x in [
            model['id'].replace('LEGACY_', ''),
            f"{model['bone_count']} joints",
            ' / '.join(model['observed_clips']),
            ', '.join(model['missing_required_clips']),
            f"{u['z_span_authoring_units']:.3f} art units" if u else 'unknown',
            'PROTOTYPE_ONLY']) + '</tr>')
    slots = ''.join(f'<li><strong>{html.escape(a["id"])}</strong><span>{html.escape(a["category"])} / NOT STARTED</span></li>' for a in report['production_slots'])
    return '''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nenith Odyssey | 资产准入</title>
<style>:root{font-family:system-ui,-apple-system,"Noto Sans SC",sans-serif;background:#faf5e9;color:#284a4b}*{box-sizing:border-box}body{margin:0}.wrap{max-width:1180px;margin:auto;padding:28px 24px 52px}.over{font-size:12px;letter-spacing:.16em;color:#b86c55;font-weight:800}.bar{display:flex;justify-content:space-between;border-bottom:1px solid #bbc8be;padding-bottom:14px;gap:12px}.status{color:#b65e4e;font-size:12px;white-space:nowrap}h1{font-size:clamp(30px,5vw,54px);font-weight:650;margin:36px 0 8px;letter-spacing:-.05em}p{line-height:1.75;color:#617a76;max-width:850px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:30px 0}.metric{border:1px solid #d2d8ca;background:#fffdf5;padding:18px;border-radius:8px}.metric b{font-size:36px;color:#2b6665;font-variant-numeric:tabular-nums}.metric span{display:block;color:#6d8380;font-size:12px;margin-top:5px}h2{font-size:21px;margin:33px 0 13px}.swipe{display:none}.panel{border:1px solid #cdd6cb;background:#fffdf6;padding:8px 18px;border-radius:8px;overflow:auto}table{border-collapse:collapse;width:100%;font-size:13px;min-width:650px}td,th{text-align:left;padding:13px 8px;border-bottom:1px solid #e3e9dc}th{color:#627d77;font-size:11px;letter-spacing:.06em}tr:last-child td{border:0}td:last-child{color:#b0654d;font-weight:750}.hint{border-left:3px solid #d08e6d;padding:12px 17px;background:#f3e9d8;color:#7c6559;margin:24px 0}ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(2,1fr);gap:8px}li{border:1px solid #e0e4d6;background:#fffdf5;padding:13px 14px;border-radius:6px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12px}li span{color:#b3664d}footer{margin-top:38px;color:#86988d;font-size:12px;border-top:1px solid #d0d8cf;padding-top:15px}@media(max-width:700px){.wrap{padding:18px 12px}.stats{grid-template-columns:repeat(2,1fr)}.swipe{display:block;position:sticky;left:0;color:#b66a55;font-size:11px;padding:7px 3px}ul{grid-template-columns:1fr}}</style></head>
<body><main class="wrap"><div class="bar"><div class="over">NENITH ODYSSEY / PRODUCTION READINESS</div><div class="status">M2 · NOT FROZEN</div></div><h1>资源先验收，再进入世界。</h1><p>基于真实 GLB、WebP 文件生成的资产清单。旧模型坐标尚未换算为米制，也未通过角色外观审查。本页面是可离线查看的资源审计，不代表官方原作设定或美术通过。</p>
<section class="stats"><div class="metric"><b>''' + str(s['legacy_glb']) + '''</b><span>现有骨骼模型 GLB</span></div><div class="metric"><b>''' + str(s['legacy_webp_atlases']) + '''</b><span>八方向动作图集</span></div><div class="metric"><b>''' + str(s['legacy_models_with_all_six_clips']) + ''' / 8</b><span>6 种基本动作齐全</span></div><div class="metric"><b>''' + str(s['approved_production_assets']) + '''</b><span>正式验收资产</span></div></section>
<h2>旧角色结构实测</h2><div class="panel"><div class="swipe">↔ 左右滑动表格，查看单位和状态</div><table><thead><tr><th>对象</th><th>骨骼</th><th>已有动画</th><th>待补动画</th><th>原始网格 Z 跨度</th><th>状态</th></tr></thead><tbody>''' + ''.join(rows) + '''</tbody></table></div>
<div class="hint">⚠ 原始模型单位不是米。不能因为模型能打开或拥有 17 根骨骼就自动通过 M2/M3。所有正式资产还需要可编辑源文件、比例映射、动作测试与人工视觉签核。</div>
<h2>第一批正式资产需求</h2><ul>''' + slots + '''</ul><footer>Generated deterministically from the project resource manifest and local asset bytes. No network, credentials or external CDN required.</footer></main></body></html>'''


def run(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_mutually_exclusive_group(required=True)
    commands.add_argument('--write', action='store_true', help='regenerate committed audit artifacts')
    commands.add_argument('--check', action='store_true', help='check tracked audit artifacts match real assets')
    args = parser.parse_args(argv)
    try:
        report = make_report()
    except (AuditError, KeyError, ValueError, FileNotFoundError) as error:
        print('FAIL asset audit:', error, file=sys.stderr)
        return 1
    if report['summary']['structural_errors']:
        for m in report['models']:
            for problem in m['errors']:
                print('FAIL:', problem, file=sys.stderr)
        return 1
    artifacts = {JSON_OUT: json.dumps(report, ensure_ascii=False, indent=2) + '\n',
                 MD_OUT: markdown_report(report), HTML_OUT: html_dashboard(report)}
    for path, content in artifacts.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf-8')
        elif not path.is_file() or path.read_text(encoding='utf-8') != content:
            print('FAIL: stale or missing asset audit artifact:', path.relative_to(ROOT), file=sys.stderr)
            return 1
    print(f"PASS M2 asset inventory: {report['summary']['legacy_glb']} GLB, "
          f"{report['summary']['legacy_webp_atlases']} atlas, "
          f"{report['summary']['approved_production_assets']} production approved (gates closed)")
    return 0


if __name__ == '__main__':
    raise SystemExit(run())
