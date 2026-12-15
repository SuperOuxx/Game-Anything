import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { resolveLevel } from '../game/journey.mjs';
import { plans,route } from './fixtures.mjs';
import { alternativeRope,personalJourney } from './lab-browser.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const qa=resolve(root,'qa');await mkdir(qa,{recursive:true});
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.writeHead(302,{Location:'/game/index.html'});res.end();return;}
    const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/game/index.html':url.pathname));
    if(!path.startsWith(root))throw Error('outside root');
    const file=await readFile(path);
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'})[extname(path)]||'application/octet-stream');
    res.end(file);
  }catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
let executable=process.env.GA_BROWSER_EXECUTABLE;
if(!executable&&!existsSync(chromium.executablePath())&&process.platform==='win32'){
  executable=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
}
const browser=await chromium.launch({headless:true,...(executable?{executablePath:executable}:{}),...(process.env.GA_CHROMIUM_CHANNEL&&!executable?{channel:process.env.GA_CHROMIUM_CHANNEL}:{})});
const results=[];
let failures=0;
async function check(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS',name);}catch(e){failures++;results.push({name,status:'FAIL',error:e.stack});console.error('FAIL',name,e.message);}}
const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
let page=await ctx.newPage(),touch=false;
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>window.__GA__.state());
function click(id){
  const target=page.locator(id==='start'?'[data-ga-ui="start"]':`[data-ga-action="${id}"]`).last();
  return touch?target.tap():target.click();
}
async function setPlan(solution){
  for(const [key,want] of Object.entries(solution)){
    if(key==='tiles'){
      const before=await state();for(let i=0;i<want.length;i++)if(before.values.tiles[i]!==want[i])await click(`tile-${i}`);
    }else{
      let s=await state();const f=resolveLevel(s.level,s).fields.find(f=>f.key===key);
      let n=0;while(s.values[key]!==want){if(n++>50)throw Error('dial did not converge');await click(`${key}-${s.values[key]<want?'plus':'minus'}`);s=await state();assert.ok((want-s.values[key])/f.step%1===0);}
    }
  }
}
try{
  await check('首次进入、开始、失败后可继续思考',async()=>{
    await page.goto(base);await page.waitForFunction(()=>window.__GA_READY__===true);
    await page.screenshot({path:resolve(qa,'opening-desktop.png'),fullPage:true});
    await page.locator('[data-ui="map"]').last().click();
    assert.ok(await page.locator('[data-ga-action="visit-12"]').last().isDisabled(),'没有前置实验时比的任务锁定');
    assert.equal(await page.locator('.knowledge-strand').count(),3);
    await page.screenshot({path:resolve(qa,'knowledge-map-desktop.png'),fullPage:true});
    await click('visit-8');assert.equal((await state()).level,8,'面积有独立发现入口');
    await page.evaluate(()=>window.__GA__.reset(1));
    await click('start');await click('check');assert.equal((await state()).solved,false);
    assert.match(await page.locator('[role="status"]').innerText(),/载重|物资/);
    await click('a-plus');await page.keyboard.press('z');assert.equal((await state()).values.a,0);
  });
  await check('提示不改方案；三层后不泄露解法；暂停阻止操作',async()=>{
    const before=(await state()).values;
    for(let i=0;i<3;i++)await click('hint');assert.deepEqual((await state()).values,before);
    assert.equal(await page.locator('[data-ga-action="hint"]').count(),0);
    await page.keyboard.press('Escape');assert.equal((await state()).paused,true);
    await page.keyboard.press('Escape');assert.equal((await state()).paused,false);
  });
  await check('自有开始暂停返回流程符合GA状态标记',async()=>{
    assert.equal(await page.locator('html').getAttribute('data-ga-state'),'playing');
    await page.locator('[data-ga-ui="pause"]').click();
    assert.equal(await page.locator('html').getAttribute('data-ga-state'),'paused');
    await page.locator('[data-ga-ui="reset"]').click();
    assert.equal(await page.locator('html').getAttribute('data-ga-state'),'ready');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('html').getAttribute('data-ga-state'),'playing');
  });
  await check('真实点击18站28轮：变式阻止照搬、跨区迁移与刷新续玩',async()=>{
    for(const i of route){
      assert.equal((await state()).level,i);
      for(let stage=0;stage<plans[i].length;stage++){
        assert.equal((await state()).stage,stage);
        if(i===10&&stage===1){
          await click('a-plus');await page.reload();await page.locator('[data-ui="continue"]').click();
          assert.equal((await state()).stage,1);assert.equal((await state()).values.a,1);
          assert.equal((await state()).records[10].length,1);
          assert.match(await page.locator('[data-knowledge-links]').innerText(),/24 m³/);
        }
        if(i===11&&stage===1){
          await setPlan(plans[11][0]);await click('check');assert.equal((await state()).solved,false);
        }
        if(i===16&&stage===1){
          await setPlan({shop:1,quantity:5});await click('check');assert.equal((await state()).solved,false);
          assert.match(await page.locator('[role="status"]').innerText(),/另一站/);
        }
        if(i===17&&stage===1){
          await setPlan(plans[17][0]);await click('check');assert.equal((await state()).solved,false);
        }
        await setPlan(plans[i][stage]);await click('check');
        assert.equal((await state()).solved,true,`station ${i+1} round ${stage+1}`);
        assert.equal(await page.locator('.reflection').count(),1);
        if(stage===0&&plans[i].length===2)assert.equal((await state()).completed.includes(i),false);
        if(i===0)await page.screenshot({path:resolve(qa,'first-success-desktop.png'),fullPage:true});
        if(i===10&&stage===1)await page.screenshot({path:resolve(qa,'water-transfer-desktop.png'),fullPage:true});
        if(stage<plans[i].length-1)await click('next');
      }
      if(i!==route.at(-1))await click('next');
    }
    assert.equal((await state()).completed.length,18);assert.equal((await state()).records.flat().length,28);
    assert.equal((await state()).screen,'complete');
    await page.screenshot({path:resolve(qa,'completed-desktop.png'),fullPage:true});
    await page.locator('[data-ui="map"]').first().click();
    assert.match(await page.locator('[data-world-ledger]').innerText(),/水仓容量 24 m³/);
    assert.match(await page.locator('[data-world-ledger]').innerText(),/修复队 6 m³/);
    await page.screenshot({path:resolve(qa,'knowledge-map-completed.png'),fullPage:true});
    await page.locator('[data-ui="close"]').click();
  });
  await check('发现手册、自由笔记与刷新续玩',async()=>{
    await page.locator('[data-ui="journal"]').first().click();assert.equal(await page.locator('.journal-entry').count(),18);
    await page.locator('[data-ui="close"]').click();
    await page.locator('textarea').fill('先比较不变量，再改变一个条件。');
    await page.reload();await page.locator('[data-ui="continue"]').click();
    assert.equal((await state()).completed.length,18);assert.equal(await page.locator('textarea').inputValue(),'先比较不变量，再改变一个条件。');
  });
  await check('已有版本 2 的真实主线进度与笔记在升级后继续使用',async()=>{
    const original=await state();
    await page.evaluate(()=>{
      const save=JSON.parse(localStorage.getItem('math-islands-v1'));
      delete save.exploration;
      localStorage.setItem('math-islands-v1',JSON.stringify(save));
    });
    await page.reload();await page.locator('[data-ui="continue"]').click();
    assert.deepEqual((await state()).records,original.records);
    assert.equal((await state()).screen,'complete');
    assert.equal(await page.locator('#note').inputValue(),'先比较不变量，再改变一个条件。');
    assert.equal(await page.evaluate(()=>window.__GA__.explorationProgress().core),0);
  });
  await check('主线完成后进入个人图纸，切换样板、跨站巡护、读取两轮水仓和四卷绳并返回终点',async()=>{
    await personalJourney(page);
    assert.equal(await page.locator('#note').inputValue(),'先比较不变量，再改变一个条件。');
  });
  await check('一封来信的证据损坏，保留其他来信、个人草稿、主线结局与笔记，重新交付后能续玩',async()=>{
    const before=await state();
    await page.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem('math-islands-v1'));
      saved.exploration.work['rope-mine'].proof.events.pop();
      localStorage.setItem('math-islands-v1',JSON.stringify(saved));
    });
    await page.reload();await page.locator('[data-ui="continue"]').click();
    assert.match(await page.locator('.storage-banner').innerText(),/部分来信/);
    const recovered=await state();
    assert.equal(recovered.screen,'complete');
    assert.deepEqual(recovered.records,before.records);
    assert.deepEqual(recovered.exploration.work['patrol-mine'],before.exploration.work['patrol-mine']);
    assert.equal(recovered.exploration.work['rope-mine'].proof,null);
    assert.deepEqual(recovered.exploration.work['rope-mine'].events,before.exploration.work['rope-mine'].events);
    assert.equal(await page.locator('#note').inputValue(),'先比较不变量，再改变一个条件。');
    await page.locator('.topbar [data-ui="labs"]').click();
    await page.locator('.modal [data-ui="atlas-1"]').click();
    await click('explore-rope-mine');
    await click('check');
    await page.reload();await page.locator('[data-ui="continue"]').click();
    assert.equal(await page.locator('.storage-banner').count(),0);
    assert.equal(await page.evaluate(()=>window.__GA__.currentExperiment().solved),true);
    await click('lab-exit');
  });
  await check('快照恢复、确定性与API拒绝非法动作',async()=>{
    const actual=await page.evaluate(()=>{
      window.__GA__.reset(7);window.__GA__.step('start');window.__GA__.step('a-plus');
      const snap=window.__GA__.snapshot();window.__GA__.step('b-plus');window.__GA__.restore(snap);
      const before=window.__GA__.state();window.__GA__.step('tile-999');return {before,after:window.__GA__.state()};
    });assert.deepEqual(actual.before,actual.after);assert.equal(actual.after.values.a,1);
  });
  await check('另一种上游选择真正改变采购与材料条件（真实按钮）',async()=>{
    await page.evaluate(()=>window.__GA__.reset(2));await click('start');
    await setPlan({a:0,b:5});await click('check');await click('next');
    assert.match(await page.locator('.mission').innerText(),/8个空位/);
    await setPlan({plants:4,stones:5});await click('check');assert.equal((await state()).solved,false);
    await setPlan({plants:5,stones:3});await click('check');await click('next');
    await setPlan(plans[6][0]);await click('check');await click('next');
    assert.match(await page.locator('.mission').innerText(),/15段绳/);
    await setPlan({rolls:5,pieces:15});await click('check');assert.equal((await state()).solved,true);
    await alternativeRope(page);
  });
  await check('390px触屏：知识航图、地砖、无横向溢出与44px触控目标',async()=>{
    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page=await mobile.newPage();touch=true;page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
    await page.evaluate(()=>window.__GA__.reset(1));
    await page.locator('[data-ui="map"]').last().tap();
    assert.equal(await page.locator('.knowledge-strand').count(),3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:resolve(qa,'knowledge-map-phone.png'),fullPage:true});
    await click('visit-5');await click('tile-0');assert.equal((await state()).values.tiles[0],1);
    const fit=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,targets:[...document.querySelectorAll('button:not(:disabled)')].filter(x=>x.getClientRects().length).map(x=>({text:x.getAttribute('aria-label')||x.textContent,w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height}))}));
    assert.ok(fit.scroll<=fit.width,JSON.stringify(fit));
    assert.ok(fit.targets.every(x=>x.w>=43.9&&x.h>=43.9),JSON.stringify(fit.targets.filter(x=>x.w<43.9||x.h<43.9)));
    await page.screenshot({path:resolve(qa,'mirror-phone.png'),fullPage:true});
  });
  await check('手机触摸仿真：完整28轮、动态场景与每轮无横向溢出',async()=>{
    await page.evaluate(()=>window.__GA__.reset(1));await click('start');
    for(const i of route){
      for(let stage=0;stage<plans[i].length;stage++){
        await setPlan(plans[i][stage]);
        await page.locator('.world').screenshot({path:resolve(qa,`world-${String(i+1).padStart(2,'0')}-round-${stage+1}.png`)});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`phone ${i+1}/${stage+1} overflow`);
        if(i===12&&stage===1)await page.screenshot({path:resolve(qa,'ratio-phone.png'),fullPage:true});
        await click('check');assert.equal((await state()).solved,true,`phone ${i+1}/${stage+1}`);
        if(stage<plans[i].length-1)await click('next');
      }
      if(i!==route.at(-1))await click('next');
    }
    assert.equal((await state()).completed.length,18);assert.equal((await state()).records.flat().length,28);
  });
  await check('390px触屏从主线结局切换个人图纸并返回，主线部署不变',async()=>{
    await personalJourney(page,true);
  });
  await check('旧版存档保留足迹和笔记，不伪造新版知识与变式证据',async()=>{
    await page.evaluate(()=>{
      localStorage.setItem('math-islands-v1',JSON.stringify({version:1,seed:7,screen:'playing',level:12,completed:[0,3,6,12],attempts:Array(18).fill(1)}));
      localStorage.setItem('math-islands-notes-v1',JSON.stringify({0:'旧版自己的思考仍然保留'}));
    });
    await page.reload();assert.equal((await state()).version,2);assert.deepEqual((await state()).completed,[]);
    assert.match(await page.locator('.legacy-notice').innerText(),/4 站历史/);
    await click('start');await setPlan(plans[0][0]);await click('check');
    assert.equal(await page.locator('textarea').inputValue(),'旧版自己的思考仍然保留');
  });
  await check('损坏存档安全回到开场，用户笔记不执行HTML',async()=>{
    await page.evaluate(()=>{localStorage.setItem('math-islands-v1','{broken');localStorage.setItem('math-islands-notes-v1',JSON.stringify({0:'</textarea><img src=x onerror="window.noteInjected=true">'}));});await page.reload();
    assert.equal((await state()).screen,'title');await click('start');
    await setPlan(plans[0][0]);await click('check');
    assert.match(await page.locator('textarea').inputValue(),/<img/);
    assert.equal(await page.evaluate(()=>!!window.noteInjected),false);
    assert.equal(await page.locator('img[src="x"]').count(),0);
    assert.equal(errors.length,0,errors.join('\n'));
  });
  await check('单文件断网运行：开始、真实操作、通关、重试',async()=>{
    const html=await readFile(resolve(root,'dist/math-islands.html'),'utf8');
    assert.ok(!/<script[^>]+src=|<link[^>]+href="https?:/i.test(html));
    const offline=await browser.newContext({offline:true,viewport:{width:1280,height:900}});
    const p=await offline.newPage();await p.goto(new URL('../dist/math-islands.html',import.meta.url).href);
    await p.waitForFunction(()=>window.__GA_READY__===true);await p.locator('[data-ga-ui="start"]').click();
    for(const key of ['a','b'])for(let n=0;n<3;n++)await p.locator(`[data-ga-action="${key}-plus"]`).click();
    await p.locator('[data-ga-action="check"]').click();assert.equal(await p.evaluate(()=>window.__GA__.state().solved),true);
    await p.locator('[data-ga-action="retry"]').click();assert.equal(await p.evaluate(()=>window.__GA__.state().values.a),0);
    await p.screenshot({path:resolve(qa,'offline-desktop.png'),fullPage:true});await offline.close();
  });
}finally{
  await writeFile(resolve(qa,'browser-results.json'),JSON.stringify({testedAt:new Date().toISOString(),browser:await browser.version(),results,pageErrors:errors},null,2));
  await browser.close();server.close();
}
if(failures)process.exitCode=1;
