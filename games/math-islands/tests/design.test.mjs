import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nodes,roundCount,resolveLevel} from '../game/journey.mjs';
import {challengeIds,mainChallenge,stations,tasks,thinkingRoutes} from '../game/labs/catalog.mjs';

test('设计配置与实际解锁及实验任务一致，不保留旧的每区教练测标签',async()=>{
  const load=async name=>JSON.parse(await readFile(new URL(`../design/${name}.json`,import.meta.url),'utf8'));
  const knowledge=await load('knowledge'),design=await load('levels');
  const localized=JSON.parse(await readFile(new URL('../game/i18n/zh-CN.json',import.meta.url),'utf8'));
  assert.equal(knowledge.version,2);
  assert.equal(design.beats.length,28);
  for(let i=0;i<18;i++){
    const rule=knowledge.rules.find(r=>r.id===`K${i+1}`);
    assert.deepEqual(rule.gateRequires,nodes[i].requires.map(p=>`K${p+1}`));
    assert.ok(rule.dependsOn.every(p=>rule.gateRequires.includes(p)));
    assert.equal(rule.experiments.length,roundCount(i));
    assert.equal(localized.levels[i].stages?.length,roundCount(i),'本地化快照也须随运行时更新');
    for(let stage=0;stage<roundCount(i);stage++){
      const beat=design.beats.find(b=>b.station===i&&b.stage===stage);
      const actual=resolveLevel(i,{level:i,stage});
      assert.equal(beat.goal,actual.mission);
      assert.equal(beat.connection,actual.bridge);
      assert.deepEqual(beat.inputs,actual.inputs);
    }
  }
  assert.deepEqual(knowledge.rules[10].resourceDependsOn,['K10']);
  assert.deepEqual(knowledge.rules[10].dependsOn,['K12']);
});

test('探索导出由实际站点、前置、挑战入口、参考页和中文复盘驱动',async()=>{
  const load=async file=>JSON.parse(await readFile(new URL('../'+file,import.meta.url),'utf8'));
  const design=await load('design/exploration.json');
  const {exploration}=await load('game/i18n/zh-CN.json');
  assert.deepEqual(design.totals,{stations:26,main:28,explorations:16,visits:8,core:52,optional:12,advanced:8});
  assert.deepEqual(design.stations,stations);
  assert.deepEqual(design.challengeIds,challengeIds);
  assert.deepEqual(design.thinkingRoutes,thinkingRoutes);
  assert.equal(design.tasks.length,45);
  for(const {station,challenge} of design.fromMain)assert.equal(challenge,mainChallenge(station));
  const registered=new Set();
  for(const entry of design.tasks){
    const t=tasks[entry.id];
    assert.equal(entry.source,t.source);
    assert.equal(entry.prerequisite,t.before);
    assert.equal(entry.mainDrawing,t.main);
    if(t.before)assert.ok(registered.has(t.before),'存档需要按依赖顺序复核 '+entry.id);
    registered.add(entry.id);
    assert.deepEqual(exploration[entry.id].hints,t.hints);
    assert.equal(exploration[entry.id].lesson,t.lesson);
    assert.equal(exploration[entry.id].another,t.another);
  }
});
