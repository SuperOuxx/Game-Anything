import {letters,names,series,sum} from './shared.mjs';
import {bridges,designPairs,mailLabels,outerPairs,ticket,walk} from './routes.mjs';
import {group,line,svg,text,wavelets} from './art.mjs';
import {badge,caption,cells,label,notice,paper,readout,row} from './widgets.mjs';

const square = [[120,66],[400,66],[400,228],[120,228]];
const tenBridges = [[51,63],[51,237],[179,150],[260,42],[341,150],[459,63],[459,237]];
const star = [[260,150],[100,63],[420,63],[416,236],[104,236]];
const coves = [[60,224],[120,60],[197,224],[322,224],[400,60],[460,224]];
const pentagon = [[260,47],[440,120],[373,246],[147,246],[80,120]];
export const pos = ([x,y]) => `left:${100*x/520}%;top:${100*y/300}%`;

function bridgeGeometry(points,edges,id,added) {
  const [a,b] = edges[id], [x,y] = points[a], [tx,ty] = points[b];
  const peers = edges.flatMap(([from,to],i) => from === a && to === b ? [i]:[]);
  const lane = peers.indexOf(id)-(peers.length-1)/2;
  const around = points === star && added && Math.abs(a-b) === 2;
  const mx = (x+tx)/2, my = (y+ty)/2;
  const offset = lane*76/Math.hypot(tx-x,ty-y);
  const cx = around ? mx+118 : mx+(y-ty)*offset;
  const cy = around ? my-120*Math.sign(ty-y)*Math.sign(tx-x) : my+(tx-x)*offset;
  const path = `M${x} ${y} Q${cx} ${cy} ${tx} ${ty}`;
  return {path,center:[(cx+mx)/2,(cy+my)/2]};
}
export function bridgePath(points,edges,id,used,added,action) {
  const {path,center} = bridgeGeometry(points,edges,id,added);
  const color = used ? '#316f69' : added ? '#b45337' : '#95623b';
  const paint = (stroke,width,extra='') => `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const click = action('cross-'+id);
  // A curve's bounding-box centre need not lie on the bridge. Give the
  // numbered marker its own target as well as a wide stroke along the deck.
  const deck = `<g class="map-bridge ${click?'clickable':''}">
    ${paint(color,15)}${paint(used?'#559489':added?'#eb8868':'#eac685',11,'stroke-dasharray="6 2"')}
    ${paint('transparent',38,click)}</g>`;
  const marker = `<g ${click} class="bridge-marker" transform="translate(${center.join(' ')})">
      <circle r="15" fill="${color}" stroke="#fff8df" stroke-width="2"/>${text(0,6,id+1,17,'#fff9eb')}
    </g>`;
  return {deck,marker};
}
export function harbor(points,paths,ports,extra='') {
  const water = `<path d="M0 0H520V300H0Z" fill="#c9e4df"/>${group(-10,5,wavelets(520,16))}
    ${points.map(([x,y]) => `<ellipse cx="${x}" cy="${y+5}" rx="43" ry="30" fill="#7ba59a" opacity=".5"/>
      <ellipse cx="${x}" cy="${y}" rx="40" ry="29" fill="#e6d09b"/>
      <ellipse cx="${x}" cy="${y-3}" rx="38" ry="26" fill="#9bb889"/>`).join('')}`;
  return `<div class="harbor-board">${svg(520,300,'港口连接图',water+paths+extra)}${ports}</div>`;
}
function reliefMap(v,pair) {
  const base = v.base.map(([a,d])=>line(...star[a],...star[d],'#77958b',13)).join('');
  const added = bridgeGeometry(star,[pair],0,true);
  const nodes = star.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="28"
    stroke="#28564f" stroke-width="6" fill="${i===v.extra[0]?'#ffd061':'#407875'}"/>`).join('');
  return svg(520,300,'换班补桥图',base+`<path d="${added.path}" fill="none" stroke="#bd5732" stroke-width="20"/>`+nodes);
}
function routeView({t,v},{b,action}) {
  const edges = bridges(v);
  const points = t.id === 'coves' ? coves : t.id === 'repair' ? star :
    ['maker','guest'].includes(t.id) ? pentagon : t.id==='tour'&&!v.practice ? tenBridges : square;
  const stops = walk(edges,v.start,v.route);
  const here = stops.at(-1);
  const phase = v.phase;
  const ports = points.map((p,i) => {
    const active = phase === 'divide' ? !!v.zone[i] : phase === 'build' ? v.extra.includes(i) : here === i;
    if (phase === 'design') return `<span class="harbor-port" style="${pos(p)}">${letters[i]}</span>`;
    const stamp = phase === 'divide' ? v.zone[i] ? '金区':'蓝区' : here === i ? '船员所在' : '';
    return b('dock-'+i,letters[i],active,'harbor-port',letters[i]+'码头 '+stamp,pos(p));
  }).join('');
  const paths = edges.map((_,i) => bridgePath(points,edges,i,v.route.includes(i),i>=v.base.length,action));
  const map = harbor(points,paths.map(p => p.deck).join(''),ports,paths.map(p => p.marker).join(''));
  let heading,tools;
  if (phase === 'design') {
    heading = '点两地名称之间的连线牌，画桥或拆桥';
    tools = cells(5,designPairs.map(([a,d],i) => b('link-'+i,`${letters[a]}—${letters[d]}`,
      v.base.some(e => e.includes(a)&&e.includes(d)))).join('')) + row(b('seal','锁定原图，试着补桥',null,'accent'));
  } else if (phase === 'divide') {
    heading = '点码头分区 · 金色一组，蓝色一组';
    tools = row(badge('金区 '+v.zone.map((x,i) => x?letters[i]:'').join(''))+
      badge('蓝区 '+v.zone.map((x,i) => !x?letters[i]:'').join(''))+b('divide','核对分区',null,'accent'));
  } else if (phase === 'build') {
    heading = v.extra.length ? `桥头在${letters[v.extra[0]]}，再点另一处码头` : '点两处码头，搭一座新桥';
    tools = caption('再点一次同一码头可以取消。桥与桥交叉的地方没有码头。');
  } else {
    heading = here === undefined ? '点出发的码头' : `船员在${letters[here]}码头 · 点相邻码头或桥号`;
    tools = row(edges.map(([a,d],i) => b(`cross-${i}`,`<b>${i+1}</b> ${letters[a]}—${letters[d]}`,v.route.includes(i),
      'bridge-key '+(i>=v.base.length?'added':''),`第 ${i+1} 座桥 ${letters[a]}与${letters[d]}`)).join(''))+
      readout('航迹　'+(names(stops) || '还没出发'));
  }
  const choose = t.id==='tour' ? row(badge(v.practice?'五桥练习图':'十桥正式图')+
    b('switch',v.practice?'回到十桥正式图':'先试五桥小图')) : '';
  const starts = t.id==='tour'&&!v.practice ? paper(label('起点单 · 圈出所有能走通的起点')+
    row(points.map((_,i)=>b('origin-'+i,letters[i],v.origins.includes(i),'',letters[i]+'可以作起点')).join(''))):'';
  const warm = v.practice&&v.route.length===edges.length?readout('五桥练习已走通，可回到正式图。'):'';
  const relief = t.id==='repair' && phase==='walk' ? paper(
    label(`换班单 · 从${letters[v.extra[0]]}码头出发`)+
    caption('每张图都从原来的四座桥重新设计。金点是起点，橙线是新桥。圈出能一笔巡完的所有图。')+
    cells(3,outerPairs.map(([a,d],i)=>b('option-'+i,
      reliefMap(v,[a,d])+`${letters[a]}—${letters[d]}`,v.options.includes(i),'relief-chart',`补${letters[a]}到${letters[d]}的桥`)).join(''))):'';
  return `${choose}${label(heading)}${map}${tools}${notice(v.message)}
    ${row([['back','退一座桥'],['restart','另选起点'],['rebuild','换一座新桥'],['redraw','重分两区'],['edit','再改原图']]
      .filter(([op]) => t.model.moves(v).includes(op)).map(([op,title]) => b(op,title,null,'link-key')).join(''))}${starts}${warm}${relief}`;
}

function connections(list,directed) {
  return list.map(k => {
    const [x,y] = square[Math.floor(k/4)], [tx,ty] = square[k%4];
    const a = Math.atan2(ty-y,tx-x), dx = directed ? -Math.sin(a)*7 : 0, dy = directed ? Math.cos(a)*7 : 0;
    return line(x+dx,y+dy,tx+dx,ty+dy,'#477f7c',4) + (directed ?
      `<g transform="translate(${x*.37+tx*.63+dx} ${y*.37+ty*.63+dy}) rotate(${a*180/Math.PI})"><path d="M-8-9 9 0-8 9Z" fill="#396563"/></g>`:'');
  }).join('');
}
function rectangle(k) {
  const a = Math.floor(k/9), d = k%9;
  const x = a%3, y = Math.floor(a/3), w = d%3-x, h = Math.floor(d/3)-y;
  return svg(40,40,'花园长方形',`<path d="M4 4h32v32H4ZM4 20h32M20 4v32" stroke="#849e92" fill="none" stroke-width="1.3"/>
    <rect x="${4+x*16}" y="${4+y*16}" width="${w*16}" height="${h*16}" fill="#8cb293" stroke="#426857" stroke-width="2"/>`,'ticket-rect');
}
function mailView({v},{b,tabs}) {
  const list = v.lists[v.mode], garden = v.mode === 2;
  const ports = square.map((p,i) => b('site-'+i,letters[i],v.pick === i,'harbor-port',letters[i]+'港',pos(p))).join('');
  return `${tabs('mode',mailLabels,v.mode)}${label(garden ? '点两个对角收一张图，边沿网格线' : v.mode ? '先点出发港，再点目的港':'点两个港，接通双向联络线')}
    ${garden ? cells(3,series(9).map(i => b('site-'+i,`${i+1}`,v.pick === i,'garden-corner',`第 ${i+1} 个格点`)).join(''),'rectangle-board') :
      harbor(square,connections(list,v.mode),ports)}
    ${notice(v.message)}${caption(`已收 ${list.length} 项 · 点下方印记可以撤回`)}
    ${row(list.map((key,i) => b('remove-'+i,garden ? rectangle(key):ticket(v.mode,key),false,'ticket',
      garden ? `撤回格点 ${Math.floor(key/9)+1} 到 ${key%9+1} 的图`:`撤回 ${ticket(v.mode,key)}`)).join('') || '清单留白','ticket-list')}`;
}
const shell = svg(42,40,'贝壳',`<path d="M15 35Q-2 21 4 15 2 9 10 9 12 1 20 6 26 1 31 9 39 8 38 17 44 22 27 35Z" fill="#f9d49d" stroke="#b17a49" stroke-width="1.6"/>
  <path d="M9 11 18 32M20 7v25M32 11 24 32M12 34h17" stroke="#c48555" stroke-width="1.6"/>`,'shell-icon');
function shellsView({v},{b,tabs}) {
  const left = v.mode ? v.mode+7 : 8-sum(v.moves);
  const mode = v.mode-1;
  const lead = i => b('lead-'+i,i?`先取 ${i} 枚`:'让对方先手',i===v.first[mode]);
  const turn = (i,op) => row(`对方拿 ${i+1} 枚　我拿`+[1,2].map(n => b(op+'-'+n,n+' 枚',v.answers[mode][i]===n)).join(''));
  return `${tabs('mode',['试摆一局','8 枚回应卡','9 枚回应卡'],v.mode)}
    <div class="shell-shore">${row(shell.repeat(left) || (v.moves.length%2 ? '你点亮了灯塔！':'这局对方点亮了灯塔。'))}</div>
    ${v.mode ? `${row(lead(1)+lead(2)+(v.mode===2?lead(0):''))}
      ${paper(label('每轮都按这两条约定回应')+turn(0,'one')+turn(1,'two'))}
      ${caption('交付时会核对对方所有合法走法。哪怕只剩一枚，卡上的数量也要拿得出来。')}` :
      `${row((left ? b('take-1','拿 1 枚',null,'accent')+b('take-2','拿 2 枚',null,'accent'):'')+b('again','重摆这一局'))}
      ${caption('试摆伙伴轮流尝试拿 1 枚、2 枚，最后不够时取完。')}
      ${readout(v.moves.map((n,i) => (i%2 ? '伙伴':'你')+'取 '+n).join(' → ') || '由你先拿')}`}`;
}

export const routeViews = {tour:routeView,circuit:routeView,repair:routeView,coves:routeView,
  maker:routeView,guest:routeView,mail:mailView,shells:shellsView};
