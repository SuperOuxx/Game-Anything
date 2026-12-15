import {range, num, one, path, ledger, firstIssue, sameSet, equal, reply} from '../tools.mjs'
import {letter,boundary,routeBoard} from './common.mjs'
import {sailing,depth} from './lake.mjs'

const sums=nums=>nums.reduce((a,x)=>[...a,a.at(-1)+x],[4])
const pulse=v=>sums(v.queue.map(i=>[4,-3,-2][i]))
const news=['News','Cartoons','Music','Sports']
export const airings=['News','Cartoons','News','Music','News','Sports','News','Cartoons']
const info=['Red → Gold · 4','Gold sends half away','Gold → Red · 3']
export function handoff(a,b,line){
  const rows=[[a,b]]
  const push=(r,g)=>{if(Math.min(r,g)<0||!Number.isInteger(g)||!Number.isInteger(r))return false;rows.push([r,g]);return true}
  const d=line===0?-4:4
  if(!push(a-d,b+d))return {rows,stop:1}
  const [r,g]=rows.at(-1)
  if(!push(line===1?r/2:r,line===1?g:g/2))return {rows,stop:2}
  const [x,y]=rows.at(-1),n=line===2?-3:3
  return {rows,stop:push(x+n,y-n)?0:3}
}

export const returns=[
  letter('homing','换了顺序的返程',0,'tour K2 circuit','4B1 4B2 6B2 R5',5,({lane})=>({
    ...routeBoard(2,8,[11,4],[6],8),
    text:'I’m going back from the park to the post office. Don’t go past the café. Visit the hotel only after the station. I can walk no more than eight blocks. The bookshop doesn’t have to be my last stop.',
    incoming:'上一趟从邮局到公园 · '+lane.path.length+' 个街区。返程沿用同一张街区图。',
    words:'post office|go past|only after|no more than|block|bookshop|last|Station|Hotel',
    hints:['所有提到的地点都是必去的吗？','反过来走，会让哪些停靠次序也反过来？','画一行站名，只给必须经过的地点加上标记，再把路线填回图中。'],
    lesson:'Visit A only after B 要求 B 在 A 之前。doesn’t have to 说明没有这个要求。把旧路线完全倒过来，不一定适应新的委托。',
    another:'可以分别从两座中间站向外找路，最后再核对走过的地点和街区总数。'
  }),['lane']),
  letter('channel','电视台少了半张节目单',5,'signals pattern gates','4B5 5A5 6B3',0,({lights})=>({
    text:'Our TV show starts with the news. The news comes every other night. On the other nights, cartoons, music and sports take turns in that order. Which shows will be on from night 9 to night 14? When will the whole plan first repeat?',
    incoming:'上次在第 '+(lights.time+5)+' 拍观察了灯光。这次改为每晚一个节目。',
    words:'news|every other|night|cartoon|take turns|in that order|show|whole|repeat',
    job:'把缺失的节目按日期排入空格。另填整张完整节目表第一次从头再来前共有几晚，不能只按某一个节目计。',
    view:'channel',shows:airings,fields:[path('shows','按顺序填入晚间节目',news,6),num('period','整表重复长度',18,'晚',1)],
    facts:v=>'排入 '+v.shows.length+' 晚 · 重复长度 '+v.period+' 晚',
    issue:v=>firstIssue(!equal(v.shows,[0,2,0,3,0,1])&&'节目轮换接到新的一页后，播出次序对不上。',v.period!==6&&'这段节目单没能让所有栏目首次一起从头开始。'),
    reply:()=>reply('用 The news 开头，比较新闻和整张节目表的重复速度。','The news|is on|every other night,|but the whole plan|repeats|every six nights.','are on|every night,|repeat|every three nights.'),
    hints:['同一个节目出现，就代表整张表重新开始了吗？','两处 other 后面接的是什么词？','试着在纸上的同一排日期做两种记号。只读一种记号的位置，信息会怎样改变？'],
    lesson:'every other night 指隔一晚一次，on the other nights 指余下的那些晚上。两条序列穿插，单个节目的周期不一定是整张节目表的周期。',
    another:'把每一晚和后面隔同样距离的节目比较。只要有一处不同，那个距离就不能让整张表重现。'
  }),['lights']),
  letter('panels','路边海报的挂钩',3,'bank loop rope','4B1 5B2 R1',6,({pathway})=>({
    text:'We are going to put one poster between every two trees that are next to each other along each path. We need two clips per poster. Six clips come in a pack. How many packs should we buy?',
    incoming:'树位单 · Pine '+pathway.pine.length+' 棵，Lake '+pathway.lake.length+' 棵，Round '+pathway.ring.length+' 棵',
    words:'poster|between|next to|path|clip|per|pack|how many',
    job:'读回正式树位图。每张海报独占两枚夹子，不共用。填三条路各挂几张、至少买几整包和最终剩余夹子数。',
    view:'posters',original:pathway,
    fields:[num('a','Pine',12,'张'),num('b','Lake',12,'张'),num('c','Round',12,'张'),num('packs','整包',12,'包'),num('left','剩余',12,'枚')],
    facts:v=>'共 '+(v.a+v.b+v.c)+' 张 · 购买 '+v.packs+' 包 · 余 '+v.left+' 枚',
    issue:v=>firstIssue(!equal([v.a,v.b,v.c],[pathway.pine.length-1,pathway.lake.length-1,pathway.ring.length])&&'图上树与树之间的可挂位置和各路清单没有对上。',(v.packs!==6||v.left!==2)&&'按包订购后，夹子数量、余量或最少包数没有核对上。'),
    reply:()=>reply('用 We 开头，先报告要挂几张海报，再说整包数。','We|are going to|put up|seventeen posters.|We need|six packs.','is going to|eighteen posters.|five packs.'),
    hints:['直路端点没有树的地方，能挂住海报吗？','按棵数数和按相邻的两棵数，会得到一样的结果吗？','把每个位置当成一个点，给要挂海报的地方画上线。最后检查两头。'],
    lesson:'这里数的是相邻树之间可以挂海报的空段。直路首尾分开，环路回到第一棵。per poster 按张计，in a pack 按包计。',
    another:'沿路线从头走完，每越过一张海报就记下两枚夹子。把这些记号按整包整理，核实余量。'
  }),['pathway']),
  letter('journal','日记里反过来的一行',2,'ledger rewind manifest','5B4 R3',2,({picnic})=>{
    const a=picnic.a+7,b=picnic.b+5
    const actual=handoff(a,b,1).rows.at(-1)
    const valid=handoff(a,b,1).stop===0
    const target=valid?actual:handoff(a,b,2).rows.at(-1)
    const options=range(3).map(line=>handoff(a,b,line))
    return {
      view:'handoff',info,initial:[a,b],options,
      text:'Yesterday one line in my diary was wrong. I wrote Red instead of Gold and Gold instead of Red on that line. I sent whole boxes only. Which line was it? Please check all three changes.',
      words:'yesterday|diary|instead of|line|whole|sent|only|check',
      job:'每次只交换一行里的 Red 和 Gold。第二行表示该仓送出当时库存的一半给外地。试放每种改法，分别留存两仓的过程记录，并标记可对账、不可对账或中途无法执行。再选出原错行。',
      incoming:'在果篮原单上给两仓追加 7、5 箱后出发。初存 Red '+a+'，Gold '+b+'，末存 Red '+target[0]+'，Gold '+target[1]+'。',
      fields:[one('test','试放日志',['①','②','③']),ledger('checks','留存这次试放',['test'],3),...range(3).map(i=>one('abc'[i],'只改第 '+(i+1)+' 行',['Matches','Different','Cannot run'])),one('which','原错行',['①','②','③'])],
      facts:v=>v.test<0?'尚未试放':options[v.test].rows.map(row=>row.join('/')).join(' → ')+(options[v.test].stop?' · 中途停止':''),
      issue(v){
        const verdicts=options.map(r=>r.stop?2:equal(r.rows.at(-1),target)?0:1)
        return firstIssue(!sameSet(v.checks.map(([i])=>i),[0,1,2])&&'还缺过程记录。试放后可以把两仓读数留在桌上。',
          !equal([v.a,v.b,v.c],verdicts)&&'三份试放结论没有同时反映沿途库存与末次盘点。',v.which!==verdicts.indexOf(0)&&'圈出的原错行不能重现记录。')
      },
      reply:()=>reply('用 The 开头，指出哪行写错，并说你检查过全部改法。','The '+(valid?'second':'third')+' line|was wrong.|I checked|all three|changes.','The first line|is wrong.|I check|only one'),
      hints:['instead of 换掉的是哪一行的角色？','总数看起来一样的两份记录，会在什么时候出现差别？','给两仓各留一列，标出第一次没法按整箱执行的时刻。'],
      lesson:'每行的操作都必须在当时成立。instead of 表示替换，过去式 wrote 和 sent 让我们在报告中也用过去时。最终盘点不能替代过程核验。',
      another:'沿末存倒推每种改动，遇到转移方向不同就交换加减，再用原始顺序正放。'
    }
  },['picnic']),
  letter('battery','照明车的夜班',4,'energy garage K16','4A5 4A6 6B3 R4',3,({chores})=>({
    text:'The driver must light two lamps and run the radio twice. Charge twice, but never charge twice in a row. The first job must use power. Save at least two units at the end.',
    words:'driver|lamp|radio|twice|charge|never|in a row|first|power|save|at least',
    job:'夜班从工坊完工时开始。初始电量 4，容量 7，充电 +4，亮一盏灯 −3，开一次电台 −2。排一张全程合法的操作单，再只改变次序排一张最终计划总量相同、但中途越界的反例，标出首次越界步号。两张均需遵守来信的次数与次序要求。',
    incoming:'工坊收工时刻 · 第 '+(chores.d+3)+' 分钟末',
    view:'battery',readings:pulse,fields:[...['safe','bad'].map((id,i)=>path(id,i?'反例':'执行单',['Charge','Lamp','Radio'],6)),num('step','反例的首次越界',6,'步',1)],
    facts:v=>'执行单 '+pulse({queue:v.safe}).join(' → ')+' · 反例 '+pulse({queue:v.bad}).join(' → '),
    issue(v){
      const correct=q=>q.length===6&&q[0]!==0&&range(3).every(k=>q.filter(i=>i===k).length===2)&&!q.some((k,i)=>k===0&&q[i+1]===0)
      const stop=q=>pulse({queue:q}).findIndex(x=>x<0||x>7)
      return firstIssue((!correct(v.safe)||!correct(v.bad))&&'有一张单的数量、首项或连续操作违反了值班约定。',stop(v.safe)>=0&&'执行单有一步越出了电池容量区间。',stop(v.bad)!==v.step&&'反例没有在所标的那一步首次越界。')
    },
    reply:()=>reply('用 Both 开头，比较计划的合计，再说明第二张单的情况。','Both plans|use|the same amount of power,|but|the second one|cannot run.','uses|different amounts of power,|can run.'),
    hints:['信里哪些话说的是次数，哪些话说的是顺序？','如果把同一件事提前，哪几个时刻的电量会改变？','在两条电量记录上画出相同的上下界，检查每一步前后的读数。'],
    lesson:'同一组事件的总变化相同，中间状态可能不同。never ... in a row 禁止连续，twice 限定次数，两条规则不能互相替代。',
    another:'先把每次充电前允许的电量范围画出来，再找一份把充电放得过早或过晚的清单。'
  }),['chores']),
  letter('drift','水面上的集合点',5,'current meet chase','4B3 6A1 R2',6,({meet})=>{
    const sail=sailing(36,8,t=>[Math.min(36,5*t),36-3*t],[num('still','静水交接点',36,'m'),one('sooner','有水流时相遇更早吗？',['Yes','No'])],.5)
    return {...sail,
      text:'Our boats leave opposite banks together. In still water they each travel four metres per minute. The river flows east at one metre per minute. Do they meet sooner than in still water? Does the meeting place move?',
      words:'opposite|together|still water|each|flow|east|per minute|sooner|than',
      job:'新河段 36 m，蓝船从西岸往东，红船从东岸往西。以西岸为 0。定格有水流时的首次相遇并立旗，再填静水时的位置和比较。',
      incoming:'旧航行记录在 '+meet.mark+' m 交接。新订单两船都换成了同款。',
      issue:v=>firstIssue(sail.issue(v),v.still!==18||v.sooner!==1?'静水对照或先后判断与两组运动记录不符。':''),
      reply:()=>reply('用 They 开头，先比较相遇时间，再说地点往哪边移。','They|meet at the same time,|but|the meeting place|moves east.','meet sooner,|move west.|moves west.'),
      hints:['信上说的速度是相对水面，还是相对岸边？','两个人站在同一条移动的步道上，彼此距离和相对地面的位置会怎样变化？','把静水和有水流的河岸上下对齐，在同一时刻各点两个位置。'],
      lesson:'水流给两船相同的向东位移。两船间距的变化不受影响，相对于岸的交接点却移动了。together 在这里限定出发时刻。',
      another:'也可以用随水流移动的纸条记录运动。先在纸上看相遇，再回到岸上的刻度。'
    }
  },['meet']),
  letter('wall','不用买的那一边',4,'wall fence K17','5A4 6A1 R2 R5',4,({meadow,fence})=>{
    const A=meadow.land,B=fence.land
    const a=boundary(A,5,true),b=boundary(B,5,true)
    const choice=a<b?0:a>b?1:2
    return {
      text:'The north wall is already there. We do not need to buy fencing along that wall. We still have to fence every other open edge. Which plan costs less now? Each metre costs three yuan.',
      words:'north|already|along|still|fencing|every other|edge|which|cost|less',
      job:'保持原图不变。每格边长 1 m，内孔也围，共边免围。分别填两图实际要买的长度、最少费用，以及较便宜的方案。并列时选 Same。',
      incoming:'沿用你初次铺草的 A 图和木工收到的 B 图。',
      view:'wall',A,B,fields:[num('a','A',50,'m'),num('b','B',50,'m'),num('pay','最低付款',150,'元'),one('pick','Which costs less?',['A','B','Same'])],
      facts:v=>'A '+v.a+' m · B '+v.b+' m · ¥'+v.pay,
      issue:v=>firstIssue((v.a!==a||v.b!==b)&&'木工领到的料和图上真正要围的边不一致。',(v.pay!==3*Math.min(a,b)||v.pick!==choice)&&'按新领料单结账后，报价与选择不一致。'),
      reply:()=>reply('用 We 开头，说明要付的钱和不必买料的地方。','We|will pay|'+3*Math.min(a,b)+' yuan.|We do not need|fencing along|the north wall.','paid|'+3*(Math.min(a,b)+1)+' yuan.|the south wall.'),
      hints:['现在不用购买的边，和不用围的共边，是同一类吗？','沿用以前的周长读数时，哪部分的身份发生了变化？','在同一张图上把外缘、空洞和靠墙的边分别描出来。'],
      lesson:'围住的边界和要购买的木料可能不同。沿北墙的边仍是边界，材料由旧墙提供。already 表示已经有，still 指剩下的要求仍然有效。',
      another:'也可从旧单出发，逐格扣除由北墙代替的边，最后比较同一单价下的总款。'
    }
  },['meadow','fence']),
  letter('basins','同一只石盒',3,'basins dive K12','R2 R5',6,({store})=>{
    const a=store.l*store.w,b=store.bl*store.bw
    const rises=[a,b].map(area=>Math.round(100*(depth(area,1,1,1.5)-1.5)*10)/10)
    return {
      text:'Put the same stone box in both tanks, one at a time. The water is 1.5 metres deep in each tank before the test. Will the water rise by the same amount? Which tank has more water to start with?',
      words:'same|both|one at a time|deep|each|before|rise|amount|more',
      job:'取两份空仓副本，按信注水。实心石盒为边长 1 m 的正方体，沉底且不吸水。报每仓初始水量和水面涨幅，涨幅以 cm 计，四舍五入到十分位。',
      incoming:'图纸 A 底 '+store.l+' × '+store.w+' m，B 底 '+store.bl+' × '+store.bw+' m。',
      view:'basins',tankBases:[a,b],fields:[num('a','A 初始',20,'m³'),num('b','B 初始',20,'m³'),one('ar','A 涨幅',['10.0','12.5','15.0','16.7','20.0','25.0']),one('br','B 涨幅',['10.0','12.5','15.0','16.7','20.0','25.0']),one('higher','涨幅更大',['A','B','Same'])],
      facts:v=>'原水量 '+v.a+' / '+v.b+' m³ · 涨幅用 cm',
      issue(v){
        return firstIssue((v.a!==a*1.5||v.b!==b*1.5)&&'相同初始水深下，两个仓的水量和图纸不合。',
          (Number(this.fields[2].items[v.ar])!==rises[0]||Number(this.fields[3].items[v.br])!==rises[1]||v.higher!==1)&&'两次排开的体积、分布面积和水位变化没有对上。')
      },
      reply:()=>reply('用 Tank A 开头，比较初始水量，再说哪一仓涨得更多。','Tank A|holds more water|at first,|but the water|rises more|in tank B.','holds less water|rise more|in tank A.'),
      hints:['same 修饰了哪些对象？两个水仓有哪一项条件不同？','同一只盒子压到水下，哪一种量不会因为换仓而改变？','分别画出原来的水层和后来升高的薄层，标清各自的长度单位。'],
      lesson:'初始水深相同，底面积不同，水量就不同。石盒完全浸没后排开相同体积的水，底面更小的仓涨得更高。rise by 指涨幅。',
      another:'从预测的涨幅反推新水层的体积，看看两次是否都能还原同一只盒子。'
    }
  },['store','tank'])
]
