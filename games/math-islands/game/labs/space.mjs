import {choice, codes, eqSet, number, part, series, sum, toggle} from './shared.mjs';

const cross = ([ax,ay],[bx,by],[x,y]) => (bx-ax)*(y-ay)-(by-ay)*(x-ax);
const signedArea = polygon => sum(polygon.map((p,i) => cross([0,0],p,polygon[(i+1)%polygon.length])))/2;
export const area = polygon => Math.abs(signedArea(polygon));
const near = (a,b) => Math.abs(a-b)<1e-8;

// Clip each polygon edge at a half-plane boundary. Contact at a point or
// along a shared edge has zero area and is legal.
function clip(poly, distance) {
  const out = [];
  for (let i=0; i<poly.length; i++) {
    const a = poly[i], b = poly[(i+1)%poly.length], da = distance(a), db = distance(b);
    if (da >= 0) out.push(a);
    if (da*db < 0) out.push(a.map((x,k) => x+(b[k]-x)*da/(da-db)));
  }
  return out;
}
export function intersection(a,b) {
  const sign = Math.sign(signedArea(b));
  return b.reduce((poly,p,i) => clip(poly,q => sign*cross(p,b[(i+1)%b.length],q)),a);
}
export function puzzle(v,c) {
  const {shift:s, height:h} = c.field;
  const original = [[s,0],[6+s,0],[6,h],[0,h]];
  const left = v.side ? 0 : s;
  const target = [[left,0],[left+6,0],[left+6,h],[left,h]];
  const sign = v.side ? 1 : -1;
  const piece = clip(original,([x]) => sign*(x-v.line));
  const fixed = clip(original,([x]) => -sign*(x-v.line));
  const turned = piece.map(([x,y]) => [[x,y],[-y,x],[-x,-y],[y,-x]][v.turn]);
  const xmin = Math.min(...turned.map(p => p[0])), ymin = Math.min(...turned.map(p => p[1]));
  const moved = turned.map(([x,y]) => [x-xmin+v.x,y-ymin+v.y]);
  const overlap = area(intersection(moved,fixed));
  const covered = area(intersection(fixed,target)) + area(intersection(moved,target))
    - area(intersection(intersection(moved,fixed),target));
  return {original,target,fixed,piece,moved,overlap,missing:Math.max(0,area(target)-covered)};
}
const cut = {
  init: () => ({side:0,line:1,cut:false,turn:0,x:0,y:0}),
  moves: (v,c) => v.cut ? ['recut','turn',...codes('x',7+c.field.shift),...codes('y',5),
    ...series(7+c.field.shift).flatMap(x => codes('place-'+x,5))] :
    ['side-0','side-1','slice',...codes('line',5+c.field.shift,1)],
  act(v,op,c) {
    if (op === 'slice') {
      v.cut = true;
      const {piece} = puzzle(v,c);
      v.x = Math.min(...piece.map(p => p[0]));
      v.y = Math.min(...piece.map(p => p[1]));
    } else if (op.startsWith('place-')) {
      const [,x,y] = op.split('-');
      Object.assign(v,{x:Number(x),y:Number(y)});
    } else if (op === 'recut') Object.assign(v,{cut:false,turn:0,x:0,y:0});
    else if (op === 'turn') v.turn = (v.turn+1)%4;
    else choice(v,op);
  },
  issue(v,c) {
    if (!v.cut) return '图纸还没有沿竖线裁开。';
    const {moved,fixed,overlap,missing,target} = puzzle(v,c);
    if (moved.length !== 3) return '移动的拼片有四条边，工单要求移动一块三角形。';
    if (!near(area(moved)+area(fixed),area(target))) return '两块拼片的面积与目标不符。';
    if (!near(overlap,0)) return `有 ${number(overlap)} 平方米叠在一起，木板压住了另一块。`;
    return near(missing,0) ? '' : `虚线内还有 ${number(missing)} 平方米没盖到。`;
  },
  facts: (v,c) => `底 6 米 · 高 ${c.field.height} 米 · 错位 ${c.field.shift} 米 · ${v.cut ? `拼片转 ${v.turn*90}°，左上定位 ${v.x} / ${v.y}`:'未裁切'}`
};

export function cubeMeasures(apart) {
  const cubes = series(8).map(i => [i%2,Math.floor(i/2)%2,Math.floor(i/4)*(apart ? 2 : 1)]);
  const occupied = new Set(cubes.map(p => p.join(',')));
  let surface = 0;
  for (const point of cubes) for (const axis of [0,1,2]) for (const d of [1,-1]) {
    const next = [...point];
    next[axis] += d;
    if (!occupied.has(next.join(','))) surface++;
  }
  return {volume:cubes.length,surface};
}
const cube = {
  init: () => ({phase:0, marks:[]}),
  moves: v => [['slice'],['separate'],[...codes('face',12),'close'],['separate']][v.phase],
  act(v,op) {
    if (op.startsWith('face-')) v.marks = toggle(v.marks,part(op));
    else v.phase = {slice:1,separate:2,close:3}[op];
  },
  issue(v) {
    if (v.phase !== 3) return '从切开、分离到合拢，还需要一份完整的观察记录。';
    return eqSet(v.marks,[1,6]) ? '' : '标记里有遗漏或多余。合拢后，有些面会贴在内部，有些仍在外面。';
  },
  facts(v) {
    const {surface,volume} = cubeMeasures(v.phase === 2);
    return `体积 ${volume} 立方单位 · 外露 ${surface} 平方单位 · 已标 ${v.marks.length} 面`;
  }
};

export const tank = {length:4,width:3,height:8};
export const block = {length:2,width:2,height:3};
export function displacement(container,solid,depth) {
  const {length:l,width:w,height:h} = container;
  const {length:a,width:b,height:z} = solid;
  const base = l*w, foot = a*b;
  if (![l,w,h,a,b,z].every(x => Number.isFinite(x) && x>0) ||
      !Number.isFinite(depth) || depth<0 || depth>h || foot>=base ||
      !((a<=l && b<=w) || (b<=l && a<=w))) return null;
  const water = base*depth;
  const free = base-foot;
  const wanted = water <= free*z ? water/free : (water+foot*z)/base;
  const final = Math.min(h,wanted), wet = Math.min(final,z);
  const overflow = Math.max(0, water-(base*h-foot*Math.min(h,z)));
  const state = near(final,z) ? '齐顶' : final<z ? '露出' : '完全盖过';
  return {water,final,wet,overflow,rise:final-depth,state};
}
function waterModel(depths) {
  return {
    init: () => ({depth:depths[0], line:0, wet:0, inside:false, tests:{}}),
    moves: v => [...codes('depth',16,1),...codes('line',17),...codes('wet',7),v.inside ? 'lift':'sink',
      ...(v.inside ? ['log'] : [])],
    act(v,op) {
      if (op === 'sink' || op === 'lift') v.inside = op === 'sink';
      else if (op === 'log') v.tests[v.depth] = [v.line,v.wet];
      else {
        choice(v,op);
        if (op.startsWith('depth-')) Object.assign(v,{inside:false,line:0,wet:0});
      }
    },
    issue(v) {
      for (const n of depths) {
        const row = v.tests[n], result = displacement(tank,block,n/2);
        if (!row) return `还没有起始水深 ${n/2} 分米时的水线和浸没标记。`;
        if (row[0]/2 !== result.final) return `起始 ${n/2} 分米的记录里，水线与容器读数没有对齐。`;
        if (row[1]/2 !== result.wet) return `起始 ${n/2} 分米的记录里，标出的浸水高度与测量块的实际水下部分不符。`;
      }
      return '';
    },
    facts: v => `起始 ${v.depth/2} 分米 · 标线 ${v.line/2} 分米 · 涂色 ${v.wet/2} 分米 · 已记 ${Object.keys(v.tests).length} 组`
  };
}
export const samples = [{length:1,width:1,height:1},{length:3,width:3,height:1}];
export function basinReading(c,i,n,shape) {
  return displacement(c.tanks[i],samples[shape],n/2);
}
const basins = {
  init: () => ({mode:0,shape:0,depth:1,tests:[null,null],rise:-1,water:-1}),
  moves: (v,c) => ['mode-0','mode-1','shape-0','shape-1',...codes('depth',c.tanks[v.mode].height*2,1),
    ...(basinReading(c,v.mode,v.depth,v.shape) ? ['sink'] : []),...codes('rise',3),...codes('water',3)],
  act(v,op,c) {
    if (op === 'sink') v.tests[v.mode] = {depth:v.depth,shape:v.shape};
    else {
      choice(v,op);
      v.depth = Math.min(v.depth,c.tanks[v.mode].height*2);
    }
  },
  issue(v,c) {
    if (v.tests.some(x => !x)) return '两份图纸都要做放块实验。';
    const results = v.tests.map((t,i) => basinReading(c,i,t.depth,t.shape));
    if (results.some(r => !r || r.overflow)) return '测量块没有放好，或者有水溢出。两份读数还不能按原条件比较。';
    if (v.tests.some(t => t.shape !== 0 || t.depth !== 3)) return '初始水深或测量块与委托不一致。两次要用同一块，起始水面都在 1.5 米。';
    for (const field of ['rise','water']) {
      const [a,b] = results.map(r => r[field]);
      if (v[field] !== (near(a,b) ? 2 : a>b ? 0 : 1)) return `${field === 'rise' ? '涨幅':'初始水量'}的判断还和图纸读数对不上。`;
    }
    return '';
  },
  facts: (v,c) => v.tests.map((t,i) => `仓${i ? '乙':'甲'} ${t ? '上涨 '+number(basinReading(c,i,t.depth,t.shape).rise)+' 米':'未测'}`).join(' · ')
};
export const spaceModels = {cut,cube,dive:waterModel([8]),shoal:waterModel([2,4]),basins};
