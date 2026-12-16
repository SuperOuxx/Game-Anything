import {num, one, many, range, sameSet, firstIssue, reply, equal} from '../tools.mjs'
import {letter, routeBoard, countBox, bed, triple, checkRows, collect} from './common.mjs'

const left=[0,2,3,4,5,7,8,11,14]
const reflected=left.map(i=>i+2-2*(i%3))
const triangleList=range(8,2).flatMap(a=>range(8,2).flatMap(b=>range(8,2)
  .filter(c=>a+b+c===18 && triple(a,b,c)).map(c=>[a,b,c])))

export const town = [
  letter('lane','转角的蓝信箱',0,'K2 tour','4B1 6B2 4A5 R3',5,()=>({
    ...routeBoard(8,2,[5,7],[6],8),
    text:'Stop at the bank before the bookshop. Don’t go past the café. Meet me at the park in eight blocks or less.',
    words:'stop at|before|go past|block|or less|bookshop|bank|park|café',
    hints:['信中提到的地点，都要去吗？','按走过的先后回读一遍地点名，看看哪些词把它们连在一起。','在草稿纸上画几个路口。试着从两头分别看，哪里会被自己走过的路挡住？'],
    lesson:'方位要有参照。before 规定两次停留的相对顺序，go past 指经过，don’t 排除整条路上的那一站。用 went 报告已经走过的路。',
    another:'也可以从收信地点往回画，再正向读一次。返程时，先后顺序和方向都要反过来。'
  })),
  letter('stamp','燕尾邮票',3,'K6','4A4 4B4 R1 R4',4,()=>({
    text:'Can I use your blue stamp? Fold it down the middle. Both wings must match. Then add a red star in each top corner.',
    words:'fold|middle|both|wing|match|each|top corner|stamp',
    job:'左半是蓝色底稿。点右半格子补蓝色，再在整张票的四角中选贴红星的位置。星星盖在蓝色层上方。',
    view:'stamp',left,
    fields:[bed('right','右半底稿',3,5),many('stars','贴星角',['↖ 左上','↗ 右上','↙ 左下','↘ 右下'])],
    issue:v=>firstIssue(!sameSet(v.right,reflected)&&'沿中缝合起后，有的蓝色格子没有叠在一起。',!sameSet(v.stars,[0,1])&&'红星留下的印记和委托不一致。'),
    facts:v=>'右边 '+v.right.length+' 个蓝格 · '+v.stars.length+' 颗星',
    reply:()=>reply('用 There 开头，先说星星的位置，再说两翼。','There|are|two red stars|at the top.|Both wings|match.','is|at the bottom.|matches.'),
    hints:['邮票有几层图案？信中哪些话分别描述了它们？','离中线同样远的两个位置，对折后会怎样？','选一行当纸条，给每个格子标上它离折痕的远近。'],
    lesson:'镜像保留到折痕的距离，左右次序却相反。each top corner 指每个顶角，two red stars 是复数，存在句要用 are。',
    another:'把右半边想象成透明纸翻回去。从轮廓和空白两边分别检查，也能找出平移留下的差别。'
  })),
  letter('picnic','周末果篮',1,'K1 garage','4A2 4B5 ~5A4 R2',3,()=>({
    text:'This weekend we’re picking fruit for a picnic. We need exactly 22 kg. Bring both apples and pears. The number of apple boxes must be greater than the number of pear boxes. There is room for at most nine boxes.',
    words:'weekend|pick fruit|exactly|picnic|both|greater than|box|at most|room for|pear',
    job:'给货架装上两种整箱水果。按信件交一份可行的装货单。第一次寄出的箱数会决定纸鸢集市要做的卡片数。',
    view:'cargo', goods:['apple','pear'],tags:['Apples · 2 kg','Pears · 4 kg'],
    fields:countBox(['Apples','Pears'],9),
    facts:({a,b})=>a+b+' 箱 · '+(2*a+4*b)+' kg',
    issue:({a,b})=>firstIssue(a+b>9&&'有水果箱放不进车厢。',2*a+4*b!==22&&'农场称出的总质量与订单不符。',(!b||a<=b)&&'两种水果的箱数没有满足野餐队的约定。'),
    reply:({a,b})=>reply('用 We 开头，先报苹果箱数，再比较两种水果的箱数。','We|packed|'+a+' boxes of apples.|We had|more apple boxes|than pear boxes.','pack|'+b+' boxes of apples.|fewer apple boxes'),
    hints:['这里能用同一个数同时表示轻重和件数吗？','箱数一样时，换一种水果，会改变哪一项？','画两列货架，另留一栏记秤上的读数。试着只换一小组。'],
    lesson:'把质量和箱数分开核对。同重的一大箱和两小箱可互换，所占位置会改变。greater than 比的是箱数，at most 包括上限。',
    another:'把箱子先想成同一种，再试着更换。也可以从最少的一种水果开始列出搭配。'
  })),
  letter('calendar','恰好同一天',2,'K10 pattern','4A1 4B5 5B2 6B4',0,()=>({
    text:'The skating club meets every three days, starting on June 2nd. The music club meets every four days, starting on June 3rd. When can both clubs meet in the first four weeks of June?',
    words:'skating|club|every|starting on|both|week|June|meet',
    job:'在 6 月 1 日至 28 日的日历上，标出两个社团各自全部的活动日，再圈出所有共同活动日。',
    view:'calendar',fields:['Skating','Music','Both'].map((x,i)=>many('abc'[i],x,range(28,1))),
    facts:v=>'Skating '+v.a.length+' 次 · Music '+v.b.length+' 次 · Both '+(v.c.length?v.c.map(i=>i+1).sort((a,b)=>a-b).join('、')+' 日':'—'),
    issue:v=>firstIssue(!sameSet(v.a,range(9).map(i=>1+i*3))||!sameSet(v.b,range(7).map(i=>2+i*4))?'社团自己的日历里，有活动漏记或多记。':'',!sameSet(v.c,[10,22])&&'圈出的日期和两张日历重合的情况不同。'),
    reply:()=>reply('用 Both 开头，按时间先后告诉社团碰面的日期。','Both clubs|can meet|on June 11th|and|June 23rd.','can meets|in June 11th|June 24th.'),
    hints:['每隔多久见一次，和从什么时候开始，是同一条信息吗？','想象你在给两个社团分别盖章。哪些日子会留下两层墨？','把两条日历画在同一起点的纸条上，观察后面的安排怎样重现。'],
    lesson:'相同的时间间隔会重复出现，但第一次碰面的日期还受起始日期影响。every three days 表示每三天一次，具体日期前用 on。',
    another:'从每个社团的第一天往后跳。找到一次重合后，观察之后多久会回到相同的安排。'
  })),
  letter('kite','纸鸢的三根竹条',4,'K5 mail','4B4 R1 R4',1,()=>({
    text:'I like making kites. I need three sticks of different lengths. Together they must be 18 cm long. Which sets can make a triangle? Please send me all of them.',
    words:'stick|different|length|together|triangle|all|set',
    job:'每种长度只有一根。将三根竹条首尾连接成不扁平的三角框，按短到长登记。交齐所有组合，调换顺序只算一次。',
    view:'triangle',
    fields:[num('a','短杆',9,'cm',2),num('b','中杆',9,'cm',2),num('c','长杆',9,'cm',2),collect('登记组合','abc')],
    facts:v=>'正在试拼 '+(v.a+v.b+v.c)+' cm · 已登记 '+v.rows.length+' 组',
    issue:v=>checkRows(v.rows,triangleList,'记录中有长度、次序或围合条件不符的竹架。平放成直线也撑不起纸鸢。'),
    reply:()=>reply('用 I 开头，告诉朋友找到了几组以及各组的共同点。','I|found|three sets.|Each set|has|three different lengths.','find|two sets.|have|the same length.'),
    hints:['合起来够长的竹条，都能撑起纸面吗？','改变三根杆的排列，真的会带来另一副框吗？','给草稿表的每一行选一个固定条件，检查相接处与空隙。'],
    lesson:'两短边之和必须大于最长边，刚好相等只能摊平。要求 different lengths 时不能重用长度。Each set 是单数，后接 has。',
    another:'按最长边分类，再用总长检查另两根。反过来固定最短的一根，也能有序地找全。'
  })),
  letter('compass','风标转了几次',5,'K2 K16','4B1 6A1 R3',6,()=>({
    text:'Yesterday I faced west. I turned right through 135 degrees, then left through 90 degrees. Today I will turn right again. Where was I facing after each turn yesterday?',
    words:'yesterday|face|west|turn right|through|degree|turn left|will|after|each',
    job:'八方罗盘的相邻刻度相隔 45°。先选出发方向，再按时间依次标出昨天每次转身后的朝向。点选新方向即可改动，也可撤销。',
    view:'compass',fields:[one('start','出发',['N','NE','E','SE','S','SW','W','NW']),one('first','第 1 次',['N','NE','E','SE','S','SW','W','NW']),one('last','第 2 次',['N','NE','E','SE','S','SW','W','NW'])],
    facts:v=>['start','first','last'].map(k=>['N','NE','E','SE','S','SW','W','NW'][v[k]]??'·').join(' → '),
    issue:v=>equal([v.start,v.first,v.last],[6,1,7])?'':'风标的起点或转身记录与昨天的日志不一致。',
    reply:()=>reply('用 You 给写信人回信，按顺序说昨天两次转向后的朝向。','You|faced|northeast|first,|then|northwest.','face|southwest|southeast.'),
    hints:['日志里提到的动作，都是已经发生的吗？','想象站在风标的位置，身体朝向变化后，哪一边是自己的右边？','把每次刚转完的箭头描下来，单独标上日期，再和罗盘比一比。'],
    lesson:'转角需要起始方向、方向变化和角度三个条件。过去式 faced、turned 和将来时 will turn 分属不同的时间。',
    another:'把右转和左转用相反符号记在一条数轴上，合并后检查终点，再核对中间朝向。'
  }))
]
