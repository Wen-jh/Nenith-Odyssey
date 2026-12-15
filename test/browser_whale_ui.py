#!/usr/bin/env python3
"""Whale Island HUD visual/layout/interaction regression test.

Core quest tests live in browser_whale.py. This test prevents the Whale Island
HUD from silently diverging into a different component vocabulary, or shrinking
the portrait scene into large blank gutters.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
html=(root/'gmzh-tide-isle.html').read_text(encoding='utf-8')
output=root/'captures'/'whale-1.25.1'
output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
      args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height in [(1280,720),(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
          has_touch=width<900,is_mobile=width<900)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='load',timeout=60000)
        page.wait_for_function('whaleActive && targets.length>0',timeout=30000)
        page.wait_for_timeout(250)
        actions={x['id']:x for x in page.evaluate('targets.map(({id,x,y,w,h,name})=>({id,x,y,w,h,name}))')}
        required={'whaleProfile','whaleQuestTrack','whaleMapHud','whaleJournal',
                  'whaleHelp','whaleAtlas','whaleTrack','whaleInteract'}
        assert required <= actions.keys(),(width,height,required-actions.keys())
        assert all(0<=t['x'] and 0<=t['y'] and t['x']+t['w']<=width+2 and
                   t['y']+t['h']<=height+2 for t in actions.values()), (width,height,actions)
        scale=page.evaluate('whaleCamera.scale')
        if width==390:assert scale>=1.10, f'Portrait world too small: {scale}'
        if width==844:assert scale>=0.88, f'Landscape world too small: {scale}'
        page.screenshot(path=str(output/f'whale-ui-{width}x{height}.png'))
        page.get_by_role('button',name='鲸鱼岛地图 M').click()
        assert page.evaluate('A.menu')=='whaleMap'
        page.keyboard.press('Escape')
        page.get_by_role('button',name='出发手记 I',exact=True).click()
        assert page.evaluate('A.menu')=='whaleJournal'
        page.keyboard.press('Escape')
        page.get_by_role('button',name='原作航图 Y').click()
        assert page.evaluate('A.menu')=='canonWorld'
        page.keyboard.press('Escape')
        assert not errors,(width,height,errors)
        print(f'PASS UI {width}x{height}: HUD, minimap, atlas, journal, buttons, camera zoom ({scale:.2f}), 0 JS errors')
        page.close()
    browser.close()
