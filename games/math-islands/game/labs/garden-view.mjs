import {icon} from '../scenes.mjs';
import {series,sum} from './shared.mjs';
import {bankLabels,boundary,fenceReading,prices,segments,thirdRoute} from './garden.mjs';
import {treeIcon} from './art.mjs';
import {badge,caption,cells,label,notice,paper,readout,row} from './widgets.mjs';

const edgeLines = (index,edges,cls='') => series(4).filter(side => edges.includes(index*4+side))
  .map(side => `<i class="plot-edge side-${side} ${cls}"></i>`).join('');
export function grid(tiles,width,paint,edges=[],marks=[],mini=false) {
  return cells(width,tiles.map((green,i) => {
    const face = edgeLines(i,edges)+edgeLines(i,marks,'sketch');
    const cls = `plot ${green ? 'green':''}`;
    return mini ? `<span class="${cls}">${face}</span>` : paint(i,green,face,cls);
  }).join(''), 'plots '+(mini ? 'mini-plots':''));
}
function fenceView({v,t},{b,tabs}) {
  const wall = t.id === 'wall', small = t.id === 'six', width = small ? 3 : 5;
  const info = fenceReading(v.tiles,t.id);
  const first = v.first && fenceReading(v.first,t.id);
  const count = r => wall ? `整圈 ${r.total} 米 · 买 ${r.wood} 米` : `木料 ${r.wood} 米`;
  const title = green => green ? '绿地':'空地';
  const board = grid(v.tiles,width,(i,green,face,cls) => b(`plot-${i}`,`${face}${icon(green?'leaf':'sun')}`,
    v.pick === i,cls,`第 ${i+1} 格，${title(green)}`),v.measured ? info.edges : [],v.marks);
  const marked = v.measured && v.marks.length ? ` · 描线有 ${v.marks.filter(x => info.edges.includes(x)).length} 条与实测重合` : '';
  const result = v.measured && first && v.guess !== -1 ?
    (Math.sign(info.wood-first.wood) === v.guess-1 ? '实测和预想一致。':'实测与预想不同，可以继续换一格看。') : '';
  return `
    ${row(badge(`${info.area} 格绿地`)+badge(small ? '每边 1 米':'用水 6 m³')+badge(wall ? '北墙免围':'所有外露边都围'))}
    <div class="fence-scene">
      ${v.first ? `<div class="drawing-saved">${label('保留的图 A')}${grid(v.first,width,null,first.edges,[],true)}${caption(count(first))}</div>`:''}
      <div class="drawing-now">${wall ? '<div class="brick-wall">北 墙</div>':''}${board}
        ${readout(`图 B　${v.measured ? count(info) : '等待测量'}${marked}`)}</div>
    </div>
    ${tabs('brush',['换地','描上边','描右边','描下边','描左边'],v.brush,'small-tabs')}
    ${caption(v.brush ? '点有树叶的格子为这一边描线，重按可擦除。虚线是你的笔迹。' :
      v.pick<0 ? '任选一格，再点一格不同的地交换。也可以先量原图。' : `已选第 ${v.pick+1} 格${title(v.tiles[v.pick])}，再点一格${title(!v.tiles[v.pick])}。`)}
    ${!v.measured && first ? row('猜一猜，木料会'+['更少','一样','更多'].map((x,i) => b('guess-'+i,x,v.guess===i)).join('')+badge('可跳过')):''}
    ${row(v.measured ? b('keep',first?'用图 B 替换 A':'存作图 A',null,'accent') : b('measure','测量并描边',null,'accent'))}
    ${notice(result)}`;
}
function patrolView({v,c,t},{b,tabs}) {
  const triple = t.id === 'triple';
  const layers = triple ? [c.patrol.a,c.patrol.b,thirdRoute(c)] : [v.a,v.b];
  const plot = grid(c.fence,5,(i,green,face,cls) => {
    const stamps = layers.map((layer,j) => layer[i] && v.layer & (1<<j) ?
      `<span class="team-ink ink-${j}">${'甲乙丙'[j]}</span>`:'').join('');
    return b(`${triple ? 'mark':'visit'}-${i}`,face+(stamps || icon(green?'leaf':'sun')),
      triple ? !!v.marked[i] : !!layers[v.team][i], `${cls} patrolled ${triple?'three':''}`,
      `第 ${i+1} 格${green?'绿地':'空地'}，${layers.map((l,j) => l[i] && v.layer&(1<<j) ? '甲乙丙'[j]:'').join('') || '无可见印记'}`);
  }, v.fence ? boundary(c.fence) : []);
  return `${triple ? label('圈出三队都来过的地点') : tabs('team',['给甲队盖章','给乙队盖章'],v.team)}
    ${plot}${caption(triple ? '再次点格取消圈选。下方可以单独开关每支队的印记。':'叶子底色是图 B 的绿地。点格子盖章，再点一次擦掉。')}
    ${triple ? row(layers.map((l,j) => b(`show-${j}`,'甲乙丙'[j]+'队',!!(v.layer & (1<<j)))).join('')) :
      tabs('layer',['原图','只看甲','只看乙','叠起来'],v.layer)+row(b('fence','显示围栏',!!v.fence))}`;
}
function quoteView({v},{b}) {
  return `<div class="offer-head"><span>独立订单</span><div>甲站<small>60 元 / 箱 · 另加 12 元</small></div><div>乙站<small>63 元 / 箱 · 免运费</small></div></div>
    ${series(3).map(i => `<div class="offer-line"><strong>${i+3} 箱</strong>${prices(i+3).map((n,j) => {
      const asked = !!(v.offers[i] & (1<<j)), signed = !!(v.signed[i] & (1<<j));
      const title = `${i+3} 箱${j?'乙':'甲'}站`;
      return b(`${asked?'sign':'ask'}-${2*i+j}`, asked ? `<b>${n} 元</b><small>${signed ? '✓ 已盖章':'盖章'}</small>` : '询价',signed,
        'offer',title+(asked ? `${n} 元，${signed?'取消盖章':'盖章'}`:'询价'));
    }).join('')}</div>`).join('')}
    ${caption('先点询价，再点报价盖章。已盖章的报价可以再点一次撤回。')}`;
}

function treeView({t,v},{b,tabs}) {
  const loop = t.id === 'loop', ring = loop && v.line === 1;
  const trees = v.rows[v.line];
  const positions = trees.map((tree,i) => {
    const flags = loop ? (v.start[v.line] === i ? '起':'')+(v.end[v.line] === i ? '终':'') : '';
    const point = ring ? `第 ${i+1} 站` : `${i*4} 米`;
    const angle = i*Math.PI/3;
    const style = ring ? `left:${50+38*Math.sin(angle)}%;top:${50-38*Math.cos(angle)}%` : '';
    return b(`${loop?'post':'tree'}-${i}`,
      `${flags?`<span class="post-flag">${flags}</span>`:''}${tree ? treeIcon : '<span class="post-empty">＋</span>'}<small>${point}</small>`,
      !!tree,'tree-post',`${point}，${tree?'有树':'空位'}${flags}`,style);
  }).join('');
  return `${tabs('line',loop ? ['直堤 · 只栽左端','环堤 · 走一圈'] : bankLabels,v.line)}
    <div class="bank-scene ${ring?'curved':''}">
      ${ring?'<div class="round-bank"></div>':''}
      <div class="${ring?'tree-ring':'tree-line'}">${positions}</div>
    </div>
    ${loop ? tabs('tool',['栽树 / 移走','插起旗','插终旗'],v.tool):''}
    ${caption(loop ? '先选工具，再点刻度。一个位置可以同时留树和旗。' : '点刻度栽树或移走。切换订单时，已摆好的树会留在原图里。')}
    ${row(v.rows.map((r,i) => badge(`${loop ? ['直堤','环堤'][i]:bankLabels[i]} ${sum(r)} 株`)).join(''))}`;
}
function ropeView({v,c},{b,tabs}) {
  const stack = v.bundle === c.rolls, cuts = v.cuts[v.bundle];
  const strip = `<div class="rope-strand">${series(6).map(() => '<span></span>').join('')}</div>`;
  return `${tabs('bundle',[...series(c.rolls).map(i => `第 ${i+1} 卷`),'另两卷对齐'],v.bundle,'small-tabs')}
    ${caption(stack?'两卷的起点和终点都已对齐。一刀在同一刻度切开两根绳。':'这张桌上只有一卷绳，左右绳头都不用切。')}
    <div class="rope-board">${strip}${stack ? strip:''}
      <div class="rope-marks">${series(5).map(i => b('snip-'+(i+1),`<span>✂</span><small>${(i+1)*4/10}</small>`,cuts.includes(i+1),'snip',`在 ${(i+1)*4/10} 米处切开`)).join('')}</div>
    </div>
    ${caption('刻度单位为米 · 左端 0，右端 2.4')}
    ${paper(label(`这一次共 ${cuts.length} 刀`)+row(segments(cuts).map(n => badge(`${n} 米`)).join('')+(stack?' × 2 卷':'')))}
    ${readout(v.cuts.map((l,i) => `${i === c.rolls ? '对齐' : `卷 ${i+1}`} · ${l.length} 刀`).join('　'))}`;
}

export const gardenViews = {
  six:fenceView, fence:fenceView, wall:fenceView, patrol:patrolView, triple:patrolView,
  quote:quoteView, bank:treeView, loop:treeView, rope:ropeView
};
