import {levels,regions} from '../levels.mjs';
import {icon} from '../scenes.mjs';
import {stations,tasks,detours,coreIds,extraIds,returnIds,thinkingRoutes,challengeIds,mainChallenge} from './catalog.mjs';
import {
  available,context,delivered,hasProof,labProgress,labWork,personal,preferred,
  recommendation,replay,snapshot,taskId
} from './expedition.mjs';
import {illustration} from './art.mjs';
import {badge,caption,label,mailIcon,navigate,row,toggleButton,toolkit} from './widgets.mjs';
import {gardenViews} from './garden-view.mjs';
import {routeViews} from './routes-view.mjs';
import {workshopViews} from './workshop-view.mjs';
import {timeViews} from './time-view.mjs';
import {spaceViews} from './space-view.mjs';
import {challengeViews} from './challenge-view.mjs';

const views = {...gardenViews,...routeViews,...workshopViews,...timeViews,...spaceViews,...challengeViews};
export const renderModel = (p,readOnly) => views[p.t.id](p,toolkit(p,readOnly));
const ui = (name,content,cls='text-button') => `<button data-ui="${name}" class="${cls}">${content}</button>`;
const act = (name,content,cls='secondary',disabled=false) =>
  `<button data-ga-action="${name}" class="${cls}" ${disabled?'disabled':''}>${content}</button>`;
const keysOf = id => [id,id+'-mine'];
const sourceName = key => personal(key) ? '我的图纸' : tasks[taskId(key)].main!==undefined ? '样板' : '群岛实验';
export const labTitle = key => tasks[taskId(key)].title;
export const totalStations = stations.length;
export const totalCore = coreIds.length;

export function challengeLink(s,id){
  const t=tasks[id];
  if(!t)return '';
  return navigate(preferred(s,id),`<span class="challenge-star">✧</span><span>${delivered(s,id)?'重玩进阶':'直接挑战'} · ${t.title}</span>${icon('arrow')}`,'challenge-link');
}
export const mainChallengeLink=s=>challengeLink(s,mainChallenge(s.level));

export function labLaunch(s,compact=false) {
  const p = labProgress(s);
  if (compact) return ui('labs',`${mailIcon}<span>探索来信</span><b>${p.core}/${coreIds.length}</b>`,'lab-launch-mini');
  return `<div class="lab-launch">
    ${ui('labs',`${mailIcon}<span>探索来信<small>${p.core ? `已核验 ${p.core}/${coreIds.length} 次活动`:'独立入口 · 可以从摆树、巡桥开始'}</small></span>${icon('arrow')}`,'open-labs')}
    ${ui('atlas-3',`✧　直接进入进阶挑战　${p.challenges}/${challengeIds.length} ${icon('arrow')}`,'challenge-link')}
    ${s.exploration.last ? navigate(s.exploration.last,`继续「${labTitle(s.exploration.last)}」`,'text-button last-letter'):''}
  </div>`;
}

function lockedReason(s,key) {
  const t = tasks[taskId(key)];
  if (t.id === 'guest' && !s.exploration.gift) return '等朋友交来海图';
  if (personal(key) && !s.completed.includes(t.main)) return `先在「${levels[t.main].title}」部署`;
  if (t.before) return `先完成「${tasks[t.before].title}」${personal(key) && ['patrol','triple'].includes(t.id)?'的个人图':''}`;
  return '等待图纸';
}
function destination(s,id,num='') {
  const t = tasks[id], key = preferred(s,id);
  const enabled = available(s,key), w = labWork(s,key);
  const done = delivered(s,id);
  const status = !enabled ? lockedReason(s,key) : w?.proof ? '已交付 · 可重玩' :
    w?.events.length ? '继续草稿' : personal(key) ? '我的图纸' : done ? '另有已交付图纸' : '';
  return act(`explore-${key}`,`<span class="stop-no">${num}</span><span>${t.title}${status?`<small>${status}</small>`:''}</span>
    <b>${done?'✓':enabled?'→':'◇'}</b>`,'lab-stop '+(done?'is-done':''),!enabled);
}

function discoveryCards(s) {
  return `<div class="lab-entry-strip"><span>想从小图开始？</span>
    ${navigate('six','摆 6 格小花园','lab-key')}${navigate('bank','给堤岸栽树','lab-key')}${navigate('garage','帮车库换车','lab-key')}
  </div>
  <div class="lab-cards">${stations.map(st => `<article class="station-card">
    <div class="station-image">${illustration(st.art)}<span>NO. ${st.number}</span></div>
    <div class="station-heading"><h3>${st.name}</h3><small>${regions[st.region].name}</small></div>
    ${st.rounds.map((id,i) => destination(s,id,i+1)).join('')}</article>`).join('')}</div>`;
}
function returnCards(s) {
  return `<div class="return-grid">${returnIds.map((id,i) => `<article class="return-card">
    <div class="return-image">${illustration(tasks[id].art)}</div>
    <div><span>${tasks[id].place}</span>${destination(s,id,`0${i+1}`)}</div></article>`).join('')}</div>`;
}
function optionalCards(s) {
  return `<div class="extra-grid">${detours.map((group,i) => `<article class="bonus-board">
    ${illustration(['patch','light','bridge'][i])}<h3>${group.name}</h3>
    ${i === 0 ? caption('“两张绿洲图用水一样，为什么木工说围栏不够？”') +
      destination(s,'fence','✉') : i === 2 ? caption('在同一台设备上交接海图。下一位玩家只拿到原图。') : ''}
    ${group.ids.map((id,j) => destination(s,id,j+1)).join('')}</article>`).join('')}</div>`;
}
function challengeCards(s){
  return `<div class="expert-grid">${stations.map(st=>{
    const key=st.challenge,t=tasks[key];
    return `<article class="expert-card">
      <div>${illustration(st.art)}</div>
      <div><p>${st.name}　·　${t.label}</p>${destination(s,key,'✧')}</div>
    </article>`;
  }).join('')}</div>`;
}
export function labAtlas(s,tab) {
  const p = labProgress(s), last = s.exploration.last;
  const titles = [`探索站 ${p.stations}/${stations.length}`,`回访 ${p.visits}/${returnIds.length}`,`委托 ${p.extra}/${extraIds.length}`,`进阶 ${p.challenges}/${challengeIds.length}`];
  const copy = [
    '每站有两封信。先试一试，再看看条件变了会怎样。可以从任意一站出发，草稿会留在本机。',
    '完成一站的两次探索，会有一封来自别处的回信。不必按编号回访，换个地方也能用上以前的发现。',
    '随时来一局，或沿绿洲来信接着查图纸。自由委托单独记，不影响主线和探索站进度。',
    '可以直接挑战，无需先通关。每封信都要交一组证据，找全可行方案、排除其他可能，或说明为什么已经最优。'
  ];
  return `<div class="lab-atlas">
    <div class="eyebrow">${mailIcon} 群岛邮路 · 已交付 ${p.core}/${coreIds.length}</div>
    <div class="atlas-title"><h2 id="dialog-title">${p.complete?'群岛的回信都收齐了':'探索来信'}</h2>
      ${last ? navigate(last,'继续「'+labTitle(last)+'」','text-button'):''}
    </div>
    <nav class="atlas-tabs" aria-label="来信类型">${titles.map((title,i) =>
      `<button data-ui="atlas-${i}" aria-pressed="${tab===i}">${title}</button>`).join('')}</nav>
    <p class="dialog-lead">${copy[tab]}</p>${[discoveryCards,returnCards,optionalCards,challengeCards][tab](s)}
    <div class="atlas-foot">${ui('map','查看主线航图')}${ui('journal','打开我的发现手册')}</div>
  </div>`;
}

function sourcePanel(s,p) {
  const {t,c,key} = p;
  if (t.main === undefined) return '';
  const mine = personal(key), other = mine ? t.id : t.id+'-mine';
  const origin = mine ? `来自「${levels[t.main].title}」的已部署副本。` : '使用样板，可以独立探索。';
  const detail = t.id === 'rope' ? `这次逐卷裁 ${c.rolls} 卷。` : t.id === 'cut' ?
    `上边向右错开 ${c.field.shift} 米。` : t.id === 'basins' ?
    '第一轮和第二轮图纸都保留了。' : ['patrol','triple'].includes(t.id) ? '使用首次交付的图 B。' : '底图为 4 行 5 列。';
  return `<section class="source-panel"><strong>${sourceName(key)}</strong>
    <p>${origin}${detail} 两种图纸分别留稿，不消耗主线物资。</p>
    ${available(s,other) ? navigate(other,`切到${sourceName(other)} ${icon('arrow')}`,'text-button') :
      caption(`个人图纸 · ${lockedReason(s,other)}`)}</section>`;
}
function hintsPanel(w,t) {
  return `<section class="hint-panel lab-hints"><div class="hint-heading">${icon('hint')}<strong>换个角度想</strong><span>${w.hints}/3</span></div>
    ${w.showing ? t.hints.slice(0,w.hints).map((h,i) => `<div class="hint-item"><span>0${i+1}</span><p>${h}</p></div>`).join('') : ''}
    ${w.hints<3?act('hint',w.hints ? '再看一个问题':'我想听个问题','hint-button'):''}
    ${w.hints?act('lab-hints',w.showing?'收起提示':'展开已看提示','text-button'):''}</section>`;
}

function quickTools({w,solved}) {
  if (solved) return '';
  return `<div class="lab-tools">
    ${act('undo',`${icon('undo')}<span>撤销</span>`,'secondary',!w.cursor)}
    ${act('lab-redo',`<span class="flipped">${icon('undo')}</span><span>重做</span>`,'secondary',w.cursor===w.events.length)}
    ${act('lab-pin',w.pin?'更新对照图':'留作对照','secondary')}
    ${act('retry','重置','text-button')}
    ${act('check',`交付验证 ${icon('arrow')}`,'primary')}
  </div>`;
}
function historyPanel({w,solved}) {
  if (solved || (!w.events.length&&!w.proof)) return '';
  return `<details class="steps-panel" data-stay="steps"><summary>回看步骤 · 第 ${w.cursor} / ${w.events.length} 步</summary>
    ${w.events.length ? `<label class="lab-slider"><span>拖到任一步继续。改动后，后面的步骤会被替换。</span>
      <input aria-label="回到已做的步骤" type="range" min="0" max="${w.events.length}" value="${w.cursor}" data-lab-slider="go"></label>`:''}
    ${w.proof ? toggleButton('lab-original','查看首次交付') : ''}</details>`;
}

function comparison(p) {
  const {w,t,c,key,solved} = p;
  if (!w.pin || solved) return '';
  const v = replay(t,c,w.pin);
  return `<details class="lab-compare" data-stay="compare">
    <summary>对照图 · ${t.title} · ${sourceName(key)} · 第 ${w.pin.length} 步</summary>
    ${caption('保存时　'+t.model.facts(v,c))}${caption('现在　'+t.model.facts(p.v,c))}
    <div class="pinned-view" inert>${renderModel({...p,v,playing:false},true)}</div>
    ${act('lab-recall','取回对照图继续做','secondary')}</details>`;
}
const continuation = {fence:'patrol',patrol:'quote',repair:'maker',maker:'guest',garage:'canopy',tour:'circuit',beacon:'signals'};
function reflection(s,p,note) {
  const {w,t,key} = p, next = recommendation(s);
  const special = continuation[t.id];
  const extra = special && (personal(key) && special === 'patrol' ? 'patrol-mine' : preferred(s,special));
  const progress = labProgress(s);
  return `<section class="reflection lab-reflection">
    <div class="reflection-label">${icon('leaf')}${t.kind}已交付 · ${w.proof.events.length} 步首次记录</div>
    <h3>${t.method}</h3><p>${t.lesson}</p>
    <details class="other-method"><summary>看看另一种做法</summary><p>${t.another}</p></details>
    ${t.kind==='进阶' ? `<p class="core-finished">已交付 ${progress.challenges} / ${challengeIds.length} 份进阶档案${progress.challenges===challengeIds.length?' · 全部进阶挑战完成':''}</p>` :
      progress.complete ? `<p class="core-finished">八座探索站与八次回访都已验证。主线、进阶挑战和自由委托仍然可以继续探索。</p>` : ''}
    <label class="note-label" for="note">写给下次自己的话 <small>可选 · 仅保存在本机</small></label>
    <textarea id="note" maxlength="2000" placeholder="我留下这张图，因为……">${note}</textarea>
    <div class="success-actions">${act('retry','换个方案再试')}
      ${next ? act('next',`前往「${labTitle(next)}」${icon('arrow')}`,'primary'):ui('labs','查看来信','primary')}</div>
    ${t.id === 'maker' ? `<div class="handoff">${caption('接下来请把设备交给朋友。发送新图会替换上一次的朋友挑战。')}${act('lab-pass','藏起我的走法，交给朋友','primary')}</div>` :
      extra && available(s,extra) && extra !== next ? navigate(extra,'也可以去「'+labTitle(extra)+'」') : ''}
    ${row(ui('record-'+key,'回放首次交付')+act('lab-pin',w.pin?'更新对照图':'留作下次对照','text-button'))}</section>`;
}

export function labPage(s,note,playing) {
  const p = {...snapshot(s),playing};
  const {t,w,c,v,solved,key,issue} = p;
  const station = stations.find(x => x.number === t.station);
  const counts=labProgress(s);
  const progressText=t.kind==='进阶'?`${counts.challenges} / ${challengeIds.length} 项进阶挑战`:
    t.kind==='委托'?`${counts.extra} / ${extraIds.length} 项自由委托`:`${counts.core} / ${coreIds.length} 次核心活动`;
  const spot = t.kind === '探索' ? `${station.name} · 第 ${t.round+1} 封 / 共 ${station.rounds.length} 封` :
    t.place || '群岛事务所 · 自由委托';
  const back = {title:'回启航页',playing:'回主线现场',complete:'回主线终点'}[s.exploration.back];
  return `<main class="lab-page" data-lab="${key}">
    <div class="lab-crumb">
      ${ui('labs',mailIcon+' 所有来信')}${act('lab-exit',back,'text-button')}
      <span>${progressText}</span>
    </div>
    <header class="lab-title"><div><div class="eyebrow">${spot}</div><h1>${t.title}</h1></div>
      ${badge(`${t.kind} · ${sourceName(key)}`)}</header>
    <div class="lab-layout">
      <section class="lab-instructions">
        <div class="mission"><span class="mission-eyebrow">群岛来信　/　${t.kind}</span><p>${t.mission}</p></div>
        ${station&&t.kind!=='进阶'?challengeLink(s,station.challenge):''}
        ${t.kind==='进阶'?navigate(station.rounds[0],`试试基础场景 · ${station.name}`,'text-button practice-link'):''}
        ${sourcePanel(s,p)}
        ${!solved ? hintsPanel(w,t):''}
        <details class="source-note" data-stay="source"><summary>这一封的教材线索</summary>
          <p>《王朝霞数学思维训练超详解》<br>${t.source}</p><small>采用正文印刷页码，场景与参数为原创。</small></details>
      </section>
      <div class="lab-experiment">
        <section class="lab-world ${solved?'lab-solved':''}" data-ga-world data-ga-world-surface data-ga-art-stage>
          <div class="lab-canvas ${t.art}-canvas">${renderModel(p)}</div>
          <div class="lab-facts" aria-live="polite">${t.model.facts(v,c)}</div>
        </section>
        ${issue ? `<div class="feedback thinking" role="status" data-ga-feedback>${issue}</div>`:''}
        ${solved ? reflection(s,p,note) : quickTools(p)+historyPanel(p)+comparison(p)}
        <p class="lab-storage">${w.checks?`已提交 ${w.checks} 次 · `:''}${w.proof&&!solved?'重玩只作实验，首次交付已留存。':'不计时，可撤销。草稿和对照图分开保存。'}</p>
      </div>
    </div>
  </main>`;
}

function labRecord(s,key,notes,escape) {
  const t = tasks[taskId(key)], w = labWork(s,key);
  const c = context(s,key), v = replay(t,c,w.proof.events);
  return `<article class="journal-entry lab-record">
    <span>${t.kind} · ${sourceName(key)} · ${w.proof.events.length} 步 · 看过 ${w.proof.hints} 层提示</span>
    <h3>${t.title}</h3><p>${t.lesson}</p><blockquote>${t.model.facts(v,c)}${w.proof.tools.length ? '<br>用过 '+w.proof.tools.join('、'):''}</blockquote>
    ${notes[key]?`<p class="personal-note">我的话　${escape(notes[key])}</p>`:''}
    ${ui('record-'+key,'回放首次交付')}${navigate(key,'回到现场')}</article>`;
}
export function labJournal(s,notes,escape) {
  const p = labProgress(s);
  const written = [...coreIds,...extraIds,...challengeIds,'guest'].flatMap(keysOf).filter(key => hasProof(s,key));
  return `<section class="lab-journal"><h3>探索来信</h3>
    <p class="dialog-lead">${p.stations} / ${stations.length} 站 · ${p.rounds} 次探索 · ${p.visits} 次回访 · ${p.extra} 次自由委托 · ${p.challenges} 次进阶</p>
    ${written.length ? `<p class="dialog-lead">按亲手试过的方法回看。每份图纸保留第一次交付时的操作。</p>
      ${thinkingRoutes.map(([name,ids]) => {
        const keys = written.filter(key => ids.includes(taskId(key)));
        return keys.length ? `<details class="route-records"><summary>${name}　${keys.length} 份</summary>${keys.map(k => labRecord(s,k,notes,escape)).join('')}</details>` : '';
      }).join('')}`:
      ui('labs','去收第一封信 '+icon('arrow'))}
    </section>`;
}

export function recordDialog(s,key,step) {
  const t = tasks[taskId(key)], w = labWork(s,key), c = context(s,key);
  const v = replay(t,c,w.proof.events,step);
  const last = w.proof.events.length;
  return `<div class="record-dialog">
    <div class="eyebrow">${sourceName(key)} · 首次交付回放</div><h2 id="dialog-title">${t.title}</h2>
    ${caption(t.mission)}
    <label class="lab-slider"><span>第 ${step} 步 / 共 ${last} 步<b>只读</b></span>
      <input type="range" data-record-step aria-label="回放步骤" min="0" max="${last}" value="${step}"></label>
    ${row(ui('record-back','上一步','secondary')+ui('record-next','下一步','secondary')+ui('journal','发现手册'))}
    <div class="pinned-view" inert>${renderModel({t,v,c,solved:true},true)}</div>
    ${caption(t.model.facts(v,c))}</div>`;
}
