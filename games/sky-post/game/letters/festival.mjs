import {range, num, many, one, firstIssue, sameSet, equal, reply} from '../tools.mjs'
import {letter, collect, countBox, checkRows, spots} from './common.mjs'

const countries=['China','Canada','Australia','the UK']
const pairs=range(4).flatMap(a=>range(4).filter(b=>b!==a).map(b=>[a,b]))
export const ticketPairs=pairs.filter(([a,b])=>a<b)
const letters=pairs.filter(([a,b])=>!(a===1&&b===3))
export const moves=[1,2,3]
export function counterplay(v, total=10) {
  const replies=[v.a,v.b,v.c].map(i=>moves[i])
  if(!moves[v.open] || replies.some(x=>!x))return null
  function search(left) {
    for(const [i,taken] of moves.entries()){
      if(taken>left)continue
      const next=left-taken
      if(next===0) return ['对方拿 '+taken+'，取完了']
      if(replies[i]>next) return ['对方拿 '+taken+'，余 '+next+'，回应卡不能执行']
      const branch=search(next-replies[i])
      if(branch)return ['对方拿 '+taken,'我拿 '+replies[i],...branch]
    }
    return null
  }
  return search(total-moves[v.open])
}
export function winWith(left, choices=moves) {
  const possible=[false],wins=[[]]
  for(let n=1;n<=left;n++){
    const good=choices.filter(x=>x<=n&&!possible[n-x])
    wins.push(good)
    possible.push(good.length>0)
  }
  return wins[left]
}

const L=[[0,0],[0,1],[1,1]]
const bar=[[0,0],[1,0],[2,0]]
export const pieces=[L,L,bar,bar]
export const colours=['Blue','Red','Green','Gold']
export function place(index, cell, turn) {
  if(cell<0) return []
  let dots=pieces[index]
  for(let i=0;i<turn;i++) dots=dots.map(([x,y])=>[-y,x])
  const [x0,y0]=[0,1].map(k=>Math.min(...dots.map(p=>p[k])))
  return dots.map(([x,y])=>[x-x0+cell%4,y-y0+Math.floor(cell/4)])
}
export const pieceIds=v=>range(4).map(i=>place(i,v['p'+i],v['r'+i]))
export const inside=([x,y])=>x>=0&&x<4&&y>=0&&y<3
export function loadPlans(n){
  return range(5,1).flatMap(a=>range(6).flatMap(b=>range(3)
    .filter(c=>a+b+c<=5 && 2*a+3*b+5*c===n).map(c=>[a,b,c])))
}
export const loadCost=([a,b,c])=>3*a+5*b+8*c
export const festival=[
  letter('friends','寄往四方的明信片',1,'mail','4B6 5B3 6A2 ~6B1',1,()=>({
    text:'Our four clubs are in different countries. Arrange one video call for each pair of clubs. Then send one postcard from each club to every other club. Canada has already sent one to the UK. Don’t send it twice.',
    words:'each pair|call|from|to|every other|already|postcard|twice|country',
    job:'分别标记全部通话和仍需投递的明信片。通话不分方向。明信片表格中行是寄件人，列是收件人。自己不寄给自己。',
    view:'tickets',countries,pairs:ticketPairs,
    fields:[many('calls','Video calls',ticketPairs.map(([a,b])=>countries[a]+' ↔ '+countries[b])),
      many('mail','Postcards',range(16).map(i=>countries[Math.floor(i/4)]+' → '+countries[i%4]))],
    allow:(_,act)=>!['mail:0','mail:5','mail:10','mail:15'].includes(act),
    facts:v=>v.calls.length+' 次通话 · '+v.mail.length+' 张待寄',
    issue:v=>firstIssue(!sameSet(v.calls,range(6))&&'通话清单中有两个社团还没约好。',!sameSet(v.mail,letters.map(([a,b])=>a*4+b))&&'已寄和待寄记录合在一起，有遗漏或重复。'),
    reply:()=>reply('用 We 开头，汇报通话次数和还要寄的明信片数。','We|need|six video calls|and still have|eleven postcards|to send.','needs|twelve video calls|twelve postcards|to sent.'),
    hints:['换一下双方的位置，算不算另一项任务？','已经做过的事，会怎样影响今天的清单？','固定一位发起人，依次记录对方。换人时检查哪些条目会重复。'],
    lesson:'通话按无序的一对记录，投递按有序的出发地和目的地记录。already sent 是已完成，still have ... to send 是仍需投递。',
    another:'先把通话改画成两条方向相反的箭头，再用寄件记录逐条核销。'
  })),
  letter('night','错过的灯光秀',2,'gates K10 pattern','~5A5 R5',5,()=>({
    text:'The red light flashes every four beats, starting at beat 4. The blue one flashes every six beats, starting at beat 1. Can they flash together? Change only the first blue beat so the first meeting is on beat 8.',
    words:'flash|every|beat|starting|together|change|only|first',
    job:'从第 1 拍开始。先标前 12 拍里红、蓝各自的原始闪光，报告原计划能否同亮和最短共同重复长度。再改蓝灯起拍，节拍间隔不变。',
    view:'night',fields:[many('red','Red',range(12,1)),many('blue','Blue',range(12,1)),one('can','原计划能同亮吗？',['Yes','No']),num('period','共同重复长度',24,'拍',1),one('shift','Blue 的新起拍',range(6,1))],
    facts:v=>'原记录重合 '+v.red.filter(i=>v.blue.includes(i)).length+' 次 · 新起拍 '+(v.shift<0?'—':v.shift+1),
    issue:v=>firstIssue(!sameSet(v.red,[3,7,11])||!sameSet(v.blue,[0,6])?'灯光记录还不能重放原来的两条灯带。':'',v.period!==12||v.can!==1?'原计划的结论与重复证据没能吻合。':'',v.shift!==1&&'换班后的首次同亮时刻不合要求。'),
    reply:()=>reply('用 They 开头，先说明原计划，再说调整后的结果。','They|could not|flash together|before the change.|Now they can|meet on beat eight.','could|flashed together|meet on beat four.'),
    hints:['重复出现同一段画面，一定意味着能同亮吗？','如果只挪动第一拍，后面的哪些位置会跟着动？','在两条灯带旁放一张空纸条，给能同时从头重复的片段画边界。'],
    lesson:'共同周期表示两套安排一起重复，不能保证其中就有重合。原红灯只出现在偶数拍，蓝灯只在奇数拍。starting at 指定起拍。',
    another:'从指定的同亮时刻沿蓝灯的间隔往前走，看看它必须从哪一拍开始。'
  })),
  letter('last','谁拿最后一枚邮票',4,'shells','~4A1 ~4B4 R5',7,()=>({
    text:'Let’s play. There are ten stamps. Take one, two or three each turn. Whoever takes the last one wins. You go first. Can you win no matter what I do?',
    words:'stamp|take|each turn|whoever|last|win|no matter what',
    job:'提交先手策略。先选开局，再给对手每种取法配一张可重复使用的回应卡。只要场上还够，就按卡取，不能少取或跳过。系统检验所有对局。',
    view:'strategy',total:10,moves,
    fields:[one('open','第一手',moves),...moves.map((n,i)=>one('abc'[i],'对方拿 '+n+'，你拿',moves))],
    facts:v=>'开局余 '+(v.open<0?'—':10-moves[v.open])+' 枚 · 回应卡 '+[v.a,v.b,v.c].filter(x=>x>=0).length+' 张',
    issue(v){
      if([v.open,v.a,v.b,v.c].includes(-1)) return '策略卡还没有覆盖所有情况。'
      const losingLine=counterplay(v)
      return losingLine?'这局没有成功。开局余 '+(10-moves[v.open])+' → '+losingLine.join(' → ')+'。':''
    },
    reply:()=>reply('用 I 开头，说明开局并描述每轮两人合计取走的数量。','I|will take|two stamps first.|Then we|take four|in each pair of turns.','will took|three stamps first.|take three'),
    hints:['赢过一次，能排除对手的其他选择吗？','如果只剩一点点，你喜欢先选还是后选？','在纸上画出对方可能的几个分支，观察你回应后会留下什么局面。'],
    lesson:'先取两枚后留下八枚。以后不论对方拿几枚，都用回应卡凑成四枚，就能拿到最后一枚。no matter what 指对手的每种合法选择。',
    another:'从最后一轮往前标出轮到自己时无法保证获胜的数量，再寻找能把这些数量留给对方的走法。'
  })),
  letter('mosaic','风筝展的彩窗',3,'cut K6 K9','4B4 6A1 R5',4,()=>({
    text:'Make a window with all four pieces. Put blue in the northwest corner and red in the southeast. Keep green away from the top row. You can turn the pieces, but don’t flip them.',
    words:'piece|northwest|corner|southeast|keep away|top row|turn|flip',
    job:'四片拼满 4 × 3 彩窗，不得重叠或越界。先选一片，点窗格定位它的外接框左上角。可旋转后重新定位，右侧和下方留有观察区。',
    view:'mosaic',fields:range(4).flatMap(i=>[one('p'+i,colours[i],spots(4,3)),{...one('r'+i,'旋转',['0°','90°','180°','270°']),initial:0}]),
    facts:v=>'已放 '+pieceIds(v).filter(x=>x.length).length+' 片 · 窗内占 '+new Set(pieceIds(v).flat().filter(inside).map(String)).size+' 格',
    issue(v){
      const pieces=pieceIds(v),cells=pieces.flat()
      return firstIssue(cells.length<12&&'还有彩片留在窗外。',!cells.every(inside)&&'彩片伸出了边框。',new Set(cells.map(String)).size!==12&&'有格子重叠，另一些地方还在漏风。',(!pieces[0].some(([x,y])=>!x&&!y)||!pieces[1].some(([x,y])=>x===3&&y===2)||pieces[2].some(([,y])=>!y))&&'颜色的相对位置与来信不同。')
    },
    reply:()=>reply('用 The blue piece 开始，先说明蓝片的位置，再说绿片没有碰到哪一行。','The blue piece|covers|the northwest corner.|The green one|does not|touch the top row.','cover|the northeast corner.|does|touches the top row.'),
    hints:['面积合起来一样，边框就一定没有漏洞吗？','旋转后哪些格子跟着变，哪些形状特征保留？','把剩余的空白看成一个新图形，看看它的边角能容下哪些片。'],
    lesson:'旋转和平移不改变面积，覆盖还要同时满足无重叠、无越界和指定位置。northwest 是西北，does not 后接原形 touch。',
    another:'从两个角同时向中间试拼，检查空白能否容下连续直条。'
  })),
  letter('cube','积木邮包的切面',5,'cube K12','~4B4 R4',4,()=>({
    text:'My solid parcel is four cubes long, three cubes wide and two cubes high. Cut it into two equal layers. Paint every outside face while the layers are apart. Which faces will be hidden when we put it back together?',
    words:'solid|parcel|cube|layer|equal|outside|apart|hidden|together',
    job:'每个小方块边长 1 cm，沿水平中面切开。切换分离和合拢预览，标上合拢后消失的两个面，填体积及两种状态的外露总面积。',
    view:'cube',fields:[{...one('split','预览',['合拢','分离']),initial:0},many('faces','合拢后被遮住的面',['上层顶','上层底','下层顶','下层底','两层左侧','两层右侧']),num('vol','总体积',48,'cm³',0,18),num('out','分离时',96,'cm²',0,60),num('in','合拢后',90,'cm²',0,40)],
    facts:v=>'体积 '+v.vol+' cm³ · 分开 '+v.out+' cm² · 合拢 '+v.in+' cm²',
    issue:v=>firstIssue(!sameSet(v.faces,[1,2])&&'合拢后被夹在里面的面与标记不同。',v.vol!==24&&'积木总数与体积读数不一致。',(v.out!==76||v.in!==52)&&'原有外面和新出现的面还没在两份面积单里对上。'),
    reply:()=>reply('用 The volume 开头，先说体积，再说切开后表面积的变化。','The volume|stays the same,|but|the surface area|increases by|24 square centimetres.','gets smaller,|increase by|12 square centimetres.'),
    hints:['分开时，少了哪块积木吗？','哪些面原来碰在一起，现在能刷到漆了？','把分开的两层分别当成一件邮包，各画一张外面清单，再和合拢时比一比。'],
    lesson:'体积守恒。切开后两个相贴的面都露出来，表面积会增加两个截面的面积。while ... apart 限定了刷漆的状态。',
    another:'分别计算两个扁长方体的六个面，再和原来整件邮包对照。'
  })),
  letter('parade','极光节的最后一班车',0,'K1 K17 dispatch','4A3 5A4 6A6 R4',7,({picnic,tower})=>{
    const boxes=picnic.a+picnic.b, total=boxes+tower.red
    const plans=loadPlans(total)
    const fee=Math.min(...plans.map(loadCost))
    const best=plans.filter(r=>loadCost(r)===fee)
    return {
      text:'We are going to the festival. Send all the fruit boxes from our picnic. Add one lamp for each time you filled the red cone. Each item takes one seat. Use at most five cars, including at least one small car and no more than two large ones. Fill every seat. Find all the cheapest plans.',
      words:'going to|festival|each|box|lamp|fill|cone|item|seat|at most|at least|no more than|cheapest',
      job:'读两张旧收据，装满全部车辆，不多带也不漏带。登记全部同价最优车队，按小、中、大记车数。每辆车费用含司机，座位全给货物。',
      incoming:'果篮 '+boxes+' 箱 · 红锥桶 '+tower.red+' 次',
      view:'fleet',specs:[['S',2,3],['M',3,5],['L',5,8]],
      fields:[...countBox(['S','M','L'],5,'辆'),collect('保留车队','abc')],
      facts:({a,b,c,rows})=>(a+b+c)+' 辆 · '+(2*a+3*b+5*c)+' 座 · ¥'+loadCost([a,b,c])+' · 已存 '+rows.length+' 单',
      issue:v=>checkRows(v.rows,best,'有车队的座位、车数限制或总费用没有达到来信要求。'),
      reply:()=>reply('用 We 开头，说明有几套最省的方案以及每套的总价。','We|found|two plans.|Each one|costs|'+fee+' yuan.','find|one plan.|cost|'+(fee+1)+' yuan.'),
      hints:['旧收据上的单位一样吗？信是按什么把它们换成座位的？','一份可行的车队能说明它最便宜吗？还有没有同价的？','给不同大小的车留三列，再留一列记整队费用。换一种固定顺序复核。'],
      lesson:'把旧收据里的不同计量对象换成座位，再用容量等式、车数限制和价格筛选。all the cheapest plans 包括并列最低价。Each one 接 costs。',
      another:'大车数量受限，可以先按大车台数分组，再在每组里找满座的搭配，最后跨组比较总价。'
    }
  },['picnic','tower'])
]
