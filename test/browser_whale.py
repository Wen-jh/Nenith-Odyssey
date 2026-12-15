#!/usr/bin/env python3
"""Browser end-to-end test for the Whale Island vertical slice and legacy mode isolation.
Render via set_content because this sandbox blocks Chromium navigation to localhost/file URLs.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
html=(root/'gmzh-tide-isle.html').read_text(encoding='utf8')
out=root/'captures'/'whale-1.25';out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
      args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1280,720),(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,
                              has_touch=w<900,is_mobile=w<900)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.set_content(html,wait_until='load',timeout=60000)
        page.wait_for_function('typeof whaleActive!=="undefined" && whaleActive && document.querySelectorAll("button").length>0',timeout=45000)
        page.wait_for_timeout(200)
        assert page.evaluate('whale.stage')==0
        assert page.evaluate('whaleActive') is True
        assert page.evaluate('whaleWalkable(672,306)') is False
        assert page.evaluate('whaleWalkable(928,621)') is True
        # Every overlay action must stay on screen; no unreachable mobile buttons.
        positions=page.evaluate('targets.map(t=>({name:t.name,x:t.x,y:t.y,w:t.w,h:t.h}))')
        assert positions and all(-.5<=b['x'] and -.5<=b['y'] and b['x']+b['w']<=page.evaluate('VW')+1 and b['y']+b['h']<=page.evaluate('VH')+1 for b in positions),positions
        page.screenshot(path=str(out/f'home-{w}x{h}.png'))
        # Interact with the actual accessible overlay button.
        page.get_by_role('button',name='互动 E · 米特').click()
        page.wait_for_function('whale.stage===1 && A.menu==="whaleTalk"')
        page.keyboard.press('Escape')
        assert page.evaluate('A.menu')==''
        # Route to the pond uses the same 8-neighbor A* grid as pointer travel.
        page.keyboard.press('t')
        assert page.evaluate('whalePath.length')>3
        page.evaluate('''() => { for(let i=0;i<700 && whalePath.length;i++)whaleTick(1/60); }''')
        assert page.evaluate('whaleNear(whaleObjects.master_pond)'),page.evaluate('({x:whale.x,y:whale.y,route:whalePath.length})')
        page.keyboard.press('f')
        assert page.evaluate('whaleFishing!==null')
        # Clicking before the bite must not award the catch.
        page.keyboard.press('f'); assert page.evaluate('whale.fishCaught') is False
        page.keyboard.press('f')
        page.evaluate('''() => { while(whaleFishing&&whaleFishing.time<whaleFishing.biteAt+.2)whaleTick(.05); }''')
        page.evaluate('paint()')
        page.screenshot(path=str(out/f'fishing-{w}x{h}.png'))
        page.keyboard.press('f')
        page.wait_for_function('whale.stage===2 && A.menu==="whaleTalk"')
        page.keyboard.press('Escape')
        page.evaluate('whaleTravel(whaleObjects.mito.x,whaleObjects.mito.y)')
        page.evaluate('''() => { for(let i=0;i<850 && whalePath.length;i++)whaleTick(1/60); }''')
        assert page.evaluate('whaleNear(whaleObjects.mito)')
        page.keyboard.press('e')
        page.wait_for_function('whale.stage===3')
        page.keyboard.press('Escape')
        # Stage 3 boarding, with explicit confirmation and no fake exam map.
        page.evaluate('whaleTravel(whaleObjects.ship.x,whaleObjects.ship.y)')
        page.evaluate('''() => { for(let i=0;i<1200 && whalePath.length;i++)whaleTick(1/60); }''')
        assert page.evaluate('whaleNear(whaleObjects.ship)'),page.evaluate('({x:whale.x,y:whale.y,route:whalePath.length})')
        page.evaluate('whaleInteract("ship")')
        page.wait_for_function('A.menu==="whaleDepart"')
        page.get_by_role('button',name='确认启航 B / Enter').click()
        page.wait_for_function('whale.stage===4 && whale.embarked && A.menu==="whaleComplete"')
        page.screenshot(path=str(out/f'completion-{w}x{h}.png'))
        page.keyboard.press('Escape')
        # Confirm world atlas exposes the playable scene, while other 10 locations remain locked.
        page.keyboard.press('y');page.wait_for_function('A.menu==="canonWorld"')
        assert page.evaluate('canonSceneReady(canonPlaceById.whale_island)') is True
        assert page.evaluate('canonSceneReady(canonPlaceById.heavens_arena)') is False
        page.get_by_role('button',name='▶ 进入鲸鱼岛可玩序章').click()
        assert page.evaluate('whaleActive && A.menu==="" && whale.stage===4')
        # Switching sandbox must not remove Whale Island progress or change old save.
        old=page.evaluate('JSON.parse(JSON.stringify(P))')
        page.keyboard.press('h');page.wait_for_function('A.menu==="whalePause"')
        page.get_by_role('button',name='进入旧岛沙盒').click()
        assert page.evaluate('!whaleActive && A.menu===""')
        assert page.evaluate('whale.stage')==4
        after=page.evaluate('JSON.parse(JSON.stringify(P))')
        # Once the legacy island is resumed, the normal world tick legitimately
        # advances its clock and discovers the region where the saved player stands.
        # Those changes are not migration damage: the rest of the save must be identical.
        region=page.evaluate('worldRegionAt(P.x,P.y).id')
        assert set(after['world']['visited'])-set(old['world']['visited']) <= {region}
        after['world']['visited']=old['world']['visited']
        after['world']['elapsed']=old['world']['elapsed']
        assert after==old, 'switching modes changed a legacy quest or player field'
        page.evaluate('paint()')
        page.screenshot(path=str(out/f'legacy-{w}x{h}.png'))
        assert not errors, (w,h,errors)
        print('PASS BROWSER',w,h,'complete story, click, A*, fishing, atlas, legacy isolation; 0 JS errors')
        page.close()
    browser.close()
