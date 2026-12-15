// Handwritten player interactions shared by the pure engine and browser tests.
// No final state or recorded evidence is injected into the game.
const keys = (name, values) => values.map(i => `${name}-${i}`);
const series = (n, start=0) => Array.from({length:n},(_,i) => start+i);
const trees = n => keys('tree',series(n));
const docks = (...ids) => keys('dock',ids);
const roads = (...ids) => keys('cross',ids);
const visits = (...ids) => keys('visit',ids);
const report = (tick,flag) => [`tick-${tick}`,`flag-${flag}`,'report'];
const repair = [...docks(1,2,3), ...roads(2,0,4,1,3)];
export const snips = rolls => series(rolls+1).flatMap(i => [`bundle-${i}`,'snip-2','snip-4']);
export const patrolPlan = tiles => {
  const places = tiles.flatMap((n,i) => n ? [i] : []);
  return [...visits(...places.slice(0,8)),'team-1',...visits(...places.slice(5))];
};

export const actions = {
  pattern:['cut-3','cut-6','cut-9','run'],
  beacon:['allow-0','allow-1','probe-5','pick-1'],
  gates:['a-3','a-7','a-11','b-0','b-6','span-12','first-2','time-8'],
  tour:['dock-0',...roads(0,1,3,4,6,7,8,5,2,9),'origin-0','origin-1'],
  repair:[...repair,'option-2','option-4','option-5'],
  coves:[...docks(0,1,2),'divide',...docks(2,3,2),...roads(2,0,1,6,3,4,5)],
  bank:[...trees(7),'line-1',...trees(6),'line-2',...keys('tree',[1,2,3,4,5])],
  loop:[...keys('post',series(6)),'tool-1','post-0','tool-2','post-6',
    'line-1','tool-0',...keys('post',series(6)),'tool-1','post-2','tool-2','post-2'],
  rope:snips(2),
  rewind:['card-3','card-1','forward'],
  manifest:['count-12','bill-0','count-14','bill-1','clue-1','confirm'],
  ledger:['flip-1','forward','result-1','flip-2','forward','result-2','flip-0','forward','result-3'],
  garage:['small','order','mark-0','mark-1','mark-2','swap'],
  returns:[...keys('wheel',series(23)),'loose','mode-1','large','spare-32','spare-33'],
  energy:[...keys('event',series(7)),'copy',...keys('pair',[1,7,2,8,3,9]),'cut-3'],
  meet:report(8,12),
  chase:['freeze','tick-2','freeze','change-2',...report(8,14)],
  current:[...report(8,14),'mode-2',...report(8,18),'mode-3','delay-1',...report(8,14)],
  cut:['line-2','slice','x-6'],
  fence:['measure','keep','plot-0','plot-4','measure'],
  cube:['slice','separate','face-1','face-6','close'],
  dive:['sink','line-10','wet-6','log'],
  shoal:['sink','line-3','wet-3','log','depth-4','sink','line-6','wet-6','log'],
  basins:['depth-3','sink','mode-1','sink','rise-1','water-0'],
  six:['measure','keep','plot-1','plot-5','measure'],
  patrol:[...visits(1,2,4,5,6,7,8,11),'team-1',...visits(7,8,11,12,13,18,19)],
  triple:['mark-8','mark-11'],
  wall:['measure','keep','plot-0','plot-10','measure'],
  quote:['ask-0','ask-1','sign-1','ask-2','ask-3','sign-2','sign-3','ask-4','ask-5','sign-4'],
  mail:[
    ...keys('site',[0,1,0,2,0,3,1,2,1,3,2,3]),
    'mode-1',...keys('site',[0,1,0,2,0,3,1,0,1,2,1,3,2,0,2,1,2,3,3,0,3,1,3,2]),
    'mode-2',...keys('site',[0,4,1,5,3,7,4,8,0,5,3,8,0,7,1,8,0,8])
  ],
  shells:['take-2','take-2','take-1','mode-1','lead-2','one-2','two-1','mode-2','lead-0','one-2','two-1'],
  shifts:['job2-9','trial','job2-6','chain-0','chain-2','mode-1','job2-8','chain-1','chain-2'],
  canopy:['small','car-0','car-1','car-2','save-0','car-0','save-1','receipt','car-1'],
  signals:['mark-0','mark-2','mark-4','mark-6','group-1','mark-1','mark-3','mark-5','mark-7',
    'value-5','target-1','value-6'],
  circuit:['dock-2',...roads(1,0,4,5,3,2)],
  maker:['link-0','link-1','link-3','link-6','seal',...repair],
  guest:repair
};

const repeatOp=(op,count)=>Array(count).fill(op);
const fileCars=(...counts)=>counts.flatMap((n,i)=>repeatOp('more-'+i,n)).concat('file');
const oneBatch=(i,ids)=>['slot-'+i,...keys('add',ids)];
const tryRoll=ids=>['clear',...keys('add',ids),'file'];
const trip=(a,b,t,x)=>[`a-${a}`,`b-${b}`,`tick-${t*2}`,`flag-${x}`,'file'];
export const hardActions={
  relay:['beat-5','beat-6','beat-10','scan','ship0-2','ship1-5'],
  narrows:[
    'permit-1',...roads(1,9,2,8,4,5,6,7,10,0,3),'sign',
    'permit-6',...roads(1,9,2,8,4,5,6,7,10,3,0),'sign'
  ],
  cutstock:[
    ...oneBatch(0,[0,2]),...oneBatch(1,[2,0]),...oneBatch(2,[1,1]),...oneBatch(3,[0,0]),
    ...oneBatch(5,[0,0,0,0]),'file',...tryRoll([0,0,1]),...tryRoll([1,1]),...tryRoll([0,2])
  ],
  customs:[
    'a-12','b-8','file','b-9','file','b-10','file',
    'a-15','b-7','file','b-8','file','b-9','file','log-1','choose-3'
  ],
  dispatch:[
    ...fileCars(2,4,3,1),'less-2','more-1','file',
    'less-1','less-1','less-1','more-0','more-2','more-3','file','less-2','more-1','file',
    'less-1','less-1','more-0','more-3','file','sign-0','sign-2'
  ],
  turntide:[...trip(0,0,4,14),...trip(0,3,5,16),...trip(1,1,5,12),...trip(2,2,6,10),...trip(2,4,7,12),'sign-1'],
  reserve:['plot-18','plot-3','plot-19','plot-10','file','east','file','south','file','west','file',
    'turn','file','east','file','east','file','sign-0','sign-1'],
  soundings:['model-11','model-12','model-13','model-14','model-15','trial-3','sign','trial-4','sign','measure','pick-14']
};
Object.assign(actions,hardActions);
