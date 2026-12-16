import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {catalog,byId,districts,main} from '../game/catalog.mjs'
import {discoveries,strands} from '../game/discoveries.mjs'
import {sources} from '../game/sources.mjs'
import {approaches} from '../game/letters/common.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const source=async file=>JSON.parse(await readFile(resolve(root,'../math-islands/design/',file+'.json'),'utf8'))
const math=await source('knowledge')
const exploration=await source('exploration')
const ruleNames=['质量与箱数','有向角与方位','并行和前后依赖','小数金额与单位','三角形成立条件','轴对称',
  '长度守恒与整卷','等式与代换','底、高与面积','共同节拍','分数参照整体','分层与体积',
  '部分比与份数','圆的周长和面积','百分数与整体','有向位置与位移','折扣与固定费用','比例尺与圆柱圆锥']
const related=id=>catalog.filter(t=>t.links.includes(id)).map(t=>t.id)
const k=i=>'K'+(i+1)
const label=id=>byId[id].title
const titles=arr=>arr.map(label).join('、')||'—'
const joined=ids=>ids.join('、')||'—'
const rules=math.rules.map(({id,statement,misconception,dependsOn,resourceDependsOn,relatedTo,transferTo},index)=>{
  assert.equal(id,k(index))
  const original=exploration.fromMain.find(t=>t.station===index)
  return {id,title:ruleNames[index],original:original.title,statement,misconception,dependsOn,resourceDependsOn,relatedTo,transferTo,
    letters:related(id)}
})
const routes=math.strands.map(row=>{
  const layers=(row.layers||row.stations.map(n=>[n])).map(group=>group.map(k))
  return {id:row.id,name:row.name,idea:row.idea,layers,letters:strands.find(t=>t.id===row.id).letters}
})
const methods=exploration.thinkingRoutes.map(([name,origin])=>({name,origin,letters:catalog.filter(t=>t.method===name).map(t=>t.id)}))
const openPlay={
  maker:{screen:'maker',stage:'make',title:'给朋友出题',evidence:'用 before 或 after 定义先后约束，独立走出一条合法路线后才能封信'},
  guest:{screen:'maker',stage:'guest',title:'朋友的街区图',evidence:'不看出题路线，自主走通并用英语报告实际到访顺序'}
}
const activities=exploration.tasks.map(({id,name,method,kind,station})=>{
  const letters=related(id)
  assert(letters.length||openPlay[id],'unmapped activity '+id)
  return {id,name,method,kind,station,letters,openPlay:openPlay[id]}
})
const anchors=exploration.stations.map(({name,number,rounds,visit,challenge})=>({
  number,name,rounds,visit,challenge,letters:[...new Set([...rounds,visit,challenge].flatMap(related))]
}))
// A concept reused in another task is not automatically a lock. Classify the
// actual receipt dependencies explicitly, based on what the build function reads.
const prerequisiteUse={
  redirect:{lane:'对照第一趟里程，改变停靠次序'},
  exchange:{picnic:'第一车占用的库位限制第二车'},
  deadline:{trip:'在原可行班次表上更改截止时间，比较前后最低款'},
  discount:{offers:'上次同价收据作为对照，本次重新审核标语'},
  gather:{people:'用昨天的到达时刻计算今天的新约定'},
  report:{fence:'复用原始地块生成脚印',patrol:'计算相对昨天的数量变化'},
  rise:{tank:'对照原水痕，这次逆向查找所有初深'},
  islets:{bridges:'换成两片海湾，沿用按桥号巡查的规则'},
  shop:{picnic:'箱数决定卡片订单'},
  ribbon:{shop:'两种卡片的数量决定用料与整卷数'},
  store:{field:'花圃实测面积决定所需仓容'},
  share:{store:'正式 B 仓容积是分配的初始整体'},
  blend:{store:'取 B 仓容积作两份初始量',share:'两份配水条分别决定剩余量'},
  meadow:{blend:'A 草地所得水量限制铺草'},
  fence:{meadow:'原始地块位置成为 A 图'},
  patrol:{fence:'按 B 图的地块位置生成脚印'},
  tower:{store:'B 仓实高决定塔高',round:'先认识半径与圆面，未抄用窗户数值'},
  parade:{picnic:'原装箱数换为座位需求',tower:'红锥桶次数换为灯数'},
  homing:{lane:'复用同一张街区图，对照旧里程'},
  channel:{lights:'沿用分辨重复规律的经验，对照旧观测拍号'},
  panels:{pathway:'原始树位决定可挂海报的间隔'},
  journal:{picnic:'果篮组成决定两仓出发量与可执行性'},
  battery:{chores:'完工时刻作为值班开始，电量单独计算'},
  drift:{meet:'保留旧交接位置作对照，河段与船速独立'},
  wall:{meadow:'取 A 图位置复核',fence:'取 B 图位置复核'},
  basins:{store:'两张水仓图的底面积决定各仓涨幅',tank:'先做浸没实验，新石盒另算'}
}
const referenceOnly=new Set(['redirect/lane','discount/offers','rise/tank','islets/bridges','homing/lane','channel/lights','drift/meet','battery/chores'])
const conceptOnly=new Set(['tower/round','basins/tank'])
const letters=catalog.map(t=>{
  const {id,title,method,links,books,context,requires}=t
  const incoming=requires.map(from=>{
    const edge=id+'/'+from
    const use=prerequisiteUse[id]?.[from]
    assert(use,'missing explanation for '+edge)
    return {from,use,kind:conceptOnly.has(edge)?'experience':referenceOnly.has(edge)?'reference':'resource'}
  })
  return {id,title,zone:districts[t.zone].title,no:(['R','X','P','C'][t.zone-6]||String(t.zone+1))+'-'+(t.index+1),method,
    links,books,context,incoming,...discoveries[id]}
})
const graph={
  title:'云上邮局 · 数学思维与英语学习地图',version:1,
  original:{path:'../math-islands/design',knowledgeVersion:math.version,explorationVersion:exploration.version,
    totals:exploration.totals,numbering:'原 stations 从 0 开始，K 编号从 1 开始。原图的边与新游戏的收据依赖分表存放。'},
  scope:{main:main.length,total:catalog.length,optional:catalog.length-main.length,maker:'同设备自拟题不计入固定信件'},
  routes,rules,anchors,activities,methods,letters,sources,
  conventions:{
    dependsOn:'原游戏的概念先修',resourceDependsOn:'原游戏的资源先修',relatedTo:'原游戏的关联概念',transferTo:'原游戏的迁移方向',
    links:'新信复用的原数学结构或参照活动。并非一一移植',transfer:'完成后建议的跨场景对照，不锁关',
    openPlay:'自拟朋友题的出题或接题阶段，不计作固定信件',
    books:'教材中的词汇、句型、交际功能或比较组织方式',context:'只借用活动语境，不代表该单元的知识考查',
    resource:'读取正式订单或图纸',reference:'只取背景或对照数据',experience:'课程体验前置，不抄用原值'
  }
}
const allSources=new Set([...rules,...activities].map(t=>t.id))
assert.deepEqual(approaches,methods.map(m=>m.name))
for(const item of letters){
  assert(item.math&&item.evidence&&item.english&&item.books.length&&byId[item.transfer],item.id)
  for(const k of item.links)assert(allSources.has(k),k)
  for(const b of [...item.books,...item.context])assert(sources[b],b)
}
for(const [id,src] of Object.entries(sources))for(const l of src.letters)assert(byId[l].books.includes(id))
const escape=v=>String(v).replaceAll('|','／').replaceAll('\n',' ')
const table=(head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.map(escape).join(' | ')+' |').join('\n')
const direction=layers=>layers.map(group=>group.length===1?group[0]:'（'+group.join(' 和 ')+'）').join(' → ')
const relation=kind=>({resource:'订单或图纸',reference:'背景对照',experience:'先前体验'})[kind]
const letterTables=districts.map(d=>{
  const rows=letters.filter(t=>t.zone===d.title)
  return '### '+d.title+' · '+d.en+'\n\n'+table(
    ['信件','数学和证据','英语触发词','对应材料','换场景'],
    rows.map(t=>[t.no+' '+t.title+' `'+t.id+'`',t.math+'。'+t.evidence,t.english,
      t.books.join('、')+(t.context.length?'。场景 '+joined(t.context):''),label(t.transfer)]))
})
const chapters=[]
for(const book of new Set(Object.values(sources).map(s=>s.book))){
  chapters.push('### '+book+'\n\n'+table(['代号','单元或复习主题','起始页','核对页','取用的语言功能','代表来信'],
    Object.entries(sources).filter(([,s])=>s.book===book)
    .map(([id,s])=>[id,s.title,s.start||'—',s.pages,s.topic,titles(s.letters)])))
}
const out=[
  '# 云上邮局 · 数学思维与英语学习地图',
  '阅读这份开发与陪玩说明会看到个别任务的数学关系。给孩子试玩时，可直接打开 [离线游戏](../dist/sky-post.html)。游戏内的“我的邮册”只在投递后展示方法、教材和迁移联系。',
  '## 两门学科怎样在同一个动作里发生',
  '每封信都有一份英文委托和一件可重放的交付物。孩子先从英文中找出对象、范围、先后与比较基准，再动手试验。通过核验后，回信要在事实、时态、人称和数量上与本次方案相符。中文负责说清控件、计量单位、模型约定和验收形式。整封或逐句听读均可用，玩家自己圈词、查词和作图。圈词随首次回信存档，后续来信可对照旧信。游戏不预先标出关键词，也不提供整篇中文答案。',
  '例如“原来的水”和“剩下的水”只换了一个英语修饰词，取水的整体随之变化。草地位置来自实投图纸，同样的面积和用水也可能对应不同的围栏采购量。回信中 more / less 随实际画法改变。再把旧图送到北墙旁，重算要购买的边，检验上一次的判断是否仍然成立。',
  '## 从 math-islands 提取的关系',
  '源数据来自 [18 个规则](../../math-islands/design/knowledge.json) 和 [探索、回访及挑战](../../math-islands/design/exploration.json)。保留原图的概念前置、资源前置、相关与迁移四类关系。游戏原有的三条学习线有交叉，也有分支。其他节点还可独立切入。原站号从零起算，以下统一换成 K 编号。原题目标和参数只用来解释原规则。',
  table(['学习线','原关系','在新游戏中走一遍','观察重点'],routes.map(r=>[r.name,direction(r.layers),r.letters.map(label).join(' · '),r.idea])),
  '空间与度量中的两条支路都要进入 K18。原游戏 K10 提供分水所需的资源，不意味着学分数之前必须先学共同周期。下面的“前置”由原图提取，实际新游戏的开放条件见后面的首投单表。',
  table(['原站与关系','数学发现','概念前置','资源前置','相关','迁移到','新信中的使用或联系'],
    rules.map(r=>[r.id+' '+r.original+' · '+r.title,r.statement,joined(r.dependsOn),joined(r.resourceDependsOn),joined(r.relatedTo),joined(r.transferTo),titles(r.letters)])),
  '### 八处探索与八种思维',
  '原探索活动的结构依照任务需要重新组合。一笔巡岛的按边去重、指定步数和起点约束移入港口。在改约信「海湾之间少一座桥」里，先标记从指定起点可以到达的码头，再为每个可行的加桥提案实际走完一趟。朋友题沿用先自证再交给本机另一位玩家的原则，改变的是地点、顺序、禁行区和预算。',
  table(['原探索站','原任务索引','新任务联系'],anchors.map(a=>[a.number+' '+a.name,[...a.rounds,a.visit,a.challenge].join('、'),titles(a.letters)])),
  table(['最主要的思维过程','原探索路径','在新游戏中练习'],methods.map(m=>[m.name,joined(m.origin),titles(m.letters)])),
  table(['原自由委托','新游戏的同机玩法','玩家提交的证据'],activities.filter(a=>a.openPlay).map(a=>[a.name,a.openPlay.title,a.openPlay.evidence])),
  '每封信只记一项主要思维过程，实际可同时使用别的方法。在“我的邮册”可以同时按数学思维和英语单元找已经寄出的信。例如，选“逻辑与举证”和四下 U1，就能把三次街区送信的先后条件放在一起复习。完整的原活动名称、代号和新旧关系见 [可机读的关系图](knowledge.json)。',
  '## 首投单的去向',
  '首次成功同时要求方案和回信通过。每封后续任务按首次收据生成，重玩只影响自己的新草稿。背景对照表示前一封信提供情境或比较参照，先前体验表示沿用一个已经做过的实验。两者都不拿旧数值伪装成新计算的必要输入。',
  table(['来源','目的地','实际作用','新任务使用什么'],letters.flatMap(t=>t.incoming.map(e=>[label(e.from),t.title,relation(e.kind),e.use]))),
  '## 由浅入深的游玩次序',
  '1. 松风小镇先读出顺序、排除条件、两类计量和完整组合，保留能解释的具体图或记录。\n2. 集市和山谷加入先后依赖、采购偏好、参照整体和实际资源移交。\n3. 港口和工坊让玩家判断时刻、位置、覆盖、变与不变，直到能给出反例或补充问题。\n4. 庆典把已学结构合并，要求可执行的策略或所有同价最优计划。主线完成即可看到结局。\n5. 回访用于旧经验迁移。笔友侧重较长语段、代词和时间边界。特快可直接进，重在带证据地找全、优化和设计观测。改约信要求从英语中识别变动与不变的条件，验证旧结论，再给出新证据。朋友题需先自证，可接受不同路线。',
  '## 逐封索引',
  '数字开头为主线，R、X、P、C 开头依次为跨区回访、特快、笔友、改约。对应材料中的 4A1 指四上第 1 单元，4B1 指四下第 1 单元。单独出现的 R1 至 R5 指总复习的文件页。标为“场景”的项目只提供题材。最后一栏是建议再试的任务，未满足前置时可查看缺少的旧单。',
  ...letterTables,
  '## 七份英语材料的取用边界',
  '六本《义务教育教科书·英语（一年级起点）》对应四至六年级上下册，按课本正文标页。《一篇搞定PEP小学英语1至6年级总复习》按文件第 1 至 5 页标页。核对目录、单元词表、自评和代表性课页，另查了三册上册的文字层。下册和总复习用原页图像核对。教材出处表用于回查，未逐页审校六册，也不代表逐课、全部单词、语法或一至三年级系统覆盖。',
  '游戏中的英文信、数据和图案为新写内容。教材中的语言功能会在另一情境中重用。诸如 at most、exactly、one quarter of the remaining water、cubic metre、fencing、cylinder、cone、current、surface area，以及带多重限定的长句，均按跨学科拓展处理。术语不要求预先背诵。内置英语录音由本机语音合成。自己打字时的试听取决于设备是否有可用的本地英语语音，核验支持有限句型。通关记录不能用作能力测评。',
  ...chapters,
  '## 陪玩时可观察什么',
  '请学生先自主阅读或听信。遇到困难时，留意他选择的是查词、画图、留存、重放还是自选提示。隔开一两封信再回来，让他指出哪句英文改变了原来的模型，讲明为什么一例能反驳断言、为什么一例不能保证找全。另记读词困难、操作困难和数学推理困难。真实学习效果需要学生试玩和独立迁移任务来验证。'
].join('\n\n')+'\n'
const design=resolve(root,'design')
await mkdir(design,{recursive:true})
for(const [file,text] of [['knowledge.json',JSON.stringify(graph,null,2)+'\n'],['learning-map.md',out]]){
  const dest=resolve(design,file)
  if(process.argv.includes('--check'))assert.equal((await readFile(dest,'utf8')).replaceAll('\r\n','\n'),text,'Outdated '+file)
  else await writeFile(dest,text)
}
console.log(JSON.stringify({rules:rules.length,methods:methods.length,letters:letters.length,units:Object.keys(sources).length-5,edges:letters.flatMap(l=>l.incoming).length}))
