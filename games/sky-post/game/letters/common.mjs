import {range, sum, names, sameSet, many, path, num, ledger, firstIssue, reply} from '../tools.mjs'

export const stops=['Library','School','Park','Museum','Hotel','Bank','Café','Bookshop','Post Office','Cinema','Grocery','Station']
export const beside=(a,b,w=4)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))===1
export const direction=(a,b)=>({1:'east','-1':'west',4:'south','-4':'north'})[b-a]
export function routeBoard(start, end, via, closed, limit) {
  const trail = v=>[start,...v.path]
  const allowed=(v,i)=>!trail(v).includes(i) && beside(trail(v).at(-1),i)
  return {
    view:'town', start, fields:[path('path','投递路线',stops,limit,allowed)],
    job:'点相邻地标走一街区。只走横竖街道，每个地点最多到一次。按信上的顺序和限制送达。',
    issue(v) {
      const track=trail(v)
      return firstIssue(
        v.path.length>limit && '这条路线超过了来信约定的街区数。',
        track.some((p,i)=>!Number.isInteger(p)||!stops[p]||(i>0&&!beside(track[i-1],p))) && '路线中出现了不相邻的地标。',
        new Set(track).size!==track.length && '有一个地点在同一趟中出现了两次。',
        track.at(-1)!==end && '收件人没有在这座建筑前等到你。',
        closed.some(x=>track.includes(x)) && '路线经过了一处信中要求避开的地方。',
        via.some(i=>!track.includes(i)) && '有一处中转站没有收到邮袋。',
        via.some((x,i)=>i && track.indexOf(x)<track.indexOf(via[i-1])) && '中转站收到邮袋的先后顺序与约定不符。')
    },
    facts:v=>trail(v).map(i=>stops[i]).join(' → ')+' · '+v.path.length+' 街区',
    reply(v) {
      const way=direction(start,v.path[0])
      const place='the '+stops[end].toLowerCase()
      return reply('用 I 开头，报告出发方向和最后抵达的地点。','I|went|'+way+'|first|and arrived|at '+place+'.',
        'go|'+({east:'west',west:'east',north:'south',south:'north'})[way]+'|at the '+stops[via[0]].toLowerCase()+'.',
        ['I first went '+way+' and arrived at '+place+'.','I went '+way+' first and then arrived at '+place+'.',
          'I went '+way+' first and reached '+place+'.','I went '+way+' first. I arrived at '+place+'.'])
    }
  }
}

export function routesFor({start,end,via,closed,limit}) {
  const routes=[]
  function walk(track,next) {
    const last=track.at(-1)
    if(last===end){
      if(next===via.length) routes.push(track.slice(1))
      return
    }
    if(track.length>limit) return
    for(const i of range(12)){
      if(!beside(last,i)||closed.includes(i)||track.includes(i)) continue
      if(via.includes(i) && i!==via[next]) continue
      walk([...track,i], next+Number(i===via[next]))
    }
  }
  walk([start],0)
  return routes
}

export function boundary(cells, w=5, wall=false) {
  const filled=new Set(cells)
  return sum(cells.map(i=>Number(i%w===0||!filled.has(i-1)) + Number(i%w===w-1||!filled.has(i+1))
    + Number(!filled.has(i-w) && !(wall && i<w)) + Number(!filled.has(i+w))))
}

export const spots = (w,h)=>range(w*h).map(i=>names[Math.floor(i/w)]+(i%w+1))
export const bed = (id,label,w=5,h=4,initial=[])=>({...many(id,label,spots(w,h)),initial})
export const dist=(a,b)=>Math.abs(a-b)
export const triple=(a,b,c)=>a<b && b<c && a+b>c
export const sgn=x=>x>0?'+'+x:String(x)
export const checkRows=(rows, target, bad='有一份存下的方案不符合来信。')=>{
  const keys=target.map(String)
  if(rows.some(row=>!keys.includes(String(row)))) return bad
  return sameSet(rows.map(String),keys)?'':'现有记录还不能覆盖所有可能的情况。'
}

export function countBox(labels, max, unit='箱') {
  return labels.map((label,i)=>num('abcde'[i],label,max,unit))
}

export function collect(label, keys, cap=16) { return ledger('rows',label,keys.split(''),cap) }

export const approaches=['观察与猜想','分类与枚举','逆向还原','假设与替换','转化与不变量','逻辑与举证','画图与建模','优化与策略']
export const senders=['Pip','Mia','Noah','Ivy','Leo','June','Finn','Rose']
export function letter(id, title, who, links, books, method, build, requires=[]) {
  // A tilde distinguishes a setting borrowed from a unit from an expression practiced here.
  const tags=books.split(' ')
  const context=tags.filter(k=>k.startsWith('~')).map(k=>k.slice(1))
  return {id,title,from:senders[who],links:links.split(' '),books:tags.filter(k=>!k.startsWith('~')),context,method:approaches[method],build,requires}
}
