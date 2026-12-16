import {num, one, many, range, sameSet, firstIssue, reply} from '../tools.mjs'
import {letter, bed} from './common.mjs'

export function barFields(labels, max) {
  return labels.map((name,i)=>num('abcdef'[i],name,max,'m³'))
}
export const area=(v)=>6*v.h
// A vertical cut through both parallel sides gives equal vertical edges.
// Translating the left part by the base aligns both sloping edges, even for a trapezoid.
function fitsRectangle(v) {
  const x=v.cut+1
  return x>=2 && x<=6 && v.dx===6 && v.dy===0
}
export const volume=(v,p='')=>v[p+'l']*v[p+'w']*v[p+'h']
export function poolFields(label,prefix='') {
  return ['l','w','h'].map((k,i)=>num(prefix+k,label+' · '+['长','宽','高'][i],6,'m',1))
}
const dimensions=(v,p)=>v[p+'l']+' × '+v[p+'w']+' × '+v[p+'h']+' m'
export const valley=[
  letter('field','会移动的花圃',3,'K9 cut','6A1 ~5B2 R2',4,()=>({
    text:'Look at the plan of our flower bed. The bottom edge is six metres long. The top edge is two metres farther east. We need 24 square metres. Can you move one piece to make a rectangle?',
    words:'flower bed|plan|edge|metre|bottom|top|east|farther|square metre|move|piece|rectangle|wide',
    job:'在方格纸上定垂直高度，从左下角向右量切口位置，竖切一刀。平移切下的左片，补齐成长方形，不许翻转或重叠。每格边长 1 m。',
    view:'field',fields:[num('h','垂直高度',6,'m',1,2),one('cut','切线离左下角',range(6,1).map(n=>n+' m')),num('dx','切片向东',9,'m'),num('dy','切片向北',2,'m',-2,0)],
    facts:v=>'高度 '+v.h+' m · 切片平移 ('+v.dx+', '+v.dy+') m',
    issue:v=>firstIssue(area(v)!==24&&'园丁量出的整块面积与委托不同。',!fitsRectangle(v)&&'接缝或外轮廓没有贴合。花圃还有缺口、重叠或突出的部分。'),
    reply:()=>reply('用 The 开头，报告拼成长方形后的宽，再比较切拼前后的面积。','The rectangle|is|four metres|wide.|Its area|stays the same.','are|six metres|gets bigger.',['The rectangle is four metres wide. The area stays the same.','The rectangle is four metres wide. Its area does not change.']),
    hints:['外侧那条斜线，量的是哪种距离？','把切下来的部分移到另一边，哪些边应当接得上？','在格子纸上标出切片的几个角，再比较拼接处两侧的空白。'],
    lesson:'竖切后平移，不会增加或丢失面积。平行四边形面积等于底乘垂直高度。square metres 是面积单位，metres 是长度单位。',
    another:'也可以沿另一条穿过上下两条平行边的竖线剪开。切片未必是三角形。试试平移后能不能同样补齐。'
  })),
  letter('store','给树根让路',4,'K9 K12 basins','~5B2 R2',6,({field})=>{
    const amount=area(field)
    return {
      text:'Save one cubic metre of water for each square metre of flowers. Tank A can cover at most 8 square metres and be up to 3 metres high. Tank B must hold as much, on at most 6 square metres, no higher than 4 metres.',
      words:'save|cubic metre|each|square metre|tank|cover|at most|up to|hold|as much|no higher than',
      job:'画两种长方体水仓，长、宽、高都用整数米。A、B 均须恰好容纳整份用水，长不短于宽。B 是最终图纸。',
      incoming:'你的花圃面积 · '+amount+' m²',view:'store',fields:[...poolFields('A'),...poolFields('B','b')],
      facts:v=>'A · '+dimensions(v,'')+'　B · '+dimensions(v,'b'),
      issue:v=>firstIssue((v.l<v.w||v.bl<v.bw)&&'图纸的长宽标记与约定不符。',(volume(v)!==amount||volume(v,'b')!==amount)&&'试灌后，有水没装下或还有空层。',(v.l*v.w>8||v.bl*v.bw>6||v.h>3||v.bh>4)&&'通道或上方的空间被仓体占用了。'),
      reply:()=>reply('用 Tank B 开头，比较高度和容积。','Tank B|is taller|than Tank A,|but|they hold|the same amount.','is shorter|they holds|different amounts.'),
      hints:['土地上能放多少，和水仓里能放多少，分别量的是什么？','水仓一层的样子，和刚才拼成的花圃有什么联系？','画两张空的分层图。让每张图沿着不同方向展开，标上单位。'],
      lesson:'底面积是一层的大小，体积要把所有层计入。同样的容积可以有不同的占地。as much 指相同水量，no higher than 包含上限。',
      another:'按建筑限高倒过来考虑。若每层再小一些，即使把允许的层数用完，还能盛下吗？'
    }
  },['field']),
  letter('share','两封只差一个词的信',5,'K11 K12','5A6 R1 R4',5,({store})=>{
    const total=volume(store,'b')
    return {
      text:'A: Give the trees one third of the water. Give the flowers one quarter of the original water. B: Give the trees one third of the water. Give the flowers one quarter of the remaining water.',
      words:'give|one third|one quarter|original|remaining|left',
      job:'两队各用一整仓的独立副本。分别分给树和花，剩余的都留给苗圃。提交两份配水条和余水的比较。',
      incoming:'正式 B 仓 · '+total+' m³，试水不会消耗原仓',
      view:'bars',groups:[['A',total],['B',total]],
      fields:[...barFields(['A · Trees','A · Flowers','B · Trees','B · Flowers'],total),one('more','哪份留给苗圃的水更多？',['A','B','Same'])],
      facts:({a,b,c,d})=>'A 余 '+(total-a-b)+' m³ · B 余 '+(total-c-d)+' m³',
      issue:({a,b,c,d,more})=>firstIssue((a+b>total||c+d>total)&&'有一支队伍用完了水还在分。',(a*3!==total||c*3!==total||b*4!==total||d*4!==total-c)&&'树和花收到的份额没有同时符合两张纸条。',more!==1&&'苗圃看到的两份余水与比较记录不同。'),
      reply:()=>reply('用 Team B 开头，先比较余水，再说明花拿到的基准。','Team B|has|more water left.|Its flowers|get|a quarter of the remaining water.','have|less water left.|a quarter of the whole tank.'),
      hints:['同样的分数，在两张纸条中跟着的名词完全一样吗？','哪个时刻的水被看成一整份？','给两份订单各画一根空条。给每次取水前的那一整份做个标记。'],
      lesson:'A 的两次分水都以整仓为整体。B 的第二次换成余水。left 在这里指剩下的，original 指最初的一份，remaining 指分完后留下的部分。分母相同，所取的量也可能不同。',
      another:'先把两次的树木用水对齐，再把两次花卉所参照的那一段等分，就能比较相差的部分。'
    }
  },['store']),
  letter('blend','两张苗圃配方',3,'K11 K13','5A6 R2',6,({share,store})=>{
    const total=volume(store,'b')
    const A=total-share.a-share.b, B=total-share.c-share.d
    return {
      text:'Use all the water left in each tank. In A, for every two buckets for roses, give three to the grass. In B, give the grass twice as much as the roses. Which lawn gets more water?',
      words:'each|for every|bucket|rose|grass|twice as much|lawn|more',
      job:'每张配方各用自己的余水。按信里说明的份数分给玫瑰和草地，不跨仓挪水。每桶 1 m³。',
      incoming:'上封信留下的水 · A '+A+' m³，B '+B+' m³',
      view:'bars',groups:[['A',A],['B',B]],
      fields:[...barFields(['A · Roses','A · Grass','B · Roses','B · Grass'],12),one('more','Which lawn?',['A','B','Same'])],
      facts:({a,b,c,d})=>'A 用 '+(a+b)+' m³ · B 用 '+(c+d)+' m³',
      issue:({a,b,c,d,more})=>firstIssue((a+b!==A||c+d!==B)&&'有水留在仓里或取水超过了库存。',(a*3!==b*2||c*2!==d)&&'两处花草分到的相对份额与配方不符。',more!==1&&'两块草地的读数与比较不一致。'),
      reply:()=>reply('用 Lawn B 开头，报告多出的水量和被比较的对象。','Lawn B|gets|two cubic metres|more water|than lawn A.','get|two square metres|less water|than garden B.'),
      hints:['这里比较的是一部分和整仓，还是两种用途？','各自用光，能保证植物间的相对份额符合要求吗？','在纸上用同样大的小盒代表同一批水里的每一份，比较两张图。'],
      lesson:'for every two ... three ... 表示两部分的比。先把所有份合起来，才能确定每份是多少。twice as much 是两倍，不能理解成多两桶。',
      another:'按最小配方分批送，直到余水恰好用完。也可以先找草地占该批水的分数。'
    }
  },['store','share']),
  letter('meadow','窗外的绿毯',0,'K13 K15 fence','4B1 6A1 ~5B2',6,({blend})=>({
    text:'Please plant grass on 60% of these plots. Keep the two northern corners clear. Put grass on at least one plot next to the gate on the south side. Each green plot needs half a cubic metre of water.',
    words:'plot|northern|corner|clear|at least|next to|gate|south|half',
    job:'点格子铺草，复点移除。上北下南，南门正对最下排中间一格，紧挨门的地块为门前及其左右两格。核对供水。首次寄出的布局会交给木工。',
    incoming:'A 草地收到 '+blend.b+' m³ 水',
    view:'meadow',fields:[bed('land','铺草图')],
    facts:v=>'铺草 '+v.land.length+' 格 · 用水 '+v.land.length/2+' m³',
    issue:({land})=>firstIssue(land.length/2>blend.b&&'草铺好后，配水不够灌溉。',land.length*100!==20*60&&'绿地占全部地块的份额与来信不同。',(land.includes(0)||land.includes(4)||![16,17,18].some(k=>land.includes(k)))&&'留空或门边的绿地位置与来信不符。'),
    reply:()=>reply('用 We 开头，先回答种了几格，再说实际用水量。','We|planted|grass on twelve plots|and used|six cubic metres|of water.','plant|grass on eight plots|and use|six square metres'),
    hints:['整幅图、能种的地方和已经种的地方，哪些是同一组？','试着用苗圃配方里分份的经验，给整张图分组。','把用水量和位置分别记在两层纸上，重合时它们都成立吗？'],
    lesson:'60% 描述全部格子的百分之六十，要求空着的地方仍属于整体。north 指北，northern 描写位于北部的物体。at least 允许超过下限。',
    another:'从要留空的比例反过来考虑，最后再看每一格需要的水和入口方向。'
  }),['blend']),
  letter('pathway','林场的最后一棵树',2,'bank loop','4B1 5B2 6A1',4,()=>({
    text:'It’s Tree Planting Day. Put a tree every two metres. On Pine Road, plant at both ends. On Lake Road, leave the west end clear. On the round path, start at the gate and go all the way round.',
    words:'Tree Planting Day|every|both ends|west|leave clear|round|gate',
    job:'每条路长 12 m，每点相距 1 m。西在左，直路未要求空出的端点都种。环路的门在 0，回到门不再种一棵。点位置交三张树位图。',
    view:'trees',fields:[many('pine','Pine Road',range(13)),many('lake','Lake Road',range(13)),many('ring','Round path',range(12))],
    facts:v=>'Pine '+v.pine.length+' 棵 · Lake '+v.lake.length+' 棵 · Round '+v.ring.length+' 棵',
    issue:v=>firstIssue(!sameSet(v.pine,[0,2,4,6,8,10,12])||!sameSet(v.lake,[2,4,6,8,10,12])?'直路端点或间距与委托不符。':'',!sameSet(v.ring,[0,2,4,6,8,10])&&'回到起点时，门口或相邻两棵的间距不符合委托。'),
    reply:()=>reply('用 Pine Road 开头，比较两条直路，再比较环路和 Lake Road。','Pine Road|has|one more tree|than Lake Road.|The round path|has as many as Lake Road.','have|one fewer tree|has as many as Pine Road.'),
    hints:['看起来同样长的路，端点的身份相同吗？','一棵树可以同时在几段路的旁边？','给每个点取一个名字，再把纸条的两头接起来看看。'],
    lesson:'直路两端都种时，树比间隔多一棵。留空一端少一棵。环路首尾是同一个点。both ends 和 all the way round 说的是不同边界。',
    another:'先画每一小段路的出发点，走完整条路再看看有没有一个单独的终点。'
  }))
]
