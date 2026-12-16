import {readFile,writeFile} from 'node:fs/promises';
import {levels,regions} from '../game/levels.mjs';
import {pathToFileURL} from 'node:url';
import {nodes,route,strands,resolveLevel,roundCount} from '../game/journey.mjs';
import {challengeIds,coreIds,detours,extraIds,itinerary,mainChallenge,returnIds,stationIds,stations,tasks,thinkingRoutes} from '../game/labs/catalog.mjs';

// Runtime is authoritative. Numeric examples illustrate the default deployed route, not all worlds.
export async function syncDesign(){
  const url=new URL('../design/knowledge.json',import.meta.url);
  const old=JSON.parse(await readFile(url,'utf8'));
  const key=i=>`K${i+1}`;
  const rules=levels.map(base=>{
    const i=base.id,l=resolveLevel(i),previous=old.rules.find(r=>r.id===key(i));
    const resourceDependsOn=i===10?['K10']:[];
    return {...previous,id:key(i),statement:l.explanation,mechanic:l.mission,
      dependsOn:nodes[i].requires.map(key).filter(k=>!resourceDependsOn.includes(k)),
      resourceDependsOn,gateRequires:nodes[i].requires.map(key),
      relatedTo:i===5?['K9']:i===8?['K6']:[],
      connection:l.bridge,
      transferTo:levels.filter(next=>nodes[next.id].requires.includes(i)).map(next=>key(next.id)),
      experiments:Array.from({length:roundCount(i)},(_,stage)=>{
        const task=resolveLevel(i,{level:i,stage});
        return {stage,name:task.stageName,exampleGoal:task.mission,exampleInputs:task.inputs};
      }),
      verification:'tests/engine.test.mjs 全数值轮次独立交叉检查；tests/journey.test.mjs 依赖、真实输入、变式与存档；tests/browser.mjs真实点击28轮',
      transfer:[l.reflection],asOf:'2026-12-15'};
  });
  const knowledge={version:2,goal:'用上一次建立的关系与真实资源完成下一次任务，并在条件改变后检验旧结论。',
    player:'小学四至六年级核心知识精选；可从开放的发现入口探索，后续依赖实际实验验证。',
    exampleNote:'数值示例来自默认部署路线；实际任务由上游首次成功记录动态生成。依赖仅描述本游戏路径，不等同于完整课程标准或学习掌握结论。',
    strands,rules};
  const beats=route.flatMap(i=>Array.from({length:roundCount(i)},(_,stage)=>{
    const l=resolveLevel(i,{level:i,stage});
    return {id:`island-${i+1}-round-${stage+1}`,station:i,stage,
      kind:stage?'practise':nodes[i].requires.length?'transfer':'teach',
      intendedDifficulty:stage?2:1,rules:[key(i),...rules[i].dependsOn],newConcepts:stage?[]:[l.topic],
      goal:l.mission,connection:l.bridge,inputs:l.inputs,minutes:3};
  }));
  await writeFile(url,JSON.stringify(knowledge,null,2)+'\n');
  await writeFile(new URL('../design/levels.json',import.meta.url),JSON.stringify({version:2,exampleNote:knowledge.exampleNote,beats},null,2)+'\n');
  const exploration={
    version:1,saveVersion:2,
    sources:'《王朝霞数学思维训练超详解》二至五年级。页码为设计参考的正文印刷页，关卡情境、组合和参数为原创。',
    evidence:'每个场景按事件顺序重放并核验首次交付。样板、个人副本分别留稿，重复验证同一活动只计一次。进阶可直接进入，朋友挑战单独留档。',
    totals:{stations:levels.length+stations.length,main:beats.length,explorations:stationIds.length,
      visits:returnIds.length,core:beats.length+coreIds.length,optional:extraIds.length,advanced:challengeIds.length},
    stations,coreIds,returnIds,itinerary,detours,extraIds,challengeIds,thinkingRoutes,
    fromMain:levels.map(l=>({station:l.id,title:l.title,challenge:mainChallenge(l.id)})),
    tasks:Object.values(tasks).map(t=>({
      id:t.id,name:t.title,kind:t.kind,station:t.station,location:t.place,prerequisite:t.before,
      mainDrawing:t.main,originalDrawingRequired:['patrol','triple'].includes(t.id),
      handoff:t.id==='guest',source:t.source,goal:t.mission,method:t.method,
      evidence:'tests/lab-plans.mjs · tests/labs.test.mjs · tests/lab-browser.mjs'
    }))
  };
  await writeFile(new URL('../design/exploration.json',import.meta.url),JSON.stringify(exploration,null,2)+'\n');
  const localized={title:'数境修复师',subtitle:'把发现，变成风景',regions:regions.map(r=>r.name),exampleNote:knowledge.exampleNote,
    levels:levels.map(base=>{
      const l=resolveLevel(base.id);
      return {title:l.title,mission:l.mission,hints:l.hints,explanation:l.explanation,reflection:l.reflection,
        stages:Array.from({length:roundCount(base.id)},(_,stage)=>{
          const task=resolveLevel(base.id,{level:base.id,stage});
          return {name:task.stageName,mission:task.mission,hints:task.hints};
        })};
    })};
  localized.exploration=Object.fromEntries(Object.values(tasks).map(t=>[t.id,{
    title:t.title,mission:t.mission,source:t.source,hints:t.hints,method:t.method,lesson:t.lesson,another:t.another
  }]));
  await writeFile(new URL('../game/i18n/zh-CN.json',import.meta.url),JSON.stringify(localized,null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await syncDesign();
