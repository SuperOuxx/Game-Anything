import {icon} from '../scenes.mjs';
import {letters,names,number,series} from './shared.mjs';
import {
  chart,convoy,demand,flash,footprints,lengthOf,logLabels,logValue,observeBlock,patrolOrigin,
  permits,pieceCounts,radioOwners,radios,rollSize,secretBlock,secretStock,sizes,
  testDepths,tidalPositions,wagonKinds,wagonStats,warehouse
} from './challenges.mjs';
import {boundary} from './garden.mjs';
import {walk} from './routes.mjs';
import {bridgePath,harbor,pos} from './routes-view.mjs';
import {grid} from './garden-view.mjs';
import {lamp,river} from './time-view.mjs';
import {badge,caption,cells,label,notice,paper,readout,row} from './widgets.mjs';

const sign=(b,i,on,word='盖章')=>b(`sign-${i}`,on?'✓ 已圈选':word,on);
const remove=(b,i)=>b(`remove-${i}`,'撤下',null,'link-key',`撤下第 ${i+1} 份`);
const folder=(v,b,format,action=()=>'',title='已存清单')=>v.rows.length?paper(label(title)+
  v.rows.map((data,i)=>`<div class="filed-row"><span class="file-no">${i+1}</span><div>${format(data,i)}</div>
    <div class="file-action">${action(i)}${remove(b,i)}</div></div>`).join('')):'';

function relayView({v,c},{b}){
  const tape=id=>row(radios[id].map(lamp).join(''),'signal-strip');
  const forecast=id=>`<div class="forecast-strip"><b>${letters[id]}机</b>${tape(id)}<span>→</span>
    ${series(3).map(j=>v.beats[j]?lamp(flash(id,v.beats[j])):'<i>·</i>').join('')}</div>`;
  const orders=radioOwners(c).map((id,k)=>paper(
    label(`${k?'南':'北'}港来电`)+row(v.beats.map((n,j)=>badge(`第 ${n} 拍　`+(k*2===j?'雾':lamp(flash(id,n))))).join(''))+
    cells(3,radios.map((_,i)=>b(`ship${k}-${i}`,letters[i]+'机',v.answers[k]===i)).join('')))).join('');
  return `${label('选三个观测拍号')}${cells(6,series(12).map(i=>b('beat-'+(i+1),i+1,v.beats.includes(i+1))).join(''),'gate-band')}
    ${caption(`左边是每台机器的完整重复段，右边是你选的 ${v.beats.join('、')||'三个'} 拍。`)}
    <div class="forecast-table">${radios.map((_,i)=>forecast(i)).join('')}</div>
    ${notice(v.message)}${v.locked?orders+row(b('edit','重设观测点')):row(b('scan','轮流遮住一拍试验',null,'accent'))}`;
}

const narrowsMap=[[46,150],[120,46],[194,150],[120,254],[326,150],[400,46],[474,150],[400,254]];
function narrowsView({v},{b,action}){
  const route=v.routes[v.permit], edges=chart(v.permit);
  const stops=walk(edges,patrolOrigin,route);
  const ports=narrowsMap.map((point,i)=>b('dock-'+i,letters[i],i===stops.at(-1),'harbor-port',letters[i]+'码头',pos(point))).join('');
  const paths=edges.map((_,i)=>bridgePath(narrowsMap,edges,i,route.includes(i),i===10,action));
  const permitsList=cells(4,permits.map(([a,d],i)=>b('permit-'+i,
    `<span>${letters[a]}—${letters[d]}</span><small>${v.signed.includes(i)?'✓ 已盖章':v.routes[i].length+' / 11'}</small>`,
    i===v.permit,'permit-card')).join(''),'permit-list');
  const map=harbor(narrowsMap,paths.map(p=>p.deck).join(''),ports,paths.map(p=>p.marker).join(''));
  const keys=edges.map(([a,d],i)=>b('cross-'+i,`<b>${i+1}</b>${letters[a]}—${letters[d]}`,route.includes(i),
    'bridge-key '+(i===10?'added':i===8?'sluice':''),`第 ${i+1} 座桥 ${letters[a]}与${letters[d]}`)).join('');
  return `${label('选一张许可试走 · 切换时各自留稿')}${permitsList}
    ${row(badge('第 4 步过 9 号桥')+badge('11 号是新桥')+badge(`当前在${letters[stops.at(-1)]}码头`))}
    ${map}${row(keys)}${readout('航迹　'+names(stops))}
    ${notice(v.message)}${row(b('back','退一座桥')+b('restart','回丙重走')+
      b('sign',v.signed.includes(v.permit)?'✓ 本单已盖章':'给这张许可盖章',v.signed.includes(v.permit)))}`;
}

function cutstockView({v},{b}){
  const roll=v.rolls[v.slot], sample=v.slot===5;
  const strand=ids=>`<div class="stock-line">${ids.map(i=>`<span class="stock-kind-${i}" style="width:${100*sizes[i]/rollSize}%">${sizes[i]}</span>`).join('')}</div>`;
  return `${label('正式用绳 · 选一卷再放入绳段')}${cells(3,v.rolls.map((ids,i)=>b(`slot-${i}`,
    `<span>${i===5?'试样':`第 ${i+1} 卷`}</span><small>余 ${rollSize-lengthOf(ids)} 分米</small>`,v.slot===i,'permit-card')).join(''))}
    ${paper(label(sample?'试样 · 不算入交货':'正在裁第 '+(v.slot+1)+' 卷')+strand(roll)+
      row(sizes.map((n,i)=>b('add-'+i,`裁 ${n} 分米`)).join(''))+row(b('pop','撤下末段')+b('clear','清空这一卷')+
      (sample?b('file','存这份试样',null,'accent'):'')))}
    ${notice(v.message)}${label('正式订单 · 已裁 / 需求')}
    ${row(pieceCounts(v.rolls.slice(0,5).flat()).map((n,i)=>badge(`${sizes[i]} 分米　${n} / ${demand[i]}`)).join(''))}
    ${v.rolls.slice(0,5).map((ids,i)=>ids.length?`<div class="stock-tray"><small>卷 ${i+1}</small>${strand(ids)}</div>`:'').join('')}
    ${caption('选“试样”另剪一卷。余绳不足 5 分米时存档，清空试样后再剪另一种。')}
    ${folder(v,b,ns=>strand(ns.flatMap((n,i)=>Array(n).fill(i))),undefined,'不同的单卷试样')}`;
}

function customsView({v,c},{b,slider}){
  const r=warehouse(v.a,v.b);
  const summary=([a,d])=>`甲 ${a} 件　乙 ${d} 件`;
  const dossier=v.locked?paper(label('档案员回信')+readout(`${logLabels[v.log]} ${logValue(secretStock(c),v.log)} 件`)+
    cells(2,v.rows.map((pair,i)=>b('choose-'+i,summary(pair),v.clue===i)).join(''))+row(b('edit','再查一次原单'))) :
    `<div class="lab-split">${slider('a',v.a,1,21,'甲开仓',v.a+' 件')}${slider('b',v.b,1,12,'乙开仓',v.b+' 件')}</div>
    ${paper(label('调拨 → 乙翻倍 → 分别装箱')+
      (v.a%3?notice('调拨时无法分出完整件。'):cells(2,[[r.left,r.fullA,4],[r.right,r.fullB,6]].map(([n,m,k],i)=>
        readout(`${i?'乙':'甲'}仓末尾 ${n} 件<br>${m} 满箱 · 余 ${n%k} 件`)).join('')))+row(b('file','收进原单夹',null,'accent')))}
    ${folder(v,b,summary,undefined,'开仓单据')}${label('只申请一栏档案')}${cells(2,logLabels.map((x,i)=>b('log-'+i,x)).join(''))}`;
  return `${row(badge('甲每箱 4 件 · 满 2 箱')+badge('乙每箱 6 件 · 满 4 箱'))}${dossier}${notice(v.message)}`;
}

function dispatchView({v},{b}){
  return `${row(badge('10 辆 · 38 轮')+badge('至少 25 箱')+badge('每种都有 · 棚车至少 2 辆'))}
    <section class="wagon-roster">${wagonKinds.map((name,i)=>{
      const [w,l,c]=wagonStats[i];
      return `<div><span><strong>${name}</strong><small>${w} 轮 · ${l} 箱 · ${c} 元</small></span>
        ${b('less-'+i,'−',null,'',`减少${name}`)}<b>${v.cars[i]}</b>${b('more-'+i,'＋',null,'',`增加${name}`)}</div>`;
    }).join('')}</section>
    ${readout(tasksForConvoy(v.cars))}${row(b('clear','清空车位')+b('file','存一份车单',null,'accent'))}${notice(v.message)}
    ${folder(v,b,ns=>`<b>${ns.join(' / ')}</b><small>${tasksForConvoy(ns)}</small>`,i=>sign(b,i,v.cheapest.includes(i)),'轻车 / 平板 / 棚车 / 重车')}`;
}
function tasksForConvoy(ns){
  const r=convoy(ns);
  return `${r.wheels} 轮 · ${r.load} 箱 · ${r.cost} 元`;
}

function turntideView({v},{b,slider}){
  const [left,right]=tidalPositions(v.a,v.b,v.tick/2);
  const reading={left,right,gap:Math.abs(left-right)};
  return `${row(badge('前 3 拍 → 1 格/拍')+badge('之后 ← 1 格/拍')+badge('交接区 10 到 16 格'))}
    <div class="lab-split">${slider('a',v.a,0,4,'甲出发',v.a+' 拍')}${slider('b',v.b,0,4,'乙出发',v.b+' 拍')}</div>
    ${river({...v,mode:0},reading,[{x:0},{x:24}])}
    ${slider('tick',v.tick,0,14,'时间针 · 每小格半拍',v.tick/2+' 拍')}
    ${slider('flag',v.flag,-1,24,'岸边插旗',v.flag<0?'未插旗':v.flag+' 格')}
    ${row(b('file','记录这一班',null,'accent'))}${caption('调到整拍并插旗后才能记入班表。等在岸边的时间不计入航行时间。')}${notice(v.message)}
    ${folder(v,b,([a,d,t,x])=>`甲 ${a} 拍 · 乙 ${d} 拍出发<small>第 ${t} 拍 · ${x} 格交接</small>`,i=>sign(b,i,v.best===i,'最短'),'已存班表')}`;
}

function reserveView({v},{b}){
  const board=grid(v.tiles,5,(i,green,face,cls)=>b(`plot-${i}`,face+icon(green?'leaf':'sun'),
    v.pick===i,cls,`第 ${i+1} 格，${green?'绿地':'空地'}`),boundary(v.tiles));
  const gallery=v.rows.map((tiles,i)=>`<section>
    ${grid(tiles,5,null,boundary(tiles,5,v.wall.includes(i)),[],true)}
    ${caption(`整圈 ${boundary(tiles).length} 米<br>借墙 ${boundary(tiles,5,true).length} 米`)}
    ${row(sign(b,i,v.wall.includes(i),'借墙')+remove(b,i))}</section>`).join('');
  return `${label('北侧贴墙 · 点一绿一空交换')}
    <div class="drawing-now"><div class="brick-wall">北 墙</div>${board}</div>
    ${row(['north','south','west','east','turn'].map((op,i)=>b(op,['↑','↓','←','→','旋转'][i],null,'',`整图${['上移','下移','左移','右移','顺时针旋转'][i]}`)).join(''))}
    ${readout(`整圈 ${boundary(v.tiles).length} 米 · 借墙 ${boundary(v.tiles,5,true).length} 米`)}
    ${row(b('file','收进最省图册',null,'accent'))}${notice(v.message)}
    ${gallery?label('给北墙一单中最省的图盖章')+'<div class="land-collection">'+gallery+'</div>':''}`;
}
const blockName=i=>`底 ${footprints[Math.floor(i/5)]} · 高 ${i%5+1}`;
function soundingsView({v,c},{b}){
  const depth=testDepths[v.trial];
  if(v.locked)return `${label('复测报告')}${readout(`起始 ${depth} 分米 → 实测 ${number(observeBlock(secretBlock(c),depth).final)} 分米`)}
    ${caption('点一块签收。底面积用平方分米，高用分米。')}
    ${cells(2,v.models.map(i=>b('pick-'+i,blockName(i),v.pick===i)).join(''))}${row(b('edit','重查记录'))}`;
  const table=footprints.map((n,k)=>`<div class="block-line"><strong>底 ${n}</strong>${series(5).map(j=>{
    const i=5*k+j;
    return b('model-'+i,`高 ${j+1}`,v.models.includes(i),'',blockName(i));
  }).join('')}</div>`).join('');
  const comparisons=v.models.map(i=>{
    const r=observeBlock(i,depth);
    return `<div class="model-level"><span>${blockName(i)}</span><i><b style="width:${r.final/8*100}%"></b></i>
      <strong>${r.overflow?'溢水':number(r.final)+' 分米'}</strong></div>`;
  }).join('');
  return `${label('旧记录 · 水深从 1 到 1.5 分米')}${caption('点表格圈出所有候选块。底面积用平方分米，高用分米。')}
    <div class="block-picker">${table}</div>
    ${label('选择初深，对照各候选块的复测水位')}${row(testDepths.map((n,i)=>b('trial-'+i,`${n} ${v.tests.includes(i)?'✓':''}`,v.trial===i,'',`初深 ${n} 分米`)).join(''))}
    ${paper(label(`初深 ${depth} 分米`)+(comparisons||caption('先在上表圈出候选块。'))+caption('水尺读数按分米计，最多保留三位小数。'))}
    ${row(b('sign',v.tests.includes(v.trial)?'✓ 已选这一档':'给这一档盖章',v.tests.includes(v.trial))+
      b('measure','核对并实测',null,'accent'))}${notice(v.message)}`;
}

export const challengeViews={relay:relayView,narrows:narrowsView,cutstock:cutstockView,
  customs:customsView,dispatch:dispatchView,turntide:turntideView,reserve:reserveView,soundings:soundingsView};
