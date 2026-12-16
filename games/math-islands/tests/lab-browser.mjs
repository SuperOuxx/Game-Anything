import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {actions, patrolPlan, snips} from './lab-plans.mjs';
import {tasks} from '../game/labs/catalog.mjs';
import {taskId} from '../game/labs/expedition.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const offline=new URL('../dist/math-islands.html',import.meta.url).href;
const output=resolve(root,'qa/labs');
const pictures = ['tour','repair','fence','current','shifts','shoal','bank','cut','patrol','maker','relay','narrows','cutstock','customs','dispatch','turntide','reserve','soundings','garage','chase','energy','ledger'];
const inspect = page => page.evaluate(()=>window.__GA__.currentExperiment());
const raw = page => page.evaluate(()=>window.__GA__.state());
const progress = page => page.evaluate(()=>window.__GA__.explorationProgress());

function controller(page, touch=false) {
  const user = target => touch ? target.tap() : target.click();
  const button = id => page.locator(`.lab-page [data-ga-action="${id}"]:not(path)`).first();
  const click = id => user(button(id));
  const ui = id => user(page.locator(`[data-ui="${id}"]:not([inert] *)`).first());
  const atlas = () => ui('labs');
  async function visit(key) {
    await atlas();
    const tab = {'探索':0,'回访':1,'委托':2,'进阶':3}[tasks[taskId(key)].kind];
    await ui('atlas-'+tab);
    const target=page.locator(`.lab-atlas [data-ga-action="explore-${key}"]`).last();
    assert.ok(await target.isEnabled(),`${key} 无法从来信地图进入`);
    await user(target);
    assert.equal((await inspect(page)).key,key);
  }
  async function slider(name,n,scope='.lab-canvas') {
    const seek=page.locator(`${scope} [data-lab-slider="${name}"]`);
    assert.equal(await seek.count(),1,`找不到滑动条 ${name}-${n}`);
    const min=Number(await seek.getAttribute('min')), max=Number(await seek.getAttribute('max'));
    const rect=await seek.boundingBox();
    const thumb=name.startsWith('job') ? await seek.evaluate(el=>el.parentElement.querySelector('.shift-bar').getBoundingClientRect().width):16;
    const position={x:thumb/2+(rect.width-thumb)*(n-min)/(max-min),y:rect.height/2};
    if (touch) await seek.tap({position});
    else await seek.click({position});
    for(let attempt=0;attempt<4;attempt++){
      const current=Number(await seek.inputValue());
      if(current===n)return;
      await seek.press(current<n?'ArrowRight':'ArrowLeft');
    }
    assert.equal(Number(await seek.inputValue()),n,`${name} 没有滑到 ${n}`);
  }
  async function move(op) {
    const target=button('lab-'+op);
    if(await target.count()) await user(target);
    else {
      const [,name,value] = op.match(/^(\w+)-(\d+)$/) || [];
      assert.ok(name,`没有可执行的按钮 ${op}`);
      await slider(name,Number(value));
    }
  }
  async function perform(ops) { for(const op of ops)await move(op); }
  async function deliver(id) {
    await click('check');
    const screen=await inspect(page);
    assert.ok(screen.solved,`${id} 未通过 ${screen.feedback} ${JSON.stringify(screen.values)}`);
    assert.equal(await page.locator('.lab-reflection').count(),1);
  }
  return {user,click,ui,atlas,visit,slider,move,perform,deliver};
}

// Invoked by the main-line browser suite after its 28 rounds have been played.
// It does not seed a deployment, and the verification never mutates game state.
export async function personalJourney(page,touch=false){
  const {click,ui,visit,perform,deliver}=controller(page,touch);
  const before=await raw(page);
  assert.equal(before.screen,'complete');
  assert.equal(before.records.flat().length,28);
  async function complete(key,ops=actions[taskId(key)]){
    await visit(key);
    await perform(ops);
    await deliver(key);
  }
  await visit('cut-mine');
  assert.match(await page.locator('.source-panel').innerText(),/错开 1 米/);
  await perform(['slice']);
  await click('explore-cut');
  assert.match(await page.locator('.source-panel').innerText(),/错开 2 米/);
  await perform(['line-2','slice','turn']);
  await click('explore-cut-mine');
  assert.deepEqual((await inspect(page)).values,{side:0,line:1,cut:true,turn:0,x:0,y:0});
  await perform(['x-6']);
  await deliver('cut-mine');
  await visit('fence-mine');
  assert.deepEqual((await inspect(page)).values.tiles,before.records[14][1].values.tiles);
  await perform(['measure','keep','plot-0','plot-19','guess-2','measure']);
  const b=(await inspect(page)).values.tiles;
  await deliver('fence-mine');
  await complete('patrol-mine',patrolPlan(b));
  await ui('record-patrol-mine');
  await page.locator('[data-record-step]').press('Home');
  assert.equal(await page.locator('[data-record-step]').inputValue(),'0');
  await ui('record-next');
  assert.equal(await page.locator('[data-record-step]').inputValue(),'1');
  await ui('close');
  for(const id of ['dive','shoal','basins-mine','bank','loop'])await complete(id);
  await complete('rope-mine',snips(4));
  await page.reload();await ui('continue');
  assert.equal((await inspect(page)).key,'rope-mine');
  assert.equal((await inspect(page)).solved,true);
  assert.deepEqual(await progress(page),{stations:3,rounds:6,visits:2,core:8,extra:1,challenges:0,complete:false});
  await click('lab-exit');
  const after=await raw(page);
  assert.equal(after.screen,'complete');
  assert.deepEqual(after.records,before.records);
  assert.deepEqual(after.values,before.values);
  assert.equal(after.exploration.work.cut.events.length,3);
  assert.equal(after.exploration.work.cut.proof,null);
  await visit('reserve-mine');
  assert.deepEqual((await inspect(page)).values.tiles,before.records[14][1].values.tiles);
  await click('explore-reserve');
  assert.notDeepEqual((await inspect(page)).values.tiles,before.records[14][1].values.tiles);
  await click('lab-exit');
  assert.equal((await raw(page)).screen,'complete');
}

export async function alternativeRope(page){
  const {visit,perform,deliver}=controller(page);
  for(const id of ['bank','loop','rope-mine']){
    await visit(id);
    if(id==='rope-mine')assert.match(await page.locator('.source-panel').innerText(),/逐卷裁 5 卷/);
    await perform(actions[id]||snips(5));
    await deliver(id);
  }
  assert.equal((await inspect(page)).values.cuts.length,6);
}

async function dragBy(page,touch,element,points,observe){
  await element.scrollIntoViewIfNeeded();
  const [start,end]=points(await element.boundingBox());
  const session=touch?await page.context().newCDPSession(page):null;
  const touchEvent=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  try{
    if(touch)await touchEvent('touchStart',start);
    else{await page.mouse.move(start.x,start.y);await page.mouse.down();}
    for(let step=1;step<=8;step++){
      const at={x:start.x+(end.x-start.x)*step/8,y:start.y+(end.y-start.y)*step/8};
      if(touch)await touchEvent('touchMove',at);else await page.mouse.move(at.x,at.y);
    }
    if(observe)await observe();
  }finally{
    if(touch){await touchEvent('touchEnd');await session.detach();}
    else await page.mouse.up();
  }
}

async function gestureCheck(page,touch,id,driver){
  const {click,ui,move,perform,slider,user}=driver;
  const root=page.locator('.lab-canvas');
  const range=key=>root.locator(`[data-lab-slider="${key}"]`);
  const press=op=>root.locator(`button[data-ga-action="lab-${op}"]`).press('Enter');
  if(id==='tour'){
    await move('switch');
    await perform(['dock-0','cross-0','cross-1','cross-2','cross-3','cross-4']);
    await click('check');
    assert.equal((await inspect(page)).solved,false);
    assert.match((await inspect(page)).feedback,/五桥|练习/);
    await move('switch');
    assert.equal((await inspect(page)).values.base.length,10);
    await move('switch');
    assert.equal((await inspect(page)).values.route.length,5);
    await click('retry');
    await press('dock-0');
    await press('cross-0');
    assert.deepEqual((await inspect(page)).values.route,[0]);
    assert.equal(await page.locator(':focus').getAttribute('data-ga-action'),'lab-cross-0');
    await page.keyboard.press('z');
    assert.deepEqual((await inspect(page)).values.route,[]);
    await click('lab-redo');
    await move('cross-1');
    await user(page.locator('.steps-panel summary'));
    await slider('go',1,'.steps-panel');
    assert.deepEqual((await inspect(page)).values.route,[]);
    await slider('go',3,'.steps-panel');
    assert.deepEqual((await inspect(page)).values.route,[0,1]);
    await click('retry');
    return '键盘逐桥、撤销重做和任意步骤回看';
  }
  if(id==='meet'){
    await ui('sail');
    await page.waitForFunction(()=>window.__GA__.currentExperiment().values.tick>0);
    await ui('sail');
    const tick=(await inspect(page)).values.tick;
    await page.waitForTimeout(730);
    assert.equal((await inspect(page)).values.tick,tick);
    await ui('sail');
    await page.keyboard.press('Escape');
    const paused=(await inspect(page)).values.tick;
    await page.waitForTimeout(730);
    assert.equal((await inspect(page)).values.tick,paused);
    await page.keyboard.press('Escape');
    await ui('sail');
    await ui('labs');
    await page.waitForTimeout(730);
    assert.equal((await inspect(page)).values.tick,paused);
    await ui('close');
    await click('retry');
    const input=range('tick');
    await dragBy(page,touch,input,r=>[
      {x:r.x+8,y:r.y+r.height/2},{x:r.x+r.width/2,y:r.y+r.height/2}
    ],async()=>{
      await page.locator('.lab-facts').filter({hasText:/3 拍.*9 \/ 13 格/}).waitFor();
      assert.equal((await inspect(page)).step,0);
    });
    assert.equal((await inspect(page)).values.tick,6);
    assert.equal((await inspect(page)).step,1);
    await move('freeze');
    await range('flag').press('End');
    assert.equal((await inspect(page)).values.flag,24);
    await range('flag').press('Home');
    assert.equal((await inspect(page)).values.flag,-1);
    assert.ok(await root.getByText('给当前时刻和旗位盖章').isDisabled());
    await click('retry');
    return '试航播放、暂停、离开停止、时间针实时跟随、插旗边界';
  }
  if(id==='cut'){
    await perform(['line-2','slice']);
    const piece=root.locator('[data-movable]');
    await dragBy(page,touch,piece,r=>[
      {x:r.x+r.width*2/3,y:r.y+r.height*2/3},{x:r.x+r.width*11/3,y:r.y+r.height*2/3}
    ],async()=>{
      await root.locator('[data-movable][transform="translate(264,0)"]').waitFor();
    });
    assert.equal((await inspect(page)).values.x,6);
    assert.equal((await inspect(page)).step,3);
    await click('undo');
    assert.equal((await inspect(page)).values.x,0);
    await click('lab-redo');
    assert.equal((await inspect(page)).values.x,6);
    await click('retry');
    return '直接拖动拼片、吸附格点与单步撤销';
  }
  if(id==='narrows'){
    await perform(actions.narrows.slice(0,13));
    await click('check');
    assert.match((await inspect(page)).feedback,/遗漏/);
    await page.reload();
    await ui('continue');
    assert.equal((await inspect(page)).values.routes[1].length,11);
    await move('permit-6');
    assert.equal((await inspect(page)).values.routes[6].length,0);
    await click('retry');
    return '闸桥部分交付被拒、刷新后按许可分别续走';
  }
  if(id==='shifts'){
    const line=root.locator('.schedule-line').nth(2);
    await dragBy(page,touch,line,r=>[
      {x:r.x+r.width*.075,y:r.y+r.height/2},{x:r.x+r.width*.375,y:r.y+r.height/2}
    ],async()=>{
      await root.getByText('第 6 至 9 分钟').waitFor();
      assert.equal((await inspect(page)).step,0);
    });
    assert.deepEqual((await inspect(page)).values.starts[0],[0,0,6]);
    await click('undo');
    assert.deepEqual((await inspect(page)).values.starts[0],[0,0,0]);
    await click('retry');
    return '拖动工序条、预览和撤销';
  }
  return null;
}

async function layout(page,where,touch) {
  const issues=await page.evaluate(isPhone=>{
    const visible = [...document.querySelectorAll('.lab-page:not([inert]) button:not(:disabled),.lab-atlas button:not(:disabled),.topbar:not([inert]) button')].filter(x=>x.getClientRects().length);
    const errors=[];
    if(document.documentElement.scrollWidth>innerWidth)errors.push('页面横向溢出');
    for(const node of document.querySelectorAll('.lab-world,.lab-canvas,.lab-compare[open],.modal,.lab-atlas,.lab-paper,.lab-grid,.lab-figure')){
      if(node.scrollWidth-node.clientWidth>2)errors.push(`${node.className} 溢出 ${node.scrollWidth-node.clientWidth}`);
    }
    for(const x of visible){
      const rect=x.getBoundingClientRect();
      if (isPhone && (rect.width<43.9 || rect.height<43.9))errors.push(`${x.textContent.trim()} ${rect.width} × ${rect.height}`);
      if(rect.left< -1 || rect.right>innerWidth+1)errors.push(`越界 ${x.textContent.trim()}`);
    }
    return errors;
  },touch);
  assert.deepEqual(issues,[],`${where} ${issues.join('；')}`);
}

async function contactSheet(images,name) {
  if(!images.length)return;
  const columns=4, width=304,height=265;
  const layers=images.map((input,i)=>({input,left:i%columns*width,top:Math.floor(i/columns)*height}));
  await sharp({create:{width:width*columns,height:height*Math.ceil(images.length/columns),channels:3,background:'#f5f2e8'}})
    .composite(layers).png().toFile(resolve(output,name+'.png'));
}
async function journey(browser,device) {
  const touch=device!=='desktop', width=touch?Number(device):1440;
  const ctx=await browser.newContext({offline:true,viewport:{width,height:touch?844:1000},isMobile:touch,hasTouch:touch});
  const page=await ctx.newPage();
  page.setDefaultTimeout(3500);
  const errors=[], images=[];
  const report={device,gestures:[],passed:[],browserErrors:errors,external:[]};
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url());});
  const driver=controller(page,touch);
  const {click,ui,visit,perform,deliver,atlas}=driver;
  let current='开场';
  try{
    await page.goto(offline);
    await page.waitForFunction(()=>window.__GA_READY__===true);
    await ui('atlas-3');
    assert.equal(await page.locator('.expert-card').count(),8);
    await layout(page,'进阶入口',touch);
    await page.screenshot({path:resolve(output,`advanced-${device}.png`)});
    await driver.user(page.locator('.expert-card [data-ga-action="explore-narrows"]'));
    assert.equal((await inspect(page)).key,'narrows');
    await click('lab-exit');
    await atlas();
    await layout(page,'探索航图',touch);
    assert.equal(await page.locator('.station-card').count(),8);
    assert.ok(await page.locator('[data-ga-action="explore-repair"]').isDisabled());
    await page.screenshot({path:resolve(output,`atlas-${device}.png`)});
    await ui('close');
    for(const [id,ops] of Object.entries(actions)){
      current=id;
      if(id==='guest') await click('lab-pass'); else await visit(id);
      assert.equal((await inspect(page)).key,id);
      await layout(page,id+' 初始',touch);
      const gesture=await gestureCheck(page,touch,id,driver);
      if(gesture)report.gestures.push(gesture);
      if(id==='tour'){
        const before=await inspect(page);
        for(let i=0;i<3;i++)await click('hint');
        assert.deepEqual((await inspect(page)).values,before.values);
        await click('lab-hints');
        assert.equal(await page.locator('.hint-item').count(),0);
        await click('lab-hints');
        assert.equal(await page.locator('.hint-item').count(),3);
        await perform(['dock-1','cross-0','cross-0']);
        await click('check');
        assert.equal((await inspect(page)).solved,false);
        await click('lab-pin');await click('undo');
        await click('lab-redo');await click('retry');
        await click('lab-recall');assert.deepEqual((await inspect(page)).values.route,[0]);
        await page.keyboard.press('Escape');
        assert.equal((await raw(page)).paused,true);
        await page.keyboard.press('Escape');
        await click('retry');
      }
      if(id==='repair'){
        await perform(ops.slice(0,4));
        const draft=await inspect(page);
        await visit('garage');await visit('repair');
        assert.deepEqual((await inspect(page)).values,draft.values);
        await page.reload();await ui('continue');
        assert.deepEqual((await inspect(page)).values,draft.values);
        await perform(ops.slice(4));
      }else await perform(ops);
      await layout(page,id+' 交付前',touch);
      if (pictures.includes(id) && ['desktop','390'].includes(device)) {
        await page.screenshot({path:resolve(output,`${id}-${device}.png`),fullPage:true});
      }
      if (device==='desktop') {
        const image=await page.locator('.lab-world').screenshot();
        images.push(await sharp(image).resize(298,258,{fit:'contain',background:'#f5f2e8'}).png().toBuffer());
      }
      await deliver(id);
      await layout(page,id+' 交付后',touch);
      if(id==='coves'){
        await page.locator('#note').fill('我的桥网 <b>两区</b>');
        await page.reload();await ui('continue');
        assert.equal(await page.locator('#note').inputValue(),'我的桥网 <b>两区</b>');
        await ui('record-coves');
        await ui('record-back');
        assert.equal(await page.locator('[data-record-step]').inputValue(),String(ops.length-1));
        await ui('close');
      }
      if(id==='maker'){
        assert.equal(await page.locator('[data-ga-action="lab-pass"]').count(),1);
      }
      report.passed.push(id);
      console.log('PASS',device,id);
    }
    await page.reload();await ui('continue');
    assert.deepEqual(await progress(page),{stations:8,rounds:16,visits:8,core:24,extra:12,challenges:8,complete:true});
    await ui('journal');
    assert.equal(await page.locator('.route-records').count(),8);
    assert.equal(await page.locator('.lab-record').count(),45);
    assert.equal(await page.locator('.lab-record .personal-note b').count(),0);
    await ui('close');await click('lab-exit');
    assert.equal((await raw(page)).screen,'title');
    assert.deepEqual(errors,[]);
    assert.deepEqual(report.external,[]);
    await contactSheet(images,'all-scenarios');
    report.progress=await progress(page);
    report.status='PASS';
  }catch(error){
    report.status='FAIL';report.error=error.stack;report.failedAt=current;
    console.error('FAIL',device,current,error.message,errors);
    await page.screenshot({path:resolve(output,`failed-${device}.png`),fullPage:true}).catch(()=>{});
  }finally{
    await ctx.close();
  }
  return report;
}

async function run(){
  const candidates=[process.env.GA_BROWSER_EXECUTABLE,chromium.executablePath(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
  const executablePath=candidates.find(p=>p&&existsSync(p));
  const browser=await chromium.launch({headless:true,executablePath});
  await mkdir(output,{recursive:true});
  try{
    const sha256=createHash('sha256').update(await readFile(new URL(offline))).digest('hex');
    const receipt=JSON.parse(await readFile(resolve(root,'dist/build.json'),'utf8'));
    assert.equal(sha256,receipt.sha256);
    const devices=process.argv.length>2?process.argv.slice(2):['desktop','768','390','320'];
    const reports=await Promise.all(devices.map(name=>journey(browser,name)));
    await writeFile(resolve(output,'results.json'),JSON.stringify({testedAt:new Date().toISOString(),sha256,browser:browser.version(),reports},null,2));
    if(reports.some(report=>report.status==='FAIL'))process.exitCode=1;
  }finally{await browser.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
