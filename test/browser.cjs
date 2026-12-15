// Optional browser smoke test. Requires Playwright plus Chromium. Set CHROME_BIN for a system binary.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage','--disable-gpu','--disable-crash-reporter']});
 try {
 console.log(browser.version());
 const dir=path.join(__dirname,'../captures');fs.mkdirSync(dir,{recursive:true});
 for(const [width,height,touch] of [[1280,720,false],[390,844,true],[844,390,true]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
   page.setDefaultTimeout(60000);
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../gmzh-tide-isle.html'))).href,{timeout:90000});
   const press=key=>page.keyboard.press(key);
   const tap=async name=>{
     let b=page.getByRole('button',{name,exact:false}).first();
     await (touch?b.tap():b.click())
   };
   const wait=expr=>page.waitForFunction(expr);
   await wait('document.querySelectorAll("button").length>3');
   await wait('!!fieldCharacterGeometry&&!gonModelEnabled&&gonAsset===null');
   if(!touch){
     await page.keyboard.down('d');await wait('P.x>352');await page.keyboard.up('d');
     await wait('A.gait===0')
   }
   const place=await page.evaluate(()=>[P.x,P.y,P.hp,P.energy]);
   await tap('演练');await wait('A.drill');
   if(touch)await tap('慢放');else await press('p');
   await wait('A.pace===0.5');await tap('慢放');await wait('A.pace===0.25');
   if(touch)await tap('猜猜拳 · 石头');else await press('k');
   await wait('A.damageTotal===108&&!!A.fx.find(f=>f.kind==="rock")');
   await page.screenshot({path:path.join(dir,'gon-'+width+'.png')});
   await wait('!A.act&&!A.timers[0][0]');
   if(touch)await tap('猜猜拳 · 石头');else await press('k');
   await wait('A.act?.mode==="rock"&&A.act.time>.12');
   if(touch)await tap('猜猜拳 · 石头');else await press('k');
   await wait('A.act?.mode==="scissors"');
   await wait('A.damageTotal===186');
   await page.screenshot({path:path.join(dir,'scissors-'+width+'.png')});
   await wait('!A.act');
   if(touch)await tap('猜猜拳 · 布');else await press('l');
   await wait('A.missiles.length>0&&A.damageTotal===186');
   await page.screenshot({path:path.join(dir,'paper-'+width+'.png')});
   await wait('A.damageTotal===242&&!A.act');
   if(touch)await tap('四连拳');else await press('j');
   await wait('A.act?.mode==="jab"');
   await wait('A.damageTotal>=264&&!A.act');
   await page.screenshot({path:path.join(dir,'jab-'+width+'.png')});
   await tap('雷欧力');await wait('P.fighter===3&&A.pace===0.25');
   await tap('远隔拳');await wait('A.damageTotal===85');
   await page.screenshot({path:path.join(dir,'browser-'+width+'.png')});
   await tap('慢放');await wait('A.pace===1');
   await tap('退出演练');await wait('!A.drill');
   assert.deepEqual(await page.evaluate(()=>[P.x,P.y,P.hp,P.energy]),place);
   await page.reload({timeout:90000});await wait('P.fighter===3');
   assert.deepEqual(await page.evaluate(()=>[P.x,P.y,P.hp,P.energy]),place);
   await press('1');
   // The narrow landscape HUD hides the guide shortcut.
   if(touch&&height>=445)await tap('念兽图鉴');else await press('v');
   await tap('开始对练');await wait('A.spar===5');
   const origin=await page.evaluate(()=>[P.x,P.y]);
   if(touch)await tap('疾行');
   else{await page.keyboard.down('s');await press('Shift');await page.keyboard.up('s')}
   await wait('A.dash>0');
   await page.screenshot({path:path.join(dir,'dodge-'+width+'.png')});
   await wait('!A.dash');
   assert.notDeepEqual(await page.evaluate(()=>[P.x,P.y]),origin);
   await tap('退出对练');await wait('!A.spar');
   assert.deepEqual(await page.evaluate(()=>[P.x,P.y,P.hp,P.energy]),place);
   assert.deepEqual(errors,[]);
   console.log('OK',width,height,touch?'touch':'keyboard + mouse');await page.close()
 }
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
