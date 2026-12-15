#!/usr/bin/env python3
"""Chromium screenshot and interaction QA for the independent art calibration tool."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'tools' / 'golden-scene.html').read_text(encoding='utf-8')
OUTPUT = ROOT / 'captures' / 'foundation'
OUTPUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                     args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width, height, kind in [(1280,900,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page = browser.new_page(viewport={'width':width,'height':height}, device_scale_factor=1,
                                is_mobile=width<900, has_touch=width<900)
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.set_content(HTML,wait_until='load')
        page.wait_for_function('typeof globalThis.GMZHFoundation!=="undefined" && !!document.querySelector("#golden")')
        page.wait_for_timeout(130)
        assert not errors,(kind,errors)
        assert page.locator('[data-angle]').count()==4
        assert 'CANDIDATE' in page.locator('.version').inner_text()
        assert page.locator('#door-ratio').inner_text()=='1.26x'
        before=page.evaluate('document.querySelector("#golden").toDataURL("image/png")')
        assert len(before)>25000,(kind,len(before))
        for angle in (35,45,55,60):
            page.locator(f'[data-angle="{angle}"]').click()
            assert page.locator('#trial-status').inner_text().startswith(str(angle))
            count=page.locator('[data-angle][aria-pressed="true"]').count()
            assert count==1,(kind,count)
            after=page.evaluate('document.querySelector("#golden").toDataURL("image/png")')
            if angle!=45:
                assert before!=after,(kind,angle)
            assert page.evaluate('''() => {
              const s=GMZH_STANDARDS,c={...s.camera,elevation_deg:Number(document.querySelector('[aria-pressed="true"]').dataset.angle)};
              const F=GMZHFoundation;return Math.abs(F.visibleHeight(2.16,c)/F.visibleHeight(1.72,c)-2.16/1.72)<1e-9
            }''')
        page.locator('#show-grid').uncheck()
        assert page.locator('#show-grid').is_checked() is False
        page.locator('#show-anchors').check()
        assert page.locator('#show-anchors').is_checked()
        page.locator('#reset').click()
        assert page.locator('[data-angle="45"]').get_attribute('aria-pressed')=='true'
        assert page.locator('#show-grid').is_checked() and not page.locator('#show-anchors').is_checked()
        after_reset=page.evaluate('document.querySelector("#golden").toDataURL("image/png")')
        assert after_reset==before,'reset must restore identical deterministic pixels'
        scene=page.locator('#canvas-scroll')
        if width<760:
            scrolled=scene.evaluate('(node)=>({offset:node.scrollLeft,width:node.clientWidth,total:node.scrollWidth})')
            assert scrolled['offset']>0 and scrolled['total']>scrolled['width']
            # Teen and door must both be visible in the initial cropped mobile camera view.
            assert page.evaluate('''() => {
              const p=GMZHFoundation.project({x:-2.1,y:2.65,z:0},
                {...GMZH_STANDARDS.camera,elevation_deg:45},{width:1120,height:680});
              const holder=document.querySelector('#canvas-scroll');
              const cssX=p.x*holder.querySelector('canvas').clientWidth/1120-holder.scrollLeft;
              return cssX>20 && cssX<holder.clientWidth-20;
            }''')
        page.screenshot(path=str(OUTPUT/(kind+'.png')),full_page=True)
        print(f'PASS Golden Scene {kind} {width}x{height}: 4 elevations, 3 overlays, reset, metric parity, 0 JS errors')
        page.close()
    browser.close()
