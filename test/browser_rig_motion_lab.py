#!/usr/bin/env python3
"""Chromium UI and skeletal pose QA for actual encoded GLB trial tracks."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'tools/rig-motion-lab.html').read_text(encoding='utf-8')
OUT = ROOT / 'captures/rig-motion-v2'
OUT.mkdir(parents=True,exist_ok=True)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
             args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h,label in [(1280,720,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,
                              has_touch=w<900,is_mobile=w<900)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content(HTML,wait_until='load')
        assert page.locator('#actor option').count()==8
        assert page.locator('#clip option').count()==6
        assert page.locator('canvas').count()==1
        assert 'NOT APPROVED' in page.locator('#status').inner_text()
        assert 'NOT SKINNED' in page.locator('.view-badge').inner_text()
        start=page.evaluate("window.__rigLab.poseAt(0,'turn',0)")
        peak=page.evaluate("window.__rigLab.poseAt(0,'turn',0.39)")
        assert start != peak,'No visible motion on actual bone transforms'
        # A second clip must produce distinct joint rotations, not a label alias.
        action=page.evaluate("window.__rigLab.poseAt(0,'interact',0.6)")
        assert action!=peak
        page.select_option('#actor','4')
        page.select_option('#clip','hurt')
        assert 'RESIDENT' in page.locator('#actor').input_value().upper() or page.locator('#actor').input_value()=='4'
        page.locator('#time').fill('475')
        assert not page.evaluate('window.__rigLab.getState().playing')
        assert page.evaluate('window.__rigLab.getState().time')>.1
        page.locator('#restart').click()
        assert page.evaluate('window.__rigLab.getState().playing')
        page.locator('#play').click()
        assert not page.evaluate('window.__rigLab.getState().playing')
        page.select_option('#actor','0')
        page.select_option('#clip','interact')
        page.locator('#time').fill('490')
        page.wait_for_timeout(100)
        image=page.locator('#stage').evaluate('e=>e.toDataURL()')
        assert len(image)>3000
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'),f'overflow {label}'
        assert not errors,(label,errors)
        page.screenshot(path=str(OUT/(label+'.png')),full_page=True)
        print('PASS M2 rig trial review:',label,w,h,'8 rigs / 6 clips, real motion/controls, no JS errors')
        page.close()
    browser.close()
