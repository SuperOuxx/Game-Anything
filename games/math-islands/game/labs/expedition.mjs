import {deployed} from '../journey.mjs';
import {challengeIds, coreIds, extraIds, itinerary, returnIds, stationIds, stations, tasks} from './catalog.mjs';

export const newExpedition = () => ({version:1, active:null, back:null, last:null, work:{}, gift:null});
const newWork = () => ({
  events:[], cursor:0, pin:null, checks:0, checked:false, proof:null,
  hints:0, showing:false, tools:[]
});
const sampleLand = [...'11100111100111000011'].map(Number);
const sampleTanks = [{length:4,width:2,height:3},{length:3,width:2,height:4}];
const mineKey = id => id+'-mine';
export const taskId = key => key.replace(/-mine$/,'');
export const personal = key => key.endsWith('-mine');
export const labWork = (s,key) => s.exploration.work[key];
export const hasProof = (s,key) => !!labWork(s,key)?.proof;
export const delivered = (s,id) => hasProof(s,id) || hasProof(s,mineKey(id));
const contextual = ['patrol','triple'];
const known = key => typeof key === 'string' && /^[a-z]+(-mine)?$/.test(key) &&
  Object.hasOwn(tasks,taskId(key)) && (!personal(key) || tasks[taskId(key)].main !== undefined);

export function available(s,key) {
  if (!known(key)) return false;
  const id = taskId(key), t = tasks[id];
  if (id === 'guest' && !s.exploration.gift) return false;
  if (personal(key) && !deployed(s,t.main)) return false;
  if (contextual.includes(id)) return hasProof(s,personal(key) ? mineKey(t.before) : t.before);
  return !t.before || delivered(s,t.before);
}

export function preferred(s,id) {
  const mine = mineKey(id);
  if (available(s,mine)) {
    if (labWork(s,id)?.events.length && !hasProof(s,id) && !labWork(s,mine)) return id;
    return mine;
  }
  return id;
}

export function labProgress(s) {
  const count = ids => ids.filter(id => delivered(s,id)).length;
  const rounds = count(stationIds), visits = count(returnIds);
  return {
    stations:stations.filter(station => station.rounds.every(id => delivered(s,id))).length,
    rounds, visits, core:rounds+visits, extra:count(extraIds), challenges:count(challengeIds),
    complete:rounds+visits === coreIds.length
  };
}

export function recommendation(s) {
  const id = taskId(s.exploration.active || s.exploration.last || '');
  if (challengeIds.includes(id)) {
    const remaining=challengeIds.find(k=>!delivered(s,k));
    if(remaining)return remaining;
  }
  const place = stations.find(st => st.rounds[0] === id);
  const second = place?.rounds[1];
  if (second && available(s,second) && !delivered(s,second)) return preferred(s,second);
  const next = [...itinerary,...extraIds,...challengeIds].find(k => available(s,preferred(s,k)) && !delivered(s,k));
  return next && preferred(s,next);
}

// Copies of deployed materials, never references to editable drafts.
// A sample task always replays with the same sample even after a new deployment.
export function context(s,key) {
  const id = taskId(key), mine = personal(key);
  const c = {
    seed:Math.abs(s.seed%60),
    machine:Math.abs(s.seed%2),
    field:mine && id === 'cut' ? deployed(s,8) : {shift:2,height:4},
    land:mine && tasks[id].main === 14 ? deployed(s,14).tiles : sampleLand,
    tanks:mine && id === 'basins' ? s.records[11].map(r => r.values) : sampleTanks,
    rolls:mine && id === 'rope' ? deployed(s,6).rolls : 2
  };
  const source = name => mine ? mineKey(name) : name;
  if (contextual.includes(id)) c.fence = proofValues(s,source('fence')).tiles;
  if (id === 'triple') c.patrol = proofValues(s,source('patrol'));
  if (id === 'guest') c.gift = replay(tasks.maker,{},s.exploration.gift).base;
  return c;
}

export function replay(task,c,events,limit = events.length,validate = false) {
  const model = task.model, v = model.init(c);
  for (let i=0; i<limit; i++) {
    const op = events[i];
    if (validate && (typeof op !== 'string' || !model.moves(v,c).includes(op))) return null;
    model.act(v,op,c);
  }
  return v;
}
export function proofValues(s,key) {
  return replay(tasks[taskId(key)],context(s,key),labWork(s,key).proof.events);
}
export function snapshot(s,key = s.exploration.active) {
  const t = tasks[taskId(key)], w = labWork(s,key), c = context(s,key);
  const v = replay(t,c,w.events,w.cursor);
  const issue = w.checked ? t.model.issue(v,c) : null;
  return {key,t,w,c,v,issue,solved:issue === ''};
}

export function labVisits(s) {
  return Object.values(tasks).flatMap(t => [t.id,mineKey(t.id)]
    .filter(key => available(s,key))
    .map(key => ({id:'explore-'+key,type:'explore',label:t.title+(personal(key)?' · 我的图纸':'')})));
}

export function labActions(s) {
  const {t,w,v,c,solved} = snapshot(s);
  const out = [];
  const add = (id,label) => out.push({id,label});
  if (!solved) {
    for (const op of t.model.moves(v,c)) add('lab-'+op,op);
    add('check','交付验证');
    if (w.hints < 3) add('hint','换个角度想');
    if (w.hints) add('lab-hints',w.showing ? '收起提示' : '展开提示');
    if (w.cursor) add('undo','撤销');
    if (w.cursor < w.events.length) add('lab-redo','重做');
    for (let i=0; i<=w.events.length; i++) add('lab-go-'+i,'回到第 '+i+' 步');
    if (w.pin) add('lab-recall','取回对照图');
  } else {
    if (recommendation(s)) add('next','下一封来信');
    if (t.id === 'maker') add('lab-pass','交给朋友');
  }
  add('lab-pin','留作对照');
  if (w.proof && !solved) add('lab-original','查看首次交付');
  add('retry','重新试试');
  add('lab-exit','返回原处');
  return out;
}

function openLab(s,key) {
  const x = s.exploration;
  if (!x.active) x.back = s.screen;
  x.active = x.last = key;
  x.work[key] ??= newWork();
  s.screen = 'exploring';
}

export function leaveLab(s) {
  const x = s.exploration;
  if (!x.active) return s;
  s.screen = x.back;
  x.back = x.active = null;
  return s;
}

// The event stream is the evidence. No submitted total, position, success
// flag or intermediate drawing is trusted when the game is reopened.
export function advanceLab(s,id) {
  if (id.startsWith('explore-')) openLab(s,id.slice(8));
  else if (id === 'lab-exit') leaveLab(s);
  else if (id === 'next') openLab(s,recommendation(s));
  else {
    const {w,t,c,v,solved} = snapshot(s);
    const tool = name => { if (!w.tools.includes(name)) w.tools.push(name); };
    const prefix = () => w.events.slice(0,w.cursor);
    if (id === 'check') {
      w.checks++;
      w.checked = true;
      if (t.model.issue(v,c) === '' && !w.proof) {
        w.proof = {events:prefix(),hints:w.hints,tools:[...w.tools]};
      }
    } else if (id === 'hint') {
      w.hints++;
      w.showing = true;
    } else if (id === 'lab-hints') w.showing = !w.showing;
    else if (id === 'lab-pin') { w.pin = prefix(); tool('对照图'); }
    else if (id === 'lab-pass') {
      s.exploration.gift = prefix();
      delete s.exploration.work.guest;
      openLab(s,'guest');
    } else if (id === 'retry') {
      Object.assign(w,{events:[],cursor:0,checked:false,showing:false});
      if (solved) Object.assign(w,{hints:0,tools:[]});
    } else if (id === 'lab-original') {
      Object.assign(w,{events:[...w.proof.events],cursor:w.proof.events.length,checked:true,showing:false});
    } else {
      w.checked = false;
      if (id === 'lab-recall') { w.events = [...w.pin]; w.cursor = w.events.length; }
      else if (id === 'undo' || id === 'lab-redo' || id.startsWith('lab-go-')) {
        w.cursor = id === 'undo' ? w.cursor-1 : id === 'lab-redo' ? w.cursor+1 : Number(id.slice(7));
        tool('回看步骤');
      } else {
        w.events = [...prefix(),id.slice(4)];
        w.cursor++;
      }
    }
  }
  return s;
}

const natural = n => Number.isSafeInteger(n) && n>=0;
const hintsOK = n => natural(n) && n<=3;
const validTools = tools => Array.isArray(tools) && tools.length <= 2 &&
  new Set(tools).size === tools.length && tools.every(t => ['对照图','回看步骤'].includes(t));
function validateWork(s,key,raw) {
  if (!raw || !available(s,key)) return false;
  const t = tasks[taskId(key)], c = context(s,key);
  const checkLog = events => Array.isArray(events) && replay(t,c,events,events.length,true);
  if (!checkLog(raw.events) || !natural(raw.cursor) || raw.cursor>raw.events.length ||
      !natural(raw.checks) || !hintsOK(raw.hints) || !validTools(raw.tools) ||
      typeof raw.showing !== 'boolean' || typeof raw.checked !== 'boolean' ||
      (raw.checked && !raw.checks) || (raw.pin !== null && !checkLog(raw.pin))) return false;
  const proof = raw.proof;
  if (proof !== null) {
    if (!proof || !hintsOK(proof.hints) || !validTools(proof.tools) || !raw.checks) return false;
    const evidence = checkLog(proof.events);
    if (!evidence || t.model.issue(evidence,c) !== '') return false;
  } else if (raw.checked && t.model.issue(replay(t,c,raw.events,raw.cursor),c) === '') return false;
  return true;
}

function restoreWork(s,key,raw,recover) {
  if (validateWork(s,key,raw)) return structuredClone(raw);
  if (!recover || !raw || !available(s,key)) return null;
  // A lost comparison must not invalidate a proved delivery. Conversely,
  // an earlier rule set can leave a playable draft with incomplete evidence.
  const unpinned={...raw,pin:null};
  if (validateWork(s,key,unpinned)) return structuredClone(unpinned);
  if (raw.proof && Array.isArray(raw.proof.events)) {
    const events=raw.proof.events;
    const first={...newWork(),events,cursor:events.length,checks:1,checked:true,
      proof:raw.proof,hints:raw.proof.hints,tools:raw.proof.tools};
    if (validateWork(s,key,first)) return structuredClone(first);
  }
  const draft={...raw,proof:null,checked:false};
  if (validateWork(s,key,draft)) return structuredClone(draft);
  return null;
}

export function restoreExpedition(s,data,recover=false) {
  if (data === undefined) return s.screen !== 'exploring';
  if (!data || data.version !== 1 || !data.work || typeof data.work !== 'object' ||
      Array.isArray(data.work) || (!recover && Object.keys(data.work).some(k => !known(k)))) return false;
  const x = s.exploration;
  if (data.gift !== null) {
    const v = Array.isArray(data.gift) && replay(tasks.maker,{},data.gift,data.gift.length,true);
    if (v && !tasks.maker.model.issue(v,{})) x.gift = [...data.gift];
    else if (!recover) return false;
  }
  // Registration order is topological, independent of when the player visited.
  for (const t of Object.values(tasks)) for (const key of [t.id,mineKey(t.id)]) {
    if (!Object.hasOwn(data.work,key)) continue;
    const work=restoreWork(s,key,data.work[key],recover);
    if (work) x.work[key]=work;
    else if (!recover) return false;
  }
  if (recover) {
    if (!delivered(s,'maker')) x.gift=null;
    if (known(data.last) && x.work[data.last]) x.last=data.last;
    if (s.screen==='exploring') {
      s.screen=data.back==='title'?'title':data.back==='complete'&&s.solved&&
        s.completed.length===s.records.length?'complete':'playing';
      s.paused=false;
    }
    return true;
  }
  if (x.gift && !delivered(s,'maker')) return false;
  if (data.last !== null && (!known(data.last) || !x.work[data.last])) return false;
  if (data.active !== null) {
    if (s.screen !== 'exploring' || data.active !== data.last || !known(data.active) ||
      !['title','playing','complete'].includes(data.back)) return false;
  } else if (data.back !== null || s.screen === 'exploring') return false;
  Object.assign(x,{active:data.active,back:data.back,last:data.last});
  return true;
}
