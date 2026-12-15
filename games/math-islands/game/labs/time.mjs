import {blank, choice, codes, eqSet, number, part, same, series, toggle} from './shared.mjs';

export const repeat = (unit, count) => series(count).map(i => unit[i%unit.length]);
export const strip = repeat([0,1,2],12);
export function strips(cuts) {
  const breaks = [0,...cuts.slice().sort((a,b) => a-b),strip.length];
  return breaks.slice(1).map((n,i) => strip.slice(breaks[i],n));
}
const pattern = {
  init: () => ({cuts:[], run:false}),
  moves: () => [...codes('cut',11,1),'run'],
  act(v,op) {
    v.run = op === 'run';
    if (!v.run) v.cuts = toggle(v.cuts,part(op));
  },
  issue(v) {
    if (!v.cuts.length) return '只有一条灯带，暂时没有两段能叠起来比较。';
    if (!v.run) return '把你剪下的第一段装上灯机试放一下。';
    const rows = strips(v.cuts);
    if (rows.some(row => row.length !== rows[0].length)) return '叠在一起时，几段灯带的末端没有对齐。';
    return same(repeat(rows[0],18), repeat(strip.slice(0,3),18)) ? '' : '灯机重放的信号和码头的记录不一致。';
  },
  facts: v => `剪成 ${v.cuts.length+1} 段 · 第一段 ${strips(v.cuts)[0].length} 拍 · ${v.run ? '已试放':'未试放'}`
};
export const machines = [[0,1],[0,1,0,1,2]];
export const lightAt = (machine,t) => machines[machine][(t-1)%machines[machine].length];
const beacon = {
  init: () => ({possible:[], seen:[], pick:-1, evidence:0}),
  moves: () => [...codes('allow',2), ...codes('probe',15,1), ...codes('pick',2)],
  act(v,op) {
    const i = part(op);
    if (op.startsWith('allow-')) v.possible = toggle(v.possible,i);
    else if (op.startsWith('probe-')) {
      v.evidence = i;
      if (!v.seen.includes(i)) v.seen.push(i);
    } else choice(v,op);
  },
  issue(v,c) {
    const possible = [0,1].filter(id => series(4).every(i => lightAt(id,i+1) === lightAt(c.machine,i+1)));
    if (!eqSet(v.possible,possible)) return '第一张单只根据最初四拍填写。检查有没有漏下或误收符合记录的灯机。';
    if (!v.evidence || lightAt(0,v.evidence) === lightAt(1,v.evidence)) return '这张观测单没法区分两台灯机。即使猜对了，也需要一拍能区分的记录。';
    return v.pick === c.machine ? '' : '签收的灯机与所选这一拍的观测不符。';
  },
  facts: v => `观测 ${v.seen.length} 拍 · 证据 ${v.evidence ? `第 ${v.evidence} 拍`:'待选'} · 签收 ${['甲','乙'][v.pick] || '—'}`
};

export const signalAt = t => t%2 === 1 ? (t+1)/2 : 11-t/2;
const signals = {
  init: () => ({group:0,marks:blank(8),numbers:[0,0],target:0}),
  moves: () => [...codes('group',2),...codes('mark',8),...codes('target',2),...codes('value',10,1)],
  act(v,op) {
    if (op.startsWith('mark-')) v.marks[part(op)] = v.group+1;
    else if (op.startsWith('value-')) v.numbers[v.target] = part(op);
    else choice(v,op);
  },
  issue(v) {
    if (!v.marks[0] || !v.marks[1] || v.marks[0] === v.marks[1] || v.marks.some((m,i) => m !== v.marks[i%2])) {
      return '两台交替值班的灯机，各自的记录还没有分开。';
    }
    return v.numbers.every((n,i) => n === signalAt(i+9)) ? '' : '按各自的变化量继续发报，下一次的亮灯数与记录接不上。';
  },
  facts: v => `第 9、10 拍 · ${v.numbers.map(n => n || '—').join('、')} 盏`
};

export const gateBand = (first,period,n=12) => series(n).map(i => +(i+1 >= first && (i+1-first)%period === 0));
export function gateProof(v) {
  return v.span > 0 && v.span%4 === 0 && v.span%6 === 0 &&
    same(v.a,gateBand(4,4)) && same(v.b,gateBand(1,6)) && !v.a.some((a,i) => a && v.b[i]);
}
const gates = {
  init: () => ({a:blank(12),b:blank(12), span:0, first:1, time:0}),
  moves: v => [...codes('a',12),...codes('b',12),...codes('span',13),
    ...(gateProof(v) ? [...codes('first',6,1), ...codes('time',12,1)] : [])],
  act(v,op) {
    const [field,i] = op.split('-');
    if (field === 'a' || field === 'b') v[field][i] ^= 1;
    else choice(v,op);
  },
  issue(v) {
    if (!gateProof(v)) return '检查原来的两条开闸带和重复段终点。两道闸都要回到各自的起始节奏，整段里也不能有共同开闸。';
    return v.first !== 1 && v.time && v.a[v.time-1] && gateBand(v.first,6)[v.time-1] ?
      '' : '按改过的乙闸时间试航，选的这一拍仍有闸门拦路。';
  },
  facts: v => `原带 ${v.span || '—'} 拍 · 乙首开 ${v.first} 拍 · 试航 ${v.time || '—'} 拍`
};

// Positions are measured against the bank. A moored boat does not drift.
// On reaching either river end the boat stays there. Calculate crossings on
// each linear interval, independently of the animation's display precision.
export function position(vessel, t, end = 24) {
  const {x, speed, delay = 0} = vessel;
  return Math.min(end, Math.max(0, x+Math.max(0,t-delay)*speed));
}
export function firstContact(a,b,until=6,end=24) {
  if (!Number.isFinite(until) || until<0 || !Number.isFinite(end) || end<=0) throw RangeError('河段长度或试航时间无效');
  const knots = new Set([0,until]);
  for (const vessel of [a,b]) {
    const {x,speed,delay=0} = vessel;
    if (!Number.isFinite(x) || x<0 || x>end) throw RangeError('出发点超出河段');
    if (!Number.isFinite(speed) || !Number.isFinite(delay) || delay<0) throw RangeError('航速或出发时间无效');
    if (!speed) continue;
    const land = delay+((speed>0 ? end : 0)-x)/speed;
    if (delay>0 && delay<until) knots.add(delay);
    if (land>delay && land<until) knots.add(land);
  }
  const times = [...knots].sort((a,b) => a-b);
  const gap = t => position(a,t,end)-position(b,t,end);
  for (const [i,t] of times.entries()) {
    if (gap(t) === 0) return {t, x:position(a,t,end)};
    const next = times[i+1];
    if (next !== undefined && gap(t)*gap(next)<0) {
      const contact = t + (next-t)*gap(t)/(gap(t)-gap(next));
      return {t:contact, x:position(a,contact,end)};
    }
  }
  return null;
}
export function vessels(mode,delay=0) {
  if (mode === 0) return [{x:0,speed:3},{x:16,speed:-1}];
  if (mode === 1) return [{x:2,speed:3},{x:10,speed:1}];
  if (mode === 2) return [{x:2,speed:4},{x:10,speed:2}];
  return [{x:2,speed:4,delay},{x:14,speed:0}];
}
export function readings(mode,tick,delay=0) {
  const t = tick/2, [a,b] = vessels(mode,delay);
  const left = position(a,t), right = position(b,t);
  return {t,left,right,gap:Math.abs(right-left)};
}
export const sailLabels = ['相向出发','同向追船','顺水追船','码头接人'];
function shipModel(modes) {
  const chase=modes.length===1&&modes[0]===1;
  return {
    init: () => ({mode:modes[0],tick:0,flag:-1,delay:0,logs:[],reports:[null,null,null,null],change:-1}),
    moves: v => [...modes.map(i => `mode-${i}`),...codes('tick',13),...codes('flag',26,-1),
      ...(v.mode === 3 ? codes('delay',5,0) : []),...(chase?codes('change',7):[]),'freeze',...(v.flag >= 0 ? ['report'] : [])],
    act(v,op) {
      if (op === 'report') v.reports[v.mode] = {tick:v.tick,flag:v.flag,delay:v.delay};
      else if (op === 'freeze') {
        v.logs.push({mode:v.mode,tick:v.tick,delay:v.delay});
        v.logs = v.logs.slice(-3);
      } else if (op.startsWith('mode-')) Object.assign(v,{mode:part(op),tick:0,flag:-1,delay:0});
      else {
        choice(v,op);
        if (op.startsWith('delay-')) v.reports[v.mode] = null;
      }
    },
    issue(v) {
      if(chase){
        const contact=firstContact(...vessels(1));
        const times=v.logs.map(log=>log.tick).filter(tick=>tick/2<contact.t);
        const start=times.find(tick=>times.includes(tick+2));
        if(start===undefined)return '追上之前，还缺一对相隔整整 1 拍的定格。';
        if(v.change!==readings(1,start).gap-readings(1,start+2).gap)return '请用两张定格里的间距核对这一拍缩小的格数。';
      }
      for (const mode of modes) {
        const report = v.reports[mode];
        if (!report) return `「${sailLabels[mode]}」还没有签下会合时刻和地点。`;
        const match = firstContact(...vessels(mode,report.delay));
        if (!match || match.t !== report.tick/2 || match.x !== report.flag) {
          const r = readings(mode,report.tick,report.delay);
          return `「${sailLabels[mode]}」盖章时，甲在 ${r.left} 格，${mode === 3 ? '引航员':'乙'}在 ${r.right} 格。请核对首次会合和岸标。`;
        }
        if (mode === 3 && match.t !== 4) return '引航员只在第 4 拍交接。船的到达时间和交班时刻不符。';
      }
      return '';
    },
    facts(v) {
      const r = readings(v.mode,v.tick,v.delay);
      return `${sailLabels[v.mode]} · ${number(r.t)} 拍 · 岸标 ${r.left} / ${r.right} 格 · 间距 ${r.gap} 格`;
    }
  };
}
export const timeModels = {pattern,beacon,signals,gates,meet:shipModel([0]),chase:shipModel([1]),current:shipModel([1,2,3])};
