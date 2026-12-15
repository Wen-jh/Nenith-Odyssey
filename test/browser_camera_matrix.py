#!/usr/bin/env python3
"""Actual desktop/mobile Chromium interaction and screenshot regression for M2 view matrix."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'tools/camera-matrix.html').read_text(encoding='utf-8')
OUT = ROOT / 'captures' / 'camera-matrix-v2'
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
        args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height,kind in [(1280,720,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                              is_mobile=width<900,has_touch=width<900)
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.set_content(HTML,wait_until='load')
        assert page.locator('.angle').count()==4
        assert page.locator('.state').inner_text().find('NOT FROZEN')!=-1
        assert page.locator('.angle[data-angle="45"] .stat').count()==3
        for target in ('1280x720','390x844','844x390'):
            page.select_option('#viewport',target)
            assert page.locator('.angle').count()==4
            assert page.locator('#measure-title').inner_text().startswith(target.replace('x',' × '))
            if target=='390x844':
                assert 'READABILITY ALERT' in page.locator('.angle[data-angle="45"] .warn').inner_text()
            page.select_option('#mode','hero_follow')
            assert 'Visible anchors:' in page.locator('.angle[data-angle="45"] .warn').inner_text()
            assert page.evaluate('document.body.dataset.mode')=='hero_follow'
            assert 'READABILITY ALERT' in page.locator('.angle[data-angle="60"] .warn').inner_text()
            page.select_option('#mode','full_lot_fit')
        page.select_option('#viewport',f'{width}x{height}')
        page.select_option('#mode','hero_follow' if kind=='portrait' else 'full_lot_fit')
        assert not errors, (kind,errors)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'),kind
        page.screenshot(path=str(OUT/(kind+'.png')),full_page=True)
        print('PASS M2 camera matrix',kind,width,height,'4 candidates x 3 target screens / 2 modes / zero JS errors')
        page.close()
    browser.close()
