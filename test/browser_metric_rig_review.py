#!/usr/bin/env python3
"""Offline, data-backed metric review UI / real skinned atlas smoke tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'tools/metric-rig-review.html').read_text(encoding='utf-8')
OUT = ROOT / 'captures/metric-rig-v2'
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path='/usr/bin/chromium', headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for width, height, name in ((1280,720,'desktop'),(390,844,'portrait'),(844,390,'landscape')):
        page = browser.new_page(viewport={'width':width,'height':height},
                                is_mobile=width < 900,has_touch=width < 900,
                                device_scale_factor=1)
        errors = []
        page.on('pageerror',lambda exception:errors.append(str(exception)))
        page.set_content(HTML, wait_until='load')
        page.wait_for_function('window.__metricReview?.get()?.width > 2000', timeout=15000)
        assert page.locator('#actor option').count() == 8
        assert page.locator('#clip option').count() == 6
        assert 'NOT PRODUCTION' in page.locator('.status').inner_text()
        assert page.locator('#target').inner_text().endswith('(provisional)')
        # The canvas contains rasterized REAL mesh tiles, not a skeleton sketch.
        before = page.locator('#preview').evaluate('e=>e.toDataURL()')
        assert len(before) > 3000
        assert page.locator('#factor').inner_text().startswith('0.')
        page.select_option('#actor', '1')
        page.select_option('#clip', 'turn')
        assert page.locator('#warnings').inner_text() == 'FOOT_CONTACT_SLIDE'
        assert page.locator('#slide').inner_text().endswith('m')
        changed = page.locator('#preview').evaluate('e=>e.toDataURL()')
        assert changed != before, 'Review controls did not switch the actual mesh image'
        page.select_option('#clip', 'interact')
        assert page.locator('#warnings').inner_text().startswith('none')
        page.select_option('#actor', '4')
        page.select_option('#clip', 'run')
        assert '1.72 m' in page.locator('#target').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'),name
        assert not errors,(name, errors)
        page.screenshot(path=str(OUT / f'{name}.png'),full_page=True)
        print('PASS actual skinned metric review:', name, f'{width}x{height}',
              '8 actors/6 clips/real mesh/ground flags/no JS errors')
        page.close()
    browser.close()
