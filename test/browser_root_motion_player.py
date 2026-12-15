#!/usr/bin/env python3
"""Live Chromium QA for isolated GLB-derived looping root-motion player."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'tools/root-motion-player.html').read_text(encoding='utf-8')
OUT=ROOT/'captures/root-motion-v2'
OUT.mkdir(parents=True,exist_ok=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                               args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for width,height,name in [(1280,800,'desktop'),(390,844,'portrait'),(844,390,'landscape')]:
        page=browser.new_page(viewport={'width':width,'height':height},
                              device_scale_factor=1,is_mobile=width<900,has_touch=width<900,
                              reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.set_content(HTML,wait_until='load')
        page.wait_for_function('window.__rootMotionDemo?.get()?.imageWidth >= 1400',timeout=20000)
        page.evaluate('window.__rootMotionDemo.pause()')
        first=page.evaluate('window.__rootMotionDemo.get()')
        assert first['actor']=='gon' and first['clip']=='walk_contact'
        assert first['completedCycles']==0
        before=page.locator('#world').evaluate('el=>el.toDataURL()')
        assert len(before)>10000
        s=page.evaluate('window.__rootMotionDemo.seekCycles(7.25)')
        assert s['completedCycles']==7
        assert abs(s['worldMeters'][1] - 7.25*s['perCycleMeters'][1])<.002
        assert float(page.locator('#worldPosition').inner_text().split()[0])>0
        page.locator('#clip').select_option('run_contact')
        c=page.evaluate('window.__rootMotionDemo.get()')
        assert c['completedCycles']==0 and c['clip']=='run_contact'
        assert abs(c['worldMeters'][1]-s['worldMeters'][1])<1e-6,'Clip transition teleported the entity'
        page.locator('#actor').select_option('killua')
        assert page.evaluate('window.__rootMotionDemo.get().actor')=='killua'
        page.locator('#clip').select_option('turn_contact')
        old=page.evaluate('window.__rootMotionDemo.get().worldMeters[1]')
        page.evaluate('window.__rootMotionDemo.seekCycles(8.3)')
        assert abs(page.evaluate('window.__rootMotionDemo.get().worldMeters[1]')-old)<1e-5
        page.locator('#restart').click()
        reset=page.evaluate('window.__rootMotionDemo.get()')
        assert reset['worldMeters'][1]==0 and reset['completedCycles']==0
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'),name
        assert not errors,errors
        page.screenshot(path=str(OUT/(name+'.png')),full_page=True)
        assert page.locator('#world').evaluate('el=>el.toDataURL()') != before
        page.close()
        print('PASS browser root-motion:',name,width,height,'8 GLB tracks, live sprites, seek, switch, no teleport')
    browser.close()
