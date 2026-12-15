// Only the tests import these example routes. The production build never imports a plan.
import {range,bank} from '../game/tools.mjs'
import {scene,session,act} from '../game/engine.mjs'
import {resolve} from '../game/catalog.mjs'
import assert from 'node:assert/strict'

export const plans={
  lane:{path:[4,5,9,10,11,7,3,2]},
  stamp:{right:[2,0,5,4,3,7,6,9,12],stars:[0,1]},
  picnic:{a:5,b:3},
  calendar:{a:[1,4,7,10,13,16,19,22,25],b:[2,6,10,14,18,22,26],c:[10,22]},
  kite:{rows:[[3,7,8],[4,6,8],[5,6,7]]},
  compass:{start:6,first:1,last:7},
  shop:{a:6,b:3},
  ribbon:{cuts:[0,0,1,2,0,0,1,2,0,0,1],snips:6},
  scales:{a:5,b:7,gap:2},
  sunday:{start:14,log:[3,2,0]},
  farm:{a:7,b:5,legs:range(13).map(x=>x*2),bad:1},
  chores:{a:0,b:0,c:3,d:5,chain:[1,2,3]},
  field:{h:4,cut:1,dx:6,dy:0},
  store:{l:4,w:2,h:3,bl:3,bw:2,bh:4},
  share:{a:8,b:6,c:8,d:4,more:1},
  blend:{a:4,b:6,c:4,d:8,more:1},
  meadow:{land:[1,2,3,5,6,7,8,10,11,12,13,16]},
  pathway:{pine:[0,2,4,6,8,10,12],lake:[2,4,6,8,10,12],ring:[0,2,4,6,8,10]},
  lift:{path:[0,0,0,1,0,1,1,0],rise:11},
  bridges:{start:1,road:[0,6,7,2,1,8,9,5,4,3],starts:[1,3]},
  meet:{t:13,mark:13,gap:27,red:4.5},chase:{t:14,mark:20,early:10,late:6},
  lights:{possible:[0,2],time:0,f0:0,f1:3,f2:1,f3:3},
  tank:{a:3,b:6,c:10,x:0,y:1,z:2},
  fence:{land:[7,0],predict:20},
  patrol:{layers:[0,1,2],two:[1,3,10,11,13,16],all:[2,6],n:12},
  round:{a:3,b:6,c:1,d:1,edge:1,paint:0},
  tower:{r:2,h:4,blue:3,red:6},
  offers:{a:[1],b:[1,0],c:[0],x:69,y:92,z:112},
  origin:{rows:[[4,8],[5,6],[6,4],[7,2]],ask:1,sure:1},
  friends:{calls:range(6),mail:[1,2,3,4,6,8,9,11,12,13,14]},
  night:{red:[3,7,11],blue:[0,6],can:1,period:12,shift:1},
  last:{open:1,a:2,b:1,c:0},
  mosaic:{p0:0,p1:6,r1:2,p2:8,p3:1},
  cube:{split:1,faces:[1,2],vol:24,out:76,in:52},
  parade:{rows:[[2,0,2],[3,1,1]]}
}
export const alternate={
  picnic:{a:7,b:2},shop:{a:5,b:5},
  exchange:{rows:[[1,5]],free:0},
  journal:{checks:[[0],[1],[2]],a:2,b:0,c:2,which:1},
  ribbon:{cuts:[0,0,1,2,0,0,1,2,0,1,1,2,1],snips:8},
  store:{l:4,w:2,h:3,bl:6,bw:1,bh:4},
  parade:{rows:[[1,1,2],[2,2,1]]}
}
export function actions(t,plan) {
  const list=[]
  let current=[]
  for(const [k,value] of Object.entries(plan)){
    const f=t.fields.find(x=>x.id===k)
    assert(f,t.id+' lacks '+k)
    if(f.kind==='ledger'){
      for(const row of value){
        if(f.pack){
          for(const n of current.filter(n=>!row.includes(n)).concat(row.filter(n=>!current.includes(n))))list.push(f.columns[0]+':'+n)
          current=row
        }else row.forEach((n,i)=>list.push(f.columns[i]+':'+n))
        list.push(k+':keep')
      }
    }else if(Array.isArray(value)){
      list.push(...value.map(i=>k+':'+i))
    }else list.push(k+':'+value)
  }
  return list
}
export function replyActions(r){
  const words=bank(r)
  return r.answer.map(word=>{
    const index=words.indexOf(word)
    assert(index>=0)
    words[index]=null
    return 'word:'+index
  })
}
export function solve(s,id,plan=plans[id]){
  assert(act(s,'go:'+id),id+' locked')
  const t=resolve(s)
  const path=[]
  for(const a of actions(t,plan)){
    const prior=session(s).cursor
    if(act(s,a)) path.push(a)
    else {
      const [key,val]=a.split(':')
      assert.equal(scene(s).board[key],Number(val),id+' rejected '+a+' at '+prior)
    }
  }
  assert(!t.issue(scene(s).board),id+' · '+t.issue(scene(s).board)+' · '+JSON.stringify(scene(s).board))
  assert(act(s,'check'))
  assert.equal(scene(s).stage,'reply')
  const words=replyActions(t.reply(scene(s).board))
  for(const a of words)assert(act(s,a),a)
  assert(act(s,'send'))
  assert(s.records[id])
  return [...path,'check',...words,'send']
}
