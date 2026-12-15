#!/usr/bin/env python3
"""Actual Chromium interaction QA for M2 pre4 projected-occlusion reviewer."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'tools/hud-occlusion.html').read_text(encoding='utf-8')
OUTPUT = ROOT / 'captures' / 'hud-occlusion-v2'
OUTPUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
        args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height,kind in [(1280,720,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                              is_mobile=width<900,has_touch=width<900)
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.set_content(HTML,wait_until='load')
        assert page.locator('.card').count()==4
        assert 'NOT FROZEN' in page.locator('.state').inner_text()
        assert page.locator('#cards .card[data-angle="45"] .stat').count()==4
        assert page.locator('#viewport').input_value()=='1280x720'
        before=page.locator('.card[data-angle="45"] canvas').evaluate('e=>e.toDataURL()')
        page.locator('#show-hud').uncheck()
        assert not page.locator('#show-hud').is_checked()
        after=page.locator('.card[data-angle="45"] canvas').evaluate('e=>e.toDataURL()')
        assert before!=after,kind
        page.locator('#show-hud').check()
        assert page.locator('.card[data-angle="45"] canvas').evaluate('e=>e.toDataURL()')==before
        for screen in ('1280x720','390x844','844x390'):
            page.select_option('#viewport',screen)
            assert page.locator('.card').count()==4
            assert page.locator('#summary-title').inner_text().startswith(screen.replace('x',' × '))
            page.select_option('#mode','full_lot_fit')
            if screen=='390x844':
                assert 'Too small' in page.locator('.card[data-angle="45"] .warning').inner_text()
            page.select_option('#mode','hero_follow')
            page.select_option('#scenario','interaction')
            assert page.evaluate('document.body.dataset.scenario')=='interaction'
            assert page.locator('.card').count()==4
            page.select_option('#scenario','exploration')
        page.select_option('#viewport',f'{width}x{height}')
        page.select_option('#mode','hero_follow' if kind!='desktop' else 'full_lot_fit')
        assert not errors,(kind,errors)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),kind
        page.screenshot(path=str(OUTPUT/(kind+'.png')),full_page=True)
        print('PASS HUD safe-zone',kind,width,height,'4 angles x 3 target viewports x 2 modes x 2 HUD states, 0 JS errors')
        page.close()
    browser.close()
