"""Build the small standalone game. Legacy Blender sheets are opt-in developer assets."""
from base64 import b64encode
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
files = 'harbor-map island navigation terrain artwork actors hunters rig-sprites field-characters gon nen harbor-case deer-freight deer-case pair-exam exam north-road fog-rescue license-case trials world-systems canon-world whale-island whale-interior game effects spirits render party-ui bestiary ui'.split()

def bundle(names=files):
    return '\n'.join((src / (name+'.js')).read_text(encoding='utf8') for name in names)

def atlas_json(directory):
    atlas = root / 'character' / directory
    data = json.loads((atlas/'frames.json').read_text(encoding='utf8'))
    data['images'] = ['data:image/webp;base64,' + b64encode((atlas/f'{index:02}.webp').read_bytes()).decode('ascii')
                      for index in range(len(data['frames']))]
    return json.dumps(data, separators=(',',':'))

def build(legacy_atlas=False, no_rig=False):
    # The old baked, 24-angle camera atlases made the HTML >30 MB and could
    # stall mobile browsers during decode. Release builds have no atlas payload.
    script = bundle()
    # Base64 frames are embedded only once per character and decoded lazily.
    assets = {}
    if not no_rig:
        for name in ['gon','killua','kurapika','leorio','resident','courier','walker','stretcher']:
            path = root / 'character' / 'studio' / 'output' / (name + '.webp')
            if not path.is_file():
                raise SystemExit('Missing ' + str(path) + '; run python character/studio/build_studio.py')
            assets[name] = 'data:image/webp;base64,' + b64encode(path.read_bytes()).decode('ascii')
    script = script.replace('/*RIG_ATLASES*/null', json.dumps(assets, separators=(',', ':')))
    world = json.loads((root/'data/world-v1.23.json').read_text(encoding='utf8'))
    script = script.replace('/*WORLD_DATA*/null', json.dumps(world, ensure_ascii=False, separators=(',', ':')))
    canon = json.loads((root/'data/canon-world-v1.24.json').read_text(encoding='utf8'))
    script = script.replace('/*CANON_DATA*/null', json.dumps(canon, ensure_ascii=False, separators=(',', ':')))
    whale = json.loads((root/'data/whale-island-v1.25.json').read_text(encoding='utf8'))
    script = script.replace('/*WHALE_DATA*/null', json.dumps(whale, ensure_ascii=False, separators=(',', ':')))
    if legacy_atlas:
        for marker, directory in [('GON_ATLAS','atlas'),('GON_JABS','atlas-jabs'),('GON_DODGE','atlas-dodge')]:
            script = script.replace('/*'+marker+'*/null', atlas_json(directory))
    html = ((src/'shell.html').read_text(encoding='utf8')
            .replace('/*STYLE*/',(src/'style.css').read_text(encoding='utf8'))
            .replace('/*GAME*/',script))
    out = root / ('gmzh-tide-isle-legacy.html' if legacy_atlas else 'gmzh-tide-isle.html')
    out.write_text(html,encoding='utf8')
    return out

if __name__=='__main__':
    unknown=set(sys.argv[1:])-{'--legacy-atlas', '--no-rig'}
    if unknown:
        raise SystemExit('Usage: python3 build.py [--legacy-atlas] [--no-rig]')
    print(build('--legacy-atlas' in sys.argv, '--no-rig' in sys.argv))
