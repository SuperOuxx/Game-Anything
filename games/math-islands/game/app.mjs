import {levels,regions} from './levels.mjs';
import {createState,transition,legalActions,restoreSave,isUnlocked,evaluate,nextStation,mainSize,mainRounds} from './engine.mjs';
import {icon,archipelago,scene} from './scenes.mjs';
import {resolveLevel,nodes,strands,roundCount,worldFacts} from './journey.mjs';

import {labProgress,labWork,leaveLab,snapshot as labSnapshot,taskId} from './labs/expedition.mjs';
import {tasks as labTasks} from './labs/catalog.mjs';
import {labLaunch,labPage,labAtlas,labJournal,labTitle,recordDialog,mainChallengeLink,totalStations,totalCore} from './labs/ui.mjs';
import {mailIcon} from './labs/widgets.mjs';
import {bindPieceDrag,previewSlider} from './labs/controls.mjs';

window.__GA_READY__=false;
const STORAGE='math-islands-v1',NOTES='math-islands-notes-v1';
const params=new URLSearchParams(location.search),seed=Number(params.get('seed')||1);
let notes={},storageOK=true;
function readStored(key){
  let raw;
  try{raw=localStorage.getItem(key);}catch{storageOK=false;return null;}
  try{return JSON.parse(raw);}catch{return null;}
}
const rawSave=readStored(STORAGE);
const verified=restoreSave(rawSave);
const saved=verified||restoreSave(rawSave,{recoverExploration:true});
let recovered=!!saved&&!verified;
const storedNotes=readStored(NOTES);
if(storedNotes&&typeof storedNotes==='object'&&!Array.isArray(storedNotes)){
  notes=Object.fromEntries(Object.entries(storedNotes)
    .filter(([key,value])=>/^(?:\d+|[a-z]+(?:-mine)?)$/.test(key)&&typeof value==='string')
    .map(([key,value])=>[key,value.slice(0,2000)]));
}
let state=params.has('seed')?createState(seed):(saved||createState(seed));
let overlay=saved&&!params.has('seed')&&saved.screen!=='title'?'resume':null,sound=false,audio=null;
const app=document.querySelector('#app');
let atlasTab=0,recordKey=null,recordStep=0,sailing=null;
const exploring=()=>state.screen==='exploring';
const noteKey=()=>state.exploration.active??state.level;
function stopSailing(){
  clearInterval(sailing);
  sailing=null;
}
function toggleSailing(){
  if(sailing!==null){stopSailing();render();return;}
  if(!exploring()||overlay||state.paused)return;
  const trial=labSnapshot(state);
  if(trial.solved||!['meet','chase','current'].includes(trial.t.id))return;
  if(trial.v.tick===12)apply('lab-tick-0');
  sailing=setInterval(()=>{
    const tick=labSnapshot(state).v.tick+1;
    if(tick>=12)stopSailing();
    apply('lab-tick-'+tick,true);
  },650);
  render();
}
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(id,label,cls='',disabled=false)=>`<button class="${cls}" ${id==='start'?'data-ui="start" data-ga-ui="start"':`data-ga-action="${id}"`} ${id==='pause'?`data-ga-ui="${state.paused?'resume':'pause'}" aria-label="${state.paused?'继续探索':'暂停探索'}"`:''} ${disabled?'disabled':''}>${label}</button>`;
const ui=(id,label,cls='',labelText='')=>`<button class="${cls}" data-ui="${id}" ${id==='return-title'?'data-ga-ui="reset"':''} ${labelText?`aria-label="${labelText}"`:''}>${label}</button>`;

function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{storageOK=false;}}
function returnTitle(){
  stopSailing();
  leaveLab(state);
  state={...state,screen:'title',paused:false};
  overlay=null;persist();render();window.scrollTo(0,0);
}
function tone(success=false){
  if(!sound)return;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();
    const osc=audio.createOscillator(),g=audio.createGain();osc.connect(g);g.connect(audio.destination);
    osc.type='sine';osc.frequency.setValueAtTime(success?523:330,audio.currentTime);
    if(success)osc.frequency.setValueAtTime(659,audio.currentTime+.1);
    g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);
    osc.start();osc.stop(audio.currentTime+.23);
  }catch{sound=false;}
}
function apply(id,auto=false){
  const next=transition(state,id);
  if(next===state)return;
  if(!auto)stopSailing();
  state=next;overlay=null;persist();
  const won=id==='check'&&(exploring()?labSnapshot(state).solved:state.solved);
  if(!auto)tone(won);
  const navigating=/^(start|next|visit-|explore-|lab-exit|lab-pass)/.test(id);
  render(auto||navigating ? null:id);
  if(navigating)window.scrollTo(0,0);
  else if(exploring()&&id==='check'){
    const feedback=app.querySelector(won?'.lab-reflection':'.feedback');
    feedback?.scrollIntoView({block:'nearest'});
    if(won)feedback?.querySelector('summary')?.focus({preventScroll:true});
  }
}

function header(){
  return `<header class="topbar"><a class="brand" href="#" data-ui="map" aria-label="数境修复师，打开群岛地图"><span class="brand-mark">${icon('boat')}</span><span>数境修复师<small>MATH ISLANDS</small></span></a>
    <div class="top-message">把发现，变成风景<span class="little-star">✧</span></div>
    <nav aria-label="游戏工具">${ui('labs',mailIcon+'<span>探索来信</span>','nav-button mail-nav','探索来信')}${ui('journal',`${icon('book')}<span>发现手册</span><b>${state.completed.length+labProgress(state).stations}</b>`,'nav-button')}${ui('sound',icon('sound'),`icon-button ${sound?'active':''}`,sound?'关闭音效':'开启轻音效')}${state.screen!=='title'&&!state.paused?action('pause',icon('pause'),'icon-button'):''}</nav></header>`;
}
function welcome(){
  return `<main class="welcome"><section class="welcome-copy"><div class="eyebrow"><span></span>一场不急着给答案的冒险</div><h1>世界有点乱，<br>等你<span>想明白。</span></h1><p class="lead">带上好奇心，驶向六座数学群岛。<br>从一池水，到一片绿洲——<br>用上一次的发现，解决下一次的问题。</p><div class="welcome-actions">${action('start',`扬帆，去看看 ${icon('arrow')}`,'primary large')}${ui('map','先看看群岛','text-button')}</div><div class="welcome-promises"><span>◌ 不计时</span><span>↶ 可撤销</span><span>✧ 允许多试几次</span></div><div class="textbook-tag">小学四至六年级主线 · 二至五年级思维探索</div>${labLaunch(state)}${state.legacyCompleted.length?`<p class="legacy-notice">保留了旧版 ${state.legacyCompleted.length} 站历史足迹与笔记；新版变式任务需重新验证，不会冒记为已完成。</p>`:''}</section><section class="welcome-art">${archipelago(state.completed)}<div class="postcard"><span class="stamp">探索者来信</span><p>“答案不藏在提示里，<br>藏在你的下一次尝试里。”</p><small>群岛修复事务所 / NO. 001</small></div></section></main>
  <section class="welcome-footer"><span>01 / 观察世界</span><i></i><span>02 / 试出关系</span><i></i><span>03 / 带着发现远航</span><strong>${mainSize+totalStations} 个站点 · ${mainRounds+totalCore} 次核心活动 · 三条知识航线</strong></section>`;
}
function sidebar(){
  return `<aside class="sidebar"><div class="sidebar-label">你的航行图 ${ui('map',icon('compass'),'icon-button','打开完整群岛地图')}</div><div class="region-list">${regions.map((r,i)=>{
    const group=levels.filter(l=>l.region===i),count=group.filter(l=>state.completed.includes(l.id)).length;
    const entry=levels.find(l=>l.region===i&&!state.completed.includes(l.id)&&isUnlocked(state,l.id))||levels.find(l=>l.region===i&&isUnlocked(state,l.id));
    return `<button ${entry?`data-ga-action="visit-${entry.id}"`:'data-ui="map"'} class="region-button ${levels[state.level].region===i?'selected':''}"><span class="region-symbol" style="color:${r.color}">${icon(r.icon)}</span><span class="region-info"><strong>${r.name}</strong><small>${r.grade}</small></span><span class="region-count">${count===group.length?'✓':`${count}/${group.length}`}</span></button>`;
  }).join('')}</div>${labLaunch(state,true)}<div class="sidebar-bottom"><div class="progress-caption">主线修复进度 <strong>${state.completed.length}<em>/${mainSize}</em></strong></div><div class="progress-track"><span style="width:${state.completed.length/mainSize*100}%"></span></div><p>不必急着正确。<br>每一次尝试，都算数。</p>${!storageOK?'<p class="storage-warning">浏览器无法存档，请勿关闭页面。</p>':'<span class="save-state">◌ 进度保存在这台设备</span>'}</div></aside>`;
}
function controls(l){
  const legal=new Set(legalActions(state).map(a=>a.id));
  return `<div class="workbench" aria-label="调整你的方案"><div class="workbench-heading"><span>我的方案</span><small>${l.fields.length?'先调整，再观察结果':'在场景中点击地砖试一试'}</small></div><div class="dial-list">${l.fields.map(f=>{
    const display=f.key==='shop'?(state.values[f.key]===0?'甲站':'乙站'):`${state.values[f.key]}<small>${f.unit}</small>`;
    return `<div class="dial"><label>${f.label}</label><div class="stepper"><button data-ga-action="${f.key}-minus" aria-label="减少${f.label}" ${!legal.has(`${f.key}-minus`)?'disabled':''}>−</button><output aria-live="off">${display}</output><button data-ga-action="${f.key}-plus" aria-label="增加${f.label}" ${!legal.has(`${f.key}-plus`)?'disabled':''}>+</button></div></div>`;
  }).join('')}</div><div class="bench-actions">${action('undo',`${icon('undo')}<span>撤销</span>`,'secondary',!legal.has('undo'))}${action('retry',`${icon('reset')}<span>重置本关</span>`,'text-button')}${action('check',`${state.feedback&&!state.solved?'再试一次':'试运行'} ${icon('arrow')}`,'primary',!legal.has('check'))}</div></div>`;
}
const commonMetricLabels={mass:'总载重 / kg',boxes:'已用箱位',angle:'转角 / °',finish:'完工时刻 / 分钟',cost:'总费用 / 元',mismatches:'未重合格数',supplied:'总绳长 / m',used:'裁出长度 / m',right:'右盘总质量 / kg',area:'面积 / m²',volume:'容积 / m³',footprint:'占地 / m²',total:'分配总水量 / m³',restored:'修复块数',percent:'恢复率 / %',altitude:'终点海拔 / m',moves:'指令次数',capacity:'水塔容积 / m³',water:'倒入水量 / m³'};
const specialMetricLabels={triangle:{perimeter:'木杆总长 / m'},circle:{perimeter:'围栏需求 / m'},ropes:{left:'剩余绳长 / m'},fractions:{left:'池中余水 / m³',a:'菜园用水 / m³',b:'果园用水 / m³'},percent:{used:'实际用水 / m³'},balance:{left:'左盘总质量 / kg'},area:{footprint:'水平占用宽度 / m'}};
function feedback(){
  if(!state.feedback)return '<div class="feedback quiet"><span class="feedback-dot"></span>装置准备好了。把你的想法放进去，看看会发生什么。</div>';
  const result=state.feedback;
  const metricLabels={...commonMetricLabels,...specialMetricLabels[levels[state.level].kind]};
  const metrics=Object.entries(result.metrics).filter(([k,v])=>metricLabels[k]&&typeof v==='number').slice(0,3);
  return `<div class="feedback ${result.won?'good':'thinking'}" role="status" data-ga-feedback><strong>${result.won?'风景，正在回来。':'有新的线索了'}</strong><p>${esc(result.feedback)}</p><div class="trial-metrics">${metrics.map(([k,v])=>`<span>${metricLabels[k]} <b>${Number.isInteger(v)?v:Number(v.toFixed(2))}</b></span>`).join('')}</div></div>`;
}
function hints(l){
  return `<section class="hint-panel"><div class="hint-heading">${icon('hint')}<strong>给思考留一点空白</strong><span>${state.hintTier}/3</span></div><p class="hint-intro">卡住也没关系。你可以换个角度，不必急着打开提示。</p>${l.hints.slice(0,state.hintTier).map((h,i)=>`<div class="hint-item"><span>0${i+1}</span><p>${h}</p></div>`).join('')}${state.hintTier<3?action('hint',state.hintTier?'再换一个角度':'我想换个角度','hint-button',state.solved||state.paused):'<p class="hint-end">把这些想法带回场景，再做一个小实验吧。</p>'}</section>`;
}
function reflection(l){
  const more=state.stage+1<roundCount(state.level),next=nextStation(state);
  const label=more?'去做变式验证':next!==undefined?`带着发现，去「${levels[next].title}」`:'回到知识航图';
  return `<section class="reflection"><div class="reflection-label">${icon('leaf')}${more?'初次关系已验证，还需要检验变式':'本轮发现已记录'}</div><h3>${state.screen==='complete'?'三条航线，汇成新的出发点。':l.topic}</h3><p>${l.explanation}</p><div class="transfer"><strong>${more?'接下来要亲手验证':'把发现带远一点'}</strong><p>${more?l.nextQuestion:l.reflection}</p></div><label class="note-label" for="note">写给下一次自己的话 <small>可选 · 仅保存在本机</small></label><textarea id="note" maxlength="2000" placeholder="这次与上一站相同的是…… / 条件变了以后……">${esc(notes[state.level]||'')}</textarea><div class="success-actions">${action('retry','换个方案再试','secondary')}${more||next!==undefined?action('next',`${label} ${icon('arrow')}`,'primary'):ui('map',label,'primary')}</div></section>`;
}
function connections(l){
  return `<section class="connection-panel" data-knowledge-links><h3>${icon('compass')}带来的发现与条件</h3><p>${l.bridge}</p>${l.inputs.length?`<ul>${l.inputs.map(x=>`<li><span>${levels[x.from].title}</span>${esc(x.text)}</li>`).join('')}</ul>`:'<p class="connection-root">这是一个可以独立出发的发现入口。</p>'}${state.completed.includes(l.id)?'<p class="replay-notice">此设施已投入使用。后续重玩只作实验，不会暗改已部署资源。</p>':''}</section>`;
}

function play(){
  const l=resolveLevel(state.level,state),r=regions[l.region],group=levels.filter(x=>x.region===l.region);
  return `<div class="play-layout">${sidebar()}<main class="play-main"><div class="chapter-header"><div><div class="eyebrow">${r.name} <span class="chapter-line"></span> ${r.grade}</div><h1>${l.title}</h1><p>${r.subtitle}</p></div><span class="level-number">${String(group.findIndex(x=>x.id===state.level)+1).padStart(2,'0')}<small>/ ${String(group.length).padStart(2,'0')}</small></span></div><section class="journey-banner"><span>${l.stageName} · ${state.stage+1}/${l.rounds}</span><p>${l.story}</p></section>
    <div class="play-columns"><div class="scene-column"><div class="scene-topline"><span class="topic-tag">${l.topic}</span><span class="attempt-caption">${state.attempts[state.level]?`已尝试 ${state.attempts[state.level]} 次 · 每次都算数`:'第一次遇见，慢慢来'}</span></div><section class="world ${state.solved?'solved':''}" data-ga-world data-ga-art-stage data-ga-world-surface>${scene(state)}<span class="world-corner">FIELD NOTES / ${String(state.level+1).padStart(2,'0')}</span>${state.solved?'<span class="restored-seal">本轮已验证 ✓</span>':''}</section>${feedback()}${state.solved?reflection(l):controls(l)}</div>
    <aside class="mission-column"><section class="mission"><span class="mission-eyebrow">修复委托 / ${String(state.level+1).padStart(2,'0')}</span><h2>这一次，试着……</h2><p>${l.mission}</p><div class="mission-rule">${icon('compass')}试运行不会扣分，随时可以重来。</div></section>${connections(l)}${mainChallengeLink(state)}${!state.solved?hints(l):'<section class="hint-panel"><div class="hint-heading">'+icon('book')+'<strong>发现已收进手册</strong></div><p>初次实验与变式各自留下记录；后续任务会真正调用先前的关系和资源。验证记录不是学习效果评定。</p></section>'}<details class="source-note"><summary>这一关的教材线索</summary><p>人教版数学${regions[l.region].grade}<br>${l.source.chapter}<br>教材正文第${l.source.pages}页</p><small>关卡为原创情境，未复用教材插图。</small></details></aside></div></main></div>`;
}

function knowledgeRoutes(){
  const stop=i=>{
    const verified=state.records[i].length,unlocked=isUnlocked(state,i);
    const missing=nodes[i].requires.filter(p=>!state.completed.includes(p));
    return action(`visit-${i}`,`<span>${levels[i].title}</span><em>${levels[i].topic}</em><small>${verified}/${roundCount(i)} 轮验证${!unlocked?' · 先完成 '+missing.map(p=>levels[p].title).join('、'):''}</small>`,'strand-stop',!unlocked);
  };
  return `<section class="knowledge-routes" aria-label="三条知识主线">${strands.map(strand=>{
    const layers=strand.layers||strand.stations.map(i=>[i]);
    return `<article class="knowledge-strand"><h3>${strand.name}</h3><p>${strand.idea}</p><ol>${layers.map(layer=>`<li class="strand-layer ${layer.length>1?'fork':''}">${layer.map(stop).join('')}</li>`).join('')}</ol></article>`;
  }).join('')}</section>`;
}
function mapDialog(){
  const facts=worldFacts(state);
  return `<div class="map-dialog"><div class="eyebrow">不按页码赶路，沿着关系探索</div><h2 id="dialog-title">让上一次发现，成为下一次的工具。</h2><p class="dialog-lead">三条知识主线相互交汇。关键站先发现关系、再验证变式，全部验证后才解锁下游。开放入口可自由选择；主线换站会重置未提交方案，探索来信另存草稿。工序、三角形、对称等保留为独立支线，不强行串成同一概念。</p>${labLaunch(state,true)}${knowledgeRoutes()}<section class="world-ledger" data-world-ledger><h3>已经改变的群岛</h3>${facts.length?`<ul>${facts.map(f=>`<li>${esc(f.text)}</li>`).join('')}</ul>`:'<p>设施要亲手完成全部实验，才会在这里投入使用。</p>'}</section><div class="map-content"><div class="map-art">${archipelago(state.completed)}</div><div class="map-regions">${regions.map((r,i)=>`<section><h3 style="color:${r.color}">${icon(r.icon)}${r.name}<small>${r.grade}</small></h3><div class="map-levels">${levels.filter(l=>l.region===i).map((l,ordinal)=>{
    const missing=nodes[l.id].requires.filter(p=>!state.completed.includes(p));
    return action(`visit-${l.id}`,`<span>${ordinal+1}</span><span class="map-stop-name">${l.title}<small>${missing.length?'前置：'+missing.map(p=>levels[p].title).join('、'):state.records[l.id].length+'/'+roundCount(l.id)+' 轮已验证'}</small></span><b>${state.completed.includes(l.id)?'✓':isUnlocked(state,l.id)?'→':'锁定'}</b>`,'map-level',!isUnlocked(state,l.id));
  }).join('')}</div></section>`).join('')}</div></div></div>`;
}

function journalDialog(){
  const recorded=levels.filter(l=>state.records[l.id].length);
  return `<div class="journal-dialog"><div class="eyebrow">不是答案集，是你的发现集</div><h2 id="dialog-title">关系是怎样连起来的</h2><p class="dialog-lead">主线 ${state.records.flat().length} / ${mainRounds} 次实验已验证，${state.completed.length} / ${mainSize} 站完成。每轮保留首次成功方案与提示使用层数；这些是操作证据，不等同于已经掌握。${state.legacyCompleted.length?`另保留旧版 ${state.legacyCompleted.length} 站历史足迹。`:''}</p>${labJournal(state,notes,esc)}${!recorded.length?'<div class="empty-journal">'+icon('book')+'<h3>主线笔记还在等你的第一次尝试。</h3><p>先观察，再试着解释数量之间的关系。</p></div>':recorded.map(base=>{
    const i=base.id,l=resolveLevel(i,{...state,level:i,stage:state.records[i].length-1});
    return `<article class="journal-entry"><span>${regions[l.region].name} / ${state.records[i].length}/${roundCount(i)} 轮验证</span><h3>${l.title}</h3><p>${l.explanation}</p><blockquote>${l.bridge}</blockquote><div class="evidence-list">${state.records[i].map((record,stage)=>`<p>第${stage+1}轮 · ${stage?'变式验证':'初次实验'} · 主动打开${record.hints}层提示</p>`).join('')}</div>${notes[i]?`<p class="personal-note">我的话：${esc(notes[i])}</p>`:''}${action(`visit-${i}`,'回到这里再试试','text-button')}</article>`;
  }).join('')}</div>`;
}

function modal(){
  if(!overlay&&!state.paused)return '';
  let body='';
  if(state.paused)body=`<div class="compact-dialog"><span class="dialog-symbol">${icon('pause')}</span><h2 id="dialog-title">让思考歇一会儿。</h2><p>你的方案和发现都还在这里。<br>准备好了，我们再出发。</p>${action('pause','继续探索','primary large')}${ui('return-title','返回启航页（保留已完成的发现）','text-button')}</div>`;
  else if(overlay==='resume')body=`<div class="compact-dialog"><span class="dialog-symbol">${icon('boat')}</span><h2 id="dialog-title">欢迎回到群岛。</h2><p>主线修复 ${state.completed.length} 站，探索交付 ${labProgress(state).core} 次。<br>上次停在「${exploring()?labTitle(state.exploration.active):levels[state.level].title}」。</p>${ui('continue','带着发现，继续航行','primary large')}${ui('confirm-new','重新开始整个旅程','text-button')}</div>`;
  else if(overlay==='confirm-new')body=`<div class="compact-dialog"><h2 id="dialog-title">重新写一本航行手册？</h2><p>这会清除本机的关卡进度与自由笔记，<br>重新从第一座岛出发。</p>${ui('new','确认清除并重新开始','primary')}${ui('continue','保留我的发现','secondary')}</div>`;
  else if(overlay==='map')body=mapDialog();
  else if(overlay==='labs')body=labAtlas(state,atlasTab);
  else if(overlay==='record')body=recordDialog(state,recordKey,recordStep);
  else body=journalDialog();
  return `<div class="modal-backdrop"><section class="modal ${['map','labs'].includes(overlay)?'wide':''}" role="dialog" aria-modal="true" aria-labelledby="dialog-title">${!state.paused?ui('close',icon('close'),'close-button icon-button','关闭窗口'):''}${body}</section></div>`;
}

function render(focusAction){
  const keep=exploring()&&app.querySelector('.lab-page')?.dataset.lab===state.exploration.active;
  const opened=keep ? [...app.querySelectorAll('details[data-stay][open]')].map(el=>el.dataset.stay) : [];
  if(focusAction==='lab-pin')opened.push('compare');
  const previous=app.querySelector('.modal');
  const modalScroll=overlay && previous?.dataset.kind===overlay ? previous.scrollTop : 0;
  app.dataset.paused=String(state.paused||!!overlay);
  let flowState='playing';
  if(state.screen==='title')flowState='ready';
  else if(state.paused)flowState='paused';
  else if(state.screen==='complete')flowState='ended';
  document.documentElement.dataset.gaState=flowState;
  const body=exploring()?labPage(state,esc(notes[noteKey()]||''),sailing!==null):state.screen==='title'?welcome():play();
  const warning=!storageOK?'浏览器无法保存进度，请勿关闭页面。':recovered?'部分来信未通过核对。已保留有效进度、可用草稿和笔记。':'';
  app.innerHTML=`${header()}${warning?`<p class="storage-banner" role="alert">${warning}</p>`:''}${body}<footer class="page-footer"><span>数境修复事务所 · 每一种思考，都有回声。</span><span>离线可玩 / 无需登录</span></footer>${modal()}`;
  for(const name of opened)app.querySelector(`[data-stay="${name}"]`)?.setAttribute('open','');
  document.title=state.screen==='title'?'数境修复师':(exploring()?labTitle(noteKey()):levels[state.level].title)+' · 数境修复师';
  if(focusAction)app.querySelector(`button[data-ga-action="${focusAction}"]:not(:disabled)`)?.focus({preventScroll:true});
  if(overlay||state.paused){
    for(const el of app.querySelectorAll('.play-layout,.welcome,.lab-page,.topbar'))el.inert=true;
    const dialog=app.querySelector('.modal');
    dialog.dataset.kind=overlay||'paused';
    dialog.scrollTop=modalScroll;
    dialog.querySelector('button')?.focus({preventScroll:true});
  }
}

app.addEventListener('click',e=>{
  const target=e.target.closest('[data-ga-action],[data-ui]');if(!target||target.disabled)return;
  e.preventDefault();
  if(target.dataset.gaAction){apply(target.dataset.gaAction);return;}
  const id=target.dataset.ui;
  if(id==='sail'){toggleSailing();return;}
  stopSailing();
  if(id==='labs'){
    const t=exploring()?labTasks[taskId(noteKey())]:null;
    atlasTab=({'回访':1,'委托':2,'进阶':3})[t?.kind]??0;
    overlay='labs';render();
  }else if(id.startsWith('atlas-')){
    atlasTab=Number(id.slice(6));overlay='labs';render();
    app.querySelector('.modal').scrollTop=0;
    app.querySelector(`.modal [data-ui="${id}"]`)?.focus({preventScroll:true});
  }else if(id==='record-next'||id==='record-back'){
    recordStep=Math.max(0,Math.min(recordStep+(id==='record-next'?1:-1),labWork(state,recordKey).proof.events.length));
    render();app.querySelector(`[data-ui="${id}"]`)?.focus({preventScroll:true});
  }else if(id.startsWith('record-')){
    recordKey=id.slice(7);
    recordStep=labWork(state,recordKey).proof.events.length;
    overlay='record';render();
  }else if(id==='start'){apply('start');}
  else if(id==='return-title'){returnTitle();}
  else if(id==='map'||id==='journal'){overlay=id;render();}
  else if(id==='close'||id==='continue'){overlay=null;render();}
  else if(id==='confirm-new'){overlay=id;render();}
  else if(id==='new'){state=createState(seed);recovered=false;notes={};try{localStorage.removeItem(NOTES);}catch{}persist();overlay=null;render();}
  else if(id==='sound'){sound=!sound;tone();render();}
});
app.addEventListener('input',e=>{
  const input=e.target;
  if(input.dataset.labSlider){
    stopSailing();
    if(exploring()&&!overlay&&!state.paused)previewSlider(app,state,input);
    return;
  }
  if(input.id!=='note')return;
  notes[noteKey()]=input.value.slice(0,2000);
  try{localStorage.setItem(NOTES,JSON.stringify(notes));}catch{storageOK=false;}
});
app.addEventListener('change',e=>{
  const input=e.target;
  if(input.matches('[data-record-step]')){
    recordStep=Number(input.value);render();
    app.querySelector('[data-record-step]')?.focus({preventScroll:true});
  }else if(input.dataset.labSlider&&!overlay&&!state.paused){
    const key=input.dataset.labSlider;
    apply(`lab-${key}-${input.value}`);
    app.querySelector(`.lab-canvas [data-lab-slider="${key}"], .steps-panel [data-lab-slider="${key}"]`)?.focus({preventScroll:true});
  }
});
bindPieceDrag(app,apply);

document.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&(overlay||state.paused)){
    const focusable=[...app.querySelectorAll('.modal button:not(:disabled),.modal textarea,.modal input:not(:disabled),.modal summary')];const first=focusable[0],last=focusable.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;
  }
  if(e.key==='Escape'){
    e.preventDefault();if(overlay){overlay=null;render();}else if(state.screen!=='title')apply('pause');return;
  }
  if(e.key.toLowerCase()==='r'&&(state.paused||state.screen==='complete')&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();returnTitle();return;}
  if(e.key.toLowerCase()==='o'&&!overlay&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();apply('wait');return;}
  if(overlay||state.paused||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.toLowerCase()==='h'){e.preventDefault();apply('hint');}
  if(e.key.toLowerCase()==='z'){e.preventDefault();apply('undo');}
  if(e.key==='Enter'&&e.target===document.body){e.preventDefault();apply(state.screen==='title'?'start':(exploring()?labSnapshot(state).solved:state.solved)?'next':'check');}
  if(e.key===' '&&state.screen==='title'&&e.target===document.body){e.preventDefault();apply('start');}
});

window.__GA__={
  version:1,
  reset(newSeed=1){stopSailing();state=createState(newSeed);recovered=false;overlay=null;persist();render();return this.state();},
  state:()=>structuredClone(state),status:()=>state.screen==='complete'?'won':'playing',
  legalActions:()=>legalActions(state),step(a){apply(typeof a==='string'?a:a?.id);return this.state();},
  progress:()=>state.completed.length/mainSize,snapshot:()=>structuredClone(state),
  explorationProgress:()=>labProgress(state),
  currentExperiment:()=>{
    if(!exploring())return null;
    const {key,v,solved,issue,w}=labSnapshot(state);
    return {key,values:structuredClone(v),solved,feedback:issue,hintTier:w.hints,step:w.cursor};
  },
  restore(s){const clean=restoreSave(s);if(!clean)throw new Error('无效的游戏快照');stopSailing();state=clean;overlay=null;persist();render();},
  actionTags:a=>(typeof a==='string'?a:a?.id)!=='check'?[]:exploring()?
    [`content:${taskId(noteKey())}`,`exploration:${taskId(noteKey())}`]:[`content:${levels[state.level].kind}`,`K${state.level+1}:${evaluate(state.level,state.values,state).won?'follow':'violate'}`],
  phase:()=>exploring()?`explore-${noteKey()}`:`island-${state.level+1}-round-${state.stage+1}`
};
render();window.__GA_READY__=true;
