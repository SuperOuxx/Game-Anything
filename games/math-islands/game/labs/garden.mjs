import {blank, choice, codes, part, same, series, sum, toggle} from './shared.mjs';

// A side is identified by four times its cell number plus N, E, S or W.
// The same definition handles holes, separate plots and the outside of the map.
export function boundary(tiles, width = 5, wall = false) {
  const edges = [];
  tiles.forEach((green, i) => {
    if (!green) return;
    if (!tiles[i-width] && (!wall || i >= width)) edges.push(4*i);
    if (i%width === width-1 || !tiles[i+1]) edges.push(4*i+1);
    if (!tiles[i+width]) edges.push(4*i+2);
    if (i%width === 0 || !tiles[i-1]) edges.push(4*i+3);
  });
  return edges;
}

export function fenceReading(tiles, mode) {
  const width = mode === 'six' ? 3 : 5;
  const total = boundary(tiles, width).length;
  const edges = boundary(tiles, width, mode === 'wall');
  return {total, edges, wood: edges.length, area: sum(tiles)};
}

function fenceBoard(mode) {
  const reading = tiles => fenceReading(tiles, mode);
  return {
    init: c => ({
      tiles: mode === 'six' ? [1,1,0,1,0,0] : [...c.land],
      pick: -1, brush: 0, marks: [], guess: -1, measured: false, first: null
    }),
    moves(v) {
      return [...codes('plot', v.tiles.length), ...codes('brush', 5),
        ...(!v.measured ? ['measure', ...codes('guess', 3)] : ['keep'])];
    },
    act(v, op) {
      if (op === 'keep') {
        v.first = [...v.tiles];
        v.pick = -1;
        return;
      }
      if (op === 'measure') {
        v.measured = true;
        v.pick = -1;
        return;
      }
      if (!op.startsWith('plot-')) {
        choice(v, op);
        v.pick = -1;
        return;
      }
      const i = part(op);
      if (v.brush) {
        if (v.tiles[i]) v.marks = toggle(v.marks, 4*i + v.brush-1);
      } else if (v.pick < 0 || v.tiles[v.pick] === v.tiles[i]) {
        v.pick = v.pick === i ? -1 : i;
      } else {
        [v.tiles[v.pick], v.tiles[i]] = [v.tiles[i], v.tiles[v.pick]];
        Object.assign(v, {pick:-1, measured:false, marks:[], guess:-1});
      }
    },
    issue(v) {
      if (!v.first) return '木工还没收到图 A。量过一张图后，可以把它收进图纸夹。';
      if (!v.measured) return '图 B 的木料还没有量过。';
      const a = reading(v.first), b = reading(v.tiles);
      if (a.area !== b.area) return '两张图的绿地数不同，没法按同一面积比较。';
      if (mode === 'wall' && a.total !== b.total) return '两张图的整圈长度也变了。木工要比较整圈一样长的图。';
      return a.wood === b.wood ? '两张图的木料一样长，还不能让木工看出差别。' : '';
    },
    facts(v) {
      const a = v.first ? `图 A ${reading(v.first).wood} 米` : '图 A 未存';
      const b = v.measured ? `${reading(v.tiles).wood} 米` : '未量';
      return `${sum(v.tiles)} 格${mode === 'six' ? '' : ' · 用水 6 m³'} · ${a} · 图 B ${b}`;
    }
  };
}

export const prices = n => [60*n+12, 63*n];
const quote = {
  init: () => ({offers:blank(3), signed:blank(3)}),
  moves(v) {
    return series(6).map(i => (v.offers[i>>1] & (1 << (i%2)) ? 'sign-' : 'ask-') + i);
  },
  act(v, op) {
    const i = part(op), field = op.startsWith('sign') ? 'signed' : 'offers';
    v[field][i>>1] ^= 1 << (i%2);
  },
  issue(v) {
    for (let i=0; i<3; i++) {
      const n = i+3, costs = prices(n);
      if (v.offers[i] !== 3) return `${n} 箱的报价单还不齐。`;
      const best = Math.min(...costs);
      const expected = costs.reduce((mask, cost, j) =>
        cost === best && cost <= 315 ? mask | (1<<j) : mask, 0);
      if (expected !== v.signed[i]) return `${n} 箱的签章还有遗漏或多余。仓库要把同样省钱的站点都留下。`;
    }
    return '';
  },
  facts: v => v.signed.map((mask, i) => `${i+3} 箱盖章 ${['—','甲','乙','甲乙'][mask]}`).join(' · ')
};

export const patrolCounts = v => ({
  a:sum(v.a), b:sum(v.b), both:v.a.filter((x,i) => x && v.b[i]).length,
  all:v.a.filter((x,i) => x || v.b[i]).length
});
export function thirdRoute(c) {
  const {a,b} = c.patrol;
  const shared = series(a.length).filter(i => a[i] && b[i]);
  const others = series(a.length).filter(i => a[i] !== b[i]);
  const stops = [...shared.slice(1), ...others.filter((_,i) => i%2 === 0)];
  return a.map((_,i) => +stops.includes(i));
}
const patrol = {
  init: () => ({a:blank(20), b:blank(20), team:0, layer:3, fence:1}),
  moves: () => [...codes('team',2), ...codes('visit',20), ...codes('layer',4), 'fence'],
  act(v, op) {
    if (op === 'fence') v.fence ^= 1;
    else if (op.startsWith('visit-')) {
      v[v.team ? 'b':'a'][part(op)] ^= 1;
      v.layer |= 1<<v.team;
    } else choice(v, op);
  },
  issue(v,c) {
    const {a,b,both} = patrolCounts(v);
    if (a !== 8 || b !== 7) return '单独清点两份巡护单，至少有一队的格数和任务单不符。';
    if (both !== 3) return '两张巡护图重合的格数与报表不符。';
    return same(c.fence, v.a.map((x,i) => x | v.b[i])) ? '' : '合在一起后，有些巡过的地方与图 B 的绿地对不上。';
  },
  facts(v) {
    const {a,b,both,all} = patrolCounts(v);
    return `甲 ${a} 格 · 乙 ${b} 格 · 共同 ${both} 格 · 合起来 ${all} 格`;
  }
};
const triple = {
  init: () => ({layer:7, marked:blank(20)}),
  moves: () => [...codes('show',3), ...codes('mark',20)],
  act(v, op) {
    if (op.startsWith('show-')) v.layer ^= 1<<part(op);
    else v.marked[part(op)] ^= 1;
  },
  issue(v,c) {
    const {a,b} = c.patrol;
    return same(v.marked,thirdRoute(c).map((x,i) => x & a[i] & b[i])) ?
      '' : '报表里还有漏标的三队交会处，或印章落在了别处。';
  },
  facts: v => `圈出了 ${sum(v.marked)} 格`
};

export const bankLabels = ['两端都栽','只栽左端','两端不栽'];
const bank = {
  init: () => ({line:0, rows:series(3).map(() => blank(7))}),
  moves: () => [...codes('line',3), ...codes('tree',7)],
  act(v, op) {
    if (op.startsWith('tree-')) v.rows[v.line][part(op)] ^= 1;
    else choice(v, op);
  },
  issue(v) {
    for (const [line, row] of v.rows.entries()) {
      const expected = row.map((_,i) => +(i === 0 ? line !== 2 : i === 6 ? line === 0 : true));
      if (!same(row,expected)) return `「${bankLabels[line]}」的图里，还有空着的栽种位或被占用的禁栽位。`;
    }
    return '';
  },
  facts: v => v.rows.map((row,i) => `${bankLabels[i]} ${sum(row)} 株`).join(' · ')
};
const loop = {
  init: () => ({line:0, tool:0, rows:[blank(7),blank(6)], start:[-1,-1], end:[-1,-1]}),
  moves: v => [...codes('line',2), ...codes('tool',3), ...codes('post',v.rows[v.line].length)],
  act(v, op) {
    if (!op.startsWith('post-')) return choice(v, op);
    const i = part(op);
    if (v.tool === 0) v.rows[v.line][i] ^= 1;
    else v[v.tool === 1 ? 'start':'end'][v.line] = i;
  },
  issue(v) {
    if (!same(v.rows[0], [1,1,1,1,1,1,0])) return '直堤左端准栽、右端留给渡口，其余刻度也要检查。';
    if (v.start[0] !== 0 || v.end[0] !== 6) return '步行队由直堤左端走到右端。起止旗与步行方向对不上。';
    if (!v.rows[1].every(Boolean)) return '环堤上还有一段的树距过长。';
    if (v.start[1]<0 || v.start[1] !== v.end[1]) return '环堤走一整圈后，收队的旗子没落在实际停步处。';
    return '';
  },
  facts: v => `直堤 ${sum(v.rows[0])} 株 · 环堤 ${sum(v.rows[1])} 株`
};

export function segments(cuts) {
  const marks = [0,...cuts.slice().sort((a,b) => a-b),6];
  return marks.slice(1).map((end,i) => (end-marks[i])*4/10);
}
const rope = {
  init: c => ({bundle:0, cuts:series(c.rolls+1).map(() => [])}),
  moves: (v,c) => [...codes('bundle',c.rolls+1), ...codes('snip',5,1)],
  act(v, op) {
    if (op.startsWith('snip-')) v.cuts[v.bundle] = toggle(v.cuts[v.bundle], part(op));
    else choice(v, op);
  },
  issue(v,c) {
    const bad = v.cuts.findIndex(cuts => !segments(cuts).every(n => n === 0.8));
    return bad < 0 ? '' : `${bad === c.rolls ? '两卷对齐的试样' : `第 ${bad+1} 卷`}还有绳段与风旗的长度不合。`;
  },
  facts(v) {
    return `逐卷共 ${sum(v.cuts.slice(0,-1).map(row => row.length))} 刀 · 另取两卷对齐共 ${v.cuts.at(-1).length} 刀`;
  }
};
export const gardenModels = {
  six:fenceBoard('six'), fence:fenceBoard('fence'), wall:fenceBoard('wall'),
  patrol, triple, quote, bank, loop, rope
};
