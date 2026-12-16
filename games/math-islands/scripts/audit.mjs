import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {mainSize,mainRounds} from '../game/engine.mjs';
import {challengeIds,coreIds,extraIds,returnIds,stationIds,stations,tasks} from '../game/labs/catalog.mjs';

// Assemble only matching evidence. Running the audit never awards a pass to a
// missing report, an older game version or a different single-file build.
const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root));
const json=async path=>JSON.parse(await read(path));
const paths={
  rules:'qa/rule-results.tap',main:'qa/browser-results.json',labs:'qa/labs/results.json',
  ga:'qa/subsets/launch-render-input-controls/verification.json',
  preview:'qa/live-preview.json',build:'dist/build.json'
};
const {version}=await json('ga.json');
const receipt=await json(paths.build);
const artifact=await read(receipt.artifact);
const digest=createHash('sha256').update(artifact).digest('hex');
assert.equal(receipt.sha256,digest);
assert.equal(artifact.byteLength,receipt.bytes);
assert.doesNotMatch(artifact.toString(),/<script[^>]+src=|<link[^>]+rel="stylesheet"/i);
const design=await json('design/exploration.json');
const totals={stations:mainSize+stations.length,main:mainRounds,explorations:stationIds.length,
  visits:returnIds.length,core:mainRounds+coreIds.length,optional:extraIds.length,advanced:challengeIds.length};
assert.deepEqual(design.totals,totals);
const ids=Object.keys(tasks).sort();
assert.deepEqual(design.tasks.map(t=>t.id).sort(),ids);
assert.deepEqual([...coreIds,...extraIds,...challengeIds,'guest'].sort(),ids);
assert.equal(design.fromMain.length,mainSize);
assert.ok(design.fromMain.every(s=>challengeIds.includes(s.challenge)));

const tap=(await read(paths.rules)).toString();
const count=key=>Number(tap.match(new RegExp('^# '+key+' (\\d+)','m'))?.[1]);
const tests=count('tests');
assert.ok(tests>0);
assert.equal(count('pass'),tests);
for(const name of ['fail','skipped','cancelled','todo'])assert.equal(count(name),0);
const names=tap.split(/\r?\n/).filter(line=>line.startsWith('ok '));
assert.equal(names.length,tests);
const cases=pattern=>{
  const matches=tap.match(pattern);
  assert.ok(matches,`缺少测试依据 ${pattern}`);
  return Number(matches[1]);
};
const coverage={
  numericCases:cases(/交叉验证：(\d+)个数值方案/),
  landLayouts:cases(/绿地的 (\d+) 种摆法/),
  originalBridgeMaps:cases(/出题器的全部 (\d+) 张原图/),
  bridgeOptionSets:cases(/补桥的 (\d+) 种桥头顺序/)*cases(/× (\d+) 张换班单/),
  generatorSchedules:cases(/发电站的 (\d+) 种顺序/),
  radioPlans:cases(/(\d+) 种观测三元组/)
};
assert.ok(names.some(n=>n.includes('按封恢复旧来信')));
assert.ok(names.some(n=>n.includes('闸桥在指定步数开放')));

const main=await json(paths.main);
assert.ok(main.results.length>=16 && main.results.every(item=>item.status==='PASS'));
assert.deepEqual(main.pageErrors,[]);
const labs=await json(paths.labs);
assert.equal(labs.sha256,digest);
assert.deepEqual(labs.reports.map(r=>r.device).sort(),['320','390','768','desktop']);
const devices=labs.reports.map(r=>{
  assert.equal(r.status,'PASS');
  assert.deepEqual([...r.passed].sort(),ids);
  assert.deepEqual(r.external,[]);
  assert.deepEqual(r.browserErrors,[]);
  assert.equal(r.gestures.length,5);
  assert.deepEqual(r.progress,{stations:stations.length,rounds:stationIds.length,visits:returnIds.length,
    core:coreIds.length,extra:extraIds.length,challenges:challengeIds.length,complete:true});
  return {device:r.device,scenarios:r.passed.length,gestures:r.gestures.length,
    externalRequests:r.external.length,errors:r.browserErrors.length};
});
const ga=await json(paths.ga);
assert.equal(ga.gameVersion,version);
assert.equal(ga.scope,'subset');
assert.equal(ga.status,'PASS');
const suites=['launch','render','input','controls'];
for(const suite of suites)assert.equal(ga.suites[suite].status,'PASS');
const preview=await json(paths.preview);
assert.equal(preview.status,'PASS');
assert.equal(preview.gameVersion,version);
assert.equal(preview.servedSourceMatchesWorkspace,true);
assert.equal(preview.checkedFiles,preview.files.length);
assert.deepEqual(preview.pageErrors,[]);
const sourceHash=createHash('sha256');
for(const file of preview.files) sourceHash.update(file).update(await read('game/'+file));
assert.equal(sourceHash.digest('hex'),preview.sourceSha256);
const screenshots=['live-v3-preview','knowledge-map-desktop','completed-desktop',
  'labs/atlas-desktop','labs/advanced-desktop','labs/tour-start','labs/narrows-start','labs/dispatch-start',
  'labs/tour-390','labs/repair-390',
  'labs/narrows-390','labs/ledger-390','labs/energy-390','labs/garage-390','labs/chase-390',
  'labs/reserve-desktop','labs/soundings-390','labs/all-scenarios'].map(name=>`qa/${name}.png`);
for(const path of screenshots)assert.ok((await stat(new URL(path,root))).size>0,path);

const result={
  gameVersion:version,status:'PASS',verifiedAt:new Date().toISOString(),
  scope:'本机规则、真实界面流程、断网单文件与 Game-Anything 四项基础检查',
  content:{...totals,mainStations:mainSize,explorationStations:stations.length,
    handoff:design.tasks.filter(t=>t.handoff).length,scenarios:ids.length},
  difficulty:'五桥练习独立留稿。十桥正式图要求找全起点。换班另查全部补法。八项进阶直接开放，单独记进度。',
  ruleTests:{status:'PASS',count:tests,...coverage,report:paths.rules},
  browserChecks:main.results.length,browserStatus:'PASS',browserReport:paths.main,
  browserVersion:main.browser,offlineBrowser:{devices,report:paths.labs,
    scenarioRuns:devices.reduce((n,d)=>n+d.scenarios,0),testedAt:labs.testedAt},
  gaSubsetStatus:ga.status,gaSubsetReport:paths.ga,gaSuites:suites,
  packageLayout:ga.suites.launch.details.packageLayout?.status,
  offline:receipt,livePreview:preview.url,livePreviewReport:paths.preview,checkedPreviewFiles:preview.checkedFiles,
  currentScreenshots:screenshots,
  limits:['题材取自选读章节，未逐页审校四册。','浏览器触摸仿真未覆盖真实手机和平板。',
    '尚无真实学生的难度与学习效果数据。','Game-Anything 仅运行基础子集。开发目录含设计稿、测试、证据与离线包，发行包布局另行审核。',
    '本机预览与本地单文件交付，不含公网部署。']
};
await writeFile(new URL('qa/completion-audit.json',root),JSON.stringify(result,null,2)+'\n');
console.log('PASS',version,tests,'项规则',main.results.length,'组浏览器流程',result.offlineBrowser.scenarioRuns,'次离线场景',digest);
