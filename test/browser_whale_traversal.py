#!/usr/bin/env python3
"""Chromium e2e: actual offline playable Whale Island root-motion slice.

The page has NO network dependencies. User-facing buttons create routes and
perform the full story; a QA time fast-forward speeds travel without cheats.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'tools/whale-traversal.html').read_text(encoding='utf-8')
OUT=ROOT/'docs'
SIZES=[(1280,800,'desktop'),(390,844,'portrait'),(844,390,'landscape')]
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
         args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height,name in SIZES:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
              is_mobile=width<900,has_touch=width<900,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(HTML,wait_until='load',timeout=55000)
        page.wait_for_function('window.__whaleTraversal?.get().ready',timeout=18000)
        get=lambda:page.evaluate('window.__whaleTraversal.get()')
        sim=lambda n:page.evaluate(f'window.__whaleTraversal.simulateFrames({n})')
        assert get()['stage']==0 and get()['mapLoaded'] and get()['spriteLoaded']
        assert not get()['route']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),name
        page.screenshot(path=str(OUT/f'traversal-pre9-{name}.png'),full_page=True)
        # Walk one step with real arrow-key input, not a teleport.
        initial=get()
        page.keyboard.down('ArrowUp');page.wait_for_timeout(230);page.keyboard.up('ArrowUp')
        after=get()
        assert after['travelSceneUnits']>initial['travelSceneUnits'],(name,'keyboard did not move Gon')
        assert after['rootWorldMeters'][1]>0
        # Actual D-pad pointer hold, not merely a programmatic controller call.
        up=page.get_by_role('button',name='向上移动')
        up.scroll_into_view_if_needed()
        box=up.bounding_box()
        previous=get()['travelSceneUnits']
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down();page.wait_for_timeout(280);page.mouse.up()
        assert get()['travelSceneUnits']>previous,(name,'touch/pointer D-pad did not move')
        page.locator('#touchRun').click()
        assert page.locator('#run').is_checked(),name
        page.locator('#touchRun').click()
        assert not page.locator('#run').is_checked(),name
        page.locator('#touchInteract').click()
        assert get()['stage']==1,(name,'visible touch action did not interact with Mito')
        # Click the actual island canvas for A* routing, in local canvas pixels.
        page.locator('#reset').click();assert get()['stage']==0
        cam=page.evaluate('window.__whaleTraversal.view()')
        sx=cam['left']+412*cam['zoom'];sy=cam['top']+590*cam['zoom']
        canvas=page.locator('#scene');canvas.scroll_into_view_if_needed()
        rect=canvas.bounding_box()
        if 0<sx<rect['width'] and 0<sy<rect['height']:
            canvas.click(position={'x':sx,'y':sy})
            assert get()['route'],(name,'canvas click did not route')
            sim(140)
            assert get()['travelSceneUnits']>0
        # Reset only the independent lab; never touch old game save keys.
        page.locator('#reset').click();assert get()['stage']==0
        # All progression is triggered by the same visible buttons as a player.
        page.locator('#navigate').click();assert get()['route']
        sim(300);assert page.evaluate('window.__whaleTraversal.near("mito")'),(name,get())
        page.locator('#interact').click();assert get()['stage']==1
        page.locator('#navigate').click();assert get()['route']
        sim(650);assert page.evaluate('window.__whaleTraversal.near("master_pond")'),(name,get())
        page.locator('#interact').click();assert get()['fishTime'] is not None
        # The fishing timing window is an actual action gate.
        page.locator('#interact').click();assert get()['stage']==1 and get()['fishTime'] is None
        page.locator('#interact').click();sim(95)
        assert '水花' in page.locator('#message').inner_text()
        page.locator('#interact').click();assert get()['stage']==2 and get()['fishCaught']
        page.locator('#navigate').click();sim(700)
        assert page.evaluate('window.__whaleTraversal.near("mito")'),(name,get())
        page.locator('#interact').click();assert get()['stage']==3 and get()['permission']
        page.locator('#navigate').click();sim(850)
        assert page.evaluate('window.__whaleTraversal.near("dock_worker")'),(name,get())
        page.locator('#interact').click();assert get()['objective']['target']=='ship'
        page.locator('#navigate').click();sim(360)
        assert page.evaluate('window.__whaleTraversal.near("ship")'),(name,get())
        page.locator('#interact').click();assert get()['stage']==4 and get()['embarked']
        assert get()['travelSceneUnits']>1000
        assert page.locator('#navigate').is_disabled()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),name
        assert not errors,errors
        page.screenshot(path=str(OUT/f'traversal-pre9-finish-{name}.png'),full_page=True)
        # Cannot advance a completed save in the prototype through old menus.
        page.locator('#reset').click()
        assert get()['stage']==0 and get()['travelSceneUnits']==0
        page.close()
        print('PASS playable traversal',name,width,height,
              'key motion, A* navigation, fishing timing, Mito, worker, ship, reset; 0 JS errors')
    browser.close()
