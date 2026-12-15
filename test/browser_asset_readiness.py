#!/usr/bin/env python3
"""Local Chromium layout regression for the offline asset audit dashboard."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'tools/asset-readiness.html').read_text(encoding='utf-8')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for w,h,label in [(1280,800,'desktop'),(390,844,'mobile')]:
        page = browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
        errors=[]
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_content(html, wait_until='load')
        assert not errors,(label,errors)
        assert page.locator('tbody tr').count()==8
        assert page.locator('li').count()==5
        assert 'M2' in page.locator('.status').inner_text()
        assert page.locator('html').evaluate('(el)=>getComputedStyle(el).backgroundColor')!='rgba(0, 0, 0, 0)'
        assert page.locator('h1').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'page overflows horizontally: {label}'
        outfile = ROOT / 'docs' / f'asset-readiness-v2-{label}.png'
        page.screenshot(path=str(outfile), full_page=True)
        print(f'PASS offline asset dashboard: {label}, 8 GLBs, 5 missing production slots, no JS/viewport errors')
        page.close()
    browser.close()
