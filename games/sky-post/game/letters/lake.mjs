import {range, num, one, many, path, sameSet, equal, sum, firstIssue, reply, names} from '../tools.mjs'
import {letter, sgn, dist} from './common.mjs'

export const edges = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[6,3],[1,6],[6,0]]
export function cross(start, road, net=edges){
  let point=start
  for(const id of road){
    const e=net[id]
    if(!e?.includes(point)) return -1
    point=sum(e)-point
  }
  return point
}
export function completeTrail(start,road,net=edges){
  return road.length===net.length && new Set(road).size===net.length &&
    road.every(i=>Number.isInteger(i)&&i>=0&&i<net.length) && cross(start,road,net)>=0
}
export function onTrail(v,id,net=edges) {
  return !v.road.includes(id) && net[id].includes(cross(v.start,v.road,net))
}
export const docks=range(7).map(i=>names[i])
export function trailField(net=edges) {
  return path('road','依次过桥',range(net.length,1),net.length,(v,id)=>onTrail(v,id,net))
}

export function findCrossing(position, until=20) {
  let size=0
  for(let t=0;t<until;t++){
    const [a,b]=position(t),[c,d]=position(t+1)
    if(a===b) return {time:t,place:a}
    const gap=a-b, delta=(c-d)-gap
    if(delta===0) continue
    size=-gap/delta
    if(size>0 && size<=1) return {time:t+size,place:a+(c-a)*size}
  }
  return null
}

export function sailing(length,until,pos,more=[],step=1) {
  const hit=findCrossing(pos,until)
  return {
    view:'motion', length,until,pos,
    fields:[one('t','航行时间轴',range(until*2+1).map(i=>i/2+' min')),num('mark','在第几米交接',length,'m',0,0,step),...more],
    facts(v){
      if(v.t===-1) return '时间轴尚未定格'
      const [a,b]=pos(v.t/2)
      return v.t/2+' min · Blue '+a+' m · Red '+b+' m · 相距 '+dist(a,b)+' m'
    },
    issue:v=>firstIssue(v.t/2!==hit?.time&&'定格的不是第一次相遇。',v.mark!==hit.place&&'交接旗还没立在两位信使交接的位置。')
  }
}

export function depth(base,foot,height,start) {
  const water=base*start
  const top=(base-foot)*height
  return water<=top ? water/(base-foot) : (water+foot*height)/base
}

const lens=['R B R Y','R B R R B','R B R Y B','R B R B Y B']
export const lightBands=lens.map(x=>x.split(' '))
export const readAt=(band,t)=>band[(t-1)%band.length]
export const lightLabels=['Red','Blue','Yellow']
const downSteps=[4,-3]
const liftPath=v=>v.path.reduce((track,i)=>[...track,track.at(-1)+downSteps[i]],[-5])

export const lake=[
  letter('lift','海面下的车站',2,'K2 K16 energy','~4A3 4A5 R3',7,()=>({
    text:'Our lift is five metres below sea level. The station is six metres above sea level. Go up four metres or go down three metres at a time. Stay between −8 m and +8 m, including both ends. Use as few moves as possible.',
    words:'lift|below|above|sea level|up|down|at a time|between|including|as few as possible',
    job:'海面记为 0。按指令移动升降舱，不可中途越界。到站后记录出发到终点的净上升距离，单位 m。',
    view:'lift',readings:liftPath,fields:[path('path','移动指令',['Up 4 m','Down 3 m'],12),num('rise','净上升',20,'m')],
    facts:v=>liftPath(v).map(sgn).join(' → ')+' m · '+v.path.length+' 次',
    issue:v=>firstIssue(liftPath(v).some(x=>Math.abs(x)>8)&&'有一段行程越过了井道的边界。',liftPath(v).at(-1)!==6&&'舱门和车站地面没有齐平。',v.path.length!==8&&'还有用更少指令的行程。',v.rise!==11&&'两端的高度差没有和记录相符。'),
    reply:()=>reply('用 The lift 开头，报告起点和终点相对海面的位置。','The lift|went from|five metres below|sea level|to six metres|above it.','goes from|five metres above|below it.'),
    hints:['两个位置分别以什么为参照？终点的读数就是路程吗？','同样的几条指令，交换顺序会影响哪部分记录？','在竖线上画一条完整轨迹，再把起点和终点单独标到一张空白纸上。'],
    lesson:'位置是相对海面读出的数，位移要比较两个位置。below 和 above 分别表示低于和高于。每组上下动作的次序还决定会不会越界。',
    another:'只看上下指令的次数可以先检查能否抵达。得到一组次数后，仍要逐步验证中途有没有离开井道。'
  })),
  letter('bridges','燕子飞过十座桥',0,'tour circuit narrows','4A5 ~4B1 ~6B2 R3',5,()=>({
    text:'Cross every bridge exactly once. Cross Bridge 2 before Bridge 6. You may visit a dock again. Which docks can we start from? Tell me all of them.',
    words:'cross|every|bridge|exactly once|before|dock|again|all',
    job:'点码头字母选起点，再点桥号走。平行桥各算一座，途中不能跳到别处。交一条完整航迹，并圈出全部可行起点。改起点前请退回原点。',
    view:'bridges',net:edges,
    fields:[one('start','本次出发',docks),trailField(),many('starts','所有可行起点',docks)],
    allow:(v,act)=>!(act.startsWith('start:')&&v.road.length),
    facts:v=>v.start<0?'等待出发':names[v.start]+' → '+names[cross(v.start,v.road)]+' · '+v.road.length+' 座桥',
    issue:v=>firstIssue(!completeTrail(v.start,v.road)&&'还没有一条连续且不重复的完整巡查记录。',v.road.indexOf(1)>v.road.indexOf(5)&&'两座指定桥上的戳记次序和来信不符。',!sameSet(v.starts,[1,3])&&'实际能出发的码头与圈出的集合不同。'),
    reply:v=>reply('用 I 开头，报告实际出发地和到达地，再说明桥的先后。','I|started at '+names[v.start]+'|and finished at '+names[cross(v.start,v.road)]+'.|I crossed|Bridge 2|before Bridge 6.','start at A|and finished at G.|after Bridge 6.'),
    hints:['桥和码头的重复规则相同吗？','换一个起点，走到半路无路可走的情况出现在什么地方？','给每个码头留一行，分别记下进和出。再单独核对来信中特别提到的桥。'],
    lesson:'中途进出成对，只有两个端点能各多出一座桥。端点只限定候选起点，before 还要求核实方向，不能默认倒走仍合法。',
    another:'固定一个候选起点，把小闭环插进现有路段，再为另一端重新试走一条满足次序的路线。'
  })),
  letter('meet','迟到的红船',5,'meet K16','4A3 6A1 R4',6,()=>{
    const sail=sailing(31,9,t=>[Math.min(31,2*t),Math.max(0,31-4*Math.max(0,t-2))],
      [num('gap','红船离岸时的间距',31,'m'),num('red','红船航行了',9,'min',0,0,.5)])
    return {...sail,
      text:'Blue leaves the west bank at 9:00 and travels east at 2 metres per minute. Red leaves the east bank two minutes later at 4 metres per minute. They travel towards each other. When and where will they first meet?',
      words:'leave|west|east|bank|per minute|later|towards each other|first|meet',
      job:'河段长 31 m，从西岸起算位置。船到端点就停。时间从 9:00 起算，半分钟一格。报红船出发时的间距和交接前红船实际航时。定格第一次相遇，在相遇处立旗。',
      issue:v=>firstIssue(sail.issue(v),(v.gap!==27||v.red!==4.5)&&'红船离岸前后的记录没有和两船的行程对上。'),
      reply:()=>reply('用 They 开头，先写相遇时刻，再写离西岸的距离。','They|will meet|at 9:06:30,|thirteen metres|from the west bank.','will met|at 9:06,|from the east bank.'),
      hints:['两只船开始计时的时候，都已经离岸了吗？','信里的 later 是相对于什么时刻说的？','在同一条时间线上画出两条位置记录，看看它们相交在格点还是格子之间。'],
      lesson:'先行的一段只有蓝船在走，之后两船一起缩短间距。时间轴上的半分钟是 30 秒。will 后接原形 meet。',
      another:'也可以从假定的交接旗向两岸倒算两船各走了多久，比较它们出发的时差。'
    }
  }),
  letter('chase','顺风车追上了吗',4,'chase K16','4A3 6A4 R2',6,()=>{
    const sail=sailing(45,10,t=>[5*Math.max(0,t-3),6+2*t],[num('early','第 2 分钟的间距',20,'m'),num('late','第 5 分钟的间距',20,'m')])
    return {...sail,
      text:'Red is six metres ahead and goes east at 2 metres per minute. Blue waits for three minutes, then goes east at 5 metres per minute. I am worried. Can Blue catch up?',
      words:'ahead|east|wait for|then|per minute|worried|catch up',
      job:'两车从 0 分计时，蓝车停在 0 m。点时间轴，分别记录第 2、5 分钟末的间距，再把时间与位置定格在首次追上处。',
      issue:v=>firstIssue((v.early!==10||v.late!==6)&&'途中两份间距记录没有还原当时的位置。',sail.issue(v)),
      reply:()=>reply('用 Blue 开头，说明追上的时刻和原因。','Blue|catches up|after seven minutes|because|it travels|faster than Red.','catch up|after five minutes|it travel|more slowly than Red.'),
      hints:['ahead 说的是速度，还是两车此刻的位置？','两车同向时，车轮转得更快就代表它们在一直靠近吗？','把两个时刻的车影留在同一条直线上，比较每一小段空白的变化。'],
      lesson:'等待时前车拉大间距，出发后同向的间距每分钟缩小两车的速度差。ahead 是位置领先，faster 是速度更快，because 引出原因。',
      another:'把观察点移到红车上，看看蓝车每分钟前进或退后多少，再回到地面读交接地点。'
    }
  }),
  letter('lights','四种灯语',2,'pattern beacon signals','~5A5 R3 R5',0,()=>({
    text:'Each light show repeats from beat one. I saw red, blue, red, yellow. Which shows could they be? You can watch one more beat, from beat 5 to beat 12. When could you tell them apart?',
    words:'each|show|repeat|beat|saw|could|one more|tell apart',
    job:'每台只展示一个循环。先圈出所有可能的灯机。再选一次足以区分它们的观测，分别预报仍有可能的灯色，排除的机器填 ×。',
    view:'lights',bands:lightBands,fields:[many('possible','可能的灯机',['A','B','C','D']),one('time','观测拍',range(8,5)),...range(4).map(i=>one('f'+i,names[i]+' 的预报',[...lightLabels,'×']))],
    facts:v=>v.possible.length+' 台候选 · '+(v.time<0?'尚未选择观测拍':'第 '+(v.time+5)+' 拍'),
    issue(v){
      const look=lightBands.map(b=>readAt(b,v.time+5))
      const forecast=look.map((x,i)=>v.possible.includes(i)?'RBY'.indexOf(x):3)
      return firstIssue(!sameSet(v.possible,[0,2])&&'候选名单无法完整解释前几拍灯色。',v.time<0&&'还没定下观测时刻。',!equal(forecast,range(4).map(i=>v['f'+i]))&&'有一份灯色预报与循环记录不同。',look[0]===look[2]&&'这次观测后，依旧有不同灯机能发出同样的信号。')
    },
    reply:v=>reply('用 I 开头，说明可以在哪一拍区分灯机并给理由。','I|can tell them apart|on beat '+(v.time+5)+'|because|the colours|are different.','can told them apart|on beat 4|are the same.'),
    hints:['目击者只看到了开头。相同的开头能证明后面也一样吗？','什么样的一次观测才有用？','给每台灯机画同样长的纸带，按拍竖着比较预报。'],
    lesson:'有限个信号不能保证只有一种解释。对候选灯机选择预测不同的时刻才能区分。could 表示可能，can tell them apart 表示能够分辨。',
    another:'把两台机各自的循环写在圆盘边。一起转动时，留意同一拍指针所在的颜色。'
  })),
  letter('tank','水面上的铅笔线',3,'dive shoal K12','R2 R4',6,()=>({
    text:'Set the same stone on the bottom of each tank. The stone is three metres tall. Which tank will cover the stone completely? Where will the water just reach the top?',
    words:'same|bottom|each|stone|tall|cover|completely|just reach|top',
    job:'三次独立测量。仓底 12 m²、高 6 m，直立石柱底面 4 m²，不浮起、不吸水。A、B、C 原水深 1、2、4 m。拖动或点刻度预测末水位，再标记每种状态。齐顶单列。',
    view:'depth',base:12,foot:4,height:3,starts:[1,2,4],
    fields:[...range(3).map(i=>one('abc'[i],names[i]+' 末水位',range(13).map(j=>j/2+' m'))),
      ...range(3).map(i=>one('xyz'[i],names[i]+' 状态',['Sticks out','Just level','Under water']))],
    facts:v=>['a','b','c'].map((k,i)=>names[i]+' '+(v[k]<0?'—':v[k]/2+' m')).join(' · '),
    issue(v){
      const levels=this.starts.map(h=>depth(this.base,this.foot,this.height,h))
      return firstIssue(levels.some((n,i)=>v['abc'[i]]!==n*2)&&'按水痕倒算，有一仓的水量与放石柱以前不同。',!equal([v.x,v.y,v.z],[0,1,2])&&'水痕与石顶的位置关系和标签不完全一致。')
    },
    reply:()=>reply('从 In tank B 开始，先写齐顶，再写没过石顶的情形。','In tank B,|the water|just reaches|the top.|In tank C,|it covers the stone.','In tank A,|just reach|it is below the top.'),
    hints:['三次实验中，水量、石柱和容器有哪些相同，哪些不同？','伸出水面的那一段，占了原本装水的地方吗？','在石柱顶端画一条横线，给横线两边真正有水的空间涂色。'],
    lesson:'只有浸入的部分排开水。齐顶时水深正好等于柱高，水面更高才归入 Under water。just reaches 表示恰好够到。',
    another:'先试着在齐顶线以下装水，比较能容纳的水量，再决定多出的水要在哪个截面里继续上升。'
  }))
]
