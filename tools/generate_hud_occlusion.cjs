'use strict';
/* Generate deterministic M2 projected-object/HUD occlusion evidence; NOT an approval gate. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'data/foundation',name),'utf8'));
const S=read('standards-v2.json'),L=read('golden-scene-v2.json'),A=read('assets-v2.json');
const Audit=require('../src/foundation/hud-occlusion.js');
const data=Audit.matrix(S,L,A);
const json=JSON.stringify(data,null,2)+'\n';
const brief=data.entries.filter(e=>e.scenario==='exploration');
const rows=brief.map(e=>`| ${e.elevation_deg}° | ${e.viewport.join('×')} | ${e.mode==='hero_follow'?'跟随主角':'全景适配'} | ${e.teen_display_px} | ${e.hud_coverage_percent}% | ${e.visible_object_count}/${e.total_object_count} | ${e.hero_warning?'需检查':'仅机器未触发'} |`);
const doc=`# M2 HUD 遮挡与摄像机安全区审计（V2.0 Pre4）\n\n`+
 `**状态：技术检查通过 ≠ 美术验收通过。** 真实 M2 阶段门禁仍关闭。此报告由同一投影和九件非正式灰盒资产生成，没有擅自冻结镜头。\n\n`+
 `## 本轮新解决的问题\n\n旧版摄像机矩阵只检查像素高度和地面锚点，不能判断物体**上半部分裁切**，也不知道 HUD 遮挡。`+
 `现在使用八角投影包围盒近似对象，按设备分别模拟 V1.26 鲸鱼岛 HUD 的角色卡、任务面板、小地图、操作按钮和底部交互提示，`+
 `计算 HUD 的矩形并集面积（避免叠加重复计算），检查对象是否被裁切或被面板占用。`+
 `同时输出探索与“互动提示出现”两种场景。\n\n`+
 `## 候选方案实测（探索状态，共24组）\n\n`+
 `| 俯角 | 屏幕 | 模式 | 少年像素高度 | HUD 遮挡屏幕比例 | ≥50%面积可见对象 | 主角关注 |\n`+
 `|---|---|---|---:|---:|---:|---|\n${rows.join('\n')}\n\n`+
 `另外24组“交互提示显示”数据保存在 \`docs/hud-occlusion-v2.json\`，共 ${data.entries.length} 组，每组包含对象裁切率、HUD遮挡率及相交面板 ID。\n\n`+
 `## 数据适用边界（重要）\n\n`+
 `- **HUD 模型是对旧版 whaleHUD() 几何结构的保守矩形快照**，不是像素级截图识别，也不是未来正式 UI 标准。旧版 HUD 发生变化时必须重新对照。小地图圆形被外接矩形保守估计。\n`+
 `- 物体包围盒覆盖 3D 代理资源的八角投影，不能直接推断真实角色剪影、腿部穿模、透视风格、遮挡层级或显卡性能。\n`+
 `- “≥50%面积可见对象”只统计投影盒在屏幕内且未被 HUD 遮挡的粗略面积，**不等于所有物体都该同时出现**。跟随角色允许远处物件出屏。\n`+
 `- 48 px 是暂定的角色辨识度预警阈值，必须由人工真机测试最终确定。\n`+
 `- 未集成 V1.26 的真实 HUD 引擎，因此不应宣称手机真机或实际游戏 HUD 自动过审。\n\n`+
 `## 复现步骤\n\n`+
 `- \`node tools/generate_hud_occlusion.cjs --check\`：核对 HTML、JSON 与本报告是否与源码一致。\n`+
 `- \`node test/foundation/hud_occlusion.cjs\`：通过 48 组合、交互变化、几何与非法输入测试。\n`+
 `- \`python3 test/browser_hud_occlusion.py\`：桌面/竖屏/横屏浏览器操作与截图。\n`+
 `- \`tools/hud-occlusion.html\`：打开离线复核页面，任选 3 屏幕、2 模式、2 状态，4 角度并列查看。\n`+
 `- \`python3 tools/validate_foundation.py --gate M2\`：仍应失败，直到用户完成美术视觉和真机验收。\n\n`+
 `## 下一验收条件\n\n最终签核需要：真实角色剪影与头身比、门和人物同透视、HUD 间隙、场景层次、不同手机上的人物可读性和美术风格。完成后才可冻结摄像机，随后进入第一批正式 Blender 资产生产。\n`;
const shell=fs.readFileSync(path.join(root,'tools/foundation/hud-occlusion-shell.html'),'utf8');
const css=fs.readFileSync(path.join(root,'tools/foundation/hud-occlusion.css'),'utf8');
const app=fs.readFileSync(path.join(root,'tools/foundation/hud-occlusion-app.js'),'utf8');
const html=shell.replace('/*OCCLUSION_STYLE*/',css).replace('/*OCCLUSION_DATA*/null',JSON.stringify(data))
 .replace('/*OCCLUSION_APP*/',app);
if(html.includes('/*OCCLUSION_'))throw Error('Unresolved output placeholder');
const targets=[['docs/hud-occlusion-v2.json',json],['docs/HUD_SAFE_ZONE_V2.md',doc],['tools/hud-occlusion.html',html]];
if(process.argv.includes('--write')){
 for(const [rel,content] of targets){fs.writeFileSync(path.join(root,rel),content);console.log('generated',rel)}
}else if(process.argv.includes('--check')){
 const drift=targets.filter(([rel,expected])=>{
  const p=path.join(root,rel);return !fs.existsSync(p)||fs.readFileSync(p,'utf8')!==expected;
 }).map(([rel])=>rel);
 if(drift.length){console.error('STALE HUD safety output:',drift.join(', '));process.exit(1)}
 console.log('PASS M2 HUD safe-zone report: 48 camera/UI cases, generated artifacts in sync');
}else{console.error('Usage: node tools/generate_hud_occlusion.cjs --write | --check');process.exit(2)}
