from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
import sys

here=Path(__file__).resolve().parent
p=here/'output/character-studio-preview.html'
if not p.is_file():
 subprocess.run([sys.executable,str(here/'make_preview.py')],check=True)
with sync_playwright() as api:
 b=api.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h in [(1280,900),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=w<600,has_touch=w<600)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.set_content(p.read_text(encoding='utf8'),wait_until='domcontentloaded',timeout=30000)
  page.wait_for_timeout(1000)
  assert page.locator('#cast button').count()==8
  assert page.locator('#actions button').count()==3
  assert page.locator('#directions button').count()==8
  page.locator('#cast button').nth(1).click()
  page.locator('#actions button').nth(2).click()
  page.locator('#directions button').nth(2).click()
  page.wait_for_timeout(600)
  assert '奇犽' in page.locator('#info').inner_text()
  page.screenshot(path=str(p.parent/f'studio-{w}x{h}.png'),full_page=True)
  print(w,h,'errors',errs,flush=True)
  assert not errs
  page.close()
 b.close()
