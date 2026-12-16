import {range, num, one, many, sameSet, firstIssue, reply, equal} from '../tools.mjs'
import {letter, boundary, bed, countBox, collect, checkRows} from './common.mjs'

export const teamLists=plots=>{
  const cells=[...plots].sort((a,b)=>a-b)
  return [[0,1,2,3,5,6,8,10],[1,2,4,5,7,8,11],[2,3,5,7,9,10,11]].map(t=>t.map(i=>cells[i]))
}
export const overlap=(teams,min,max=teams.length)=>range(20).filter(i=>{
  const n=teams.filter(t=>t.includes(i)).length
  return n>=min&&n<=max
})
const lengths=['6.28','12.56','18.84','25.12','31.40','37.68','50.24','62.80','100.48']
export const priceShops=(n)=>[2000*n+1200,2300*n]
export const lowest=(prices)=>range(prices.length).filter(i=>prices[i]===Math.min(...prices))
const oldStock=range(10,1).flatMap(a=>range(10,1).filter(b=>2*a+b===16&&a+b<=12).map(b=>[a,b]))

export const studio=[
  letter('fence','木工多领了木条',4,'fence K15 cut','6A4 ~5B2 R2',4,({meadow})=>{
    const original=meadow.land
    const old=boundary(original)
    return {
      text:'I’m worried. Leo says, “Two gardens with the same area always need the same amount of fencing.” Can you prove him wrong? Keep the grass and water totals the same.',
      words:'worried|same|area|always|amount|fencing|prove wrong|total',
      job:'A 是你首次交付的图。点 B 的格子挪动草地，位置不限。每格边长 1 m，沿外缘和内部空洞全围，共边免围。预测 B 所需米数，再用两图检验 Leo 的话。',
      incoming:'A · '+original.length+' 格 · '+old+' m 围栏',
      view:'fence',original,
      fields:[bed('land','B · 新图',5,4,[...original]),num('predict','B 所需围栏',48,'m',0,old)],
      facts:v=>'A '+old+' m · B '+v.land.length+' 格 · 预测 '+v.predict+' m',
      issue:v=>firstIssue(v.land.length!==original.length&&'两次的面积或用水量不同，这次比较无法检验原话。',boundary(v.land)===old&&'两张图用的围栏一样长，这组记录没有推翻原话。',v.predict!==boundary(v.land)&&'沿图铺木条时，余下的木条或缺口说明预测与边界不符。'),
      reply(v){
        const more=boundary(v.land)>old
        return reply('用 Garden B 开头，按自己的图比较用料，再说明两图面积。','Garden B|needs|'+(more?'more':'less')+' fencing|than garden A,|but their areas|are the same.','need|'+(more?'less':'more')+' fencing|is the same.')
      },
      hints:['要检验 always，哪些条件必须保持可比？','把一块草地从别处搬走，两边各有哪些边显露或消失？','试着在草稿图上分开描出横边和竖边，再换个次序核对。'],
      lesson:'同样的面积不保证相同的周长。相邻地块的共边无需围栏，位置会影响总长度。一对反例就能驳倒 always。fencing 是不可数名词。',
      another:'从每块草地都有四条边开始，每有一条共边，就从总计里扣掉重复的两边。'
    }
  },['meadow']),
  letter('patrol','三本观察日记',3,'patrol triple fence','5A3 6A3 R1 R3',1,({fence})=>{
    const teams=teamLists(fence.land)
    const both=overlap(teams,2,2),all=overlap(teams,3)
    return {
      text:'The bird, insect and mammal teams visited the garden. Which plots did exactly two teams visit? Which did all three visit? How many different plots did they visit in all?',
      words:'bird|insect|mammal|team|visit|plot|exactly|different|in all',
      job:'查看你交给木工的 B 图。切换三支队的脚印图层，再在空图上分别标出两类地块。最后填全体走过的不同格数。',
      incoming:'B 图 · '+fence.land.length+' 格绿地，按位置记录',
      view:'patrol',teams,original:fence.land,
      fields:[many('layers','查看队伍',['Birds','Insects','Mammals']),bed('two','Exactly two'),bed('all','All three'),num('n','不同地块共',20,'格')],
      facts:v=>'Exactly two · '+v.two.length+'　All three · '+v.all.length+'　总计 '+v.n,
      issue:v=>firstIssue(!sameSet(v.two,both)||!sameSet(v.all,all)?'地图分类和各队留下的实际脚印对不上。':'',v.n!==overlap(teams,1).length&&'合并后的地点名册与总数不符。'),
      reply:()=>reply('用 All 开头，先报三队都到过的格数，再报只去过两队的格数。','All three teams|visited|two plots.|Exactly two teams|visited|six other plots.','visit|three plots.|seven other plots.'),
      hints:['重复看到一个地名，等于多去了一处吗？','exactly two 和 at least two 会把相同的地块圈进来吗？','把格子当作地址，在草稿上给地址做记录。每次切换一层，重新看看地址下的记号。'],
      lesson:'恰好两队不含三队都到过的地方。合并时每个地点只计一次。exactly 限定确切数量，in all 要看统计对象。',
      another:'先看只去一队、两队和三队的区域，再加起来。也可以先合并两张图，再处理第三队。'
    }
  },['fence']),
  letter('round','圆窗里的月亮',1,'K9 K14','~4B4 R2 R5',0,()=>({
    text:'My round window has a radius of four metres. The new window has half the radius. Does it need half as much paint and half as much ribbon around the edge?',
    words:'round|radius|half|as much|paint|around|edge|ribbon',
    job:'窗沿绕一周贴带，整面刷漆，忽略边框宽度和损耗。按 π 取 3.14 计算，在两张工单上选长度和面积，再标出新窗与旧窗的比例。',
    view:'circles',fields:[...['旧窗 · m','旧窗 · m²','新窗 · m','新窗 · m²'].map((l,i)=>one('abcd'[i],l,lengths)),
      one('edge','Ribbon',['1/4','1/2','1','2']),one('paint','Paint',['1/4','1/2','1','2'])],
    facts:v=>'旧窗 '+(lengths[v.a]||'—')+' m / '+(lengths[v.b]||'—')+' m² · 新窗 '+(lengths[v.c]||'—')+' m / '+(lengths[v.d]||'—')+' m²',
    issue:v=>firstIssue(!equal([v.a,v.b,v.c,v.d],[3,6,1,1])&&'窗沿或涂层的备料量和尺寸不合。',(v.edge!==1||v.paint!==0)&&'两组材料的比例与工单不一致。'),
    reply:()=>reply('从 It 开始，分别回答贴带和油漆用量的变化。','It|needs|half as much ribbon|but only|a quarter as much paint.','need|a quarter as much ribbon|half as much paint.'),
    hints:['贴带和油漆分别覆盖哪部分？','每个方向都缩短后，方格纸上的一个大格会怎样改变？','在两个圆外面各套一个正方形，分别比较它们的一条边和里面的格数。'],
    lesson:'圆周长是 2πr，面积是 πr²。半径减半，周长减半，面积变成四分之一。half as much 描述的是相对于原来用量的一半。',
    another:'试着把大圆按纵向和横向各缩小一次。与只缩短一条彩带相比，面积变化涉及两个方向。'
  })),
  letter('tower','屋顶的集雨器',5,'K12 K14 K18','6A6 R2',6,({store})=>({
    text:'We are going to fill a cylinder. The scale is 1 to 100. Its radius on the plan is 2 cm. It is as tall as Tank B. Both cones have the same base as the cylinder. The blue cone is as tall as the cylinder. The red one is half as tall.',
    words:'going to|fill|cylinder|scale|radius|plan|as tall as|cone|base|half',
    job:'图纸单位 cm，实物用 m。确定圆柱半径和高度。两轮分别只用一只锥桶，每次倒满桶，恰好灌满空圆柱。分别提交所需桶数。',
    incoming:'你建成的 B 仓 · 高 '+store.bh+' m',
    view:'tower',fields:[num('r','实际半径',8,'m',1),num('h','实际高度',8,'m',1),num('blue','Blue',12,'桶'),num('red','Red',12,'桶')],
    facts:v=>'圆柱 r '+v.r+' m · h '+v.h+' m · Blue '+v.blue+' 桶 / Red '+v.red+' 桶',
    issue:v=>firstIssue((v.r!==2||v.h!==store.bh)&&'圆柱没有通过图纸和仓高的实尺检查。',(v.blue!==3||v.red!==6)&&'两轮试灌没有都停在满水线。'),
    reply:()=>reply('用 We 开头，报告下次用红桶的计划，再与蓝桶比较次数。','We|are going to|use the red cone|six times.|That is|twice as often|as the blue one.','is going to|use the blue cone|three times.|half as often'),
    hints:['图上的长度和实物的单位一样吗？','两个容器同底，是否所有其他条件也相同？','在纸上把两轮容器并排，分别标出底面和高度。想一想一桶的变化如何影响倒水次数。'],
    lesson:'比例尺先换算长度。圆锥体积是同底等高圆柱的三分之一，桶高减半还会让单桶容量减半。as tall as 比较高度，twice as often 比较次数。',
    another:'可以把圆柱分成上下两层，先想象一层与红色锥桶的关系，再拼回整体。'
  }),['store','round']),
  letter('offers','哪家店都便宜吗',1,'K4 K15 K17 quote','5A4 R2',7,()=>({
    text:'Star Shop takes 20% off the price of each box. Its usual price is 25 yuan. Delivery is 12 yuan per order. Cloud Shop charges 23 yuan per box with free delivery. Where should I shop to spend the least on orders of three, four and five boxes?',
    words:'take off|each|usual price|delivery|per order|charge|free|least|order',
    job:'三份订单分别结算，不合单。勾出每张订单所有最低价店铺，并填该单实际应付金额，运费按信件计算。',
    view:'offers',fields:range(3,3).flatMap((n,i)=>[many('abc'[i],n+' boxes',['Star','Cloud']),num('xyz'[i],n+' 箱付款',160,'元',0,90)]),
    facts:v=>'3 / 4 / 5 箱 · ¥'+v.x+' / ¥'+v.y+' / ¥'+v.z,
    issue(v){
      return range(3).some(i=>{
        const p=priceShops(i+3)
        return !sameSet(v['abc'[i]],lowest(p))||100*v['xyz'[i]]!==Math.min(...p)
      })?'有收据的金额、最低价或并列名单没有核对上。':''
    },
    reply:()=>reply('用 Both 开头，先说同价订单，再说更大一单的便宜店铺。','Both shops|charge|the same for four boxes,|but|Star Shop|charges less for five.','charges|the same for three boxes,|Cloud Shop|charge less for five.'),
    hints:['per box 和 per order 后面的费用会重复同样多次吗？','数量不同后，哪一项始终只算一回？','给每单留两张空白收据。把每次增加一箱后的变化并排放在一起。'],
    lesson:'20% off 表示从原价中减去 20%，付原价的 80%。一单运费只付一次。两家可能同价，charges less 要在同一数量下比较。',
    another:'比较多买一箱时两家各多付多少。再看单价差什么时候能抵掉那笔固定运费。'
  })),
  letter('origin','褪色的寄件单',2,'manifest customs K8','5B3 5B4 R1 R5',2,()=>({
    text:'Yesterday I sent 16 postcards in red and blue envelopes. Each red one held two cards. Each blue one held one. I used both colours and at most twelve envelopes. Can you tell exactly how many of each I used?',
    words:'yesterday|postcard|envelope|each|held|both|at most|exactly',
    job:'登记全部可能来源。选一个能让对方用一个数字区分所有来源的问题。最后判断只读原信能否唯一确定数量。',
    view:'cargo',goods:['red','blue'],tags:['Red · 2 cards','Blue · 1 card'],
    fields:[...countBox(['Red','Blue'],12,'封'),collect('保留原单','ab'),one('ask','只能补问一次',['How many cards did you send?','How many envelopes did you use?','How many colours did you use?','Did you use red envelopes?']),one('sure','原信能确定吗？',['Yes','No'])],
    facts:v=>(v.a+v.b)+' 封 · '+(2*v.a+v.b)+' 张 · 已存 '+v.rows.length+' 单',
    issue:v=>firstIssue(checkRows(v.rows,oldStock),v.ask!==1&&'仍有不同的原单会给出相同回答。',v.sure!==1&&'判断和保留下来的来源不一致。'),
    reply:()=>reply('用 No 回答，再提出能区分所有来源的问句。','No,|I can’t.|How many|envelopes|did you|use?','I can.|cards|do you|used?'),
    hints:['信说的是卡片数，还是信封数？哪些量是已知的？','两张不同的原单可能对同一个问题给出一样的回答吗？','给每种可能来源留一行，再在旁边试写不同问题会得到的回答。'],
    lesson:'同一个总量可能由多种搭配产生。补问的信息必须让各个候选给出不同答案。How many 后接可数名词复数，did 后用动词原形。',
    another:'每多用一个红信封，就少用两个蓝信封，信封总数随之改变。可以借这个变化验证没有遗漏。'
  }))
]
