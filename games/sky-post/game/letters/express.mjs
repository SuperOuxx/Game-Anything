import {range, num, many, one, path, ledger, combos, sameSet, firstIssue, sum, reply, unique} from '../tools.mjs'
import {letter,bed,boundary,collect,countBox,checkRows} from './common.mjs'
import {edges,readAt,depth,cross,completeTrail} from './lake.mjs'
import {ribbonJob} from './market.mjs'

export const radioCodes=['RYB','RBRB','RYRRR','BYRYRY','RBYBBRB','BBBBBBYR']
export function reliable(beats){
  const colour=(s,b)=>readAt(s,b+1)
  return beats.length===3 && combos(radioCodes,2).every(([s,t])=>beats.filter(b=>colour(s,b)!==colour(t,b)).length>=2)
}
export function licensedPaths() {
  const result=new Map()
  function walk(point,seq){
    if(seq.length===edges.length){
      if(seq.indexOf(1)<seq.indexOf(5)) result.set(seq.indexOf(6)+1,seq)
      return
    }
    for(const [i,e] of edges.entries())if(e.includes(point)&&!seq.includes(i)){
      walk(sum(e)-point,[...seq,i])
    }
  }
  walk(1,[])
  return result
}
export const gates=[1,3,5,8,10]
const feasible=licensedPaths()
export const trucks=[['Bike',2,2,5],['Mini',4,3,8],['Van',4,5,9],['Bus',6,7,13]]
export const fleetFigures=row=>[1,2,3].map(k=>sum(row.map((n,i)=>n*trucks[i][k])))
export function fleets() {
  const plans=[]
  for(let a=1;a<=8;a++)for(let b=1;b<11-a;b++)for(let c=1;c<11-a-b;c++){
    const row=[a,b,c,11-a-b-c]
    const [w,seats]=fleetFigures(row)
    if(w===38&&seats>=38) plans.push(row)
  }
  return plans
}
const candidates=fleets()
const costs=candidates.map(r=>fleetFigures(r)[2])
const minimum=Math.min(...costs)
const routes=candidates.filter((r,i)=>costs[i]===minimum)
const archives=range(8,1).flatMap(a=>range(8,1).map(b=>[a,b,11-a-b]).filter(([x,y,z])=>z>0&&(2*x+3*y+4*z)/2-1===16))
export function steamer(t,v){
  const early=x=>Math.max(0,Math.min(t,4)-Math.min(x,4))
  const late=x=>Math.max(0,t-Math.max(4,x))
  return [Math.min(36,5*early(v.a)+3*late(v.a)),Math.max(0,36-2*early(v.b)-4*late(v.b))]
}
export const riverPlans=range(7).flatMap(a=>range(7).flatMap(b=>range(13).flatMap(t=>{
  const [p,q]=steamer(t,{a,b})
  return p===q && p>=11 && p<=32?[[a,b,t,p]]:[]
})))
const duration=([a,b,t])=>2*t-a-b
const fastest=Math.min(...riverPlans.map(duration))
const bestTrips=riverPlans.filter(r=>duration(r)===fastest)

export function zoneMasks(wall){
  const masks=combos(range(12),6)
  const costs=masks.map(x=>boundary(x,4,wall))
  const minimum=Math.min(...costs)
  return masks.filter((_,i)=>costs[i]===minimum).map(s=>s.reduce((m,k)=>m|(1<<k),0))
}
export const poolMargins=[.5,1,1.5,2,2.5,3,3.5,4,4.5]
export const samples=[[4,2],[6,2],[3,2],[4,5],[6,1],[4,3],[2,4],[4,4]]
export const possible=samples.flatMap(([a,h],i)=>depth(12,a,h,1)===1.5?[i]:[])
export function soundings(n) {
  const levels=possible.map(i=>depth(12,...samples[i],n))
  return levels.every(h=>h<=5)&&unique(levels.map(h=>Math.round(h*100))).length===levels.length
}
const outlines=[zoneMasks(false),zoneMasks(true)]
export const toMask=cells=>sum(cells.map(i=>1<<i))
export const fromMask=(n,size=12)=>range(size).filter(i=>(n>>i)&1)
const selectPlans=(v,k)=>v[k].map(i=>i+1).sort((a,b)=>a-b).join('、')||'—'
export const advanced=[
  letter('radio','雾里漏掉的一拍',2,'relay beacon pattern','R4 R5',0,()=>({
    text:'Six stations send different signals. Watch the signals on exactly three of the first twelve beats. Fog may hide any one of your readings. Find every set of three beats that still tells all six stations apart.',
    words:'station|different|signal|exactly|beat|fog|any one|still|tell apart|every',
    job:'每行从第 1 拍开始循环。圈出三个时刻，查看选到的颜色，试着遮去其中一列。登记所有能抵抗任意一次丢失的三拍组合。相同三拍顺序不同算同组。',
    view:'radio',bands:radioCodes,fields:[many('times','选三个观测拍',range(12,1)),one('cover','在预报表中遮一列',['不遮','左','中','右']),{...ledger('saved','收录三拍',['times']),pack:v=>[toMask(v.times)],ready:v=>v.times.length===3}],
    facts:v=>'当前拍号 '+selectPlans(v,'times')+' · 已存 '+v.saved.length+' 组',
    issue:v=>checkRows(v.saved,combos(range(12),3).filter(reliable).map(row=>[toMask(row)]),'雾遮去一个读数后，有记录仍会把不同发信台认成同一台。'),
    reply:()=>reply('用 We 开头，说明找到了几组，以及丢一拍后能否认出发信台。','We|found|two sets.|Either set|still works|if one reading is lost.','find|three sets.|still work|if two readings are lost.'),
    hints:['any one 让谁来决定哪一拍会消失？','若两台机器的预报很像，哪一次遮挡最值得担心？','让两行留下的颜色并排出现。一次只改变被遮的列，给试过的组合做记号。'],
    lesson:'任意丢一列仍能区分，等价于任意两台的三个读数至少有两处不同。Either set 表示两套中的任意一套，要用单数 works。',
    another:'反过来为每对机器记下相同的拍号。若一次选中了这对机器的两处相同位置，剩下那一拍就可能成为唯一证据。'
  })),
  letter('permit','只开一次的七号桥',0,'narrows tour','4A5 ~4B1 R1',5,()=>({
    text:'Start at Dock B. Cross each bridge exactly once. Bridge 2 must come before Bridge 6. Bridge 7 opens for one crossing only, at the step on your ticket. Which tickets can you use?',
    words:'start|dock|bridge|cross|exactly once|before|only|step|ticket',
    job:'五张票分别规定第几步走 7 号桥。切换票面可独立试走。每张可用票都要留一条完整路线，不可用的票把试走清空。一次交齐所有票。桥号相同才算同一座桥。',
    view:'permit',net:edges,
    fields:gates.map(step=>path('g'+step,'第 '+step+' 步',range(10,1),10,(v,i)=>{
      const p=v['g'+step]
      return !p.includes(i)&&edges[i].includes(cross(1,p))
    })),
    facts:v=>'票面 '+gates.map(k=>k+' → '+v['g'+k].length+' 步').join('　'),
    issue(v){
      for(const k of gates){
        const p=v['g'+k]
        if(p.length&&(!completeTrail(1,p)||p.indexOf(6)!==k-1||p.indexOf(1)>p.indexOf(5))) return '有一张票留了不完整或不符合开桥时刻、先后要求的航迹。'
      }
      return gates.every(k=>!!v['g'+k].length===feasible.has(k))?'':'可用票的航迹还没有交齐。'
    },
    reply:()=>reply('用 We 开头，按票面步号从小到大报告能用的票。','We|can use|the tickets for|steps three,|five|and eight.','can used|steps one,|six|and ten.'),
    hints:['同一条轨迹换到另一张票上，会改变什么？','开桥前和开桥后，船员必须分别在哪一侧？','把轨迹按票面时刻分成前后两截，各画一次已走和剩下的桥。'],
    lesson:'满足端点条件只保证一般巡桥有希望。加上必经时刻和先后限制后，需要逐票检验完整航迹。at the step 限定具体步次，before 只限定相对先后。',
    another:'从路线终点反着检查也可以。别忘了反向计步时，票面时刻和前后关系都要转换。'
  })),
  letter('fabric','仓库里的三卷布',3,'cutstock rope bank','~4A4 5A4 R5',7,()=>{
    const job=ribbonJob([7,5,3],[1,4,3],12,4)
    return {...job,
      text:'We have three rolls, each 12 metres long. We need one 7-metre strip, four 5-metre strips and three 3-metre strips. Do we have enough? No joining. Buy as little extra fabric as possible.',
      words:'roll|each|strip|enough|join|extra|fabric|as little as possible',
      job:'同规格整卷购买。点长度取布，原卷端头不剪，不叠剪。交一套完整的裁剪方案和实际剪数。再圈出只按长度能正好用光一卷的全部裁法（不受订单件数限制），判断原库存够不够。',
      size:12,unit:'m',fields:[{...job.fields[0],items:['7 m','5 m','3 m','开新卷']},job.fields[1],many('full','单卷恰好用完',['7 + 5','5 + 5','7 + 3','5 + 3 + 3','3 × 4','7 + 3 + 3','5 × 3']),one('enough','够用吗？',['Yes','No'])],
      issue:v=>firstIssue(job.issue(v),!sameSet(v.full,[0,4])&&'单卷证据没有覆盖全部恰好用光的情况，或含不合长度的条目。',v.enough!==1&&'对原库存的结论与裁剪证据不符。'),
      reply:()=>reply('用 No 回答，再说明至少要多买什么。','No,|we don’t.|We need|one more|roll of fabric.','we do.|We needed|two more|rolls of fabric.'),
      hints:['订单的总长度满足，单卷切分也一定满足吗？','如果刚好够用，原来的每卷都能留下余料吗？','给每种能整卷用完的排法列一行，检查订单里相应的小段够不够排。'],
      lesson:'总长正好相等时，想不加购就必须每卷零余料。单卷的两种满裁法无法拼出订单。证明原来不够，再展示加购一卷后的可行排法，就证明了最小值。',
      another:'也可以先看最长的一段能和谁配在一起，再检查剩下的两卷能否把所有短段排入。'
    }
  }),
  letter('archive','只能问一个问题',1,'customs manifest K8','5A4 5B5 ~6A5 R3 R5',2,()=>({
    text:'Last summer I went to the writers’ museum and bought 11 packs of postcards, including all three kinds. Each small pack held 2 cards, each medium pack held 3 and each large pack held 4. After I gave away half of my cards and one more, I had 16 left. Which questions could tell you exactly what I bought?',
    words:'writer|museum|bought|all|pack|medium|after|gave away|half|one more|left|exactly',
    job:'登记所有可能的小、中、大包数。圈出所有能单独问一次就区分每张采购单的问题。每包张数固定，拆包后按整张送出。问题要能让每份原单都得到不同答复。',
    view:'archive',fields:[...countBox(['Small','Medium','Large'],11,'包'),collect('登记来源','abc'),
      many('ask','可以独立追问的全部问题',['How many large packs did you buy?','How many cards did you buy?','Did you buy more large packs than small ones?','How many medium packs did you buy?','Was the number of medium packs odd?','How many small and large packs did you buy altogether?'])],
    facts:v=>'这张单 · '+(v.a+v.b+v.c)+' 包 · '+(2*v.a+3*v.b+4*v.c)+' 张 · 已存 '+v.rows.length+' 张单',
    issue:v=>firstIssue(checkRows(v.rows,archives),!sameSet(v.ask,[0,3,5])&&'有能区分的提问未收录，或不同采购单还可能给出相同答复。'),
    reply:()=>reply('用 Four 开头说明原单不唯一，再单独追问中包数量。','Four plans|are possible.|How many|medium packs|did you|buy?','is possible.|large packs|do you|bought?'),
    hints:['送卡的是整包，还是拆开后的卡片？','只说 yes 或 no，能把几种不同的情况区分开？','在原单旁给每个候选问题添一栏，写下可能答复。哪些栏能把整行认出来？'],
    lesson:'先撤销最后多送的一张，再恢复送出的一半。每个可独立追问的问题都要在候选上给出互不相同的答复。did 后接 buy，不接 bought。',
    another:'固定一种包数，观察另外两种包之间如何交换。拥有同一答案的两份不同采购单就能否定某个提问。'
  })),
  letter('convoy','四种车的联运合同',4,'dispatch garage canopy K1','4A3 4A6 5A4 R4',7,()=>({
    text:'We need exactly 11 vehicles with 38 wheels in all. Send at least one of each kind. There must be room for 38 bags or more. A driver is included in every price. Find every plan with the lowest total cost.',
    words:'vehicle|wheel|in all|at least|each|room for|or more|included|every|lowest|cost',
    job:'车辆表给出每辆车轮数、可运邮袋数、费用。允许空位。先记录所有可行车队，再用独立清单登记全部费用最低的车队。换顺序不算新车队。',
    view:'convoy',specs:trucks,
    fields:[...countBox(['Bike','Mini','Van','Bus'],11,'辆'),collect('存可行单','abcd'),ledger('best','存最低价单',['a','b','c','d'])],
    facts:v=>{
      const r=[v.a,v.b,v.c,v.d], [w,seats,cost]=fleetFigures(r)
      return sum(r)+' 辆 · '+w+' 轮 · '+seats+' 袋 · ¥'+cost
    },
    issue:v=>firstIssue(checkRows(v.rows,candidates,'可行单里有一份不符合车辆、轮数或容量要求。'),checkRows(v.best,routes,'最低价清单里有费用更高或不可行的车队。')),
    reply:()=>reply('用 Two 开头，报告并列最低车队和每队的费用。','Two plans|share|the lowest cost.|Each one|costs|84 yuan.','shares|cost|86 yuan.'),
    hints:['每种车至少一辆，和每辆车都要满载，是同一条条件吗？','哪两种车更换后，轮数不变，另外的读数却会改变？','先给同一轮数组合留一组空行，再分别核对容量和费用。'],
    lesson:'先分轮数组合，再拆分同轮数不同运力的车。at least 是下限，exactly 是等量，all 与 every 在这里要求列全，并列最低都要保留。',
    another:'先按最小数量准备四种车，再研究新增车辆的轮数。逐组比较价格，保留达到同一下限的不同搭配。'
  })),
  letter('tide','四分钟后转向的河',5,'turntide current meet K16','~4B3 6A1 R2',6,()=>({
    text:'Blue goes east at 4 metres per minute in still water. Red goes west at 3. The current flows east at 1 metre per minute for the first four minutes, then west at the same speed. Boats waiting at the banks do not move. Save as much sailing time as possible.',
    words:'still water|current|flow|east|west|per minute|then|same|bank|wait for|sailing time',
    job:'西岸 0，东岸 36 m。两船各在第 0 至 6 分钟的整分出发，只能在 11 至 32 m 间且恰好整分相遇。按蓝出发、红出发、会合分、位置登记全部可行班次，再另存所有两船实际航时之和最小的班次。等待不算航时。',
    view:'tide',pos:steamer,length:36,until:12,
    fields:[num('a','Blue 出发',6,'分'),num('b','Red 出发',6,'分'),num('time','会合分',12,'分'),num('mark','位置',36,'m'),ledger('rows','存班次',['a','b','time','mark']),ledger('best','存最省航时',['a','b','time','mark'])],
    facts(v){
      const [p,q]=steamer(v.time,v)
      return 'Blue '+p+' m · Red '+q+' m · 合计航时 '+(Math.max(0,v.time-v.a)+Math.max(0,v.time-v.b))+' 分'
    },
    issue:v=>firstIssue(checkRows(v.rows,riverPlans,'记录中有班次未在约定的时间、地点相遇。'),checkRows(v.best,bestTrips,'另存的班次不满足交接要求或合计航时还有更短的。')),
    reply:()=>reply('用 Two 开头，报最省航时班次的数量与每班合计航时。','Two trips|have|the shortest sailing time.|Each takes|nine minutes|in total.','has|eight minutes|on the bank.'),
    hints:['出发较早，实际航行的时间就一定短吗？','船系在岸边时，水流会让它换位置吗？','给两船画同一条时间线，在条件改变处留一道折痕，分别记下岸上和水上的时间。'],
    lesson:'等待时位置不变，出发后才随水流改变对岸速度。相遇的钟面时间与合计航时是不同的量。for the first four minutes 指统一时间轴的前四分钟。',
    another:'也可按整分交接时刻分类，反推各位置需要的出发组合，再检查先后与两船实际航时。'
  })),
  letter('prints','木工的两本图册',3,'reserve six wall fence K15','~4B4 R1 R2',1,()=>({
    text:'Please cover half of this garden with grass. First, fence every open edge. Then use the north wall for free. In each case, find all the layouts that need the least fencing. A different position counts as a different layout.',
    words:'cover|half|grass|edge|north|wall|free|in each case|layout|least|different|position',
    job:'4 列 3 行，每格边长 1 m，内孔也围，分散可行，共边不围。画图，分别登记全围与借北墙时的全部最优位置。相同位置组合只能存一份。两本图册都要交。',
    view:'prints',fields:[bed('land','选格',4,3),...['full','north'].map((id,i)=>({...ledger(id,i?'存入北墙册':'存入全围册',['land']),pack:v=>[toMask(v.land)],ready:v=>v.land.length===6}))],
    facts:v=>v.land.length+' 格 · 全围 '+boundary(v.land,4)+' m · 借墙 '+boundary(v.land,4,true)+' m',
    issue:v=>firstIssue(checkRows(v.full,outlines[0].map(x=>[x]),'全围册里有图仍能节省用料。'),checkRows(v.north,outlines[1].map(x=>[x]),'北墙册里有图仍能节省用料。')),
    reply:()=>reply('用 There 开头，按全围、借墙的顺序报告最优图的数量。','There|are|seven layouts|in the first book|and two|in the second.','is|six layouts|and three'),
    hints:['同样的形状放在不同地方，工人收到的是同一张图吗？','平移和转动会怎样影响两本图册的用料？','按占用的行列范围给图分类，再检查同形的其他位置。'],
    lesson:'全围时要减少外露边，六格紧凑成长方形。借墙后同样的平移也会改变用料。a different position counts 要求按具体位置分别登记。',
    another:'每个占用的行和列都要有两处边界。先用行列数找下限，再检查哪些摆法真正取到下限。'
  })),
  letter('sealed','看不见的石样',1,'soundings shoal K12','R1 R3 R4',6,()=>({
    text:'One solid block was placed on the bottom. The water rose from 1 metre to 1.5 metres. We can try again just once. Which starting depths will tell all possible blocks apart without a single spill?',
    words:'solid|block|bottom|rose from|just once|starting|depth|all|tell apart|without|spill',
    job:'容器底面 12 m²，高 5 m。石样直立沉底，均放得下。先圈出所有能产生旧水痕的石样，再找齐既能区分所有候选又绝不溢水的初始水深。复测精确到 0.01 m。逐个预测所选安全水深下各候选的末水位，非候选选 ×。',
    view:'sealed',samples,
    fields:[many('possible','可能的石样',samples.map((_,i)=>String.fromCharCode(65+i))),many('tries','复测初深 · m',poolMargins),
      ...samples.map(([area,h],i)=>one('x'+i,String.fromCharCode(65+i)+' · 末水位',['×','3.50','3.67','4.00','4.33','4.50','5.00','溢出']))],
    facts:v=>'候选 '+v.possible.length+' 种 · 可复测 '+v.tries.length+' 档',
    issue(v){
      const valid=range(poolMargins.length).filter(i=>soundings(poolMargins[i]))
      return firstIssue(!sameSet(v.possible,possible)&&'候选集与旧水痕没有完全吻合。',!sameSet(v.tries,valid)&&'复测方案有遗漏，或会留下相同读数或溢水。',
        samples.some(([a,h],i)=>this.fields[2+i].items[v['x'+i]]!==(possible.includes(i)?depth(12,a,h,poolMargins[valid[0]]).toFixed(2):'×'))&&'每件石样的预测水痕与复测条件还不一致。')
    },
    reply:()=>reply('用 Only 开头，说明合格初深的数量和安全性。','Only one|starting depth|works.|It separates|all five blocks|without a spill.','starting depths|work.|all four blocks|with a spill.'),
    hints:['旧水痕会把哪几样东西隐藏在水面之上？','一次复测有效，是只要有两种读数不同，还是要排除所有混淆？','把候选和复测条件分别排在表的两边，试着给不能安全读数的格子做记号。'],
    lesson:'部分浸入时，水位只能反映浸入段。安全的复测必须对所有候选都不溢水，且任意两种石样读数不同。without a single spill 不允许例外。',
    another:'先用最高可能水位排除不安全的初深，再找同底而不同高的石样比较是不是仍会读到相同刻度。'
  }))
]
