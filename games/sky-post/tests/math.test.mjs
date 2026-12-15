import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newState,act} from '../game/engine.mjs'
import {catalog,resolve} from '../game/catalog.mjs'
import {range} from '../game/tools.mjs'
import {boundary,routesFor} from '../game/letters/common.mjs'
import {depth,findCrossing,edges} from '../game/letters/lake.mjs'
import {counterplay,loadPlans,winWith} from '../game/letters/festival.mjs'
import {trucks,radioCodes,reliable,licensedPaths,steamer,riverPlans,fleets,soundings,samples,zoneMasks} from '../game/letters/express.mjs'
import {plans,solve,alternate} from './plans.mjs'
import {extraPlans} from './extra-plans.mjs'

const game=newState()
for(const item of catalog)solve(game,item.id,plans[item.id]||extraPlans[item.id])
const task=id=>resolve(game,id)
const passes=(id,values)=>!task(id).issue({...game.records[id].board,...values})
const items=arr=>arr.map(String).sort()
const total=arr=>arr.reduce((x,y)=>x+y,0)
function verifyRows(id,rows,key='rows'){
  assert(rows.length)
  const submit=values=>passes(id,{[key]:values})
  assert(submit(rows),id)
  assert(submit([...rows].reverse()),id+' order independent')
  assert(!submit([...rows,rows[0]]),id+' must not duplicate a solution')
  for(let i=0;i<rows.length;i++)assert(!submit(rows.filter((_,j)=>i!==j)),id+' requires every row')
}
test('a different path through a closed stop, a diagonal and a repeated address cannot pass',()=>{
  const t=task('lane'),rule=t.fields[0]
  assert(!rule.allow({path:[]},5))
  assert(!rule.allow({path:[4,5,9]},8))
  assert(!passes('lane',{path:[9,5,6,7,3,2]}))
  assert(!passes('lane',{path:[5,7,2]}))
  assert(!passes('lane',{path:[9,5,9,10,11,7,3,2]}))
  const paths=[]
  const walk=(i,path)=>{
    if(i===2||path.length===8){
      if(i===2&&path.includes(5)&&path.indexOf(7)>path.indexOf(5))paths.push(path)
      return
    }
    const next=[i-4,i+4]
    if(i%4!==0)next.push(i-1)
    if(i%4!==3)next.push(i+1)
    for(const x of next)if(x>=0&&x<12&&x!==6&&x!==8&&!path.includes(x))walk(x,[...path,x])
  }
  walk(8,[])
  assert.equal(paths.length,1)
  assert.deepEqual(paths,routesFor({start:8,end:2,via:[5,7],closed:[6],limit:8}))
  assert(passes('lane',{path:paths[0]}))
})
test('the calendar respects start phases and the lights need a repeat proof without a coincidence',()=>{
  const skate=range(28).filter(i=>i%3===1),music=range(28).filter(i=>i%4===2)
  const dates=skate.filter(d=>music.includes(d))
  assert.deepEqual(dates.map(n=>n+1),[11,23])
  assert(passes('calendar',{a:skate,b:music,c:dates}))
  assert(!passes('calendar',{c:[11,23]}))
  const flashes=i=>[i%4===0,i%6===1].join('-')
  const lit=range(120,1)
  const period=lit.find(n=>lit.every(i=>flashes(i+n)===flashes(i)))
  const shift=range(6,1).find(k=>lit.filter(i=>i%4===0&&(i-k)%6===0)[0]===8)
  assert.equal(period,12)
  assert(!lit.some(i=>i%4===0&&i%6===1))
  assert(passes('night',{period,shift:shift-1,can:1}))
  assert(!passes('night',{period:24}))
})
test('strict triangles, weights and all possible original envelopes',()=>{
  const triangles=[],masses=[],bills=[]
  for(let a=0;a<=12;a++)for(let b=0;b<=12;b++){
    const c=18-a-b
    if(a>=2&&a<b&&b<c&&c<=9&&18>2*c)triangles.push([a,b,c])
    if(2*a+b===17&&3*b+a===26)masses.push([a,b])
    if(a>0&&b>0&&a+b<=12&&a*2+b===16)bills.push([a,b])
  }
  assert.deepEqual(masses,[[5,7]])
  assert.equal(triangles.length,3)
  verifyRows('kite',triangles)
  verifyRows('origin',bills)
  assert(!passes('kite',{rows:[[3,6,9],...triangles]}))
  assert.equal(new Set(bills.map(total)).size,bills.length)
})
test('both first shipments feed the cheapest fleets, including every tie',()=>{
  const baskets=[]
  for(let a=1;a<=9;a++)for(let b=1;b<a&&a+b<=9;b++)if(2*a+4*b===22)baskets.push([a,b])
  assert.deepEqual(baskets,[[5,3],[7,2]])
  for(const [a,b] of baskets){
    const m=a+b+1
    const options=range(m+1).map(n=>[n,m-n]).filter(([x,y])=>x*100+y*60<=800)
    const [x,y]=options.at(-1)
    const variant=a===5?{}:alternate
    const s=newState()
    for(const id of ['picnic','shop','field','store','round','tower','parade'])solve(s,id,variant[id]||plans[id])
    assert.deepEqual(s.records.shop.board,{a:x,b:y})
    const capacities=[]
    for(let l=0;l<=2;l++)for(let m=0;m<=5;m++)for(let k=1;k+m+l<=5;k++){
      if(2*k+3*m+5*l===a+b+6)capacities.push([k,m,l])
    }
    assert.deepEqual(items(capacities),items(loadPlans(a+b+6)))
    const fee=([p,q,r])=>3*p+5*q+8*r,min=Math.min(...capacities.map(fee))
    const winners=capacities.filter(r=>fee(r)===min)
    assert.equal(winners.length,2)
    assert.deepEqual(items(winners),items(s.records.parade.board.rows))
    assert(resolve(s,'parade').issue({rows:[winners[0]]}))
  }
})
test('roll packing is a discrete problem, length alone cannot prove sufficiency',()=>{
  const fit=(cuts,size)=>{
    function distribute(rest,remaining){
      if(!rest.length)return true
      return remaining.some((v,i)=>v>=rest[0]&&distribute(rest.slice(1),remaining.map((x,k)=>i===k?x-rest[0]:x)))
    }
    return range(cuts.length,1).find(n=>distribute(cuts,Array(n).fill(size)))
  }
  assert.equal(fit([7,5,5,5,5,3,3,3],12),4)
  assert.equal(fit([60,60,60,60,60,60,40,40,40],160),3)
  assert.equal(fit([60,60,60,60,60,40,40,40,40,40],160),4)
  assert(!passes('fabric',{enough:0}))
  assert(!passes('ribbon',{snips:9}))
  assert(!passes('fabric',{full:[0]}))
  const full=[]
  for(let a=0;a<2;a++)for(let b=0;b<3;b++)for(let c=0;c<5;c++)if(7*a+5*b+3*c===12)full.push([a,b,c])
  assert.deepEqual(full,[[0,0,4],[1,1,0]])
})
test('schedules distinguish ties in the critical chain from extra idle time',()=>{
  for(const [id,finish] of [['chores',8],['rest',11]]){
    const t=task(id)
    const [a,b,c,d]=t.jobs.map(([,n])=>n)
    const solutions=[]
    for(let startA=0;startA+a<=t.limit;startA++)for(let startB=0;startB+b<=t.limit;startB++){
      for(let startC=(id==='rest'?startA+a:startB+b);startC+c<=t.limit;startC++){
        const startD=Math.max(startC+c,startA+a,startB+b)
        if(startD+d<=t.limit)solutions.push({a:startA,b:startB,c:startC,d:startD})
      }
    }
    assert.equal(Math.min(...solutions.map(v=>v.d+d)),finish)
    for(const v of solutions)assert.equal(passes(id,v),v.d+d===finish)
  }
  assert(passes('rest',{chain:[0,2,3]}))
  assert(passes('rest',{chain:[1,3]}))
  assert(!passes('rest',{chain:[2,3]}))
})
test('area and continuity, including trapezoid cuts, are determined by independent horizontal slices',()=>{
  const field=task('field')
  const accepted=[]
  for(let h=1;h<=6;h++)for(let cut=0;cut<6;cut++)
    for(let dx=0;dx<=9;dx++)for(let dy=-2;dy<=2;dy++){
      const params={h,cut,dx,dy}
      // Intersect the two actual pieces with horizontal scan lines through and between rows.
      const rows=[]
      for(let i=-8;i<(h+2)*4;i++){
        const y=(i+.5)/4,parts=[]
        if(y>0&&y<h)parts.push([Math.max(cut+1,2*y/h),6+2*y/h])
        const z=y-dy
        if(z>0&&z<h&&2*z/h<cut+1)parts.push([2*z/h+dx,cut+1+dx])
        if(parts.length)rows.push(parts.sort(([a],[b])=>a-b))
      }
      const left=rows[0][0][0],right=rows[0].at(-1)[1]
      const solid=rows.every(r=>r[0][0]===left&&r.at(-1)[1]===right&&
        (r.length===1||r[0][1]===r[1][0]))
      const shouldPass=solid&&(right-left)*rows.length/4===24
      assert.equal(!field.issue(params),shouldPass,JSON.stringify(params))
      if(shouldPass)accepted.push(cut+1)
    }
  assert.deepEqual(accepted,[2,3,4,5,6])
})
test('every valid tank and both fraction reference quantities can be reproduced',()=>{
  const models=(foot,height)=>range(6,1).flatMap(l=>range(l,1).flatMap(w=>range(height,1)
    .filter(h=>l*w<=foot&&l*w*h===24).map(h=>[l,w,h])))
  const A=models(8,3),B=models(6,4)
  assert.deepEqual(A,[[4,2,3]])
  assert.deepEqual(B,[[3,2,4],[6,1,4]])
  for(const [bl,bw,bh] of B)assert(passes('store',{bl,bw,bh}))
  for(const b of range(25))for(const d of range(25)){
    assert.equal(passes('share',{a:8,b,c:8,d,more:1}),b===24/4&&d===(24-8)/4)
  }
  assert(!passes('share',{d:6}))
  assert(!passes('blend',{a:5,b:5}))
  assert(passes('tower',{blue:3,red:6}))
  assert(!passes('tower',{blue:3,red:3}))
})
// Independent identity: each neighbour pair removes two purchased edges.
function edgesNeeded(cells,columns,wall){
  let edges=cells.length*4
  const set=new Set(cells)
  for(const cell of cells){
    if(cell%columns!==0&&set.has(cell-1))edges-=2
    if(set.has(cell-columns))edges-=2
    if(wall&&cell<columns)edges--
  }
  return edges
}
function* subsets(n,k,from=0,chosen=[]){
  if(!k){yield chosen;return}
  for(let i=from;i<=n-k;i++)yield*subsets(n,k-1,i+1,[...chosen,i])
}
test('all 125,970 twelve-plot plans agree on internal holes, outer edge and the free wall',()=>{
  const counts=new Map()
  let seen=0
  for(const cells of subsets(20,12)){
    const fence=edgesNeeded(cells,5,false)
    assert.equal(boundary(cells),fence)
    assert.equal(boundary(cells,5,true),edgesNeeded(cells,5,true))
    counts.set(fence,(counts.get(fence)||0)+1)
    seen++
  }
  assert.equal(seen,125970)
  assert.equal(Math.min(...counts.keys()),14)
  assert.equal(Math.max(...counts.keys()),40)
  assert.equal(counts.get(14),7)
  assert.equal(counts.get(40),2)
  const hole=[0,1,2,5,7,10,11,12]
  assert.equal(boundary(hole),16)
  const meadow=[1,2,3,6,7,8,11,12,13,16,17,18]
  const stage=resolve(game,'fence')
  assert(!passes('fence',{land:stage.original,predict:boundary(stage.original)}))
  assert(passes('fence',{land:meadow,predict:14}))
  const moved={land:[...meadow.slice(0,11),0]}
  const ideal=resolve(game,'fence').build({meadow:{land:meadow}})
  assert(!ideal.issue({...moved,predict:edgesNeeded(moved.land,5,false)}))
})
test('all six-plot plans are compared by position for both pricing rules',()=>{
  const choices=Array.from(subsets(12,6))
  assert.equal(choices.length,924)
  for(const wall of [true,false]){
    const cost=row=>edgesNeeded(row,4,wall)
    const best=Math.min(...choices.map(cost))
    const winners=choices.filter(row=>cost(row)===best).map(row=>total(row.map(i=>2**i)))
    assert.equal(winners.length,wall?2:7)
    assert.deepEqual(items(winners),items(zoneMasks(wall)))
    verifyRows('prints',winners.map(n=>[n]),wall?'north':'full')
  }
})
test('tree positions, planting intervals and direction of a call are separate objects',()=>{
  const p=game.records.pathway.board
  assert.deepEqual(p.pine.slice(1),p.lake)
  assert.deepEqual(p.pine.slice(0,-1),p.ring)
  assert(!passes('pathway',{ring:p.lake}))
  const posters=p.pine.length-1+p.lake.length-1+p.ring.length
  assert.equal(posters,17)
  assert.equal(Math.ceil(posters*2/6),6)
  assert(!passes('panels',{c:5}))
  const post=game.records.friends.board
  assert.equal(post.mail.length,post.calls.length*2-1)
  assert(post.mail.includes(13)&&!post.mail.includes(7))
})
test('integer water conservation locates partial, touching and submerged states and a safe retest',()=>{
  const levels=(a,h,start)=>{
    // The rising water occupies the entire tank minus the submerged part.
    for(let n=0;n<=600;n++){
      const level=n/60
      if(12*n-a*Math.min(h*60,n)===12*start*60)return level
    }
    throw new Error('invalid sample')
  }
  for(const [a,h] of samples)for(const m of range(9,1)){
    const expected=levels(a,h,m/2)
    assert(Math.abs(expected-depth(12,a,h,m/2))<1e-9)
  }
  assert.deepEqual([1,2,4].map(n=>levels(4,3,n)),[1.5,3,5])
  const possible=samples.filter(([a,h])=>levels(a,h,1)===1.5)
  assert.equal(possible.length,5)
  const tests=range(9,1).map(n=>n/2).filter(d=>{
    const measures=possible.map(([a,h])=>levels(a,h,d))
    const feasible=Math.max(...measures)<=5&&new Set(measures.map(x=>x.toFixed(2))).size===possible.length
    assert.equal(soundings(d),feasible)
    return feasible
  })
  assert.deepEqual(tests,[3])
  assert(!passes('sealed',{tries:[5,6]}))
})
test('lift and battery constraints hold at every intermediate step',()=>{
  for(let n=1;n<=8;n++){
    const valid=[]
    for(let m=0;m<2**n;m++){
      const path=range(n).map(i=>(m>>i)&1)
      let height=-5
      let safe=true
      for(const move of path){height+=move?-3:4;safe&&=Math.abs(height)<=8}
      if(height===6&&safe)valid.push(path)
      assert.equal(passes('lift',{path}),height===6&&safe&&n===8)
    }
    assert.equal(valid.length>0,n===8)
  }
  const {bad,safe,step}=game.records.battery.board
  assert.deepEqual(items(bad),items(safe))
  const trace=v=>v.reduce((a,k)=>[...a,a.at(-1)+[4,-3,-2][k]],[4])
  assert.equal(trace(bad).at(-1),2)
  assert.equal(trace(safe).at(-1),2)
  assert.equal(trace(bad).findIndex(n=>n<0||n>7),step)
  assert(!passes('battery',{safe:bad}))
})
test('ten bridges distinguish parallel edges, restricted crossings and legal starting docks',()=>{
  const ends=new Set(),tickets=new Map()
  function visit(at,start,used,route){
    if(route.length===10){
      if(route.indexOf(1)>route.indexOf(5))return
      ends.add(start)
      if(start===1)tickets.set(route.indexOf(6)+1,route)
      return
    }
    edges.forEach(([a,b],i)=>{
      if(used&(1<<i))return
      if(a===at||b===at)visit(a===at?b:a,start,used|(1<<i),[...route,i])
    })
  }
  for(const n of range(7))visit(n,n,0,[])
  assert.deepEqual([...ends],[1,3])
  const offered=[1,3,5,8,10].filter(k=>tickets.has(k))
  assert.deepEqual(offered,[3,5,8])
  assert.deepEqual(items([...tickets.keys()]),items([...licensedPaths().keys()]))
  const routes=Object.fromEntries(offered.map(k=>['g'+k,tickets.get(k)]))
  assert(passes('permit',routes))
  assert(!passes('permit',{...routes,g3:[]}))
  assert(!passes('permit',{...routes,g3:[0,0,6,1,2,3,4,5,7,8]}))
  assert(!passes('bridges',{road:[0,1,2,3,4,5,6,7,8,9]}))
  assert(!passes('bridges',{road:Array(10).fill(1)}))
  const s=newState()
  act(s,'go:bridges')
  assert(act(s,'start:0'))
  assert(act(s,'road:6'))
  assert(!act(s,'road:6'))
  assert(!act(s,'start:3'))
  assert(act(s,'road:9'))
  assert(!act(s,'road:3'))
})
test('all 220 observation sets are checked by actually removing each reading',()=>{
  const solutions=[]
  for(const beats of subsets(12,3)){
    const good=beats.every(missing=>{
      const seen=radioCodes.map(code=>beats.filter(b=>b!==missing).map(i=>code[i%code.length]).join(''))
      return new Set(seen).size===radioCodes.length
    })
    assert.equal(reliable(beats),good)
    if(good)solutions.push(beats.map(i=>i+1))
  }
  assert.deepEqual(solutions,[[3,4,7],[3,8,10]])
  verifyRows('radio',solutions.map(row=>[total(row.map(i=>2**(i-1)))]),'saved')
})
test('same direction, a late start, a common drift and no interception',()=>{
  assert.deepEqual(findCrossing(task('meet').pos,9),{time:6.5,place:13})
  assert.deepEqual(findCrossing(task('chase').pos,10),{time:7,place:20})
  assert.deepEqual(findCrossing(task('drift').pos,8),{time:4.5,place:22.5})
  assert.deepEqual(findCrossing(t=>[4*t,36-4*t],8),{time:4.5,place:18})
  assert.equal(findCrossing(t=>[t,t+1]),null)
  assert.deepEqual(findCrossing(t=>[t,t]),{time:0,place:0})
  assert(!passes('meet',{t:12}))
  assert(!passes('meet',{red:6.5}))
  assert(!passes('drift',{mark:18}))
})
test('stepwise tide simulation finds every integral catch and all equally short trips',()=>{
  const trips=[]
  for(let a=0;a<=6;a++)for(let b=0;b<=6;b++){
    let blue=0,red=36
    for(let minute=0;minute<=12;minute++){
      assert.deepEqual(steamer(minute,{a,b}),[blue,red])
      if(blue===red&&blue>=11&&blue<=32)trips.push([a,b,minute,blue])
      const current=minute<4?1:-1
      if(minute>=a)blue=Math.min(36,blue+4+current)
      if(minute>=b)red=Math.max(0,red-3+current)
    }
  }
  const duration=([a,b,t])=>t-a+t-b
  const best=Math.min(...trips.map(duration))
  assert.equal(trips.length,6)
  assert.deepEqual(trips,riverPlans)
  assert.equal(best,9)
  verifyRows('tide',trips)
  verifyRows('tide',trips.filter(row=>duration(row)===best),'best')
})
test('eleven vehicles have seven feasible fleets and two equal minima',()=>{
  const fleet=[]
  for(let a=1;a<=8;a++)for(let b=1;b<=8;b++)for(let c=1;c<=8;c++)for(let d=1;d<=8;d++){
    if(a+b+c+d!==11||2*a+4*(b+c)+6*d!==38||2*a+3*b+5*c+7*d<38)continue
    fleet.push([a,b,c,d])
  }
  assert.equal(trucks.length,4)
  assert.deepEqual(fleet,fleets())
  const fee=([a,b,c,d])=>5*a+8*b+9*c+13*d
  assert.equal(fleet.length,7)
  assert.equal(Math.min(...fleet.map(fee)),84)
  assert.equal(fleet.filter(row=>fee(row)===84).length,2)
  verifyRows('convoy',fleet)
  verifyRows('convoy',fleet.filter(row=>fee(row)===84),'best')
})
test('a corrected diary must leave three actual trials, including the stopped trials',()=>{
  assert(!passes('journal',{checks:[[1]]}))
  for(const basket of [plans.picnic,alternate.picnic]){
    const t=task('journal').build({picnic:basket})
    const red=basket.a+7,gold=basket.b+5
    for(const [i,attempt] of t.options.entries()){
      const r=red+(i===0?4:-4),g=gold+(i===0?-4:4)
      assert.deepEqual(attempt.rows[1],[r,g])
      if(i!==1&&g%2!==0)assert.equal(attempt.stop,2)
      else if(i===0&&g/2<3)assert.equal(attempt.stop,3)
      else if(i===1)assert.deepEqual(attempt.rows[3],[r/2+3,g-3])
      else assert.deepEqual(attempt.rows[3],[r-3,g/2+3])
    }
  }
})
test('halving 34 cards then giving one more leaves 16. Odd totals are impossible',()=>{
  const orders=[],questions=[]
  for(let s=1;s<=9;s++)for(let m=1;m<=9;m++)for(let l=1;l<=9;l++){
    const total=2*s+3*m+4*l
    if(s+m+l!==11||total%2||total-total/2-1!==16)continue
    orders.push([s,m,l])
    questions.push([l,total,l>s,m,m%2===1,s+l])
  }
  assert.equal(orders.length,4)
  assert.deepEqual(orders,[[1,8,2],[2,6,3],[3,4,4],[4,2,5]])
  assert(!passes('archive',{rows:[[1,7,3],[2,5,4],[3,3,5],[4,1,6]]}))
  const ask=range(6).filter(i=>new Set(questions.map(row=>row[i])).size===orders.length)
  assert.deepEqual(ask,[0,3,5])
  verifyRows('archive',orders)
  assert(passes('archive',{ask}))
})
test('all 81 playbooks are checked against every opponent choice, never a random sample',()=>{
  const wins=[]
  function safe(left,cards){
    if(!left)return true
    for(let n=1;n<=3&&n<=left;n++){
      const after=left-n-cards[n-1]
      if(after<0||!safe(after,cards))return false
    }
    return true
  }
  for(const open of range(3))for(const a of range(3))for(const b of range(3))for(const c of range(3)){
    const v={open,a,b,c},won=safe(9-open,[a+1,b+1,c+1])
    assert.equal(passes('last',v),won)
    assert.equal(counterplay(v)===null,won)
    if(won)wins.push(v)
  }
  assert.deepEqual(wins,[{open:1,a:2,b:1,c:0}])
  assert.deepEqual(winWith(10),[2])
  assert.deepEqual(winWith(12),[])
})
test('prices are per order, and the three envelopes are independent',()=>{
  for(let n=3;n<=5;n++){
    const a=25*.8*n+12,b=n*23,key=n-3
    const winners=a===b?[0,1]:[Number(a>b)]
    assert(passes('offers',{['abc'[key]]:winners,['xyz'[key]]:Math.min(a,b)}))
  }
  assert(!passes('offers',{b:[0]}))
  assert(!passes('offers',{b:[1]}))
})
test('bus and boat cutoffs are inclusive, including the five-minute walking time',()=>{
  const pairs=[]
  const bus=[[0,30,3],[10,40,2],[15,35,5]]
  const ferry=[[35,60,6],[45,55,9],[50,75,1],[60,80,2]]
  bus.forEach(([start,arrive],i)=>ferry.forEach(([next,end],j)=>{
    if(start>=10&&arrive+5<=next&&end<=75)pairs.push([i,j])
  }))
  verifyRows('trip',pairs)
  assert.equal(Math.min(...pairs.map(([i,j])=>bus[i][2]+ferry[j][2])),3)
})
test('nine independently classified animals yield eight full frames including square and line cases',()=>{
  const categories='BMI MBI IMB'.replaceAll(' ','')
  const frames=[]
  let rectangles=0
  for(let left=0;left<3;left++)for(let right=left;right<3;right++){
    for(let top=0;top<3;top++)for(let bottom=top;bottom<3;bottom++){
      rectangles++
      let content=''
      for(let y=top;y<=bottom;y++)content+=categories.slice(y*3+left,y*3+right+1)
      if(content.includes('B')&&content.includes('M')&&!content.includes('I'))frames.push([3*top+left,3*bottom+right])
    }
  }
  assert.equal(rectangles,36)
  assert.equal(frames.length,8)
  verifyRows('museum',frames)
})
