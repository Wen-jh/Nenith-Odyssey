#!/usr/bin/env python3
"""Chromium smoke: real DOM, keyboard and touch-like journal buttons; no localStorage on about:blank."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/'captures'/'world-1.23'
out.mkdir(parents=True,exist_ok=True)
html=(root/'gmzh-tide-isle.html').read_text(encoding='utf8')

with sync_playwright() as api:
    browser=api.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
         args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for width,height in ((1280,720),(390,844),(844,390)):
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=width<900,
                              is_mobile=width<900)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.set_content(html,wait_until='domcontentloaded',timeout=45000)
        page.wait_for_function('typeof A!=="undefined" && whaleActive && document.querySelectorAll("button").length>0',timeout=60000)
        # Legacy field journals belong to the original Tide Isle sandbox, not the
        # canonical Whale Island start scene. Enter it using the actual UI.
        page.keyboard.press('h')
        page.wait_for_function('A.menu==="whalePause"')
        page.get_by_role('button',name='进入旧岛沙盒').click()
        page.wait_for_function('!whaleActive && A.menu===""')
        page.wait_for_function('typeof worldCondition === "function" && document.querySelectorAll("button").length>5')
        page.wait_for_timeout(250)
        page.screenshot(path=str(out/f'world-{width}x{height}.png'))
        page.keyboard.press('u')
        page.wait_for_function('A.menu==="fieldGuide"',timeout=7000)
        page.wait_for_function('Array.from(document.querySelectorAll("button")).some(b=>b.title.includes("现场记录"))',timeout=7000)
        page.screenshot(path=str(out/f'journal-{width}x{height}.png'))
        btn=page.get_by_role('button',name='现场记录 F')
        assert btn.count()==1,(width,height,btn.count())
        if width<900:btn.tap(timeout=8000)
        else:btn.click(timeout=8000)
        page.wait_for_function('P.world.observed.includes("A01")',timeout=8000)
        page.get_by_role('button',name='提交调查报告').click(timeout=8000)
        page.wait_for_function('A.menu==="fieldReport"',timeout=8000)
        assert page.get_by_role('button',name='交港务公所').count()==1
        page.get_by_role('button',name='返回').first.click(timeout=8000)
        page.wait_for_function('A.menu==="fieldGuide"',timeout=8000)
        page.get_by_role('button',name='返回手记').click(timeout=8000)
        page.wait_for_function('A.menu==="book"',timeout=8000)
        page.get_by_role('button',name='继续探索').click(timeout=8000)
        page.wait_for_function('A.menu===""',timeout=8000)
        assert page.evaluate('P.world.report===null')
        assert not errors,(width,height,errors)
        print('PASS',width,height,'UI, recording and report panel (save migration tested in Node)')
        page.close()
    browser.close()
