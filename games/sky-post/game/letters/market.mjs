import {num, one, many, path, range, sum, sameSet, money, firstIssue, reply, equal} from '../tools.mjs'
import {letter, countBox} from './common.mjs'

export function rollsFor(cuts, lengths) {
  const rolls=[[]]
  for(const i of cuts){
    if(i===lengths.length) rolls.push([])
    else rolls.at(-1).push(lengths[i])
  }
  return rolls
}

export function ribbonJob(lengths, wants, size, optimum) {
  const cuts=path('cuts','裁布顺序',[...lengths.map(x=>x+' cm'),'开新卷'],sum(wants)+size,
    (v,i)=>i!==lengths.length||!!rollsFor(v.cuts,lengths).at(-1).length)
  function metrics(v){
    const rolls=rollsFor(v.cuts,lengths)
    const lengthsUsed=rolls.map(sum)
    return {
      rolls,lengthsUsed, counts:lengths.map((_,i)=>v.cuts.filter(c=>c===i).length),
      snips:rolls.flat().length-lengthsUsed.filter(x=>x===size).length
    }
  }
  return {
    view:'ribbon',size,lengths,metrics,fields:[cuts,num('snips','剪刀实际剪了几次',sum(wants)+3,'次')],
    facts(v){
      const m=metrics(v)
      return m.rolls.length+' 卷 · '+m.counts.map((n,i)=>lengths[i]+' cm × '+n).join(' · ')
    },
    issue(v){
      const m=metrics(v)
      return firstIssue(
        (!m.rolls.at(-1).length||m.lengthsUsed.some(x=>x>size))&&'有一卷超出了原长，或开了空卷。',
        !equal(m.counts,wants)&&'送出的成品和订单对不上。',
        m.rolls.length!==optimum&&'还可以用更少的整卷满足同一张订单。',
        m.snips!==v.snips&&'刀痕数量和留在卷上的料头对不上。')
    }
  }
}

export const market=[
  letter('shop','多一张给司机',1,'K1 K4 quote','4A6 5A4 R1',7,({picnic})=>{
    const boxes=picnic.a+picnic.b
    const target=boxes+1
    const best=Math.floor((800-60*target)/40)
    const price=v=>100*v.a+60*v.b
    return {
      text:'One card for each box, and one more for the bus driver, please. I have eight yuan. I want as many star cards as possible. How much will they cost altogether?',
      words:'each|one more|driver|as many as possible|how much|cost|altogether',
      job:'选择两种卡片的张数，按订单买齐，不多买。两种都按单张计价。用自己的装车单核对。',
      incoming:'你的周末果篮 · '+boxes+' 箱',
      view:'cargo',goods:['star','cloud'],tags:['Star · ¥1.00','Cloud · ¥0.60'],
      fields:countBox(['Star','Cloud'],12,'张'),
      facts:v=>(v.a+v.b)+' 张 · 收银台 '+money(price(v)),
      issue:v=>firstIssue(v.a+v.b!==target&&'卡片和收件对象没有一一对应。',price(v)>800&&'钱包不够结账。',v.a!==best&&'同样的张数和预算下，还有更符合顾客偏好的搭配。'),
      reply:()=>reply('用 The cards 开头，报总价，再说星星卡数量。','The cards|cost|'+(best+0.6*(target-best)).toFixed(2)+' yuan|in all.|There are|'+best+' star cards.','costs|8.60 yuan|There is|'+(best-1)+' star cards.'),
      hints:['收卡片的对象和车上水果的种类是一回事吗？','张数固定时，换一种卡片会怎样影响收银台？','给相同的张数列几张小票，比较两张相邻小票的变化。'],
      lesson:'先确定购买张数，再在可行的价格里比较偏好。each 按箱分，one more 增加一个对象。How much 问总价，how many 问件数。',
      another:'也可以先假装全买最贵的款式，看看每替换一张省多少。把金额写成分，小数相加就不会错位。'
    }
  },['picnic']),
  letter('ribbon','风筝尾巴的订单',3,'K7 rope cutstock','4A4 ~4B4 ~5A4 R3',6,({shop})=>({
    ...ribbonJob([60,40],[shop.a,shop.b],160,shop.a===6?3:4),
    text:'May I use your scissors? Each star card needs 60 cm of ribbon. Each cloud card needs 40 cm. Buy as few rolls as possible. Don’t join short pieces.',
    words:'scissors|each|ribbon|as few as possible|roll|join|piece',
    job:'每卷 1.6 m。点长度从当前卷取一段，开新卷后旧卷封存。逐卷裁，不叠剪，原有端头不用剪。交一套完整的裁剪方案和实际剪数。',
    incoming:'集市收据 · Star × '+shop.a+'，Cloud × '+shop.b,
    reply:v=>reply('用 I 开头，先说用了多少卷，再说剪了几次。','I|used|'+rollsFor(v.cuts,[60,40]).length+' rolls|and made|'+v.snips+' cuts.','use|five rolls|and make|'+(v.snips+1)+' cuts.'),
    hints:['原卷标尺和订单使用的单位一样吗？','拿到一小段布，都需要让剪刀合上一回吗？','把每卷看成一条独立的纸带。画出接缝和留在原处的端点。'],
    lesson:'总料足够只是必要条件，还要能逐卷排下。刚好用完时，最后一段自带端头。as few rolls as possible 比较的是整卷数。',
    another:'先用总长估算最少可能的卷数，再交一套真能裁出来的排法。两者一致时就证明了最省。'
  }),['shop']),
  letter('scales','两台秤的秘密',2,'K8 garage','5A3 R2',3,()=>({
    text:'Two wooden horses and one wooden duck weigh 17 kg. One wooden horse and three wooden ducks weigh 26 kg. Which animal is heavier, and by how much?',
    words:'wooden|horse|duck|weigh|heavier|by|how much',
    job:'同种木雕等重，单位 kg。给每只木雕标重，让两次称量都成立。另填一只与一只相差多少。',
    view:'balance',fields:[num('a','Horse',12,'kg'),num('b','Duck',12,'kg'),num('gap','相差',12,'kg')],
    facts:v=>'秤 A · '+(2*v.a+v.b)+' kg　秤 B · '+(v.a+3*v.b)+' kg',
    issue:v=>firstIssue((2*v.a+v.b!==17||v.a+3*v.b!==26)&&'这两张称重单没能同时对上。',v.gap!==Math.abs(v.a-v.b)&&'标签间的差值与填报记录不符。'),
    reply:()=>reply('用 The 开头，先说更重的木雕，再报相差的质量。','The duck|is|two kilograms|heavier|than the horse.','The horse|are|three kilograms|lighter|than the duck.'),
    hints:['比较的是两台秤，还是秤上的单个物品？','同一种木雕在两种组合中，有什么不能变？','画两张称重单的副本。如果把一整份复制，相同的图标能怎样对齐？'],
    lesson:'一只木雕在两张单上必须同重。把完整的一张称量单成倍复制，可以消去同样多的木雕。heavier than 的前面放较重的对象。',
    another:'假设一只的质量，用第一张单确定另一只，再核第二张。注意比较级两边都应是单只木雕。'
  })),
  letter('sunday','星期日的旧信封',5,'rewind ledger K8','5B4 5B3 R3',2,()=>({
    text:'On Saturday I sent six cards. On Sunday I got twice as many new cards as I had left. Then I gave three away. I have 21 now. I will buy five tomorrow. How many did I have on Friday night?',
    words:'sent|twice as many|left|then|gave away|tomorrow|will|Friday',
    job:'还原周五夜里的卡片数。按发生次序点选已经发生的事件，检查沿途库存。每一步都要有足够的整张卡片。',
    view:'log',fields:[num('start','周五夜里',30,'张'),path('log','按时间加入事件',['Give 3 away','Buy 5','Get twice the stock','Send 6'],5)],
    readings(v) {
      const rows=[v.start]
      for (const event of v.log) {
        const x=rows.at(-1)
        rows.push([x-3,x+5,x*3,x-6][event])
      }
      return rows
    },
    facts(v){return this.readings(v).join(' → ')+' 张'},
    issue(v){
      const trace=this.readings(v)
      return firstIssue(trace.some(x=>x<0)&&'当时的卡片不够送出。',!equal(v.log,[3,2,0])&&'操作日志的时间范围或次序与信里不同。',trace.at(-1)!==21&&'重放得到的现在库存与盘点结果不符。')
    },
    reply:()=>reply('用 You 给写信人回信，先报周五夜里的数量，再说明对方买卡片的计划。','You|had|14 cards|on Friday night.|You will|buy five tomorrow.','have|12 cards|You did|bought five tomorrow.'),
    hints:['哪些时间词把回忆、盘点和计划分开了？','新收到的卡和原来手里的卡，是同一批吗？','给每件事留出前后两个空格。选一个你能确定的时刻开始填，再换个方向核实。'],
    lesson:'got twice as many new cards 指新收的是原来剩余量的两倍，旧卡仍在。will buy 尚未发生。倒着还原后，还要把记录正向重放。',
    another:'也可以画卡片条，用同样长的几段表示领卡后的总数，最后核对每一步的库存。'
  })),
  letter('farm','农场的两张合照',3,'garage returns K8','5A3 6A3 R1',3,()=>({
    text:'There are twelve animals in each photo. They are all ducks or sheep. We counted 34 legs in the first photo and 35 in the second. Which count is impossible? Show why.',
    words:'each|duck|sheep|leg|first|second|impossible|count',
    job:'给第一张摆动物。第二张保留动物总数，标出从全是鸭到全是羊时所有能出现的腿数，作为判断证据。每种动物的腿都完整可见。',
    view:'farm',fields:[...countBox(['Ducks','Sheep'],12,'只'),many('legs','第二张 · 所有可能的腿数',range(25,24)),one('bad','需要重数的照片',['First','Second','Both','Neither'])],
    facts:v=>v.a+v.b+' 只 · '+(2*v.a+4*v.b)+' 条腿 · 证据 '+v.legs.length+' 项',
    issue:v=>firstIssue(v.a+v.b!==12||2*v.a+4*v.b!==34?'第一张还原的动物数或腿数不合。':'',!sameSet(v.legs,range(13).map(x=>x*2))&&'第二张的记录表有遗漏或不可能出现的读数。',v.bad!==1&&'退回的照片与证据表不一致。'),
    reply:()=>reply('用 The 开头，指出哪张照片的记录有误并解释原因。','The second count|cannot|be right|because|the total|must be even.','The first count|can|must be odd.'),
    hints:['变化的是哪一种数量？什么一直没动？','换一个动物，腿的读数会留下怎样的变化痕迹？','在两张合照之间列一条能亲手排出来的读数带，有没有跳过的地方？'],
    lesson:'鸭和羊各有偶数条腿。每换一只，腿的总数改变两条。相同动物总数下，奇数腿不可能出现。sheep 的单复数同形。',
    another:'先把腿两两配成一对。从配对是否有剩余也能看出矛盾，比单次拼不出来更有说服力。'
  })),
  letter('chores','开门前的十分钟',4,'K3 shifts','5A6 ~6B3 R4',7,()=>({
    text:'I wash the cups before I pack them. Mia makes the cards before she ties the bows. We can pack only after the bows are ready. Can we finish as early as possible?',
    words:'wash|cup|pack|before|tie|bow|only after|ready|as early as possible',
    job:'0 分开始，两人各自同一时刻只能做一件事，工序不可中断。点每条的起始格安排最早完工，再选一条从开始到结束不能压缩的先后链。',
    view:'schedule',jobs:[['Wash · I',4],['Cards · Mia',3],['Bows · Mia',2],['Pack · I',3]],limit:10,
    fields:[4,3,2,3].map((length,i)=>one('abcd'[i],['Wash','Cards','Bows','Pack'][i],range(11-length))).concat([many('chain','圈出决定最早完工时间的整条链',['Wash','Cards','Bows','Pack'])]),
    facts:v=>[v.a,v.b,v.c,v.d].includes(-1)?'还未排满':'最后一项结束于 '+Math.max(v.a+4,v.b+3,v.c+2,v.d+3)+' 分',
    issue:({a,b,c,d,chain})=>firstIssue([a,b,c,d].includes(-1)&&'还有工序没排上班。',(a+4>d||b+3>c||c+2>d)&&'有工序开始时材料还没有备好。',d+3!==8&&'排班可执行，但还有更早完工的安排。',!sameSet(chain,[1,2,3])&&'这条先后链还不能证明无法提前。'),
    reply:()=>reply('用 We 开头，报最短工时并说明打包前的条件。','We|can finish|in eight minutes.|We pack|after|the bows are ready.','can finished|in ten minutes.|before|the bows is ready.'),
    hints:['信中的 I、Mia 和 we 分别做什么？','有的工作在等待时，另一位帮手也必须等吗？','画两条人的时间线，再给等待材料的地方连线。哪段时间始终腾不出来？'],
    lesson:'Wash 可以和 Cards 同时进行。Cards、Bows、Pack 不能颠倒，时长之和就是下限。before 和 only after 从不同方向表达先后约束。',
    another:'试着从完工时刻往前排。某一步需要在开门前就开始的话，你就找到了这份计划不可行的证据。'
  }))
]
