#!/usr/bin/env python3
"""Chromium desktop/mobile review: real mesh atlas and before-after contact metrics."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'tools/contact-motion-review.html').read_text(encoding='utf-8')
OUT=ROOT/'captures/contact-motion-v2'
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                                args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height,name in [(1280,720,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page=browser.new_page(viewport={'width':width,'height':height},
                              device_scale_factor=1,is_mobile=width<900,has_touch=width<900)
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.set_content(HTML,wait_until='load')
        page.wait_for_function('window.__contactReview?.get()?.imageWidth > 2000',timeout=20000)
        assert page.locator('#actor option').count()==8
        assert page.locator('#clip option').count()==3
        assert page.locator('#old-slide').inner_text().endswith(' m')
        assert page.locator('#new-slide').inner_text().endswith(' m')
        before=page.locator('#new').evaluate('e=>e.toDataURL()')
        assert len(before)>3000
        page.select_option('#actor','1')
        page.select_option('#clip','run')
        assert '1.47 m' in page.locator('#height').inner_text()
        assert float(page.locator('#reduction').inner_text().replace('%',''))>50
        changed=page.locator('#new').evaluate('e=>e.toDataURL()')
        assert changed!=before
        page.select_option('#clip','turn')
        assert page.locator('#stride').inner_text().startswith('0.000 m')
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'),name
        assert not errors,(name,errors)
        page.screenshot(path=str(OUT/(name+'.png')),full_page=True)
        page.close()
        print('PASS browser contact before/after:',name,width,height,'real meshes, 8 actors, 3 clips, no errors')
    browser.close()
