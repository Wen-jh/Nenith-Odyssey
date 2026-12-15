// Tide Isle 1.22: all sprites were baked from one animated 17-joint 3D skeleton.
// 8 directions x (1 idle + 8 walk + 8 run). Foot plant at local (0,0).
// Assets are inlined by build.py into the offline release, loaded lazily per actor.
const rigAtlasPayload=/*RIG_ATLASES*/null;
const rigAtlasWidth=92,rigAtlasHeight=132,rigAtlasFrames=8;
const rigAtlasCache=Object.create(null);
function rigAtlasFor(name){
  if(!rigAtlasPayload||!rigAtlasPayload[name]||typeof Image==='undefined')return null;
  if(!rigAtlasCache[name]){
    const state={ready:false,error:false,image:null};rigAtlasCache[name]=state;
    const image=new Image();state.image=image;
    image.onload=()=>{state.ready=true};image.onerror=()=>{state.error=true};
    image.src=rigAtlasPayload[name];
    // Never retain the large base64 value twice in memory.
  }
  return rigAtlasCache[name].ready?rigAtlasCache[name].image:null
}
function rigAtlasDirection(dx,dy){
  // Screen south (+Y) faces the camera; +X is a clockwise 45-degree turn.
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)+Math.abs(dy)<.01)return 0;
  return ((Math.round(Math.atan2(dx,dy)*4/Math.PI)%8)+8)%8
}
function rigAtlasRow(phase,move,run){
  if(!move)return 0;
  const n=((phase||0)/(2*Math.PI)%1+1)%1;
  return (run?9:1)+Math.floor(n*rigAtlasFrames)%rigAtlasFrames
}
function drawRigAtlasSprite(name,o,height=153){
  const image=rigAtlasFor(name);if(!image)return false;
  const direction=rigAtlasDirection(o?.dx??0,o?.dy??1);
  const row=rigAtlasRow(o?.phase||0, (o?.move||0)>.08,o?.run);
  // Height measures the full 3D camera viewport; silhouette is smaller.
  const width=height*(rigAtlasWidth/rigAtlasHeight)*1.18;
  c.drawImage(image,direction*rigAtlasWidth,row*rigAtlasHeight,rigAtlasWidth,rigAtlasHeight,
    -width*.5,-height*(122/rigAtlasHeight),width,height);
  return true
}
