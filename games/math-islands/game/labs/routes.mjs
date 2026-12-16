import {blank, codes, eqSet, letters, names, pairs, part, series, toggle} from './shared.mjs';

export function components(edges) {
  const unvisited = new Set(edges.flat());
  const groups = [];
  while (unvisited.size) {
    const row = [unvisited.values().next().value];
    unvisited.delete(row[0]);
    for (const node of row) {
      for (const edge of edges) {
        if (!edge.includes(node)) continue;
        for (const other of edge) if (unvisited.delete(other)) row.push(other);
      }
    }
    groups.push(row);
  }
  return groups;
}

export function hasTrail(edges, start = -1, closed = false) {
  if (components(edges).length !== 1) return false;
  const odd = new Set();
  for (const node of edges.flat()) {
    if (odd.has(node)) odd.delete(node);
    else odd.add(node);
  }
  if (start >= 0 && !edges.flat().includes(start)) return false;
  return !odd.size || (!closed && odd.size === 2 && (start < 0 || odd.has(start)));
}

// Edge ids, not pairs of endpoints, distinguish parallel bridges.
export function walk(edges, start, route) {
  const stops = start < 0 ? [] : [start];
  const visited = new Set();
  for (const id of route) {
    const edge = edges[id], here = stops.at(-1);
    if (visited.has(id) || !edge?.includes(here)) return null;
    stops.push(edge[0] === here ? edge[1] : edge[0]);
    visited.add(id);
  }
  return stops;
}
export function validTrail(edges, start, route, {origin = -1, closed = false} = {}) {
  const stops = walk(edges, start, route);
  return !!stops && edges.length > 0 && route.length === edges.length &&
    (origin < 0 || origin === start) && (!closed || start === stops.at(-1));
}

const square = [[0,1],[1,2],[2,3],[3,0]];
const warmup = [...square,[0,1]];
const bridgeMaps = {
  tour:[[0,1],[1,2],[2,0],[2,3],[3,4],[4,2],[4,5],[5,6],[6,4],[0,1]],
  circuit:[...square,[0,1],[0,1]],
  repair:[[0,1],[0,2],[0,3],[0,4]], coves:[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]]
};
export const designPairs = pairs(5);
export const outerPairs = designPairs.filter(pair => !pair.includes(0));
export function bridges(v) {
  return v.extra.length === 2 ? [...v.base, v.extra] : v.base;
}
const resetTrail = v => Object.assign(v,{start:-1, route:[], message:''});
function canAdd(edges, a, b) {
  return a !== b && !edges.some(e => e.includes(a) && e.includes(b));
}
function sealMap(v) {
  if (!v.base.length) return '先给原图画上桥。没有巡检任务的空图不能交给朋友。';
  if (hasTrail(v.base)) return '原图已经能走完。要给朋友留一个确实需要补桥的难题。';
  if (!designPairs.some(([a,b]) => canAdd(v.base,a,b) && hasTrail([...v.base,[a,b]]))) {
    return '这张图在补桥前后还不符合出题约定。可以重新安排原来的桥。';
  }
  return '';
}

function routeModel(id) {
  const split = id === 'coves', maker = id === 'maker', circuit = id === 'circuit', tour = id === 'tour';
  const addBridge = !['tour','circuit'].includes(id);
  const size = tour ? 7 : split ? 6 : addBridge ? 5 : 4;
  return {
    init: c => ({
      base: id === 'guest' ? c.gift : bridgeMaps[id] || [],
      ...(tour ? {practice:false,other:{base:warmup,start:-1,route:[]},origins:[]} : {}),
      ...(id === 'repair' ? {options:[]} : {}),
      phase: maker ? 'design' : split ? 'divide' : addBridge ? 'build' : 'walk',
      extra:[], zone:blank(size), start:-1, route:[], message:''
    }),
    moves(v) {
      if (v.phase === 'design') return [...codes('link',designPairs.length),'seal'];
      const ops = [...codes('dock',v.practice ? 4 : size)];
      if (tour) ops.push('switch',...(v.practice?[]:codes('origin',size)));
      if (v.phase === 'divide') return [...ops,'divide'];
      if (maker) ops.push('edit');
      if (split) ops.push('redraw');
      if (addBridge && v.extra.length) ops.push('rebuild');
      if (v.phase === 'walk') {
        ops.push(...codes('cross',bridges(v).length));
        if (id === 'repair') ops.push(...codes('option',outerPairs.length));
        if (v.start !== -1) ops.push('restart');
        if (v.route.length) ops.push('back');
      }
      return ops;
    },
    act(v, op) {
      const i = part(op);
      v.message = '';
      if (op === 'switch') {
        const {base,start,route}=v;
        Object.assign(v,v.other,{practice:!v.practice,other:{base,start,route}});
        return;
      }
      if (op.startsWith('origin-')) { v.origins=toggle(v.origins,i); return; }
      if (op.startsWith('option-')) { v.options=toggle(v.options,i); return; }
      if (op === 'back') { v.route.pop(); return; }
      if (op === 'restart') return resetTrail(v);
      if (['rebuild','redraw','edit'].includes(op)) {
        resetTrail(v);
        v.extra = [];
        if (id === 'repair') v.options = [];
        v.phase = {rebuild:'build', redraw:'divide', edit:'design'}[op];
        return;
      }
      if (v.phase === 'design') {
        if (op === 'seal') {
          v.message = sealMap(v);
          if (!v.message) v.phase = 'build';
        } else {
          const [a,b] = designPairs[i];
          v.base = canAdd(v.base,a,b) ? [...v.base,[a,b]] :
            v.base.filter(e => !(e.includes(a) && e.includes(b)));
        }
        return;
      }
      if (v.phase === 'divide') {
        if (op !== 'divide') v.zone[i] ^= 1;
        else if (!v.zone.includes(0) || !v.zone.includes(1) || v.base.some(([a,b]) => v.zone[a] !== v.zone[b])) {
          v.message = '两区都要有码头，且原图里不能有桥横跨你划出的两区。';
        } else v.phase = 'build';
        return;
      }
      if (v.phase === 'build') {
        if (id === 'repair' && i === 0) v.message = '施工许可只覆盖外岛。';
        else if (v.extra[0] === i) v.extra = [];
        else if (v.extra.length && !canAdd(v.base, v.extra[0], i)) v.message = '这对码头已有桥。工单要求连接一对还没有桥的码头。';
        else {
          v.extra.push(i);
          if (v.extra.length === 2) v.phase = 'walk';
        }
        return;
      }
      const edges = bridges(v);
      if (v.start === -1) {
        if (op.startsWith('cross-')) v.message = '从哪座码头出发？先在海图上放下船员。';
        else if (circuit && i !== 2) v.message = '这一趟的集合地点是丙码头。';
        else v.start = i;
        return;
      }
      const here = walk(edges, v.start, v.route).at(-1);
      const next = op.startsWith('cross-') ? i :
        edges.findIndex((e,n) => e.includes(here) && e.includes(i) && here !== i && !v.route.includes(n));
      if (v.route.includes(next)) v.message = '这座桥上已有巡检印，不能再走一次。';
      else if (!edges[next]?.includes(here)) v.message = '这一步没有可连续通过的空桥，船员留在原处。';
      else v.route.push(next);
    },
    issue(v) {
      if (v.practice) return validTrail(v.base,v.start,v.route)?
        '练习图已走通。切回十桥正式图，提交完整的巡检单。':'这是五桥练习图，可以自由试走。正式交付使用十桥图。';
      if (v.phase === 'design') return '还没有锁定原图。';
      if (split && (v.phase === 'divide' || !v.zone.includes(1) || !v.zone.includes(0) ||
            v.base.some(([a,b]) => v.zone[a] !== v.zone[b]))) return '请先把不能互通的两片区域圈出来，并核对分区。';
      if (maker && sealMap(v)) return sealMap(v);
      if (addBridge && (v.extra.length !== 2 || !canAdd(v.base,...v.extra))) return '新桥的两个桥头还没落好。';
      if (tour && validTrail(v.base,v.start,v.route)) {
        const origins=series(size).filter(i=>hasTrail(v.base,i));
        return eqSet(v.origins,origins)?'':'这条巡检路线已经走通。还要在起点单上圈出所有能走通的出发地，不能多圈或漏圈。';
      }
      const edges = bridges(v);
      if (!validTrail(edges,v.start,v.route,{origin:circuit ? 2 : -1, closed:circuit})) {
        return `还有 ${edges.length - v.route.length} 座桥没有巡过。能不能连续走完，需要完整的航迹来检验。`;
      }
      if (id === 'repair') {
        // The second crew starts on the first chosen bridgehead, on a fresh
        // copy of the four original bridges. No particular first repair is required.
        const choices = outerPairs.flatMap((pair,i) => hasTrail([...v.base,pair],v.extra[0]) ? [i] : []);
        if (!eqSet(v.options,choices)) return '第一班已经走通。换班单仍有遗漏或多选，请按新起点检查每一种补法。';
      }
      return '';
    },
    facts(v) {
      const change = id === 'repair' && v.extra.length === 2 ? ` · 换班从${letters[v.extra[0]]}出发，已圈 ${v.options.length} 种` : '';
      return `${v.practice?'练习 · ':''}巡过 ${v.route.length}/${bridges(v).length} 座桥 · ${names(walk(bridges(v),v.start,v.route)) || '未出发'}${change}`;
    }
  };
}

export function mailPairs(mode) {
  if (mode === 0) return pairs(4).map(([a,b]) => a*4+b);
  if (mode === 1) return series(16).filter(k => Math.floor(k/4) !== k%4);
  return pairs(3).flatMap(([top,bottom]) => pairs(3).map(([left,right]) => (top*3+left)*9 + bottom*3+right));
}
export function stamp(mode,a,b) {
  if (a === b) return -1;
  if (mode === 0) return Math.min(a,b)*4 + Math.max(a,b);
  if (mode === 1) return a*4 + b;
  const x = [a%3,b%3], y = [Math.floor(a/3),Math.floor(b/3)];
  if (x[0] === x[1] || y[0] === y[1]) return -1;
  return (Math.min(...y)*3+Math.min(...x))*9 + Math.max(...y)*3+Math.max(...x);
}
export function ticket(mode,k) {
  const a = Math.floor(k/4), b = k%4;
  return `${letters[a]}${mode ? '→':'—'}${letters[b]}`;
}
export const mailLabels = ['双向联络线','单程船票','花园长方形'];
const mail = {
  init: () => ({mode:0, pick:-1, lists:[[],[],[]], message:''}),
  moves: v => [...codes('mode',3), ...codes('site',v.mode === 2 ? 9 : 4), ...codes('remove',v.lists[v.mode].length)],
  act(v,op) {
    const i = part(op), list = v.lists[v.mode];
    v.message = '';
    if (op.startsWith('mode-')) { v.mode = i; v.pick = -1; }
    else if (op.startsWith('remove-')) list.splice(i,1);
    else if (v.pick < 0) v.pick = i;
    else {
      const key = stamp(v.mode, v.pick, i);
      if (key < 0) v.message = v.mode === 2 ? '这两个角围不出有面积的长方形。' : '两处港口不能相同。';
      else if (list.includes(key)) v.message = '清单里已经有这一项，重复的印记没收进来。';
      else list.push(key);
      v.pick = -1;
    }
  },
  issue(v) {
    const i = v.lists.findIndex((l,k) => !eqSet(l, mailPairs(k)));
    return i < 0 ? '' : `「${mailLabels[i]}」还没有收齐。邮局只验清单，不会替你补上缺项。`;
  },
  facts:v => `联络线 ${v.lists[0].length} 条 · 船票 ${v.lists[1].length} 张 · 长方形 ${v.lists[2].length} 个`
};

// A strategy is certified against every legal reply. A single match is only a rehearsal.
export function counterexample(n, first, answers) {
  function opponent(left, trace) {
    for (const take of [1,2]) {
      if (take > left) continue;
      const reply = answers[take-1], after = left-take;
      const next = [...trace,`对方取 ${take}`];
      if (after === 0) return [...next,'对方点亮灯塔'];
      if (!reply || reply > after) return [...next,`剩 ${after} 枚，回应卡无法执行`];
      if (reply === after) continue;
      const broken = opponent(after-reply,[...next,`你取 ${reply}`]);
      if (broken) return broken;
    }
    return null;
  }
  return opponent(n-first, first ? [`你先取 ${first}`] : []);
}
const shells = {
  init: () => ({mode:0, moves:[], first:[-1,-1], answers:[[-1,-1],[-1,-1]]}),
  moves(v) {
    const ops = [...codes('mode',3)];
    if (!v.mode) return [...ops,'again',...codes('take',Math.min(2,8-v.moves.reduce((a,b) => a+b,0)),1)];
    return [...ops,...codes('lead',v.mode === 1 ? 2 : 3,v.mode === 1 ? 1 : 0),'one-1','one-2','two-1','two-2'];
  },
  act(v,op) {
    const i = part(op), slot = v.mode-1;
    if (op === 'again') v.moves = [];
    else if (op.startsWith('mode-')) v.mode = i;
    else if (op.startsWith('take-')) {
      v.moves.push(i);
      const left = 8-v.moves.reduce((a,b) => a+b,0);
      if (left) v.moves.push(Math.min(left, v.moves.length%4 === 1 ? 1 : 2));
    } else if (op.startsWith('lead-')) v.first[slot] = i;
    else v.answers[slot][op.startsWith('one') ? 0 : 1] = i;
  },
  issue(v) {
    if (v.moves.reduce((a,b) => a+b,0) !== 8) return '先在试摆台下完一局。输赢都可以继续。';
    for (const i of [0,1]) {
      if (v.first[i] < 0 || v.answers[i].includes(-1)) return `${8+i} 枚的分支卡还没填完。`;
      const path = counterexample(8+i,v.first[i],v.answers[i]);
      if (path) return `${8+i} 枚有这样一种走法：${path.join(' → ')}。`;
    }
    return '';
  },
  facts: v => v.first.map((n,i) => `${i+8} 枚 · ${n<0 ? '未定' : n ? `先取 ${n}` : '后手'} · 回应 ${v.answers[i].map(x => x<0?'—':x).join(' / ')}`).join('　')
};
export const routeModels = Object.fromEntries(Object.keys(bridgeMaps).concat('maker','guest').map(id => [id,routeModel(id)]));
Object.assign(routeModels,{mail, shells});
