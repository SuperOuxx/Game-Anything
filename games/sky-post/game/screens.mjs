import {districts,main,catalog,byId,progress,missing,resolve,nextId,available} from './catalog.mjs'
import {session,scene,wordsFor,sentence,replay} from './engine.mjs'
import {pad,range} from './tools.mjs'
import {landscape,pip,svg,mail,group,house,pine,stroke,dot,box,round,path,ink,cream,gold,red,sparkle,oval} from './art.mjs'
import {icon,esc,pill,button,tool,portrait,seal} from './ui.mjs'
import {dictionary} from './language.mjs'
import {board,summary} from './views/boards.mjs'
import {readingPane,markedText} from './views/reader.mjs'
import {makerScreen} from './maker.mjs'
import {sketchPane} from './sketch.mjs'
import {discoveries,strands} from './discoveries.mjs'
import {sources,citation} from './sources.mjs'
import {approaches} from './letters/common.mjs'

const zoneName=i=>districts[i].title
const station=t=>(['R','X','P','C'][t.zone-6]||pad(t.zone+1))+' · '+pad(t.index+1)
const logo=()=>button('home','<i class="logo-art">'+svg('0 0 66 51',mail(32,26,.43,-9))+'</i><strong>云上邮局</strong>','logo','回到邮局')
const banner=()=>'<div class="air-stripe"></div>'
const count=(s,items=main)=>progress(s,items)+' / '+items.length
const meter=(s,items=main)=>'<span class="progress-bar"><i style="width:'+(100*progress(s,items)/Math.max(items.length,1))+'%"></i></span>'

function navigation(s,ui){
  const back=s.screen==='play'?pill('atlas','map','邮区'):''
  return '<header class="top">'+logo()+back+'<div class="top-end">'+
    (s.screen!=='play'?pill('album','book','邮册','nav-book'):'')+
    tool('sound',s.settings.sound?'sound':'mute',s.settings.sound?'关闭音效':'打开音效')+
    tool('help','help','玩法与设置')+
    (s.screen==='play'?tool('pause','pause','暂停'):'')+
    '</div></header>'
}

const landscapeArt=landscape()
function home(s,ui) {
  const current=byId[s.active],started=!!session(s)
  const postLine=started?zoneName(current.zone)+' · '+current.title:'读英文来信，解开山城里的数学谜题'
  return '<main class="home">'+landscapeArt+'<div class="home-tools">'+
    pill('album','book','我的邮册')+tool('sound',s.settings.sound?'sound':'mute',s.settings.sound?'关闭音效':'打开音效')+tool('help','help','玩法与设置')+'</div>'+
    '<div class="hero"><div class="title-block"><div class="brand-line"><i></i><span>SKY POST</span><i></i></div>'+
    '<h1 aria-label="云上邮局"><span>云</span><span>上</span><span>邮</span><span>局</span></h1>'+
    '<p>'+esc(postLine)+'</p><div class="hero-actions">'+
    button('start',icon('mail',24)+'<span>'+(started?'继续投递':'拆开第一封信')+'</span>'+icon('arrow',24),'main-btn')+
    '<div class="split-buttons">'+pill('atlas','map','邮区地图')+pill('zone:7','trophy','特快挑战')+'</div></div></div>'+
    '<div class="bird">'+pip('mascot')+'</div></div>'+
    '<div class="footer-strip">'+
    '<div class="home-progress">'+icon('stamp',24)+'<b>已投递</b>'+meter(s,main)+'<strong>'+count(s)+'</strong></div>'+
    button('maker',icon('pen')+'给朋友出题'+icon('next'),'maker-btn')+'</div></main>'
}

function districtIcon(i){
  const c=['#aee4e6','#fce4a0','#d9ecad','#bbe3f3','#998ab4','#5d888c'][i]
  const base=dot(50,50,44,c,cream,3)
  const green=path('M10 66Q34 53 86 69Q48 112 10 66Z','#6aa670')
  const kite=stroke('M54 60Q44 70 65 75T66 96',ink,2)+
    path('M24 35L47 6 82 22 54 63Z',red,ink,2.3)+path('M47 6L51 30 24 35Z',cream)+
    path('M82 22L51 30 54 63Z',gold)+stroke('M24 35L82 22M47 6L54 63',ink,1.8)+
    path('M45 68l18 -6-3 11Z','#1a847f',ink,1.5)
  const petals=(x,y,k,c)=>group(x,y,k,stroke('M0 5v31',ink,3)+path('M0 27Q1 10 17 15Q12 28 0 27Z','#1d7563')+
    range(6).map(j=>group(0,0,1,oval(0,-11,8,11,c,ink,1.2),j*60)).join('')+dot(0,0,8,gold,ink,1.7))
  const boat=path('M11 60H88L73 80H29Z','#ce513a',ink,2.5)+stroke('M49 11V60',ink,3)+
    path('M46 15V53H15Z',cream,ink,2)+path('M53 22V52H81Z',gold,ink,2)+
    stroke('M12 78q10 -7 20 0t20 0t20 0t20 0','#26859c',6)
  const moon=path('M72 58A28 28 0 1 1 43 15Q32 47 72 58Z','#ffe588',ink,2.2)
  const cap=stroke('M15 76L50 28 85 76Z',cream,4)+path('M12 73L49 25 89 73Z','#bc4e40',ink,2)+
    path('M37 73L49 25 63 73Z','#ffe19a',ink,2)+path('M49 25V4L72 11 49 17Z',gold,ink,1.8)
  const scenes=[green+house(45,81,.92,'#d85433',1)+pine(78,78,.59)+pine(18,83,.43),
    kite,green+petals(25,51,.8,'#ec6549')+petals(67,36,1,cream)+petals(48,61,.68,'#ef8789'),
    boat,moon+sparkle(68,21,.53)+sparkle(78,42,.4)+house(52,86,.69,'#447474',1),
    cap+sparkle(18,24,.58)+sparkle(80,33,.56)+box(15,73,70,9,3,cream,ink,2)]
  return svg('0 0 100 100',round(base+scenes[i]))
}
const districtArt=range(6).map(districtIcon)
function atlas(s){
  const d=districts[s.zone]
  const tabs=districts.map((z,i)=>{
    const badge=i<6?districtArt[i]:icon(['undo','trophy','mail','pen'][i-6],24)
    return button('zone:'+i,
      '<i>'+badge+'</i><span><small>'+(['R','X','P','C'][i-6]||pad(i+1))+' · '+count(s,z.list)+'</small>'+z.title+'</span>',
      'zone-tab '+(s.zone===i?'on':''),'',false,'aria-pressed="'+(s.zone===i)+'"')
  })
  const letters=d.list.map(t=>{
    const deps=missing(s,t),locked=deps.length>0,done=s.records[t.id],draft=s.sessions[t.id]
    const state=locked?'等候旧单':done?'已投递':draft?'草稿':'待拆'
    return button(locked?'lock:'+t.id:'go:'+t.id,
      '<span class="card-no">'+(done?seal(t.zone,t.index):portrait(t.from))+'</span><span class="mail-title"><small>'+pad(t.index+1)+'　FROM '+t.from.toUpperCase()+'</small><strong>'+esc(t.title)+'</strong><span>'+
      (locked?'先寄出「'+deps.map(k=>byId[k].title).join('」「')+'」':done?'重读回信与方法':draft?'从上次停笔处继续':t.zone===7?'可直接挑战':t.zone===6?'重新检查来信的条件':'打开来信')+
      '</span></span><i>'+icon(locked?'lock':done?'check':'mail')+state+'</i>','mail-card '+(locked?'locked':done?'delivered':''))
  }).join('')
  return '<main class="atlas desk-page"><div class="page-intro"><div><small>POSTAL ROUTES</small><h1>邮区地图</h1></div><div class="total"><b>主线 '+count(s)+'</b>'+meter(s)+'</div></div>'+
    '<nav class="districts" aria-label="选择邮区"><div>'+tabs.slice(0,6).join('')+'</div><div class="special-zones">'+tabs.slice(6).join('')+'</div></nav><section class="mailbag">'+banner()+
    '<header><div><small>'+d.en.toUpperCase()+'</small><h2>'+d.title+'</h2></div><p>'+d.description+'</p></header><div class="card-grid">'+letters+'</div></section>'+
    '<p class="tip">按邮区顺序体验，或任选一封已到达的信。有些委托要用你寄出的原始记录。</p></main>'
}

function letterHead(t){
  return '<div class="from">'+portrait(t.from)+'<div><small>FROM</small><b>'+t.from+'</b></div><span>'+zoneName(t.zone)+'<small>NO. '+station(t)+'</small></span></div>'
}
function letterPaper(s,t,ui) {
  const hidden=s.settings.listen&&!ui.showText
  return '<section class="paper">'+banner()+letterHead(t)+
    '<div class="letter-copy">'+(hidden?'<div class="listen-first">'+icon('ear',24)+'<b>先听一遍来信</b>'+pill('reveal','book','显示原文')+'</div>':'<p lang="en">'+markedText(t.text,session(s).marks)+'</p>')+'</div>'+
    '<div class="paper-actions">'+pill('read',ui.audio?'pause':'sound',ui.audio?'停止':'朗读')+pill('speed','time',s.settings.slow?'慢速':'常速')+
    pill('reader','pen',hidden?'分句听':'圈读')+pill('lexicon','book','查词')+'</div>'+
    (t.incoming?'<div class="incoming">'+icon('box')+'<span>'+esc(t.incoming)+'</span></div>':'')+
    '<div class="brief"><b>'+icon('flag')+'这封信要交什么</b><p>'+esc(t.job)+'</p></div></section>'
}

function kit(){
  return '<div class="kit">'+pill('hintbox','bulb','提示')+pill('notes','note','草稿')+pill('history','time','步骤')+
    pill('compare','compare','对照')+pill('pin','pin','留一份')+'</div>'
}
function playBoard(s,t,v,ui) {
  const d=session(s)
  return '<section class="workbench"><header class="work-tools"><b>'+icon('compass')+'操作台</b><div>'+
    tool('undo','undo','撤销', '',!d.cursor)+tool('redo','redo','重做','',d.cursor>=d.events.length)+tool('restartPrompt','reset','本封重来')+'</div></header>'+
    board(t,v,ui)+'<div class="facts" aria-live="polite">'+esc(t.facts(v))+'</div>'+
    footer(s,'check','检验方案','check')+'</section>'
}
const footer=(s,action,text,ic)=>'<div class="check-row"><p role="status">'+esc(s.message)+'</p>'+button(action,icon(ic)+'<span>'+text+'</span>','main-btn compact')+'</div>'

function replyPanel(s,t){
  const frame=scene(s),r=t.reply(frame.board),bank=wordsFor(frame,t),msg=sentence(frame,t)
  const order=frame.order.map((k,i)=>button('drop:'+i,esc(bank[k]),'chip picked','移走 '+bank[k])).join('')
  const choices=bank.map((x,i)=>button('word:'+i,esc(x),'chip','',frame.order.includes(i))).join('')
  const typed=frame.typing?'<textarea id="type" lang="en" maxlength="300" autocomplete="off" spellcheck="false" aria-label="英文回信" placeholder="Write here…">'+esc(msg)+'</textarea><small>按本封词块的表达核对，也接受常用缩写、部分同义句和数字写法。切换时分别保留两份草稿。</small>':
    '<div class="reply-line" lang="en">'+(order||'<em>点下面的词块，按顺序放在这里</em>')+'</div><div class="bank" lang="en">'+choices+'</div>'
  return '<section class="workbench compose"><header class="work-tools"><b>'+icon('send')+'给 '+t.from+' 回信</b>'+pill('edit','undo','回到方案')+'</header>'+
    '<div class="verified">'+icon('check')+'方案已经通过 · '+esc(t.facts(frame.board))+'</div>'+
    '<p class="purpose">'+esc(r.goal)+'</p>'+typed+
    '<div class="reply-tools">'+pill('typeMode',frame.typing?'box':'pen',frame.typing?'使用词块':'自己打字')+pill('readReply','sound','听回信','',!msg&&!frame.typing)+pill('wipe','reset','清空')+'</div>'+
    footer(s,'send','投递回信','mail')+'</section>'
}
function sentPanel(s,t,ui) {
  const frame=scene(s)
  const next=t.zone<6&&s.won?'参加庆典':nextId(s)?'下一封信':'返回邮区'
  const reached=catalog.filter(other=>other.requires.includes(t.id)&&available(s,other)&&!s.records[other.id])
  const delivery=reached.length?'<div class="arrival"><small>已到达的关联来信</small>'+
    reached.map(other=>pill('go:'+other.id,'mail',other.title)).join('')+'</div>':''
  return '<section class="workbench delivered-panel"><div class="success">'+seal(t.zone,t.index)+'<div><small>DELIVERED</small><h2>回信已送达</h2></div></div>'+
    '<div class="sent-letter" lang="en">'+esc(sentence(frame,t))+tool('readReply','sound','听回信')+'</div>'+
    '<h3>'+esc(t.method)+'</h3><p>'+esc(t.lesson)+'</p>'+
    (ui.alternate?'<div class="alt">'+esc(t.another)+'</div>':pill('alternate','bulb','看看另一种做法'))+
    pill('journal:'+t.id,'book','查看学习联系')+delivery+
    '<div class="check-row"><div>'+pill('restartPrompt','reset','再试一份')+pill('receipt','stamp','首份记录')+'</div>'+
    button('next',next+icon('arrow'),'main-btn compact')+'</div></section>'
}
function play(s,ui) {
  const t=resolve(s),frame=scene(s)
  const stage=['board','reply','sent'].indexOf(frame.stage)
  const step=['读信实验','英文回信','投递'].map((x,i)=>'<span class="'+(i<stage?'past':i===stage?'now':'')+'"><em>'+(i<stage?'✓':i+1)+'</em>'+x+'</span>').join('')
  return '<main class="desk-page play"><div class="mission"><h1>'+esc(t.title)+'</h1><div class="steps">'+step+'</div></div>'+
    '<div class="workspace"><div class="briefcase">'+letterPaper(s,t,ui)+kit()+'</div>'+
    (stage===0?playBoard(s,t,frame.board,ui):stage===1?replyPanel(s,t):sentPanel(s,t,ui))+
    '</div></main>'
}

function trails(s) {
  const rows=strands.map(strand=>{
    const count=strand.letters.filter(id=>s.records[id]).length
    const links=strand.letters.map(id=>s.records[id]?
      button('journal:'+id,esc(byId[id].title),'trail-link'):'<span class="trail-gap">'+icon('mail',16)+'待发现</span>')
    const middle=strand.id==='space'?
      [links[0],'<span class="fork">'+links[1]+links[2]+'</span>',links[3]]:links
    return '<div class="trail"><b>'+strand.name+'　'+count+' / '+links.length+'</b><div>'+middle.join(icon('arrow',16))+'</div></div>'
  })
  return '<section class="trails"><h2>我的学习地图</h2><p>同一个想法，有时会在很远的地方再见面。点已寄出的内容，看看当时用到的英语和数学。</p>'+rows.join('')+'</section>'
}
function connections(s,t) {
  const {math,english,evidence,transfer}=discoveries[t.id]
  const next=byId[transfer],read=!!s.records[transfer]
  const link=read?'journal:':available(s,next)?'go:':'lock:'
  const go=pill(link+transfer,read?'book':'mail',(read?'对照已寄出的':'换个场景试试')+'「'+next.title+'」')
  const citations=t.books.map(k=>'<li><b>'+esc(citation(k))+'</b><br>'+esc(sources[k].topic)+'</li>').join('')
  const inputs=t.requires.filter(id=>s.records[id]).map(id=>pill('journal:'+id,'stamp',byId[id].title)).join('')
  return '<div class="connections"><small>这次的发现</small><h3>'+esc(math)+'</h3><p lang="en">'+esc(english)+'</p>'+
    '<p>'+esc(evidence)+'。</p><details><summary>对照英语教材</summary><ul>'+citations+'</ul><small>页码按课本正文和复习材料的文件页。数学术语、数量限制和实验情境含拓展表达。</small></details>'+
    (inputs?'<b>投递时用过的旧信</b><div>'+inputs+'</div>':'')+go+'</div>'
}
function receiptList(done,{method,unit}={}) {
  // Show only discoveries made by the player. Setting-only citations are
  // intentionally excluded from the English practice index.
  const matches=done.filter(t=>(!method||t.method===method)&&(!unit||t.books.includes(unit)))
  const select=(key,title,value,options)=>'<label>'+title+'<select id="filter-'+key+'" data-filter="'+key+'"><option value="">全部</option>'+
    options.map(([id,name])=>'<option value="'+esc(id)+'"'+(id===value?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>'
  const methods=approaches.filter(name=>done.some(t=>t.method===name)).map(name=>[name,name])
  const sourcesSeen=Object.entries(sources).filter(([id])=>done.some(t=>t.books.includes(id)))
  const units=sourcesSeen.map(([id,src])=>{
    const volume=src.unit?src.book.replace('年级','').replace('册','')+' U'+src.unit:'总复习'
    return [id,volume+' · '+src.title]
  })
  const reference=unit&&sourcesSeen.some(([id])=>id===unit)?
    '<div class="review-unit"><b>'+esc(citation(unit))+'</b><p>'+esc(sources[unit].topic)+'</p></div>':''
  const filters='<div class="review-filters">'+select('method','数学思维',method,methods)+select('unit','英语单元',unit,units)+
    '<span role="status">找到 '+matches.length+' 封</span>'+pill('clearFilters','reset','看全部','',!method&&!unit)+'</div>'
  const entries=matches.map(t=>button('journal:'+t.id,seal(t.zone,t.index)+'<span><b>'+esc(t.title)+'</b><small>'+esc(t.method)+
    '</small><small lang="en">'+esc(discoveries[t.id].english)+'</small></span>','journal')).join('')
  return filters+reference+(entries?'<div class="journal-list">'+entries+'</div>':'<p>已投递的信里还没有同时符合这两项的记录。换个条件再找找。</p>')
}
function album(s,ui) {
  const done=catalog.filter(t=>s.records[t.id])
  const pins=s.stars.map(w=>pill('wordcard:'+w,'star',w)).join('')
  const counts=[main,...districts.slice(6).map(d=>d.list)].map((items,i)=>
    '<span>'+['主线','回访','特快','笔友','改约'][i]+' '+count(s,items)+'</span>').join('')
  return '<main class="desk-page album"><div class="page-intro"><div><small>FIELD NOTES</small><h1>我的邮册</h1></div>'+pill('atlas','map','回邮区')+'</div>'+
    '<div class="mailbag">'+banner()+'<h2>收藏的词 · '+s.stars.length+'</h2><div class="saved-words">'+(pins||'<p>读信时打开查词，点星号就能收到这里。</p>')+'</div>'+
    (done.length?trails(s):'')+'<h2>投递记录 · '+done.length+'</h2><p class="album-counts">'+counts+'</p>'+
    (done.length?receiptList(done,ui.filters):'<div class="empty-album">'+pip('small-bird')+'<p>还没有邮戳。送达第一封回信后，这里会保存你的方案、回信和发现。</p>'+pill('start','mail','去送信')+'</div>')+'</div></main>'
}
function finish(s) {
  return '<main class="desk-page finish"><section class="mailbag">'+banner()+pip('small-bird',true)+'<small>AURORA FAIR</small><h1>整座山城都收到了你的回信！</h1><p lang="en">The lights are on. Our friends are here. Thank you for bringing us together!</p><div class="stamps">'+districts.slice(0,6).map((_,i)=>seal(i,5)).join('')+'</div><p>你寄出了 '+progress(s)+' 封主线回信。回邮册看看当时怎么想的，或读一封条件变了的信。</p>'+pill('album','book','打开邮册')+pill('zone:6','mail','跨区回访')+pill('zone:9','pen','改约来信')+pill('zone:7','trophy','特快挑战')+'</section></main>'
}

export function popup(s,ui){
  if(!ui.modal&&!s.paused) return ''
  const mode=s.paused?'pause':ui.modal
  const d=session(s),t=resolve(s)
  let title='',content=''
  switch(mode){
    case 'help':{
      title='怎样投递'
      content='<ol class="how"><li>读英文来信，弄清要满足哪些条件。可听整封信，也可以用圈读逐句听、自己标词，或主动查词。</li><li>按来信在操作台上做出方案。带有登记按钮时，先把每份方案存入清单，再整批检验。</li><li>点词块写英文回信，多余的词可以不用。点已放好的词块就能取下。</li><li>投递后，首份记录会送往其他邮区。重玩保留这份记录。草稿、对照和提示都不扣分。</li></ol>'+
        '<p>键盘可用 Tab 和回车。Z 撤销，Y 重做，H 打开提示，Esc 关闭窗口或暂停。暂停时按 R 带着存档回邮局。</p>'+
        pill('listening','ear',s.settings.listen?'先听后读 · 已开':'先听后读 · 已关')+
        '<p class="tip">本机自动保存。文字和查词始终可用。朗读优先使用内置音频，其他句子使用设备的本地英语语音。</p>'
      break
    }
    case 'pause': title='休息一会儿';content=pip('small-bird')+'<p>没有倒计时。你的尝试留在原处。</p>'+pill('pause','play','继续投递')+pill('returnTitle','home','回邮局');break
    case 'lock':{
      const item=byId[ui.id]
      title='这封信需要旧记录'
      content='<p>请先送达下面的信。后续任务会使用首次投递时留下的条件或图纸。</p>'+missing(s,item).map(k=>pill('lockgo:'+k,'mail',byId[k].title)).join('')
      break
    }
    case 'reader':
      title=s.settings.listen&&!ui.showText?'分句听信':'分句圈读'
      content=readingPane(s,t,ui)
      break
    case 'lexicon':
      title='随信词卡'
      content='<div class="lexicon">'+t.words.split('|').map(w=>'<div>'+button('lookup:'+w,'<b lang="en">'+esc(w)+'</b>'+(ui.word===w?'<span>'+esc(dictionary[w])+'</span>':'<small>查看词义</small>'),'lookup')+tool('speak:'+w,'sound','朗读 '+w)+tool('star:'+w,'star','收藏 '+w,s.stars.includes(w)?'starred':'')+'</div>').join('')+'</div>'
      break
    case 'wordcard':
      title=ui.word
      content='<p>'+esc(dictionary[ui.word])+'</p>'+pill('speak:'+ui.word,'sound','听发音')+pill('star:'+ui.word,'star',s.stars.includes(ui.word)?'已收藏':'加入收藏')
      break
    case 'notes':
      title='空白草稿'
      content=sketchPane(d.sketch,ui)+'<textarea id="notes" maxlength="2000" aria-label="草稿" placeholder="写下猜想、算式或要核对的英文……">'+esc(d.notes)+'</textarea><small>每封信单独保存。草稿只留在这台设备上。</small>'
      break
    case 'hintbox':
      title='一点线索'
      content='<p>线索不会替你改动方案，可以随时收起。</p>'+t.hints.slice(0,d.tier).map((h,i)=>'<div class="hint"><small>'+['观察','联系','画一画'][i]+'</small><p>'+esc(h)+'</p></div>').join('')+
        (d.tier<3?pill('hint','bulb',d.tier?'再看一层':'展开第一层'):'')
      break
    case 'history':
    case 'receipt':
    case 'journal':{
      const task=mode==='journal'?resolve(s,ui.id):t
      const record=s.records[task.id],historic=mode!=='history'
      title=historic?'首份记录 · '+task.title:'回看操作'
      const list=historic?record.events:d.events,at=ui.step??(historic?list.length:d.cursor),frame=replay(task,list,at)
      content=(mode==='journal'?connections(s,task):'')+'<p lang="en">'+markedText(task.text,historic?record.marks:d.marks)+'</p><p>'+esc(task.job)+'</p><div class="timebar">'+tool('earlier','prev','上一步','',at<1)+'<input type="range" min="0" max="'+list.length+'" value="'+at+'" id="timeline" aria-label="回看步骤"><b>'+at+' / '+list.length+'</b>'+tool('later','next','下一步','',at>=list.length)+'</div>'+
        (task.incoming?'<p>'+esc(task.incoming)+'</p>':'')+summary(task,frame,list.slice(0,at))+(frame.stage==='board'?'':'<p lang="en">'+esc(sentence(frame,task))+'</p>')+
        (historic?'<b>'+task.method+'</b><p>'+esc(task.lesson)+'</p><p>'+esc(task.another)+'</p><small>首投时展开 '+record.tier+' 层提示。首次寄出的记录不会被重玩替换。</small>':pill('jump:'+at,'undo','回到这一步'))
      break
    }
    case 'compare':
      title='对照两次尝试'
      content='<p lang="en">'+esc(t.text)+'</p><p>'+esc(t.job)+'</p>'+(t.incoming?'<p>'+esc(t.incoming)+'</p>':'')+
      (d.pin?'<div class="compare"><div><b>留存副本</b>'+summary(t,replay(t,d.pin),d.pin)+'</div><div><b>现在</b>'+summary(t,d.frame,d.events.slice(0,d.cursor))+'</div></div>':'<p>还没有留存副本。可以把这次尝试夹在这里，再改一改。</p>')+pill('pin','pin',d.pin?'用现在的替换副本':'留一份')
      break
    case 'restartPrompt':
      title='重新试这封信？'
      content='<p>会清空当前的操作步骤和未寄出的回信。首份投递、提示、笔记与对照副本会保留。</p>'+pill('restart','reset','重新开始')+pill('close','back','继续原方案')
      break
  }
  return '<div class="shade"><section class="modal modal-'+mode+'" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header><h2 id="dialog-title">'+esc(title)+'</h2>'+tool(s.paused?'pause':'close','close','关闭')+'</header><div class="modal-content">'+content+'</div></section></div>'
}

export function screen(s,ui) {
  const draw={home,atlas,play,album,finish,maker:makerScreen}[s.screen]
  return '<div class="page page-'+s.screen+'">'+(s.screen==='home'?'':navigation(s,ui))+draw(s,ui)+
    (ui.storageError?'<p class="save-warning">当前浏览器无法写入本机存档，请保持页面打开。</p>':'')+'</div>'+
    popup(s,ui)+'<div id="toast" role="status"></div>'
}
