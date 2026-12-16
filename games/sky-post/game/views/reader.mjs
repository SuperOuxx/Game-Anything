import {button,esc,pill,tool} from '../ui.mjs'
import {sentences,words,pencils,markerName} from '../reading.mjs'
import {resolve} from '../catalog.mjs'

export function markedText(text,marks){
  return words(text).map((word,i)=>marks?.[i]?'<mark class="mark-'+marks[i]+'">'+esc(word)+'</mark>':esc(word)).join(' ')
}

function markButton(word,index,tone) {
  return button('underline:'+index,esc(word),'read-word'+(tone?' mark-'+tone:''),
    word+(tone?' · '+markerName(tone)+'色':''),false,'aria-pressed="'+!!tone+'"')
}

export function readingPane(s,t,ui) {
  const visible=!s.settings.listen||ui.showText
  const marks=s.sessions[t.id].marks
  const tones=pencils.map((name,i)=>button('pencil:'+(i+1),name+'笔','pencil mark-'+(i+1),'',false,
    'aria-pressed="'+((ui.pencil||1)===i+1)+'"')).join('')
  const guide=visible?'<p>点词做记号，再点一次擦去。选哪几个词、颜色代表什么，都由你决定。</p>':
    '<p>先听一遍，再挑一句仔细听。想看文字时可以随时展开。</p>'
  const bar=visible?tones:pill('reveal','book','显示原文')
  let offset=0
  const rows=sentences(t.text).map((line,i)=>{
    const listening=ui.audio===line
    const play=tool('hear:'+i,listening?'pause':'sound',(listening?'停止':'听')+'第 '+(i+1)+' 句',listening?'speaking':'')
    const body=visible?words(line).map(word=>{const index=offset++;return markButton(word,index,marks[index])}).join(' '):
      button('hear:'+i,'第 '+(i+1)+' 句','blind-line')
    return '<div class="sentence-row">'+play+'<div'+(visible?' lang="en"':'')+'>'+body+'</div></div>'
  })
  const originals=visible?t.requires.map(id=>{
    const original=resolve(s,id)
    return '<section class="past-letter"><small>投递时的圈词 · '+esc(original.title)+'</small><p lang="en">'+
      markedText(original.text,s.records[id].marks)+'</p></section>'
  }).join(''):''
  return guide+'<div class="read-tools">'+bar+pill('speed','time',s.settings.slow?'慢速':'常速')+'</div>'+
    '<div class="sentences">'+rows.join('')+'</div>'+originals
}
