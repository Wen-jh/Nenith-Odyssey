'use strict';
/* Deterministic M2 technical camera comparison, not a camera approval action. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = file => JSON.parse(fs.readFileSync(path.join(root,'data/foundation',file),'utf8'));
const S=read('standards-v2.json'), A=read('assets-v2.json'), L=read('golden-scene-v2.json');
const QA=require('../src/foundation/camera-audit.js');
const matrix=QA.matrix(S,L,A);
const json=JSON.stringify(matrix,null,2)+'\n';
const rows = matrix.entries.map(item =>
 `| ${item.elevation_deg}° | ${item.viewport.join('×')} | ${item.full_lot_fit.pixels_per_meter} | ${item.full_lot_fit.adult_px} | ${item.full_lot_fit.adolescent_below_candidate_legibility?'WARN':'OK'} | ${item.hero_follow.teen_px} | ${item.hero_follow.visible_ground_anchors}/${item.hero_follow.total_ground_anchors} |`);
const md=`# M2 摄像机候选实测矩阵\n\n`+
 `状态：**待人工视觉验收；未冻结**。所有数值从同一套米制代理资源和正交投影函数自动计算，非原作官方设定。\n\n`+
 `比较 35°／45°／55°／60°，以及桌面、手机竖屏和手机横屏。计算两种镜头模式：全场景适配（安全边距 24px）与跟随主角（保持候选 62px/m，以少年角色脚底为跟随中心）。\n\n`+
 `| 镜头角度 | 屏幕 | 整场适配 px/m | 成人屏幕高度 px | 少年低于暂定 48px | 跟随模式少年高度 px | 跟随模式可见地面锚点 |\n`+
 `|---|---|---:|---:|---|---:|---:|\n${rows.join('\n')}\n\n`+
 `**判断边界：**低于 48px 是用于提早发现可辨认度风险的候选阈值，不是正式美术标准；不等于设计失败。跟随模式允许舍弃远景物件，因此不能把锚点不全视为 bug。报告没有测量实际 HUD 遮挡、帧率或观感，不允许据此自动批准 M2。\n\n`+
 `建议验收：同一主体在 4 个俯角下比较面部、腿长、门洞、遮挡与屋顶；在桌面与手机真机验证人物可读性；审查后由用户显式确认角度、像素密度及比例，并记录在 acceptance-v2.json。\n\n`+
 `自动生成：node tools/generate_camera_matrix.cjs --write；校验：node tools/generate_camera_matrix.cjs --check。\n`;
const script=fs.readFileSync(path.join(root,'tools/foundation/camera-matrix-app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'tools/foundation/camera-matrix.css'),'utf8');
const shell=fs.readFileSync(path.join(root,'tools/foundation/camera-matrix-shell.html'),'utf8');
const html=shell.replace('/*MATRIX_STYLE*/',css).replace('/*MATRIX_DATA*/null',JSON.stringify(matrix))
  .replace('/*MATRIX_APP*/',script);
const targets=[['docs/camera-matrix-v2.json',json],['docs/CAMERA_MATRIX_V2.md',md],
               ['tools/camera-matrix.html',html]];
if(process.argv.includes('--check')){
 let drift=false;
 for(const [rel,content] of targets){
   const file=path.join(root,rel);
   if(!fs.existsSync(file) || fs.readFileSync(file,'utf8')!==content){
     console.error('STALE M2 camera audit:',rel);drift=true;
   }
 }
 if(drift)process.exit(1);
 console.log('PASS M2 camera comparison matrix: 12 projection cases, generated documents in sync');
} else if(process.argv.includes('--write')){
 for(const [rel,content] of targets){fs.writeFileSync(path.join(root,rel),content);console.log('generated',rel)}
} else {console.error('Specify --write or --check');process.exit(2)}
