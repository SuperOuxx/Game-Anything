import {chromium} from 'playwright';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const root=new URL('.',process.argv[2]||'http://127.0.0.1:27095/game/index.html').href;
assert.equal(new URL(root).hostname,'127.0.0.1','请使用本机预览服务地址');
const hash=createHash('sha256');
const files=['index.html','style.css','app.mjs','engine.mjs','journey.mjs','scenes.mjs','levels.mjs',
  ...(await readdir('game/labs')).map(name=>'labs/'+name)];
for(const file of files){
  const res=await fetch(root+file);
  assert.equal(res.status,200);
  const source=await readFile('game/'+file,'utf8');
  assert.equal(await res.text(),source,'预览与本地文件不一致 '+file);
  hash.update(file).update(source);
}
const browser=await chromium.launch({headless:true,executablePath:[process.env.GA_BROWSER_EXECUTABLE,chromium.executablePath(),'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&existsSync(p))});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(4500);
async function opening(id){
  const experiment=await page.evaluate(()=>window.__GA__.currentExperiment());
  assert.equal(experiment.key,id);
  assert.equal(experiment.step,0);
  await page.locator('.lab-page').screenshot({path:'qa/labs/'+id+'-start.png',animations:'disabled'});
}
try{
  await page.goto(root+'index.html');
  await page.waitForFunction(()=>window.__GA_READY__===true);
  await page.screenshot({path:'qa/live-v3-preview.png',fullPage:true});
  await page.locator('.lab-launch [data-ui=atlas-3]').click();
  assert.equal(await page.locator('.expert-card').count(),8);
  await page.locator('.expert-card [data-ga-action=explore-narrows]').click();
  await opening('narrows');
  await page.locator('.practice-link').click();
  await opening('tour');
  await page.locator('.lab-instructions .challenge-link').click();
  assert.equal((await page.evaluate(()=>window.__GA__.currentExperiment())).key,'narrows');
  await page.locator('.lab-canvas [data-ga-action=lab-permit-6]').click();
  await page.locator('.lab-canvas button[data-ga-action=lab-cross-1]').click();
  await page.reload();
  await page.locator('[data-ui=continue]').click();
  let p=await page.evaluate(()=>window.__GA__.currentExperiment());
  assert.equal(p.key,'narrows');
  assert.deepEqual(p.values.routes[6],[1]);
  await page.locator('[data-ga-action=lab-exit]').click();
  await page.locator('.welcome [data-ui=map]').click();
  assert.equal(await page.locator('.knowledge-strand').count(),3);
  await page.locator('.map-level[data-ga-action=visit-0]').click();
  await page.locator('[data-ga-action=a-plus]').click();
  await page.locator('.mission-column .challenge-link').click();
  await opening('dispatch');
  await page.locator('[data-ga-action=lab-exit]').click();
  const s=await page.evaluate(()=>window.__GA__.state());
  assert.equal(s.values.a,1);
  assert.deepEqual(errors,[]);
  const report={url:root+'index.html',status:'PASS',gameVersion:JSON.parse(await readFile('ga.json')).version,saveVersion:s.version,
    testedAt:new Date().toISOString(),servedSourceMatchesWorkspace:true,checkedFiles:files.length,
    sourceSha256:hash.digest('hex'),files,
    checks:['首页直接进入八项进阶挑战','进阶闸桥与十桥正式图双向切换','闸桥许可试走一座桥，刷新后继续','三条主线航图','调整装船方案，进入联运挑战，返回后保持原方案'],
    pageErrors:errors};
  await writeFile('qa/live-preview.json',JSON.stringify(report,null,2)+'\n');
  console.log(report.status,report.gameVersion,report.checkedFiles,report.url);
}finally{await browser.close()}
