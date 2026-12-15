import { levels, mirrorLeft } from './levels.mjs';
import { nodes, route, resolveLevel, roundCount } from './journey.mjs';
import {advanceLab, labActions, labVisits, leaveLab, newExpedition, restoreExpedition} from './labs/expedition.mjs';

export const mainSize = levels.length;
export const mainRounds = route.reduce((n,i) => n+roundCount(i),0);

const copy=x=>structuredClone(x);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const close=(a,b)=>Math.abs(a-b)<0.00001;

export function validValues(index,v,state){
  const l=levels[index]&&resolveLevel(index,state);
  if(!l || !v || typeof v!=='object') return false;
  if(l.initial.tiles){
    return Object.keys(v).length===1 && Array.isArray(v.tiles) && v.tiles.length===l.initial.tiles.length && v.tiles.every(x=>x===0||x===1);
  }
  return Object.keys(v).length===l.fields.length && l.fields.every(f=>finite(v[f.key]) && v[f.key]>=f.min && v[f.key]<=f.max && close((v[f.key]-f.min)/f.step,Math.round((v[f.key]-f.min)/f.step)));
}

export function evaluate(index,v,state){
  if(!validValues(index,v,state)) return {won:false,metrics:{},feedback:'装置的读数不完整，请重置这一关后再试。'};
  const l=resolveLevel(index,state),r=l.rules;
  let won=false,metrics={},feedback='';
  switch(levels[index].kind){
    case 'cargo':{
      const mass=v.a*24+v.b*36,boxes=v.a+v.b; metrics={mass,boxes}; won=mass===180&&boxes<=6;
      feedback=boxes>6?'甲板的位置不够了，有些箱子没能上船。':mass>180?'载重越过了安全线，船身正在下沉。':mass<180?'船上还有可用载重，港口的物资还没运齐。':''; break;
    }
    case 'angle':metrics={angle:v.angle}; won=v.angle===135; feedback='光束还没有经过入口浮标。留意起始方向和旋转方向。'; break;
    case 'schedule':{
      const ready=Math.max(v.soak+6,v.saw+4),finish=v.assemble+3;
      const overlap=v.saw<finish&&v.assemble<v.saw+4;
      metrics={ready,finish,overlap}; won=v.assemble>=ready&&!overlap&&finish<=9;
      feedback=v.assemble<ready?'装配开始时，木料或锯木工序还没有准备好。':overlap?'同一位工人被安排在两个地方，工序发生冲突。':'码头可以修好，但完工时已经超过了9分钟。';break;
    }
    case 'budget':{
      const cents=v.plants*150+v.stones*80;metrics={cost:cents/100,plants:v.plants,stones:v.stones};won=v.plants>=4&&v.plants+v.stones===r.slots&&cents<=r.budget*100;
      feedback=cents>r.budget*100?'钱包里的钱不够支付这份采购单。':v.plants<4?'树苗不足，花园没有达到最低绿化要求。':'有的空位没填上，或者物品比实际空位还多。';break;
    }
    case 'triangle':{
      const perimeter=v.base+v.left+v.right,closed=v.base+v.left>v.right&&v.base+v.right>v.left&&v.left+v.right>v.base;
      metrics={perimeter,closed};won=closed&&perimeter===12&&v.base>=5;
      feedback=!closed?'两根木杆的接头无法在地面上方相遇，桥架没有围出空间。':v.base<5?'桥架站住了，但跨度还够不到对岸。':'桥架能闭合，但木材总长度与12米的库存不一致。';break;
    }
    case 'mirror':{
      let mismatches=0;for(let r=0;r<5;r++) for(let c=0;c<2;c++) if(v.tiles[r*2+c]!==mirrorLeft[r*2+1-c]) mismatches++;
      metrics={mismatches,filled:v.tiles.reduce((a,b)=>a+b,0)};won=mismatches===0;feedback='对折时，还有地砖不能与左边的花纹重合。';break;
    }
    case 'ropes':{
      const supplied=v.rolls*24,used=v.pieces*8;metrics={supplied:supplied/10,used:used/10,left:(supplied-used)/10};won=v.pieces===r.pieces&&supplied===used;
      feedback=used>supplied?'绳子已经用完，还有风旗没有绳段。':v.pieces!==r.pieces?'裁好的绳段数量还没有与本次风旗一一对应。':'风旗都有绳段了，但桌上还剩下一截绳。';break;
    }
    case 'balance':metrics={left:r.count*v.mass+r.offset,right:r.right};won=metrics.left===r.right;feedback=metrics.left<r.right?'右边压低了天平，左边的总质量更小。':'左边压低了天平，左边的总质量更大。';break;
    case 'area':metrics={area:6*v.height,footprint:6+v.shift};won=metrics.area===r.target&&v.shift>=1&&v.shift<=3&&v.shift!==r.avoidShift;feedback=v.shift===r.avoidShift?'这与初次成功的错位相同，尚未验证另一种形状。':v.shift<1||v.shift>3?'田地上边缘进入了树根保护区。':'田地面积与种植需求还不一致。';break;
    case 'gears':metrics={gateA:v.time>0&&v.time%4===0,gateB:v.time>0&&v.time%6===0};won=metrics.gateA&&metrics.gateB&&v.time<=12;feedback=v.time===0?'零拍时闸门已经关闭，需要等下一次共同开启。':v.time>12?'已经错过安全潮汐窗口。':'船经过时，至少还有一道闸门没有打开。';break;
    case 'fractions':metrics={left:r.whole-v.a-v.b,a:v.a,b:v.b};won=v.a*3===r.whole&&v.b*4===r.whole;feedback=v.a+v.b>r.whole?'两道阀门分出的水，比本次整批水还多。':'菜园或果园收到的水，还不符合相对本次整体的份额。';break;
    case 'volume':metrics={volume:v.length*v.width*v.height,footprint:v.length*v.width};won=metrics.volume===r.target&&metrics.footprint<=r.footprint&&v.height<=r.maxHeight;feedback=v.height>r.maxHeight?'水仓超过了本次建筑允许的高度。':metrics.footprint>r.footprint?'水仓占用了步道，地面空间不够。':'水仓的容积与本次需求不一致。';break;
    case 'ratio':metrics={total:v.a+v.b,correctRatio:v.a>0&&v.a*3===v.b*2};won=metrics.total===r.total&&metrics.correctRatio;feedback=metrics.total!==r.total?'混合总量与本批可用余水不一致。':'总量够了，但两条水路的相对用量与配水图不一致。';break;
    case 'circle':metrics={perimeter:Math.round(628*v.radius)/100,area:Math.round(314*v.radius*v.radius)/100};won=metrics.perimeter<=r.fence&&metrics.area>=r.minArea;feedback=metrics.perimeter>r.fence?'围栏用完了，边界还留着一个缺口。':'围栏够用，但圆内的空间还不够。';break;
    case 'percent':{
      const restored=v.tiles.reduce((a,b)=>a+b,0);metrics={restored,percent:restored*100/r.whole,used:restored*r.perPlot};won=restored*100===r.whole*r.targetPercent&&metrics.used<=r.water;feedback=metrics.used>r.water?'修复用水已经用尽，选择的土地超过了本次用水配额。':'恢复比例还没有与计划一致。请核对本次土地的整体。';break;
    }
    case 'altitude':metrics={altitude:-3+3*v.up-2*v.down,moves:v.up+v.down};won=metrics.altitude===2&&metrics.moves<=5;feedback=metrics.moves>5?'控制器的指令容量不够，执行不完这份计划。':'潜水舱停在了平台的上方或下方，还没有对齐。';break;
    case 'discount':{
      const cents=v.shop===0?6000*v.quantity+1200:6300*v.quantity,best=Math.min(6000*r.quantity+1200,6300*r.quantity);metrics={cost:cents/100,quantity:v.quantity,budget:r.budget};won=v.quantity===r.quantity&&cents<=r.budget*100&&cents===best;feedback=v.quantity!==r.quantity?'补给箱数与本次远航清单不一致。':cents>r.budget*100?'这份补给单超过了本次资助预算。':'这份订单在预算内，但另一站的整单费用更低。';break;
    }
    case 'cone':{
      const capacity=3.14*v.radius*v.radius*v.height,water=v.pours*3.14*r.coneRadius*r.coneRadius*r.coneHeight/3;
      metrics={capacity,water:Math.round(water*100)/100,fill:water/capacity};
      won=v.radius===r.radius&&v.height===r.height&&close(water,capacity);
      feedback=v.radius!==r.radius||v.height!==r.height?'水塔的实际尺寸与图纸比例不相符。':water>capacity?'塔口溢水了，倒入的水量超过了容积。':'水面还没有到达塔顶。';break;
    }
  }
  return {won,metrics,feedback:won?'修复成功！你的方案让装置重新运转了。':feedback};
}

export function createState(seed=1){
  return {version:2,seed:Number.isSafeInteger(seed)?seed:1,screen:'title',level:0,stage:0,
    values:structuredClone(resolveLevel(0).initial),completed:[],records:Array.from({length:mainSize},()=>[]),
    legacyCompleted:[],attempts:Array(mainSize).fill(0),hintTier:0,history:[],solved:false,paused:false,feedback:null,ticks:0,
    exploration:newExpedition()};
}
export const isUnlocked=(s,i)=>Number.isInteger(i)&&i>=0&&i<mainSize&&nodes[i].requires.every(p=>s.completed.includes(p));
export function nextStation(s){
  const available=i=>!s.completed.includes(i)&&isUnlocked(s,i);
  if(available(s.level)&&s.records[s.level].length)return s.level;
  const downstream=route.filter(i=>available(i)&&nodes[i].requires.includes(s.level));
  if(downstream.length)return downstream[0];
  const missing=route.filter(i=>!s.completed.includes(i)&&nodes[i].requires.includes(s.level))
    .flatMap(i=>nodes[i].requires).find(available);
  return missing??route.find(available);
}

export function legalActions(s){
  if(s.paused)return [{id:'pause',label:'继续探索'},{id:'wait',label:'观察片刻',idle:true,input:{kind:'key',key:'o'}}];
  const a=[];
  if(s.screen==='title')a.push({id:'start',label:'扬帆出发'});
  else if(s.screen==='exploring')a.push(...labActions(s),{id:'pause',label:'暂停探索'});
  else {
    if(!s.solved&&s.screen==='playing'){
      for(const f of resolveLevel(s.level,s).fields){
        if(s.values[f.key]>f.min)a.push({id:`${f.key}-minus`,label:`减少${f.label}`,type:'adjust'});
        if(s.values[f.key]<f.max)a.push({id:`${f.key}-plus`,label:`增加${f.label}`,type:'adjust'});
      }
      if(s.values.tiles)for(let i=0;i<s.values.tiles.length;i++)a.push({id:`tile-${i}`,label:`切换第${i+1}格`,type:'tile'});
      a.push({id:'check',label:'试运行'});
      if(s.hintTier<3)a.push({id:'hint',label:'换个角度想'});
      if(s.history.length)a.push({id:'undo',label:'撤销上一步'});
    }
    if(s.solved&&(s.stage+1<roundCount(s.level)||nextStation(s)!==undefined))a.push({id:'next',label:s.stage+1<roundCount(s.level)?'去做变式验证':'带着发现去下一站'});
    a.push({id:'retry',label:'重新试试'},{id:'pause',label:'暂停探索'});
  }
  for(let i=0;i<mainSize;i++)if(isUnlocked(s,i))a.push({id:`visit-${i}`,label:levels[i].title,type:'visit'});
  a.push(...labVisits(s));
  a.push({id:'wait',label:'观察片刻',idle:true,input:{kind:'key',key:'o'}});
  return a;
}

function enter(s,i,stage){
  const round=stage??(s.completed.includes(i)?0:s.records[i].length);
  const next={...s,screen:'playing',level:i,stage:round,solved:false,paused:false,feedback:null,hintTier:0,history:[]};
  next.values=copy(resolveLevel(i,next).initial);
  return next;
}
export function transition(state,action){
  const id=typeof action==='string'?action:action?.id;
  if(!legalActions(state).some(a=>a.id===id))return state;
  let s=copy(state);
  if(id==='wait'){if(s.paused||!['playing','exploring'].includes(s.screen))return state;s.ticks++;return s;}
  if(id==='pause'){s.paused=!s.paused;return s;}
  if(id==='start')return enter(s,nextStation(s)??0);
  if(id.startsWith('visit-'))return enter(leaveLab(s),Number(id.slice(6)));
  if(s.screen==='exploring'||id.startsWith('explore-'))return advanceLab(s,id);
  if(id==='retry')return enter(s,s.level,s.stage);
  if(id==='next')return s.stage+1<roundCount(s.level)?enter(s,s.level,s.stage+1):enter(s,nextStation(s));
  if(id==='hint'){s.hintTier++;return s;}
  if(id==='undo'){s.values=s.history.pop();s.feedback=null;return s;}
  if(id==='check'){
    const result=evaluate(s.level,s.values,s);s.attempts[s.level]++;s.feedback=result;s.solved=result.won;
    // Commissioned records are immutable: replay is a sandbox, not a silent rewrite of downstream tasks.
    if(s.solved&&!s.records[s.level][s.stage])s.records[s.level].push({values:copy(s.values),hints:s.hintTier});
    s.completed=route.filter(i=>s.records[i].length===roundCount(i)).sort((a,b)=>a-b);
    if(s.solved&&s.completed.length===mainSize&&s.stage+1===roundCount(s.level))s.screen='complete';
    return s;
  }
  s.history.push(copy(s.values));s.history=s.history.slice(-100);s.feedback=null;
  if(id.startsWith('tile-')){const i=Number(id.slice(5));s.values.tiles[i]=1-s.values.tiles[i];}
  else{
    const f=resolveLevel(s.level,s).fields.find(f=>id===`${f.key}-plus`||id===`${f.key}-minus`);
    s.values[f.key]+=id.endsWith('-plus')?f.step:-f.step;
  }
  return s;
}

const stationList=x=>Array.isArray(x)&&new Set(x).size===x.length&&x.every(i=>Number.isInteger(i)&&i>=0&&i<mainSize);
const attemptsList=x=>Array.isArray(x)&&x.length===mainSize&&x.every(n=>Number.isSafeInteger(n)&&n>=0);
function migrateLegacy(data){
  if(!stationList(data.completed)||!attemptsList(data.attempts)||!Number.isInteger(data.level)||!levels[data.level])return null;
  // V1 tile counts differed. Preserve only historical completion, never turn it into V2 evidence.
  return {...createState(data.seed),legacyCompleted:[...data.completed].sort((a,b)=>a-b),attempts:[...data.attempts]};
}
export function restoreSave(data,{recoverExploration=false}={}){
  if(!data||typeof data!=='object'||!Number.isSafeInteger(data.seed))return null;
  if(data.version===1)return migrateLegacy(data);
  if(data.version!==2||!stationList(data.completed)||!stationList(data.legacyCompleted)||!attemptsList(data.attempts))return null;
  if(!Array.isArray(data.records)||data.records.length!==mainSize)return null;
  if(!Number.isInteger(data.level)||!levels[data.level]||!Number.isInteger(data.stage)||data.stage<0||data.stage>=roundCount(data.level))return null;
  const clean=createState(data.seed);
  // The route is topological. Validate each saved successful experiment against already-verified inputs.
  for(const i of route){
    const records=data.records[i];
    if(!Array.isArray(records)||records.length>roundCount(i)||records.length&&!isUnlocked(clean,i))return null;
    for(let stage=0;stage<records.length;stage++){
      const record=records[stage],context={...clean,level:i,stage};
      if(!record||!Number.isInteger(record.hints)||record.hints<0||record.hints>3||!evaluate(i,record.values,context).won)return null;
      clean.records[i].push({values:copy(record.values),hints:record.hints});
    }
    if(records.length===roundCount(i))clean.completed.push(i);
  }
  clean.completed.sort((a,b)=>a-b);
  if(JSON.stringify([...data.completed].sort((a,b)=>a-b))!==JSON.stringify(clean.completed))return null;
  if(!['title','playing','complete','exploring'].includes(data.screen)||typeof data.solved!=='boolean'||typeof data.paused!=='boolean')return null;
  if(!Number.isInteger(data.hintTier)||data.hintTier<0||data.hintTier>3||!Number.isSafeInteger(data.ticks)||data.ticks<0)return null;
  Object.assign(clean,{level:data.level,stage:data.stage,screen:data.screen,solved:data.solved,paused:data.paused,
    hintTier:data.hintTier,ticks:data.ticks,legacyCompleted:[...data.legacyCompleted].sort((a,b)=>a-b),attempts:[...data.attempts]});
  if(!isUnlocked(clean,clean.level)||clean.stage>clean.records[clean.level].length||!validValues(clean.level,data.values,clean))return null;
  if(!Array.isArray(data.history)||data.history.length>100||data.history.some(v=>!validValues(clean.level,v,clean)))return null;
  if(clean.solved&&(!clean.records[clean.level][clean.stage]||!evaluate(clean.level,data.values,clean).won))return null;
  if(!restoreExpedition(clean,data.exploration)){
    if(!recoverExploration)return null;
    clean.exploration=newExpedition();
    if(!restoreExpedition(clean,data.exploration,true)&&clean.screen==='exploring'){
      clean.screen='playing';clean.paused=false;
    }
  }
  if((clean.screen==='complete'||clean.exploration.back==='complete')&&(clean.completed.length!==mainSize||!clean.solved))return null;
  clean.values=copy(data.values);clean.history=copy(data.history);
  clean.feedback=data.feedback===null?null:evaluate(clean.level,clean.values,clean);
  return clean;
}
