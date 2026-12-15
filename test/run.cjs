const path=require('node:path'),fs=require('node:fs');
const groups=['geometry','harbor-map','field-characters','journey','routes','controls','combat','trials','motion','skin','deer-case','exam','pair','license-case','forest-revisit','north-road','fog-rescue'];
if(!process.argv[2]){
  for(const group of groups)require('node:child_process').execFileSync(process.execPath,[__filename,group],{stdio:'inherit'});
}else{
 const group=process.argv[2];
 if(!groups.includes(group))throw Error('Unknown suite');
 // Isolate native raster caches per viewport on low-memory test machines.
 const isolate=group==='controls'||group==='trials';
 if(isolate&&!process.argv[3]){
   const total={passed:0};
   for(let j=0;j<8;j++){
      const r=JSON.parse(require('node:child_process').execFileSync(process.execPath,[__filename,group,String(j)],{encoding:'utf8'}));
      for(const [key,value] of Object.entries(r)){
        total[key]=key==='cache'?Math.max(total[key]||0,value):(total[key]||0)+value
      }
   }
   console.log(group,{...total,canvases:7});return
 }
 const {createCanvas,Path2D}=require('@napi-rs/canvas');
 const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
 const document={createElement:()=>createCanvas(1,1)};
 const gameplay='hunters gon nen harbor-case deer-freight deer-case pair-exam exam north-road fog-rescue license-case trials world-systems canon-world whale-navigation whale-island whale-interior game';
 const canvasGroups=['field-characters','controls','combat','trials','skin','deer-case','exam','pair','license-case','forest-revisit','north-road','fog-rescue'];
 const sources=group==='geometry'?'harbor-map island navigation':canvasGroups.includes(group)?
   `harbor-map island navigation terrain artwork actors rig-sprites field-characters ${gameplay} effects spirits render party-ui bestiary ui`:`harbor-map island navigation rig-sprites field-characters ${gameplay}`;
 const src=sources.split(' ').map(name=>read('src/'+name+'.js')).join('\n').replace('/*WORLD_DATA*/null', JSON.stringify(JSON.parse(read('data/world-v1.23.json'))))
     .replace('/*CANON_DATA*/null', JSON.stringify(JSON.parse(read('data/canon-world-v1.24.json'))))
     .replace('/*WHALE_DATA*/null', JSON.stringify(JSON.parse(read('data/whale-island-v1.25.json'))))
     .replace(/attach\(\);\s*$/,'');
 const run=new Function('document','Path2D','viewport',src+'\nreturn ('+read('test/'+group+'.js')+')()');
 const result=run(document,Path2D,+process.argv[3]);
 if(isolate){console.log(JSON.stringify(result));return}
 if(group!=='routes')console.log(group,result);
 if(group==='geometry'&&(result.wet||result.wetBuildings.length||result.failures.length||result.badBridges.length||result.illegal.length))process.exitCode=1
}
