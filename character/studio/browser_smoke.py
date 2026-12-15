from playwright.sync_api import sync_playwright
from pathlib import Path
import json
p=Path(__file__).resolve().parents[2]/'gmzh-tide-isle.html'
out=Path(__file__).resolve().parent/'output'
with sync_playwright() as api:
 b=api.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for width,height in [(1280,720),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':width,'height':height},is_mobile=width<1000,has_touch=width<1000)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.set_content(p.read_text(encoding='utf-8'),wait_until='domcontentloaded',timeout=30000)
  page.wait_for_timeout(2500)
  state=page.evaluate('''() => ({
   rig: typeof rigAtlasCache==='object' && Object.keys(rigAtlasCache).sort(),
   ready: typeof rigAtlasCache==='object' && Object.entries(rigAtlasCache).filter(([k,v])=>v.ready).map(([k])=>k).sort(),
   images:typeof rigAtlasPayload==='object' && Object.keys(rigAtlasPayload).length,
   status:typeof P==='object' && [P.x,P.y,P.fighter,P.coat],
   ui:document.querySelectorAll('button').length,
   actor:typeof drawRigAtlasSprite==='function',
   clipping:Math.max(...[...document.querySelectorAll('button')].map(e=>Math.max(0,e.getBoundingClientRect().right-window.innerWidth,e.getBoundingClientRect().bottom-window.innerHeight)))
  })''')
  page.screenshot(path=str(out/('game-'+str(width)+'x'+str(height)+'.png')),timeout=30000)
  print(width,height,state,'errors',errs[:3],flush=True)
  assert state['actor'] and state['images']==8 and state['ui']>3
  assert not errs
  if width==1280:
   page.keyboard.down('d');page.wait_for_timeout(650);page.keyboard.up('d')
   page.wait_for_timeout(100)
   print('after moving',page.evaluate('''() => ({x:P.x,phase:A.phase,ready:Object.fromEntries(Object.entries(rigAtlasCache).map(([k,v])=>[k,v.ready]))})'''),flush=True)
   page.screenshot(path=str(out/'game-walk-1280.png'))
  page.close()
 b.close()
