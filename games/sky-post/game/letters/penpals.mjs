import {range, many, one, num, ledger, firstIssue, sameSet, equal, reply} from '../tools.mjs'
import {letter,spots,checkRows} from './common.mjs'

const teachers=['Ms Lin','Mr Jay','Ms Lake']
const visits=['Mia','Ben','Ivy']
const clocks=['9:05','9:10','9:15','9:20','9:25','9:30']
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const tours=[['A','08:00','08:30',3],['B','08:10','08:40',2],['C','08:15','08:35',5]]
const ferries=[['D','08:35','09:00',6],['E','08:45','08:55',9],['F','08:50','09:15',1],['G','09:00','09:20',2]]
export const journeys=[...tours,...ferries]
const stamps=['Mooncakes','Turkey','Family dinner','Stories','Thanks','Full moon']
const activities=['Hockey','Painting','Running']
const milestones=['Ride a bike','Draw a map','Write a book']
const years=range(19,2002)
const weather=['Beijing','Sydney','Toronto','London']
export const penpals=[
  letter('people','老师们的三个包裹',1,'K3 shifts','4A4 5A1 5A2 R4',5,()=>({
    text:'I’m the helpful girl in the photo. My teacher has curly hair. Ben takes his ruler to the teacher with glasses. The quiet girl visits her English teacher last, at 9:30. Ben arrives five minutes before her. I get there ten minutes before Ben.',
    words:'helpful|curly hair|ruler|glasses|quiet|her|last|arrive|before',
    job:'观察师生名牌。每位同学对应不同的老师和到达时间。给三人分别登记收件人和时间，再报告写信人的安排。',
    view:'people',profiles:[['Mia','helpful'],['Ben','active'],['Ivy','quiet'],['Ms Lin','English · straight hair'],['Mr Jay','Maths · glasses'],['Ms Lake','Art · curly hair']],
    fields:visits.flatMap((name,i)=>[one('p'+i,name+' →',teachers),one('t'+i,name+' · time',clocks)]),
    facts:v=>visits.map((name,i)=>name+' → '+(teachers[v['p'+i]]||'—')+' '+(clocks[v['t'+i]]||'')).join(' · '),
    issue:v=>firstIssue(!equal([v.p0,v.p1,v.p2],[2,1,0])&&'姓名、外貌和所教科目没有同时对上。',!equal([v.t0,v.t1,v.t2],[2,4,5])&&'到达时间的先后或间隔有出入。'),
    reply:()=>reply('用 You 开头，回答写信人将拜访谁、几点到，再说明和 Ben 相差多久。','You|visit Ms Lake|at 9:15,|ten minutes|before Ben.','visits Ms Lin|at 9:20,|five minutes|after Ben.'),
    hints:['信里的 I、his 和 her 分别指向谁？','按人物特点和按时间排序，是否能在同一张名册上核实？','给每个名字留两格，一格记录老师，一格画出与另一位的时间差。'],
    lesson:'从发信人和描述词消除歧义，再按时间差复核。her 在 before her 里指最后到的女孩。has 描述特征，with glasses 也可以用来识别人。',
    another:'从时间已知的拜访反向整理时差，再将三个时间与人物标签逐一配对。'
  })),
  letter('biography','画家写给小时候的信',7,'rewind bank','5B6 6A5 R3 R4',2,()=>({
    text:'I was born on 12 June 1998. I learned to ride a bike on my sixth birthday. I drew my first map when I was twice that age, on my birthday. Seven years later, on the same date, I wrote my first book. How old was I on 11 June 2018?',
    words:'was born|learned|sixth|birthday|drew|twice|age|later|same|wrote',
    job:'这是一位虚构画家的自述。依次登记每件事的年份，再填写提问那天已满多少周岁。生日当天才增加一岁。',
    view:'bio',fields:[...milestones.map((x,i)=>one('abc'[i],x,years)),num('age','已满周岁',30,'岁',0,12)],
    facts:v=>['a','b','c'].map(k=>years[v[k]]||'—').join(' → ')+' · '+v.age+' 岁',
    issue:v=>firstIssue(!equal([v.a,v.b,v.c],[2,8,15])&&'年表与生日、倍数或先后记录有冲突。',v.age!==19&&'周岁和当年生日所在位置对不上。'),
    reply:()=>reply('用 You 开头，先回答年龄，再用 because 说明理由。','You|were nineteen|because|your twentieth birthday|was|the next day.','was nineteen|were twenty|is|the day before.'),
    hints:['that age 指的是谁在什么时候的年龄？','已经进入新的一年，生日就一定已经过了吗？','画两排对齐的刻度，一排是年份，另一排是过完生日时的年龄。'],
    lesson:'twice that age 加倍的是年龄。seven years later 从上一次事件算起。算周岁还要比较月份和日期。I was 改成对收信人说时用 You were。',
    another:'以第一次写书的生日为基准，前后都用相隔的生日个数来复核。'
  })),
  letter('habits','把运动日和日常分开',6,'patrol K10','4A1 4B5 5B4 6B3 6B4 R3',1,()=>({
    text:'I usually play hockey three times a week. Last week I played only on Monday and Thursday. I went running on Tuesday, Thursday and Sunday. My sister ran every day except Wednesday and Sunday. On which days did we both run?',
    words:'usually|hockey|three times a week|last week|only|running|every day|except|both',
    job:'只登记上周实际发生的活动。标三条日志和两人共同跑步的日子，再填写信人本人至少参加一项运动的天数，同一天只计一次。',
    view:'week',fields:['My hockey','My runs','Her runs','Our runs'].map((x,i)=>many('abcd'[i],x,days)).concat(num('n','我的运动日',7,'天')),
    facts:v=>'Hockey '+v.a.length+' · My runs '+v.b.length+' · Our runs '+v.d.length+' · 运动日 '+v.n,
    issue:v=>firstIssue(!sameSet(v.a,[0,3])||!sameSet(v.b,[1,3,6])||!sameSet(v.c,[0,1,3,4,5])?'某条上周日志和信中时间或排除条件不符。':'',!sameSet(v.d,[1,3])||v.n!==4?'共同跑步和个人运动的统计还没有对上。':''),
    reply:()=>reply('用 You 开头，先报上周冰球次数，再告诉他姐弟一起跑步的日子。','You|played hockey|twice last week.|You both|ran|on Tuesday and Thursday.','play hockey|three times last week.|run|on Thursday and Sunday.'),
    hints:['usually 和 last week 是同一份记录吗？','“一起做过”和“做过其中一种”对重叠的日子要求相同吗？','把每一行的日期对齐，再分别从一人和两人的角度读一次。'],
    lesson:'先将通常的习惯和上周的事实分开。both 对应两人同时出现，at least one 只要求出现一种。play 变成 played，run 变成 ran。',
    another:'从完全没有参加运动的日期反推总天数，再用自己的两种运动记录验证。'
  })),
  letter('rest','俱乐部的健康约定',3,'K3 shifts','5B1 ~5A6 6B3 R5',7,()=>({
    text:'We should wash our hands before we make sandwiches. We shouldn’t start our picnic until the sandwiches and fruit are ready. I wash and make the sandwiches. My friend washes the fruit. We both pack the basket. Can we leave in less than twelve minutes?',
    words:'should|shouldn’t|before|until|sandwich|fruit|ready|both|less than',
    job:'从 0 分开始排四项活动。两人不能各自同时做两件事。做三明治和洗好水果都须在装篮前完成，装完即出发。交最早班表，圈出一条不能缩短的整链，并回答来信的时间问题。',
    view:'schedule',jobs:[['Hands · I',2],['Fruit · Pal',7],['Make · I',5],['Pack · Both',4]],limit:12,
    fields:[2,7,5,4].map((n,i)=>one('abcd'[i],['Hands','Fruit','Make','Pack'][i],range(13-n))).concat(many('chain','不能缩短的一条链',['Hands','Fruit','Make','Pack']),one('able','Can we leave in time?',['Yes','No'])),
    facts:v=>v.d<0?'还没安排装篮':'出发在第 '+(v.d+4)+' 分钟末',
    issue:v=>firstIssue([v.a,v.b,v.c,v.d].includes(-1)&&'有工作没有人接手。',(v.a+2>v.c||v.b+7>v.d||v.c+5>v.d)&&'有一件工作还没有结束，下一项已经占用了手或材料。',v.d!==7&&'仍有可以提前的排班。',(!sameSet(v.chain,[0,2,3])&&!sameSet(v.chain,[1,3]))&&'这条链不能证明最早出发时间。',v.able!==0&&'时间判断和你排的班表不同。'),
    reply:()=>reply('先用 Yes 回答，再用 We 说明最早出发时间。','Yes,|we can.|We|can leave|in eleven minutes.','we can’t.|can left|in twelve minutes.'),
    hints:['shouldn’t ... until 描述了一段怎样的等待？','哪一位可以在另一位正忙着时开始自己的事？','试着给两人的活动各画一条纸带，标出必须合在一起的时刻。'],
    lesson:'两条同样长的准备链都决定完工时间，证明其中任意一条就足够。shouldn’t ... until 表示直到某条件成立才能开始，less than 不包含边界。',
    another:'从离开时刻往前排。看看要比这个时刻更早出发，有没有哪件事得在 0 分以前动手。'
  })),
  letter('trip','去海边的换乘票',1,'K3 K4 shifts quote','4A3 4B2 4B3 6B6 R5',7,()=>({
    text:'I want to go boating by the sea. I can’t leave before 8:10. I need at least five minutes to walk from the bus to the boat. I must be there by 9:15. I would like the cheapest trip, not the earliest one.',
    words:'boating|sea|before|at least|from|by|would like|cheapest|earliest',
    job:'班次表给出出发、到达和单程价。先坐公交，再坐船。把赶得上的所有换乘组合登记下来，再单选票价最低的一组，填含两张票的总费用。',
    view:'trip',rows:journeys,fields:[one('a','Bus',['A','B','C']),one('b','Boat',['D','E','F','G']),ledger('rows','登记换乘',['a','b']),one('best','最低价',['A + D','A + F','B + E','B + F','C + E','C + F','C + G']),num('cost','最低总价',20,'元')],
    facts:v=>v.a<0||v.b<0?'等待选两程车票':'换乘费用 ¥'+(tours[v.a][3]+ferries[v.b][3])+' · 已存 '+v.rows.length+' 组',
    issue:v=>firstIssue(checkRows(v.rows,[[1,1],[1,2],[2,1],[2,2]],'有一组换乘在出发、步行时间或到达限制上赶不上。'),(v.best!==3||v.cost!==3)&&'选择的路线和整程最低票价不一致。'),
    reply:()=>reply('用 You 开头，按乘坐顺序推荐最低价的两班车船。','You|can take|bus B|and then|boat F|for three yuan.','can took|bus C|boat E|for six yuan.'),
    hints:['by 和 before 对正好踩到界线的班次要求一样吗？','最早到的一班，能代表最省钱的一班吗？','在两个班次之间留出一段步行空格，再把每种能换乘的组合分行写下。'],
    lesson:'can’t leave before 允许在该时刻出发，by 表示不迟于。先筛可行性，再按总价优化。would like 表达来信人的偏好。',
    another:'从符合到达要求的船班反查最晚能赶上的公交，再加首程出发条件和费用。'
  })),
  letter('seasons','行李箱里的天气表',5,'K16 K2','4B6 6A2 6B1 R2',6,()=>({
    text:'I’m going to Canada. Here are four weather cards for the same day. Toronto is eight degrees colder than Beijing. London is three degrees warmer than Beijing. The number for Sydney on the chart is twice the number for London. London is nine degrees above zero.',
    words:'Canada|weather|degree|colder|warmer|than|chart|above|zero',
    job:'按信把当日气温卡放回城市。信中倍数只指图上的摄氏数值。再求目的地与最暖城市相差的度数。每张卡只用一次。',
    view:'weather',cities:weather,
    fields:weather.map((x,i)=>one('abcd'[i],x,['−8°C','−2°C','+2°C','+6°C','+9°C','+12°C','+18°C','+26°C'])).concat(num('gap','相差',32,'°C')),
    facts:v=>weather.map((x,i)=>x+' '+(['−8','−2','+2','+6','+9','+12','+18','+26'][v['abcd'[i]]]||'—')).join(' · '),
    issue:v=>firstIssue(!equal([v.a,v.b,v.c,v.d],[3,6,1,4])&&'城市卡与信中的比较对象、方向或读数不符。',v.gap!==20&&'目的地和最高读数之间的距离不符。'),
    reply:()=>reply('用 Toronto 开头，报告与最暖城市的温差及比较方向。','Toronto|is|twenty degrees|colder than|Sydney.','are|sixteen degrees|warmer than|London.'),
    hints:['几句话中被拿来作比较的城市一直相同吗？','温度比参照更低，和读数本身为负，是同一个意思吗？','在一条空白温度线上给比较对象画箭头，找到两端相隔的长度。'],
    lesson:'colder than 和 warmer than 的差值方向相反。跨过零点时要计算两个位置间的距离。这里是情境数据，摄氏读数的倍数不代表物理热量倍数。',
    another:'从每张城市卡往回检查一句比较关系。若所有关系同时成立，再计算最远两个读数的差。'
  })),
  letter('festivals','秋日展签放错了吗',7,'patrol mail','5B2 6B5 R1 R3',1,()=>({
    text:'At our Mid-Autumn party we had a family dinner, ate mooncakes, thanked the cooks and watched the full moon. At our Thanksgiving party we had a family dinner, ate turkey, told stories and thanked the cooks. How many different labels do we need for one display?',
    words:'Mid-Autumn|Thanksgiving|dinner|mooncake|thank|turkey|story|full moon|label|display',
    job:'只按来信描述的这两次聚会分配展签。每种展签只能放在一个区域。给两次都有的活动单独留一块展板，再求不同展签总数和重复使用的数量。',
    view:'festival',fields:['Only Mid-Autumn','Both','Only Thanksgiving'].map((title,i)=>many('abc'[i],title,stamps)).concat(num('n','不同展签',10,'种'),num('repeat','两次都有',10,'种')),
    facts:v=>'左栏 '+v.a.length+' · 中栏 '+v.b.length+' · 右栏 '+v.c.length,
    issue:v=>firstIssue(!sameSet(v.a,[0,5])||!sameSet(v.b,[2,4])||!sameSet(v.c,[1,3])?'展签分类有遗漏、重复，或和这两次聚会的记录不同。':'',(v.n!==6||v.repeat!==2)&&'展板上的不同项目与合计没有对上。'),
    reply:()=>reply('用 Both 开头，先报共同活动数，再报告不同展签总数。','Both parties|had|two activities in common.|We need|six different labels.','have|four activities in common.|eight different labels.'),
    hints:['哪些是这两次聚会都真实发生的事情？','同一件事说两次，展板上需要几个位置？','在两张纸上写下两份记录，试着把能重合的部分叠起来。'],
    lesson:'分别计数时，共同活动会被记两次。只求不同标签时每项只留一次。in common 表示共有，had 对应已经结束的聚会。',
    another:'先从每一份里取走共有的条目，再把中间一组放回来。结论只适用于这两次活动。'
  })),
  letter('museum','博物馆的画框',3,'mail reserve','~4B2 4B4 5A3 6A3 R1',1,()=>({
    text:'I like doing jigsaw puzzles. I put nine animal pictures on a wall in three rows of three. Each row has a bird, an insect and a mammal. Can you find all the rectangular frames that show at least one bird and one mammal, but no insects?',
    words:'jigsaw puzzle|row|bird|insect|mammal|frame|at least|no|penguin|whale|bee|horse|duck|butterfly|ant|cow|swan',
    job:'选择左上角和右下角确定一块完整长方形，正方形也算，同一行或列也可以。不同位置分别登记，找全所有符合来信的画框。',
    view:'frames',cells:['Penguin','Whale','Bee','Horse','Duck','Butterfly','Ant','Cow','Swan'],fields:[one('a','左上角',spots(3,3)),one('b','右下角',spots(3,3)),ledger('rows','收录位置框',['a','b'])],
    facts:v=>'已存 '+v.rows.length+' 个画框',
    issue:v=>checkRows(v.rows,[[0,1],[0,3],[0,4],[1,4],[1,7],[3,4],[4,7],[7,8]],'框里的动物种类、排除条件或角点次序与要求不符。'),
    reply:()=>reply('用 I 开头，报完整画框数，再说明每个框都避开了什么。','I|found|eight frames.|None of them|show|any insects.','find|seven frames.|showed|any birds.',['I found eight frames. None of them shows any insects.','I found eight frames. None of them showed any insects.']),
    hints:['会游泳的动物一定属于同一种吗？','画框的两个角符合条件，里面的格子就都符合吗？','先给动物贴上类别，再画角点范围。给每个左上角留一行。'],
    lesson:'企鹅、鸭、天鹅是鸟，鲸、马、牛是哺乳动物，蜜蜂、蝴蝶、蚂蚁是昆虫。at least one 允许更多，but no 排除整块区域中的昆虫。',
    another:'可以反过来从需要避开的格子看，哪些边界一旦扩大，就会把不应出现的动物也框进来。'
  }))
]
