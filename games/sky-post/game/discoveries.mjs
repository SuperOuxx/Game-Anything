// Shown only after the corresponding letter has a verified first receipt.
// A transfer link suggests an investigation; it never acts as an unlock.
export const discoveries=Object.fromEntries(`
lane|先后约束与禁行点|before · don’t go past · went|从邮局走出一条连续、不重复的完整路线，再报告起步方向和终点|homing
stamp|对称轴与等距对应|Can I use…? · both · each · there are|交叠补全蓝色底稿，并让红星满足独立的位置要求|mosaic
picnic|同一总质量下的多种搭配|exactly · greater than · at most|用两种整箱装货，核对箱数和质量，再比较数量|convoy
calendar|起始日与周期的交集|every · starting on · both · on June…|提交两份完整月历和共同日期，英文报告所有交集|night
kite|严格三角不等式与去重|like making · different · all · each has|试拼不同长度的杆，收齐所有不退化组合|museum
compass|有向转角与参照边|yesterday · turned · will · faced|区分已发生和计划中的转向，逐次标记朝向|lift
shop|整单预算与有偏好的最优解|each · one more · as many as possible · how much|按果篮原单购足卡片，在预算内最大化偏爱的款式并报总价|offers
ribbon|长度守恒与按卷切割|May I use…? · each · as few as possible|交实际分卷次序和刀数，核对整卷数下限|fabric
scales|等量代换与差值|weigh · heavier than · by how much|用同一对标签平衡两张称量单，比较单件质量|farm
sunday|多步还原与库存重放|sent · got · as many as · will|还原初存，只放入已发生事件，再正向跑到盘点日|journal
farm|总数固定时的奇偶性|each · which · impossible · because|还原一张合照，用完整可达表证明另一张能否成立|battery
chores|并行、依赖与最早完工|before · only after · as early as possible|排两个人的工序并标记不能压缩的先后链|rest
field|平移、边界与面积不变|bottom · farther east · square metres · wide|定高、竖切、平移，交无缺口和重叠的矩形|mosaic
store|分层模型与同容积异占地|each · at most · up to · as much|画两张受占地与限高约束的水仓图，再比较高度与容量|basins
share|分数参照的整体|original · remaining · one quarter of|用两条取水记录回答同一分数为何会取出不同的量|blend
blend|部分比与整体分配|for every · twice as much · more than|分完各自的余水，再比较两片草地的实得量|meadow
meadow|百分数、用水与方位限制|northern · each · at least · next to|交能被后续使用的实际铺草图和用水量|fence
pathway|间隔、端点和闭环|every · both ends · all the way round|用三张树位图区分留空端点和首尾重合|panels
lift|跨零位移与有界最短路径|below · above · including · as few as possible|交每一步都不越界的最短指令串，比较位置与位移|seasons
bridges|按边而非按点去重|every · exactly once · before · may|走通一条带先后条件的巡桥航迹，并找齐可用起点|permit
meet|延迟出发与相向运动|leaves · later · towards · will meet|记录离岸间距、实际航时、首次交接的时间和地点|drift
chase|等待与同向追及|ahead · then · catch up · faster than|比较等待和行进时的间距，定格第一次追上|tide
lights|有限观测与多种解释|saw · could · tell apart|留下全部可解释的机器和一次有效的灯色预报|radio
tank|浸没状态与水量守恒|bottom · completely · just reach|为三种初始水深标出末水位和石柱状态|sealed
fence|等面积反例与实际边界|always · prove wrong · more / less|在用水和面积不变时，用两张图和读数检验全称断言|wall
patrol|交集、并集和恰好两队|exactly two · all three · different|叠加实际脚印，分离两队区和三队区，按地址统计|festivals
round|缩放时周长与面积的不同变化|half the radius · as much · around|交圆窗的两份用料单，区分线与面各自的比例|tower
tower|比例尺、圆柱圆锥与等高条件|going to · as tall as · twice as often|从图纸还原实尺，再比较两种锥桶所需次数|basins
offers|折扣基数、整单运费与并列最优|off · per order · free · charge|三单分别计价，收齐每个数量下同为最低价的店铺|trip
origin|多解还原与补充信息|held · at most · exactly · did you use|收集所有可行原单，用能区分各单的问题追问|archive
friends|有向和无向的计数|each pair · every other · already|分别登记通话与待寄明信片，扣除已有的单向记录|museum
night|共同周期与无解证据|starting at · together · change only|完整标记共同周期，判断是否同亮，再只改一个起点|channel
last|对手的全部合法应答|whoever · last · no matter what|交开局与三种回应，失败时看一条真实的反例分支|radio
mosaic|旋转、平移和无重叠覆盖|northwest · turn · don’t flip|旋转定位四片，检查覆盖、角点与排除条件|cube
cube|切面、外露面积和体积|while · apart · put back together|分离再合拢，标出遮住的面，报两种状态的读数|tank
parade|跨单换算、满载与全部最优|each time · no more than · all the cheapest|用果篮和锥桶首投形成新订单，收齐最低价车队|convoy
homing|换向与次序的逆转|only after · doesn’t have to|在熟悉的地图上改走返程，重新核验必经和禁行条件|bridges
channel|交错序列的整体最小周期|every other night · other nights · take turns|补节目单，分别说明单一节目与整表的重复频率|radio
panels|直路与环路的挂点及整包采购|between · per · in a pack|沿原树位复核相邻空段，再报采购量与剩余数|ribbon
journal|一次改动与逐行反推|wrote · instead of · whole · checked|留存三份试放，区分中断、末存不同、完全吻合|archive
battery|相同总变化与过程越界|twice · never · in a row · at least|交一份执行单和一次仅调整顺序的反例，标首个越界步骤|lift
drift|等量漂移与相对位置|still water · flows · sooner · same time|比较两种水况下的交接时刻与地点|tide
wall|固定边界与实际购买长度|already · still · along · less|沿用两张旧图，重新审核借用北墙后的付款|prints
basins|相同排水量与不同水位涨幅|one at a time · rise by · at first|取已建水仓副本，比较原水量和厘米计的水位变化|sealed
radio|丢失一次观测后的可辨性|exactly · any one · every · either|收齐每一组三拍，保证任意漏读一列仍能区分所有发信台|sealed
permit|指定步次与可行性证据|at the step · before · each|逐票核验，每张可用票都交一条连续完整航迹|bridges
fabric|总长度下限和无法满裁的证明|enough · no joining · as little as possible|圈全零余料模式，交实裁方案，判断最小加购量|ribbon
archive|多源逆推与区分候选|after · half · one more · did you buy|收齐原单和所有可独立区分原单的问句|origin
convoy|多变量约束与并列最低|exactly · room for · at least one of each|分别收齐所有能运完的车队和全部最低价车队|parade
tide|分时段速度与总航时|for the first · then · waiting · as much as possible|登记所有可行班次和全部最省航时班次|drift
prints|有边界的图形枚举|each case · least · different position|分别提交全围与借北墙的完整最优位置图册|wall
sealed|反推样本与安全复测设计|rose from · just once · all · without|先筛旧水痕的全部候选，再提交合格复测初深与逐样预测|radio
people|一一对应与相对时差|helpful · curly · his · her · before|按人物特征和代词锁定对应关系，排出三次拜访|trip
biography|时间轴、倍数和周岁边界|was born · twice that age · later · you were|用事件年表核对提问日的实足年龄，并解释理由|sunday
habits|实际集合与惯常频率|usually · last week · except · both|分别记录事实，找出共同跑步日和个人运动日|patrol
rest|最早点和多条等长先后链|should · shouldn’t … until · less than|排活动，交一条不能缩短的链，回答能否按时出发|chores
trip|可行换乘与全程最低价|before · at least · by · would like|登记全部可换乘班次，选择全程最便宜的组合|offers
seasons|跨零温差与比较方向|colder than · warmer than · above zero|按不同参照城市还原天气卡，再报告温差|lift
festivals|交集与分类去重|both · had · in common · different|根据两次特定聚会分配展签，区分共同与独有项目|habits
museum|角点枚举与矩形内部条件|bird · mammal · at least one · but no|逐框核对动物种类，收全符合限制的长方形位置|prints
redirect|同一组地点的两种先后约束|before · only after · farther|走出两条不同次序下的最短路线，选择同义的英语改写|homing
exchange|比较方向改变与共享上限|another · fewer than · including|保留首投搭配，求另一日的全部装法和最大剩余库位|convoy
deadline|严格与非严格截止时刻|before · by · how much more|调整抵达时限，登记剩余班次并重算最少追加票价|trip
discount|判断两种计价是否始终等价|pay · save · off · per order|给四份标语分别结算，区分偶尔同价和规则等价|offers
gather|离散时间轴与单次修复|earlier · later · strictly between|从昨天签到推出今天约定，判定后找齐单次改法|people
report|限制数量与限制身份|at least · exactly · both … but not|同一组足迹按两个不同的英文范围重标，比较更改前后|festivals
rise|增量与末值的反向推理|rose by · rose to · true · false|列齐每张便条的初深，验证相容性并提交单方成立的实验|sealed
islets|连通性、指定起点和增边|exactly once · may revisit · each|标出能走到的旧区域，交出所有可行增桥提案的实际走法|permit
`.trim().split('\n').map(row=>{
  const [id,math,english,evidence,transfer]=row.split('|')
  return [id,{math,english,evidence,transfer}]
}))

export const strands=[
  {id:'whole',name:'关系与整体',letters:['share','blend','meadow','offers']},
  {id:'space',name:'空间与度量',letters:['field','store','round','tower']},
  {id:'planning',name:'守恒与规划',letters:['picnic','shop','ribbon','scales','offers']}
]
