// Execute the exact bundled script with Node's VM, real Canvas and a minimal event harness.
// This deliberately makes no claims about CSS layout, Web Audio or a device browser.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=readFileSync(require('node:path').join(__dirname,'../gmzh-tide-isle.html'),'utf8');
assert(!/<(?:script|img|link)\b[^>]*(?:src|href)=/i.test(html));
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function target(obj={}){
 const events=new Map();
 obj.addEventListener=(name,fn)=>events.set(name,fn);
 obj.fire=(name,e={})=>events.get(name)({target:obj,...e,preventDefault(){}});
 return obj
}
const saves=new Map();
function boot(w,h){
 const buttons=new Set(),wrap={clientWidth:w,clientHeight:h};
 const view=target(createCanvas(w,h));view.setPointerCapture=()=>{};
 view.getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});
 const controls={appendChild(e){buttons.add(e)}},announce={};
 const document=target({
  getElementById:name=>({view,wrap,controls,announce})[name],
  createElement:name=>name==='canvas'?createCanvas(1,1):target({tagName:'BUTTON',style:{},
    setAttribute(k,v){this[k]=v},remove(){buttons.delete(this)},blur(){},setPointerCapture(){}})
 });
 const window=target(),storage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
 let frame,t=0;
 vm.runInNewContext(js,{document,window,localStorage:storage,Path2D,devicePixelRatio:1,
 requestAnimationFrame:fn=>frame=fn,matchMedia:()=>({matches:false})});
 const step=()=>{frame(t+=50);view.getContext('2d').getImageData(0,0,1,1)};
 const button=name=>{const e=[...buttons].find(b=>b.title.includes(name));assert(e,name);return e};
 const click=name=>{button(name).fire('click',{detail:1});step()};
 step();
 // The canonical Whale Island scene is the new default. Older UI/field
 // regression assertions deliberately enter the legacy sandbox first.
 window.fire('keydown',{key:'h'});step();click('进入旧岛沙盒');step();
 return {window,step,view,button,click,announce}
}
const storageKey='gmzh.tide-isle.v1';
if(process.argv.includes('--spar'))runSpar();
else{
require('node:child_process').execFileSync(process.execPath,[__filename,'--spar'],{stdio:'inherit'});
const game=boot(390,844);
game.click('追踪委托');game.button('停止寻路');
game.step();game.click('停止寻路');
game.click('全岛地图');game.click('前往此处');game.step();
game.window.fire('keydown',{key:'Escape'});game.step();
game.click('继续旅程');game.window.fire('keydown',{key:'W'});game.step();
game.window.fire('keyup',{key:'W'});game.window.fire('pagehide');
const progress=JSON.parse(saves.get('gmzh.tide-isle.v1'));
assert(progress.y<770);
const resumed=boot(1280,760);
resumed.window.fire('pagehide');
assert.equal(JSON.parse(saves.get('gmzh.tide-isle.v1')).y,progress.y);
resumed.click('猎人手记');resumed.click('继续探索');
console.log('Offline script, startup, button events, keyboard input, save and reload OK');

resumed.click('念能力演练');
const before=saves.get(storageKey);
resumed.click('演练 · 奇犽');resumed.click('电光石火');
for(let i=0;i<12;i++)resumed.step();
resumed.window.fire('pagehide');
assert.equal(saves.get(storageKey),before,'training never replaces field save');
resumed.click('退出演练');
const after=JSON.parse(saves.get(storageKey));
assert.equal(after.fighter,1);
assert.equal(after.y,progress.y);
assert.equal(after.hp,progress.hp);
console.log('Practice switch, pagehide, field position and selected hunter OK');

}
function runSpar(){
// Exercise the actual packed click and pointer handlers, including a pagehide
// while taking damage. The normal save must still be byte-identical.
const mobile=boot(390,844);
mobile.window.fire('keydown',{key:'2'});mobile.step();
mobile.click('念兽图鉴');
mobile.click('丹枫隼');
const saved=saves.get(storageKey);
mobile.click('开始对练');
for(let i=0;i<34;i++)mobile.step();
mobile.window.fire('pagehide');
assert.equal(saves.get(storageKey),saved);
mobile.button('疾爪').fire('pointerdown',{pointerId:7,pointerType:'touch'});
for(let i=0;i<13;i++)mobile.step();
mobile.window.fire('pointerup',{pointerId:7});
mobile.click('退出对练');
assert.equal(saves.get(storageKey),saved);
mobile.window.fire('keydown',{key:'v'});mobile.step();
mobile.window.fire('keydown',{key:'ArrowLeft'});mobile.step();
mobile.window.fire('keydown',{key:'Enter'});mobile.step();
mobile.button('退出对练');
mobile.window.fire('keydown',{key:'Escape'});mobile.step();
const resumedSave=JSON.parse(saves.get(storageKey));
const oldSave=JSON.parse(saved);
assert.ok(resumedSave.world.elapsed>=oldSave.world.elapsed,'world time may advance after leaving spar');
delete resumedSave.world.elapsed;delete oldSave.world.elapsed;
assert.deepEqual(resumedSave,oldSave,'leaving spar does not change field/story state');
console.log('Guide, touch spar, held input, exit, keyboard and save isolation OK');
}
