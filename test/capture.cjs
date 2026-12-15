// Run after building. Use --video to stream the simulation in RGBA format to ffmpeg.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,Path2D,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),dir=path.join(root,'captures');
fs.mkdirSync(dir,{recursive:true});
const source=fs.readFileSync(path.join(root,'gmzh-tide-isle.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/attach\(\);\s*$/,'');
const video=process.argv.includes('--video');
const emit=(name,cv)=>fs.writeFileSync(path.join(dir,name+'.png'),cv.toBuffer('image/png'));
const write=cv=>{
 let frame=cv.data(),written=0;
 while(written<frame.length)written+=fs.writeSync(1,frame,written,frame.length-written)
};
const shots=['duels','proof','poses','combat'].find(name=>process.argv.includes('--'+name));
const scene=shots==='combat'?'reel':shots||'capture';
const script=fs.readFileSync(path.join(__dirname,scene+'.js'),'utf8');
const record=new Function('document','Path2D','video','emit','write','images',source+'\ngonSheets=images;\n'+script);
const atlas=path.join(root,'character','atlas');
const files=fs.readdirSync(atlas).filter(name=>name.endsWith('.webp')).sort();
Promise.all(files.map(name=>loadImage(path.join(atlas,name))))
 .then(images=>record({createElement:()=>createCanvas(1,1)},Path2D,video,emit,write,images))
 .catch(error=>{console.error(error);process.exitCode=1});
