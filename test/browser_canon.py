#!/usr/bin/env python3
"""Real Chromium smoke for the offline canonical atlas, desktop and touch viewports."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
out=root/'captures'/'canon-1.24'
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
        page.wait_for_function('typeof CANON_DATA !== "undefined" && typeof A !== "undefined"',timeout=60000)
        before=page.evaluate('JSON.stringify(P)')
        page.keyboard.press('y')
        page.wait_for_function('A.menu==="canonWorld"',timeout=7000)
        page.wait_for_function('document.querySelectorAll("button").length > 3',timeout=7000)
        page.screenshot(path=str(out/f'chapters-{width}x{height}.png'))
        next_button=page.get_by_role('button',name='▶' if width<420 else '下一篇 ▶',exact=True)
        assert next_button.count()==1
        next_button.click(timeout=8000)
        page.wait_for_function('A.canonPage===1',timeout=8000)
        page.get_by_role('button',name='查看地点档案').click(timeout=8000)
        page.wait_for_function('A.menu==="canonPlace"',timeout=8000)
        page.screenshot(path=str(out/f'places-{width}x{height}.png'))
        assert page.evaluate('canonChapterAt(A.canonPage).id')=='hunter_exam'
        assert not page.evaluate('canonSceneReady(canonChapterPlaces(A.canonPage)[0])')
        page.get_by_role('button',name='返回篇章').click(timeout=8000)
        page.get_by_role('button',name='返回鲸鱼岛').click(timeout=8000)
        assert page.evaluate('whaleActive') is True
        page.wait_for_function('A.menu===""',timeout=8000)
        # UI navigation must not move the old save, create fake canon scenes or
        # award island rewards. Ambient clock may advance, so compare identity.
        after=page.evaluate('JSON.stringify(P)')
        import json
        b,a=json.loads(before),json.loads(after)
        a['world']['elapsed']=b['world']['elapsed']
        a['world']['visited']=b['world']['visited']
        assert b==a, 'canon browsing mutated playable save'
        assert not errors,(width,height,errors)
        print('PASS CANON',width,height,'atlas, chapter, location, return and original save isolation')
        page.close()
    browser.close()
