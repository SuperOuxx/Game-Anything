import {range,one,many,num,ledger,path,reply,firstIssue,sameSet,equal,names} from '../tools.mjs'
import {letter,routeBoard,routesFor,countBox,checkRows,collect,bed} from './common.mjs'
import {cross,depth,completeTrail} from './lake.mjs'
import {overlap,teamLists} from './studio.mjs'
import {journeys} from './penpals.mjs'

// A second envelope can change a condition, leave it intact in different words,
// or remove every solution. Only a verified first delivery can open the envelope.
const roadOrders=[[4,5],[5,4]].map(via=>{
  const config={start:8,end:2,closed:[6],limit:8,via}
  return {...routeBoard(8,2,via,[6],8),min:Math.min(...routesFor(config).map(list=>list.length))}
})
const roadNames=['routeA','routeB']
const bridges=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]]
export const proposals=[[0,3],[1,3],[1,2],[2,5],[1,5],[3,5]]
export const islandNet=i=>[...bridges,proposals[i]]
const bridgeLabels=proposals.map(([a,b])=>names[a]+'–'+names[b])
const levels=range(11).map(i=>i/2)
const countFor=(a,b)=>a*2+b*4
const clock=range(7).map(i=>'9:'+String(5+i*5).padStart(2,'0'))
export const changes=[
  letter('redirect','改约 · 转角处的两张便条',0,'tour K2','4B1 4B2 6B2 R3',5,({lane})=>({
    text:'Two couriers walk from the post office to the park. Courier A must visit the hotel before the bank. Courier B must visit the hotel only after the bank. Both must avoid the café and walk as few blocks as possible. Who walks farther?',
    words:'courier|walk|post office|park|before|only after|Hotel|Bank|avoid|both|as few as possible|farther',
    job:'每次从邮局重新出发，最多 8 街区。只能横竖走，单次不重复地点。两张图单独走，给两人各交一条最短路线。最后选择与 B 完全同义的说法。',
    incoming:'最初投递走了 '+lane.path.length+' 个街区。这次起终点一样，中途的要求换了。',
    view:'doubleTown',maps:roadOrders,
    fields:[...roadOrders.map((r,i)=>({...r.fields[0],id:roadNames[i],label:'路线 '+names[i],allow:(v,k)=>r.fields[0].allow({path:v[roadNames[i]]},k)})),
      one('means','Another way to say B',['Visit the bank before the hotel.','Skip the hotel.','Visit the bank after the hotel.'])],
    facts:v=>'A · '+v.routeA.length+' blocks　B · '+v.routeB.length+' blocks',
    issue(v){
      for(const [i,r] of roadOrders.entries()){
        const path=v[roadNames[i]]
        const message=r.issue({path})
        if(message)return names[i]+' 号便条还没送妥。'+message
        if(path.length!==r.min)return '两条路都要找最短走法。有一人还可以少走一些街区。'
      }
      return v.means===0?'':'这句改写和第二张便条所要求的次序并不相同。'
    },
    reply:()=>reply('用 B 开头，报告比 A 多走的街区数，接着说明 B 两站的次序。','B|walked|two blocks farther|than A.|B visited|the bank|before the hotel.','walks|four blocks farther|the hotel|before the bank.'),
    hints:['两封信提到的地名相同，就能合走一趟吗？','把两句话中最先提到的地名换到句尾，怎么保持原意？','把每趟路线画成有顺序的点列。试着给每一段标上绕路前后的长度。'],
    lesson:'A before B 与 B only after A 指向同一先后关系。换成同一个主语时，改这两个词会逆转先后。farther 比较的是走过的长度。',
    another:'可以分别考察必经点之间能否直达，再检查把几段接起来会不会走回旧地点。'
  }),['lane']),
  letter('exchange','改约 · 第二车水果',1,'K1 garage K8','~4A2 5A4 R2',3,({picnic})=>{
    const first=picnic.a+picnic.b
    const valid=range(9,1).flatMap(a=>range(9,1).flatMap(b=>a<b&&countFor(a,b)===22&&first+a+b<=15?[[a,b]]:[]))
    const spare=15-first-Math.min(...valid.map(([a,b])=>a+b))
    return {
      text:'Keep yesterday’s load. We need another 22 kg today, but this time bring fewer apple boxes than pear boxes. Bring both kinds. We can store at most 15 boxes in all, including yesterday’s. What are all our choices today?',
      words:'keep|yesterday|load|another|fewer|than|both|at most|store|in all|including',
      job:'把新订单的所有可行搭配逐份存下。两天重量分别验收，库位合用。从可行单中选出最省库位的一份，报库房还剩多少空位。',
      incoming:'第一车 · Apples × '+picnic.a+'，Pears × '+picnic.b+'，已经入库。',
      view:'cargo',goods:['apple','pear'],tags:['Apples · 2 kg','Pears · 4 kg'],
      fields:[...countBox(['Apples','Pears'],9),collect('登记今天的单','ab'),num('free','最多剩余',15,'位')],
      facts:v=>'今天 '+countFor(v.a,v.b)+' kg · 两车合计 '+(first+v.a+v.b)+' 箱',
      issue:v=>firstIssue(checkRows(v.rows,valid,'登记单里的重量、两种货的箱数或总库位与订单不符。'),v.free!==spare&&'最大空余量与新、旧两车合起来的记录不合。'),
      reply:()=>reply('用 We 开头，报今天一共有几种选法，再报最多可以剩下几个位置。','We|have|'+(valid.length===1?'one choice.':'two choices.')+'|We can leave|'+(spare===0?'no spaces free.':'one space free.'),'has|three choices.|We left|two spaces free.'),
      hints:['信里的 today 和 in all 分别管哪部分？','两天的重量相同，货架上占的位置会一样吗？','在空表上给旧单留一个固定栏。再为不同的新单记下库房会发生什么。'],
      lesson:'fewer 比可数物件，less 常比不可数的量。新要求改变了两种箱数的大小关系。including yesterday’s 让两天的箱数共同占用一个上限。',
      another:'先列出满足新重量和大小关系的所有整箱搭配，再把第一车占用的库位放回来逐一检验。'
    }
  },['picnic']),
  letter('deadline','改约 · 码头提前关门',1,'K3 K4 shifts quote','4A3 4B2 4B3 6B6 R2',7,({trip})=>{
    const valid=trip.rows.filter(([,ferry])=>journeys[ferry+3][2]<'09:15')
    const best=Math.min(...valid.map(([a,b])=>journeys[a][3]+journeys[3+b][3]))
    return {
      text:'One word has changed. I must arrive before 9:15, not by 9:15. I still can’t leave before 8:10, and I still need at least five minutes to walk to the boat. Which trips can I keep? How much more must I pay for the cheapest trip?',
      words:'before|by|still|leave|at least|arrive|trip|keep|cheapest|how much',
      job:'用原班次表，登记现在仍能乘坐的全部搭配。再分别报最低票价和相对原最低票价多付的钱。步行在两班之间。',
      incoming:'首投找到 '+trip.rows.length+' 套换乘，最低 ¥'+trip.cost+'。',
      view:'trip',rows:journeys,fields:[one('a','Bus',['A','B','C']),one('b','Boat',['D','E','F','G']),ledger('rows','现在可用',['a','b']),num('fare','现在最低',20,'元'),num('extra','多付',20,'元')],
      facts:v=>v.a<0||v.b<0?'请选两程班次':'这趟到达 '+journeys[v.b+3][2]+' · ¥'+(journeys[v.a][3]+journeys[3+v.b][3]),
      issue:v=>firstIssue(checkRows(v.rows,valid,'新登记表里的班次不都能赶上这次约定。'),(v.fare!==best||v.extra!==best-trip.cost)&&'原票价、新票价和票价变化量没有互相吻合。'),
      reply:()=>reply('用 We 开头，先比较要多付的钱，再用 because 解释损失的班次。','We|must pay|eight yuan more|because|boat F|arrives too late.','must paid|three yuan more|boat E|arrive too late.'),
      hints:['改约影响出发、步行还是抵达？','有些班次到了门口，与关门事件恰好挤在同一刻。信是怎样约定的？','在纸上画出两条允许的时间段。用不同的端点记号表示能不能取到。'],
      lesson:'by 可以包括截止的那一刻，before 要更早。只改一个时间边界就可能移除原来的最优方案。more 问的是差额。',
      another:'找出旧表中恰好压线的班次，重新比较剩余各组票价。'
    }
  },['trip']),
  letter('discount','改约 · 哪几张海报能用',3,'K4 K15 K17 quote','5A4 R2',5,({offers})=>({
    text:'Star Shop still sells each box for 25 yuan before the discount. Delivery costs 12 yuan per order. Keep only the signs that mean “Take 20% off each box”. Show what a three-box order would cost under each sign. How many boxes can I buy for 100 yuan under the original offer?',
    words:'discount|per order|take off|sign|mean|under|offer|how many|cost',
    job:'A 至 D 是四种备选标语，每次只用一张。勾选与原活动对任意正整数箱数都等价的标语。给每张标语各填一笔三箱实付金额，再报原活动下最多能买的箱数。',
    incoming:'上一封信的四箱最低收据 · ¥'+offers.y+'。这次只看 Star Shop。',
    view:'discount',signs:['Pay 80% of the price of each box.','Pay 20% of the price of each box.','Save 5 yuan on each box.','Save 20 yuan on the whole order.'],
    fields:[many('same','Keep the signs',['A','B','C','D']),...range(4).map(i=>num('abcd'[i],names[i]+' · 3 boxes',120,'元',0,50)),num('how','原活动最多',10,'箱')],
    facts:v=>'三箱 · '+[v.a,v.b,v.c,v.d].map((n,i)=>names[i]+' ¥'+n).join('　'),
    issue:v=>firstIssue(!equal([v.a,v.b,v.c,v.d],[72,27,72,67])&&'各张海报下的三箱账单没有同时核对上。',!sameSet(v.same,[0,2])&&'保留的标语与原活动规则有差异，或仍有等价标语。',v.how!==4&&'在原活动下，箱数还没有达到预算允许的最大值。'),
    reply:()=>reply('用 Signs 开头，按字母顺序报告可用海报，再说原活动最多买几箱。','Signs|A and C|mean|the same thing.|I can buy|four boxes.','B and D|means|five boxes.'),
    hints:['海报的动词说的是付出的钱还是省下的钱？','如果把同一订单里的箱数换掉，优惠会跟着变化吗？','把每种海报的原价、减免和附加费用放在空表的不同列里。'],
    lesson:'20% off 是减去原价的五分之一。pay 80% 和每箱减五元都保留相同的单价。整单少二十元偶尔会得出同价，不能保证所有数量都等价。',
    another:'比较从一箱加到两箱时每张海报的新增费用，再看固定费用。两者都相同才对任意箱数给出相同的账单。'
  }),['offers']),
  letter('gather','改约 · 赶得上合照吗',5,'K3 shifts rewind','~5A1 ~5A2 5B4 R2 R3',2,({people})=>{
    const mia=people.t0+2,ben=people.t1-1
    const plans=[[mia+1,ben,ben+1],[mia,ben-1,ben]]
    return {
      text:'Today Mia will arrive ten minutes later than she did yesterday. Ben will arrive five minutes earlier than he did yesterday. Ivy must arrive strictly between them. All times are on five-minute marks. Can Ivy make it? Try moving just Mia or just Ben by five minutes, either way. Find all the new schedules that work.',
      words:'later|earlier|than|yesterday|strictly between|mark|either way|schedule|all',
      job:'先标出今天原约定的 Mia 和 Ben 时间，判断 Ivy 能否按约参加。然后每次只改一人，登记所有可行的新班表，按 Mia、Ben、Ivy 的顺序记录。',
      incoming:'昨天的签到 · Mia '+clock[people.t0]+'，Ben '+clock[people.t1]+'，Ivy '+clock[people.t2]+'。',
      view:'gather',clock,
      fields:[one('ma','原约定 · Mia',clock),one('be','原约定 · Ben',clock),one('possible','Can Ivy make it?',['Yes','No']),
        ...['Mia','Ben','Ivy'].map((name,i)=>one('abc'[i],'改后 · '+name,clock)),collect('保留新表','abc')],
      facts:v=>'已收 '+v.rows.length+' 张新表',
      issue:v=>firstIssue((v.ma!==mia||v.be!==ben)&&'今天的原约定与昨天的到达时间没有对应起来。',v.possible!==1&&'原约定中的两人之间还需要一个独立签到时刻。',checkRows(v.rows,plans,'新班表里有改动人数、变动幅度或先后关系不符合要求的记录。')),
      reply:()=>reply('用 No 回答原约定，再报有几份新班表可行。','No,|she can’t.|There|are|two new schedules|that work.','he can’t.|is|three new schedules|that works.'),
      hints:['今天的两个比较分别拿谁的哪次记录作参照？','between 在这里能把边界时刻算进去吗？','给三个人各画一条时间线，把每一种只动一人的改法单独留下来。'],
      lesson:'later than 和 earlier than 的基准各是本人昨天的记录。strictly between 排除两端，五分钟刻度间可能没有可用点。either way 允许提前和延后。',
      another:'可以先列出所有允许移动的单人记录，再看另外两人是否都有独立的刻度。'
    }
  },['people']),
  letter('report','改约 · 至少还是恰好',3,'patrol triple','5A3 6A3 R1 R4',1,({fence,patrol})=>{
    const teams=teamLists(fence.land)
    const together=overlap(teams,2)
    const specific=teams[0].filter(i=>teams[1].includes(i)&&!teams[2].includes(i))
    return {
      text:'New report, same footprints. First, mark every plot visited by at least two teams. Next, mark only the plots visited by both the bird team and the insect team but not by the mammal team. How many more plots are in the first group than in yesterday’s “exactly two” group?',
      words:'footprint|at least|exactly two|both|but not|bird|insect|mammal|more|than',
      job:'查看原来的三层足迹图。按新信分别在两张空图中标记两个集合，最后给出第一组相对昨天记录的差额。同一位置在同一张图上只能算一次。',
      incoming:'昨日的 Exactly two 清单共 '+patrol.two.length+' 格。',
      view:'patrol',captions:['First group','Next group'],original:fence.land,teams,
      fields:[many('layers','查看队伍',['Birds','Insects','Mammals']),bed('two','First group'),bed('all','Next group'),num('n','相差',20,'格')],
      facts:v=>'第一组 '+v.two.length+' 格 · 第二组 '+v.all.length+' 格',
      issue:v=>firstIssue((!sameSet(v.two,together)||!sameSet(v.all,specific))&&'图上的足迹、队伍和来信的限定没有同时对上。',v.n!==together.length-patrol.two.length&&'数量变化和昨天的名册对不上。'),
      reply:()=>reply('用 The first group 开头，比较昨天的数量，再说第二组排除了什么。','The first group|has|two more plots|than yesterday’s group.|The other group|has no mammal footprints.','have|two fewer plots|has no bird footprints.'),
      hints:['哪些说法只管队伍数，哪些还指定队伍名字？','满足第一组条件的地址，还要额外检查什么才可能进入第二组？','让每格只留一行记录。把条件不同的两次圈选各放一列，看哪些地址改变了身份。'],
      lesson:'at least two 包括三队到访。both A and B but not C 只留下指定两队共同到访且另一队没有到过的地块。more than 要和昨天同一张图比较。',
      another:'从旧的恰好两队区域出发，逐个问哪些地址需要加回来，哪些又因队名不符需要排除。'
    }
  },['fence','patrol']),
  letter('rise','改约 · 一样的水痕吗',1,'dive shoal soundings K12','R2 R3 R5',6,({tank})=>{
    const by=[],to=[]
    for(const [i,start] of levels.entries()){
      const end=depth(12,4,3,start)
      if(end-start===1)by.push(i)
      if(end===3)to.push(i)
    }
    return {
      text:'Two notes about the same tank and stone. Note A says the water rose by one metre. Note B says the water rose to three metres. Could both notes describe one test? Find every possible starting depth for each note. Also give me a test where A is true and B is false.',
      words:'note|rose by|rose to|same|starting|depth|each|true|false',
      incoming:'上次三仓水痕 · '+[tank.a,tank.b,tank.c].map(i=>i/2+' m').join(' / ')+'，这次初深待定。',
      job:'仍用底面积 12 m²、高 6 m 的空仓和底面积 4 m²、高 3 m 的沉底石柱。初深从 0 到 5 m，间隔半米。各自找齐初深，判断能否同时成立，再按最后一句提交一对初深和末深作证。',
      view:'rise',levels,
      fields:[many('a','Note A · m',levels),many('b','Note B · m',levels),one('same','One test for both?',['Yes','No']),num('start','举例 · 初深',5,'m',0,0,.5),num('end','举例 · 末深',6,'m',0,0,.5)],
      facts:v=>'A 有 '+v.a.length+' 档 · B 有 '+v.b.length+' 档 · 举例 '+v.start+' → '+v.end+' m',
      issue:v=>firstIssue((!sameSet(v.a,by)||!sameSet(v.b,to))&&'初深清单遗漏了某种水况，或包含与那张便条不符的测量。',v.same!==0&&'两张便条的共同可能性与判断不符。',(!by.includes(v.start*2)||to.includes(v.start*2)||depth(12,4,3,v.start)!==v.end)&&'这个实验不能同时满足来信末句的两个判断。'),
      reply:()=>reply('用 Yes 回答，再用实验证明有的记录只符合 A。','Yes,|they could.|In my example,|the water rose|by one metre,|but not to three metres.','they couldn’t.|to one metre,|but not by three metres.'),
      hints:['两句话都写了长度，它们各自量的起点在哪里？','水面在石顶上下时，测量记录还能按同一方式比较吗？','每一行画一对水痕，给两个介词各留一列可以记号的地方。'],
      lesson:'rise by 指变化量，rise to 指变化后的水位。两条记录可以在一次实验中同时成立，也会有只符合一条的情形。rose 是 rise 的过去式。',
      another:'从指定的末水位反查初始水量。再找一组不同的初始水量，用同一柱体检验变化量。'
    }
  },['tank']),
  letter('islets','改约 · 海湾之间少一座桥',0,'coves repair tour','4A5 ~6B2 R5',5,({bridges:old})=>({
    text:'Start at B. Cross each bridge exactly once. You may revisit a dock, but you cannot jump or take a boat. Can you do it now? Add just one of the proposed bridges. Find every choice that works and show me a full walk for each one.',
    words:'cross|exactly once|revisit|dock|cannot|proposed|bridge|every|choice|walk',
    job:'先在旧图上圈出从 B 走桥能到达的全部码头（包括 B），据此判断原任务能否完成。逐张试新桥，平行桥按编号区分，只有字母码头可以换桥。每个可行补法各留一条完整航迹。不可行的请清空试走。',
    incoming:'上次巡查了 '+old.road.length+' 座桥。这次换了一幅新海图。',
    view:'islets',labels:bridgeLabels,proposals,original:bridges,
    fields:[many('group','旧图可达码头',range(6).map(i=>names[i])),one('can','Original map?',['Yes','No']),
      ...proposals.map((e,i)=>path('link'+i,bridgeLabels[i],range(7,1),7,(v,k)=>{
        const road=v['link'+i],net=islandNet(i)
        return !road.includes(k)&&net[k].includes(cross(1,road,net))
      }))],
    facts:v=>bridgeLabels.map((label,i)=>label+' · '+v['link'+i].length).join('　'),
    issue(v){
      if(!sameSet(v.group,[0,1,2])||v.can!==1)return '圈出的区域或原判断与实际能走到的范围不一致。'
      const lengths=proposals.map((_,i)=>v['link'+i].length)
      if(lengths.some((n,i)=>n>0&&!completeTrail(1,v['link'+i],islandNet(i))))return '还有未完成的试走。请决定这张图要走完还是清空。'
      return equal(lengths,[0,7,0,0,7,0])?'':'补桥方案还没有找全。需要从同一个起点留出完整航迹。'
    },
    reply:()=>reply('用 No 回答原图的问题，接着报告全部可行补法的数量和共同点。','No,|we can’t.|Both new bridges|that work|have|one end at B.','we can.|All three bridges|has|one end at A.'),
    hints:['把同一座桥反复走很多次，所有码头都能到吗？','能到达每个码头，与能按约定走完每座桥，要求相同吗？','给每张草图标出出发点和进入另一片区域的时刻。还有没走过的桥留在身后吗？'],
    lesson:'原来两片岸区互不连通，偶数条桥相接也不够。加桥既要连通两区，还要让指定起点可行。exactly once 限制的是桥，may revisit 允许再次到码头。',
    another:'沿完整航迹倒着看，唯一跨区的桥不能回走。跨过去前，该区的旧桥都必须走完。'
  }),['bridges'])
]
