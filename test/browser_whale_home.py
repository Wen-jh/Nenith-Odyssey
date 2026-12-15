#!/usr/bin/env python3
"""Real Chromium regression for the new Mito-home interior and responsive exploration UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
html=(root/'gmzh-tide-isle.html').read_text(encoding='utf-8')
output=root/'captures'/'whale-1.26'
output.mkdir(parents=True,exist_ok=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
        args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height in [(1280,720),(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
            has_touch=width<900,is_mobile=width<900)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.set_content(html,wait_until='load',timeout=60000)
        page.wait_for_function('whaleActive && typeof whaleRoomEnter==="function" && targets.length>0',timeout=45000)
        assert page.evaluate('whale.stage')==0
        # Using real world navigation (not teleportation) ensures the entry remains accessible.
        assert page.evaluate('whaleTravel(whaleObjects.home_door.x,whaleObjects.home_door.y)')
        page.evaluate('''() => { for(let i=0;i<450&&whalePath.length;i++)whaleTick(1/60); }''')
        assert page.evaluate('whaleNear(whaleObjects.home_door)')
        page.keyboard.press('e')
        page.wait_for_function('whaleInHome() && A.menu===""')
        page.wait_for_timeout(350)
        assert page.evaluate('whaleRoomWalkable(600,455)') is False
        assert page.evaluate('whaleRoomWalkable(500,546)') is True
        # Source-driven hotspots and screen-safe controls are checked after the HUD renders.
        targets=page.evaluate('targets.map(({name,x,y,w,h,id})=>({name,x,y,w,h,id}))')
        mandatory={'whaleHomeProfile','whaleHomeMap','whaleHomeJournal','whaleHomeJournalButton',
                   'whaleHomePause','whaleHomeAtlas','whaleHomeTrack','whaleHomeInteract'}
        assert mandatory <= {t['id'] for t in targets},(width,height,targets)
        assert all(-.5<=t['x'] and -.5<=t['y'] and t['x']+t['w']<=page.evaluate('VW')+1 and
                   t['y']+t['h']<=page.evaluate('VH')+1 for t in targets),(width,height,targets)
        page.screenshot(path=str(output/f'mito-home-{width}x{height}.png'))
        page.get_by_role('button',name='互动 E · 旅行背包').click()
        page.wait_for_function('A.menu==="whaleTalk" && whale.homeNotes.includes("satchel")')
        page.keyboard.press('Escape')
        for item_id,note in [('tea','tea'),('family_photo','photo')]:
            assert page.evaluate('id => whaleRoomTravel(whaleRoomItems[id].x,whaleRoomItems[id].y)',item_id)
            page.evaluate('''() => {for(let i=0;i<700 && whaleRoomPath.length;i++)whaleRoomTick(1/60)}''')
            assert page.evaluate('id => whaleRoomNear(whaleRoomItems[id])',item_id),(width,height,item_id)
            assert page.evaluate('id => whaleRoomInteract(id)',item_id)
            assert page.evaluate('whale.homeNotes.length')==(['satchel','tea','photo'].index(note)+1)
            page.keyboard.press('Escape')
        assert page.evaluate('whale.homeNotes.length')==3
        assert page.evaluate('whaleRestore(JSON.stringify(whale)).interior')=='mito_home'
        page.screenshot(path=str(output/f'mito-home-prepared-{width}x{height}.png'))
        # Exit using the in-scene door with world coordinates, then continue the original quest.
        assert page.evaluate('whaleRoomTravel(whaleRoomItems.exit.x,whaleRoomItems.exit.y)')
        page.evaluate('''() => {for(let i=0;i<800 && whaleRoomPath.length;i++)whaleRoomTick(1/60)}''')
        assert page.evaluate('whaleRoomNear(whaleRoomItems.exit)')
        assert page.evaluate('whaleRoomInteract("exit")')
        assert page.evaluate('!whaleInHome() && whale.stage===0')
        # Canon-first: the optional visit must never substitute for Mito's condition.
        assert page.evaluate('whaleInteract("mito")')
        assert page.evaluate('whale.stage')==1
        assert not errors,(width,height,errors)
        print(f'PASS Whale interior {width}x{height}: entry, obstacle avoidance, 3 notes, HUD, exit, story gate, 0 JS errors')
        page.close()
    browser.close()
