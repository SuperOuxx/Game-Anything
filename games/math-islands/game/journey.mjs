import { levels } from './levels.mjs';

// Stable station ids preserve textbook references; sailing order follows relationships, not ids.
export const route = [0,3,6,7,5,8,11,9,10,12,14,16,1,15,4,2,13,17];
export const strands = [
  {id:'whole',name:'关系与整体',idea:'先认清整体，再比较部分，最后在新情境里作决定。',stations:[10,12,14,16]},
  {id:'space',name:'空间与度量',idea:'从面积分成体积与圆两路，最后汇合到圆柱与圆锥。',stations:[8,11,13,17],layers:[[8],[11,13],[17]]},
  {id:'planning',name:'守恒与规划',idea:'记录数量的来去，同时检查总量、单位与限制。',stations:[0,3,6,7,16]}
];
const node=(requires,rounds,bridge)=>({requires,rounds,bridge});
export const nodes = [
  node([],1,'先用实物搭配表示总量；这张物资单会变成花园的采购条件。'),
  node([],1,'先辨认角的起始边与方向，再到海平面两边研究位置与位移。'),
  node([],1,'这是独立的规划支线：留意等待时间、工序先后和工人的安排。'),
  node([0],1,'沿用装船时的“分别累计、检查总量”，把质量换成小数金额。'),
  node([],1,'总长度合适，结构就一定可行吗？试着把长度限制与能否围合一起检查。'),
  node([],1,'先观察对应点；以后在田地切拼中，也可以问问图形变了什么、保留了什么。'),
  node([3],2,'把采购的分组累计迁移到绳长：同一材料换一种单位和分组方式。'),
  node([6],2,'绳卷与绳段的等量关系，迁移为相同器材盒与配重的等量关系。'),
  node([],2,'先发现面积与底、高的关系，再只改变错位，验证什么保持不变。'),
  node([],1,'先找到两个水闸共同开启的时刻。打开引水通道后，水仓里的水就能送到各处。'),
  node([11,9],2,'水仓提供真实的整体；从半仓试验走到整仓分配，不能把剩余量偷换为整体。'),
  node([8],2,'从一块田地的面积走向一层水的容量；再在更小占地上保留相同容积。'),
  node([10],2,'先前比较“部分与整体”；现在比较“部分与部分”，再找回它们各占整体多少。'),
  node([8],2,'把已学的面积思想带到圆：边界缩短时，内部面积是否按同样比例变化？'),
  node([12],2,'把配方中的份额关系换成每百份表达；整体扩大后，要重新决定实际修复量。'),
  node([1],1,'方向任务中的参照边，迁移为数轴的零点；参照不同，位置与距离不能混为一谈。'),
  node([14,3,7],2,'汇合百分数、等量关系与采购规划：折扣作用于单价，运费作用于整单。'),
  node([11,13],2,'圆花园提供底面，水仓提供分层体积思想；再检查“同底等高”条件改变后的结论。')
];
export const roundCount=i=>nodes[i].rounds;
export const stageOf=(s,i)=>s?.level===i?(s.stage||0):0;
export const deployed=(s,i)=>s?.records?.[i]?.length===roundCount(i)?s.records[i].at(-1).values:null;

export function worldFacts(s){
  const facts=[];
  const add=(i,text)=>{if(deployed(s,i))facts.push({from:i,text});};
  const cargo=deployed(s,0),garden=deployed(s,3),tank=deployed(s,11),water=deployed(s,10),mix=deployed(s,12),land=deployed(s,14);
  add(0,`到港 ${cargo?cargo.a+cargo.b:0} 箱物资`);
  add(3,`已种 ${garden?.plants||0} 株树苗`);
  add(11,`水仓容量 ${tank?tank.length*tank.width*tank.height:0} m³`);
  add(10,`分水后交给配水站 ${tank&&water?tank.length*tank.width*tank.height-water.a-water.b:0} m³`);
  add(12,`配水后交给修复队 ${mix?.b||0} m³`);
  add(14,`恢复 ${land?land.tiles.reduce((a,b)=>a+b,0):0} / 20 块土地`);
  add(16,'补给已采购，节余留在事务所');
  add(17,'新水塔的两种量桶试验均已验证');
  return facts;
}

// Preview defaults make standalone rule experiments possible. Locked stations cannot be entered;
// in the journey, each value below is replaced by the upstream player's deployed record.
export function resolveLevel(index,s){
  const base=levels[index],stage=stageOf(s,index),second=stage===1;
  const l={...base,fields:base.fields.map(f=>({...f})),initial:structuredClone(base.initial),hints:[...base.hints],
    ...nodes[index],stage,stageName:roundCount(index)===1?'修复与迁移':second?'变式验证':'发现关系',
    inputs:[],rules:{},nextQuestion:'这个关系，换一种情境还适用吗？'};
  const input=(from,text)=>l.inputs.push({from,text});
  const setField=(key,values)=>Object.assign(l.fields.find(f=>f.key===key),values);
  const cargo=deployed(s,0)||{a:3,b:3};
  const garden=deployed(s,3)||{plants:4};
  const patch=deployed(s,8)||{height:4,shift:2};
  const tank=deployed(s,11)||{length:3,width:2,height:4};
  const tankVolume=tank.length*tank.width*tank.height;
  const water=deployed(s,10)||{a:8,b:6};
  const remainder=tankVolume-water.a-water.b;
  const mix=deployed(s,12)||{a:4,b:6};
  const land=deployed(s,14)||{tiles:Array.from({length:20},(_,i)=>+(i<12))};
  const circle=deployed(s,13)||{radius:2};
  switch(base.kind){
    case 'cargo':
      l.story='修复事务所先要把物资运到港。你选的箱数会决定下一站需要整理多少个花园空位。';
      break;
    case 'budget':{
      const slots=cargo.a+cargo.b+3;l.rules={slots,budget:10};
      input(0,`你运来 ${cargo.a+cargo.b} 箱物资；每箱腾出1个位置，花园另有3个空位。`);
      l.mission=`花园共有${slots}个空位，每处放1株树苗或1块石头，树苗至少4株。树苗1.50元/株、石头0.80元/块。用10元填满，不多买、不超支。`;
      setField('plants',{max:slots});setField('stones',{max:slots});
      l.hints=['物品数量与费用，是同一种总量吗？','回想装船时，怎样同时检查两种限制？','用表格分开记下数量与金额，换小单位后再核对。'];
      break;
    }
    case 'ropes':{
      const pieces=second?garden.plants*3:9;l.rules={pieces};
      input(3,`花园实际种下 ${garden.plants} 株树苗，正式布置时每株要挂3面风旗。`);
      l.mission=`${second?'现在按花园实际树苗数正式布置':'先为试验区布置9面风旗'}：需要${pieces}段绳，每段0.8米。只卖2.4米整卷。购买、裁切，让每面旗有绳，且没有余绳。`;
      setField('pieces',{max:Math.max(18,pieces+3)});setField('rolls',{max:8});
      l.hints=['材料买进来与裁出去，分别怎样记录？','采购时把不同金额换成相同单位的方法，这次还能用吗？','画一卷绳，试着分段；再检查放大布置后，哪些关系应当保留。'];
      l.explanation='卷数×每卷长度与段数×每段长度描述同一份材料。换单位不改变总长度；需求改变时，要重新检查整卷购买能否无余料。';
      l.nextQuestion='正式花园的树苗数不同了。原来的购买方案还能直接搬过去吗？';break;
    }
    case 'balance':{
      const count=second?2:3,offset=second?3:2,right=second?11:17;
      l.rules={count,offset,right};
      input(6,'绳卷与绳段表示同一总长度；这次用相同思想表示天平两侧的总质量。');
      l.mission=`${second?'器材单换了一种装箱方式':'先校准样品天平'}：左盘${count}只相同器材盒和${offset}kg配重，右盘${right}kg。调整每只盒的质量，让天平平衡。`;
      l.explanation='总量相等不代表每一部分都相等。用“盒数×每盒质量＋配重＝右盘质量”表示关系；盒数或配重改变时，必须重建等式。';
      l.hints=['天平比较的是一只盒，还是一整盘？','绳段与绳卷描述同一总长；这里哪两种表示描述同一总质量？','画出相同的小盒与已知配重，想想两边同时去掉相同的量会怎样。'];
      l.nextQuestion='换成不同盒数与配重后，你还能用同样的等量思想吗？';break;
    }
    case 'area':{
      const first=s?.records?.[8]?.[0]?.values;
      l.rules={target:24,avoidShift:second?first?.shift:null};
      l.mission=second?'还是底6米、面积24平方米的田地，错位仍须在1至3米之间。这次请采用与初次成功不同的错位，保留相同面积。':'修复底6米、面积24平方米的平行四边形田地。上边缘向右错开1至3米避开树根，调整垂直高度与错位。';
      if(second)input(8,`初次实验的水平错位为 ${first?.shift??2} m；这次只换错位方案。`);
      l.hints=['倾斜程度与垂直高度是一回事吗？','想象切下一侧的三角形再平移，什么量没有丢失？','把两次方案画在同一网格里，分别比较底、高和面积。'];
      l.nextQuestion='不改变底和高，只换一个倾斜程度，面积会保留吗？';break;
    }
    case 'volume':{
      const target=6*patch.height,footprint=second?6:8,maxHeight=second?4:3;l.rules={target,footprint,maxHeight};
      input(8,`田地面积 ${target} m²，每平方米需预留1 m³灌溉水。储量由实际田地需求决定，面积与体积单位不同。`);
      l.mission=`用整数米设计${target}m³水仓，占地最多${footprint}m²，高度不超过${maxHeight}m。${second?'现在检修通道加宽，占地变小了，仍须保留同样容量。':'先让一层层水的总体积达到需求。'}`;
      l.hints=['一层的面积，与整个水仓的容量有什么不同？','回想田地里底与高的作用；把水仓想成叠起的相同薄层。','记录不同占地与高度的组合，检查容量和两条限制，而不只看其中一项。'];
      l.explanation='底面积描述一层，体积描述所有层。长方体体积＝底面积×高。占地缩小而容量不变时，需要重新安排高度，并检查建筑限制。';
      l.reflection='如果把同一个水仓的长和宽互换，占地与容量会怎样？哪些限制还需要检查？';
      l.nextQuestion='通道变宽后，水仓不能沿用原来的占地，你会保留什么、改变什么？';break;
    }
    case 'fractions':{
      const whole=second?tankVolume:tankVolume/2;l.rules={whole};
      setField('a',{max:whole,unit:'m³'});setField('b',{max:whole,unit:'m³'});
      input(11,`已建水仓容量 ${tankVolume} m³；${second?'正式分配使用整仓':'试验只取半仓'}。`);
      input(9,'你已验证水闸共同开启的时刻，水源通道已经打通。');
      l.mission=`${second?'正式分配整仓水':'先在半仓水上试验'}：本次整体是${whole}m³。菜园取本次整体的1/3，果园取本次整体的1/4，其余保留。分别调节两处水量，不能把第一次分配后的余水当成新的整体。`;
      l.hints=['这里的“全部”究竟指哪一批水？','水仓里一层层累计的办法，能帮你画出同一个整体吗？','用两条等长水量条分别分组，核对两次分配是否仍参照同一条整条。'];
      l.explanation='两个分数都以本次整批水为单位“1”。从半仓换到整仓，份额关系不变，实际水量要随整体改变。正式分配后的余水才会流向下一站。';
      l.reflection='如果把“整仓的1/4”换成“余水的1/4”，数字相同，含义和实际水量还相同吗？';
      l.nextQuestion='正式任务的整体变大了；保留原来的水量，是否还保留了原来的份额？';break;
    }
    case 'ratio':{
      const total=second?remainder:remainder/2;l.rules={total};
      setField('a',{max:remainder,unit:'m³',label:'蓝线苗圃用水'});setField('b',{max:remainder,unit:'m³',label:'金线修复用水'});
      l.title='绿洲的配水图';l.initial={a:0,b:0};
      input(10,`整仓分水后余下 ${remainder} m³，先试配一半，再使用整批余水。`);
      l.mission=`把${total}m³余水分给蓝线苗圃与金线修复队，水量保持2:3。${second?'这次使用全部余水，不能照搬试配用量。':'先用半批试配。'}金线的水将交给土地修复队。`;
      l.hints=['2:3比较的是哪两个部分？它们合起来又是什么？','分水时的“部分占整体”，和现在的“部分与部分”，能画在同一条图上吗？','画等大的小份再组合成整批，观察同时放大与各加同样多是否相同。'];
      l.explanation='2:3描述部分与部分；合起来是5份，所以两部分分别占整体的2/5与3/5。扩大总量时，要保持份额关系，而不是保持两者的差。';
      l.reflection='如果给两条水路各增加相同水量，和把两路同时扩大相同倍数，效果一样吗？';
      l.nextQuestion='整批余水与试配量不同了，怎样扩大配方而不改变关系？';break;
    }
    case 'circle':{
      l.rules=second?{fence:12.56,minArea:12.56}:{fence:25.12,minArea:50.24};
      input(8,'你已验证平面面积与形状改变的关系，这次比较圆的边界和内部。');
      l.mission=`${second?'把试验迁移到更小的圆形水塔用地':'先围一片圆花园'}：围栏最多${l.rules.fence}m，面积至少${l.rules.minArea}m²。调半径施工，π取3.14。${second?'围栏预算减半，面积需求的变化也一样吗？':''}`;
      l.hints=['边界长度与内部面积，是同一种量吗？','田地切拼时保持了什么？这里半径改变后还能说面积不变吗？','记录两次半径、边界与面积，用图比较，不只比较数字的差。'];
      l.explanation='圆周长＝2πr，圆面积＝πr²。半径减半，边界长度减半，面积却成为原来的1/4；长度与面积不能按同一倍数缩放。';
      l.nextQuestion='围栏预算减半以后，内部空间也只减少一半吗？';break;
    }
    case 'percent':{
      const whole=second?20:10;l.rules={whole,targetPercent:60,water:second?mix.b:mix.b/2,perPlot:0.5};
      l.initial={tiles:Array(whole).fill(0)};
      input(12,`配方站交来 ${mix.b} m³修复用水；每恢复一块土地要0.5m³。试验区使用半批，正式区使用整批。`);
      l.mission=`${second?'正式区有20块土地，使用整批修复用水':'试验区有10块土地，使用半批修复用水'}。恢复其中60%，点击选择土地。每块用0.5m³，不能超过本次配额。正式恢复每块可获5元资助，另有基础经费130元。`;
      l.hints=['恢复比例比较的是哪两个量？这次整体变了吗？','配方中用同样大小的份表示关系，这次能把全部土地也画成一条份额图吗？','对照试验区和正式区，区分“比例不变”与“块数不变”。'];
      l.explanation='百分数把部分与整体的关系改写为每百份中的份数。60%与3/5描述同一种份额；土地总数改变时，比例相同不意味着恢复块数相同，还要核对实际用水量。';
      l.nextQuestion='从10块试验田走到20块正式田，同样的恢复比例意味着什么？';break;
    }
    case 'discount':{
      const grant=130+5*land.tiles.reduce((a,b)=>a+b,0),quantity=second?5:3,budget=grant+(second?125:0);
      l.rules={quantity,budget};
      input(14,`恢复土地获得资助，含基础经费共 ${grant} 元。${second?'扩单另获125元专款。':''}`);
      input(3,'采购时要同时检查数量与总费用。');input(7,'等量关系帮助你分开表示每箱费用与整单费用。');
      l.mission=`买恰好${quantity}箱补给，预算${budget}元，并选择整单费用最低的站点。甲站80元/箱、七五折，整单另收12元运费；乙站90元/箱、七折、免运费。${second?'订单扩大了，先前的选择还最合算吗？':''}`;
      l.hints=['折扣比较的整体是什么？运费又属于每箱还是整单？','土地恢复率表达了部分占整体；折扣中的整体换成了什么？','把两家每箱费用与一次性费用分栏，分别试算小订单和大订单。'];
      l.explanation='折扣以原价为整体。总费用＝折后单价×箱数＋整单运费。箱数改变时，一次性费用的影响也改变，因此“上次更省钱”不能替代这次比较。';
      l.nextQuestion='扩单后，即使两家都不超预算，也要重新比较哪家更省。';break;
    }
    case 'altitude':
      input(1,'灯塔任务先找起始边；这次先找数轴的零点与正方向。');break;
    case 'cone':{
      const radius=circle.radius,height=tank.height,coneHeight=second?height/2:height;
      l.rules={radius,height,coneRadius:radius,coneHeight};
      input(13,`水塔底面采用已验证圆形用地的半径 ${radius} m。`);
      input(11,`水塔采用已建长方体水仓的高度 ${height} m；仍用“底面积×高”研究体积。`);
      l.mission=`按1:50图纸建圆柱水塔：图上内半径${radius*2}cm、高${height*2}cm。旋钮用实际米。用内半径${radius}m、高${coneHeight}m的满圆锥桶取河水做注水试验，让水塔恰好满。${second?'桶的高度变了，初次桶数还能照用吗？':'先用同底等高的桶试验。'}`;
      l.hints=['图上的厘米与旋钮上的米，是否已经在同一单位下比较？','圆花园的底面与水仓的一层层体积，能在这里合成一个模型吗？','分别比较桶与塔的底、高；上次成立的条件，这次是否仍然全部成立？'];
      l.explanation='比例尺先作用于长度，并须统一单位。圆柱体积＝底面积×高，圆锥体积为同底等高圆柱的1/3；桶高改变后，应重新比较体积，不能无条件套用三桶结论。';
      l.reflection='如果量桶的半径改变而高度不变，用水量会按同样的倍数改变吗？可以调用圆花园的哪次发现？';
      l.nextQuestion='量桶高度变了，但塔没有变。先检查旧结论的条件，再决定桶数。';break;
    }
  }
  l.story??=nodes[index].bridge;
  return l;
}
