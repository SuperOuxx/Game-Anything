// Page numbers in the pupil's books are printed numbers. The review uses PDF pages.
const books=[
  ['4A','四年级上册',[2,12,22,38,48,58],[
    ['Sports and Games','4–5','running / roller skating，运动、喜好和频率','calendar habits'],
    ['On the Weekend','14–15','pick fruit / on the weekend，周末活动与水果','picnic'],
    ['Transportation','24–26','by bus / by boat，读交通方式、时间和地点','trip parade'],
    ['Asking for Help','40–41','Can I use…? / scissors / ruler，借用物品','stamp ribbon people'],
    ['Safety','50–52','Don’t… / wait for，区分禁止与先后要求','lane bridges battery'],
    ['Jobs','60–61','bus driver / worker，识别工作的执行者','shop battery convoy']
  ]],
  ['4B','四年级下册',[2,12,22,38,48,58],[
    ['My Neighbourhood','5、77、80','post office / bank / turn right / next to，读街区图','lane homing compass'],
    ['Cities','15、77、80','station / hotel / take a bus，城市位置与换乘','homing trip'],
    ['Travel Plans','25、80–81','want to / sea / row a boat，提取出游意图','trip drift'],
    ['Hobbies','41、81','like doing / stamp / jigsaw puzzles，描述爱好','stamp kite museum'],
    ['Free Time','51、81','How often…? / twice a week / go for a picnic，频率与活动','calendar habits picnic'],
    ['Countries','61、81','Canada / Australia / the UK / China，国家与出发地','friends seasons']
  ]],
  ['5A','五年级上册',[2,14,26,44,56,68],[
    ['Classmates','2、4–5','helpful / quiet / active，用性格词识别人','people'],
    ['Teachers','16–18','has / with / teach，按外貌、角色和任教学科配对','people'],
    ['Animals','28–30','动物名称、单复数与特征描述','scales farm museum'],
    ['Shopping Day','46–48','How much…? / yuan，询价和选购','shop offers archive'],
    ['TV Shows','58–60','cartoons / news，节目偏好和播出时间','channel'],
    ['Chores','70–72','water the plants / do chores，分工与浇水','chores share blend']
  ]],
  ['5B','五年级下册',[2,14,26,44,56,68],[
    ['Keeping Healthy','4、88','should / shouldn’t / wash hands，听懂健康建议和先后','rest'],
    ['Special Days','16、88','Tree Planting Day / make a poster，日期与活动安排','calendar pathway panels'],
    ['Making Contact','28、89','make a card / make a video call，联系手段与目的','sunday origin friends'],
    ['Last Weekend','46、89','last weekend / played，辨别日常与过去的活动','sunday journal habits'],
    ['Have a Great Trip','58、89–90','went / bought / left，旅行叙事中的过去式','archive'],
    ['Growing Up','70–72、90','was born / learned to ride a bike，成长事件与年龄','biography']
  ]],
  ['6A','六年级上册',[2,14,26,44,56,68],[
    ['In China','4–6','east / west / north，地点、方位与经历','compass field meadow'],
    ['Around the World','16–18','国家、城市与地图信息','friends seasons'],
    ['Animal World','28–30','bird / insect / mammal，读类别和特征','patrol museum'],
    ['Feelings','46–48','worried / because，表达担心并给出原因','chase fence'],
    ['Famous People','58–60','was / writer，过去的人物经历与职业','biography'],
    ['Winter Vacation','70–72','be going to，表示计划并核对主谓','tower parade']
  ]],
  ['6B','六年级下册',[2,12,22,32,42,52],[
    ['Visiting Canada','2','目的地、天气和出行准备','seasons'],
    ['All Around Me','12、63','街区图、道路方位和问路','lane homing'],
    ['Daily Life','23、27','usually / never / should，周末频率和健康建议','habits rest channel'],
    ['Free Time','33','hockey / club / twice a week，社团参与频率','habits calendar'],
    ['Nature and Culture','44–45','节日比较表，把共有活动与各自独有活动分开','festivals'],
    ['Summer Vacation','52–53','读出行计划表里的时间、交通和活动','trip']
  ]]
]
export const sources=Object.fromEntries(books.flatMap(([code,book,starts,units])=>
  units.map(([title,pages,topic,letters],i)=>[code+(i+1),{
    book,unit:i+1,title,start:starts[i],pages,topic,letters:letters.split(' ')
  }])
))
const review=[
  ['易混词与问法','there is / there are，has / have，how much / how many','stamp shop origin'],
  ['比较的两端','比较级的构成、比较对象与方向','scales seasons fence'],
  ['过去式与现在分词','重点用 went / had / bought / drew 等过去式区分时间','lane sunday biography'],
  ['人称、数与句型','代词指向、主谓一致、计划和事实','people share parade'],
  ['否定与一般疑问','don’t / doesn’t / did / can，注意否定范围和答句','homing mosaic rest']
]
for(const [i,[title,topic,letters]] of review.entries()){
  sources['R'+(i+1)]={book:'PEP 总复习',title,pages:String(i+1),topic,letters:letters.split(' ')}
}
export function citation(key){
  const source=sources[key]
  return source.unit?source.book+' U'+source.unit+' · '+source.title+' · 第 '+source.pages+' 页':
    '总复习第 '+source.pages+' 页 · '+source.title
}
