import {series,number} from './shared.mjs';
import {area,basinReading,block,cubeMeasures,displacement,puzzle,samples,tank} from './space.mjs';
import {group,line,svg,text} from './art.mjs';
import {badge,caption,cells,label,notice,paper,readout,row} from './widgets.mjs';

function field(v,c,locked) {
  const {target,original,fixed,moved,piece} = puzzle(v,c);
  const h = c.field.height, w = c.field.shift+6;
  const width = w+2, grid = 44;
  const poly = (points,fill,stroke,extra='') => `<polygon points="${points.map(([x,y]) => `${x*grid},${y*grid}`).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" ${extra}/>`;
  const lines = series(width+1).map(i => line(i*grid,0,i*grid,h*grid,'#c6d4bb',1)+
    text(i*grid,-11,i,14)).join('')+series(h+1).map(i => line(0,i*grid,width*grid,i*grid,'#c6d4bb',1)+
    text(-15,i*grid+5,i,14)).join('');
  const attributes = !locked && v.cut ? `data-movable data-grid="${grid}" data-max-x="${w}" data-x="${v.x}" data-y="${v.y}"` : '';
  return svg((width+2)*grid,(h+3)*grid,'田地切拼图，虚线内是目标长方形',
    group(36,43,`${lines}
      ${v.cut ? poly(fixed,'#94b489aa','#508466') : poly(original,'#94b489aa','#508466')}
      ${poly(target,'none','#336c77','stroke-dasharray="7 5"')}
      ${v.cut ? poly(moved,'#e7a858d9','#b06337',attributes) :
        poly(piece,'#e9b767b0','#bd8255')+line(v.line*grid,0,v.line*grid,h*grid,'#b35238',3,'stroke-dasharray="6 4"')}
      ${text(3.5*grid,h*grid+32,'每小格边长 1 米',15)}`),attributes?'field-puzzle movable-field':'field-puzzle');
}
function cutView({v,c},{b,tabs,slider,locked}) {
  const info = puzzle(v,c);
  return `${row(badge(`错位 ${c.field.shift} 米`)+badge(`高 ${c.field.height} 米`)+badge('蓝虚线是目标'))}
    ${field(v,c,locked)}
    ${v.cut ?
      `${caption(`橙片面积 ${number(area(info.moved))} 平方米。可拖橙片，也可用坐标条移动它的外框左上角。`)}
      <div class="lab-split">
        ${slider('x',v.x,0,6+c.field.shift,'向右',`${v.x} 格`)}
        ${slider('y',v.y,0,4,'向下',`${number(v.y)} 格`)}
      </div>${row(b('turn','旋转 90°')+b('recut','放回去重切'))}` :
      `${tabs('side',['移动左片','移动右片'],v.side)}
      ${slider('line',v.line,1,5+c.field.shift,'选择竖格线',`第 ${v.line} 格`)}
      ${row(b('slice','沿线切开',null,'accent'))}`}`;
}

const faceNames = ['上面','下面','前面','后面','左面','右面'];
function slab(x,y,top,marks) {
  const tint = top ? ['#e4bf77','#f7d990','#b78447'] : ['#77a7a4','#a4c9be','#477f7a'];
  const marked = i => marks.includes((top ? 0:6)+i);
  const stroke = '#47675c';
  return group(x,y,`
    <g stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round">
      <path d="M0 0l56-30h112L112 0Z" fill="${marked(0)?'#cb795e':tint[1]}"/>
      <path d="M112 0l56-30v56l-56 30Z" fill="${marked(5)?'#cb795e':tint[2]}"/>
      <path d="M0 0h112v56H0Z" fill="${marked(2)?'#cb795e':tint[0]}"/>
      <path d="M56 56V0l56-30M28-15h112V40" fill="none"/>
    </g>`);
}
function faceDiagram(i,on) {
  const width = 40, height = i<2?40:20, y = 25-height/2;
  return svg(50,50,'面上的单位格',`<rect x="5" y="${y}" width="${width}" height="${height}" fill="${on?'#e8ae84':'#b6cdb9'}"
    stroke="#4f7366" stroke-width="2"/>${line(25,y,25,y+height,'#4f7366',1.5)}${i<2 ? line(5,25,45,25,'#4f7366',1.5):''}`,'face-sample');
}
function cubeView({v},{b}) {
  const apart = v.phase === 2;
  const measures = cubeMeasures(apart);
  const marks = apart ? v.marks : [];
  const stack = svg(440,apart?247:180,'两层各四个小方块',
    `${slab(122,apart?182:115,false,marks)}${slab(122,59,true,marks)}
    ${text(78,89,'上块',17)}${text(78,apart?217:147,'下块',17)}
    ${v.phase === 1 ? '<path d="M106 115h128l70-37" stroke="#b55936" stroke-dasharray="6 3" stroke-width="4" fill="none"/>':''}`,'layer-stack');
  const controls = [['slice','沿中间切开'],['separate','把两块分开'],['close','合拢核对'],['separate','再次分开']][v.phase];
  return `${stack}${readout(`外露 ${measures.surface} 平方单位　·　体积 ${measures.volume} 立方单位`)}
    ${apart ? caption('面图保持原来的方向。点面图标记新露出的整面，可以多选。')+
      [0,1].map(side => label(side?'下块':'上块')+cells(6,faceNames.map((name,i) => {
        const n = side*6+i;
        return b('face-'+n,faceDiagram(i,v.marks.includes(n))+name,v.marks.includes(n),'cube-face',`${side?'下':'上'}块的${name}`);
      }).join(''),'face-set')).join('') : ''}
    ${v.phase === 3 ? caption('合拢前圈了 '+(v.marks.map(n => `${n<6?'上':'下'}块${faceNames[n%6]}`).join('、') || '零个面')) : ''}
    ${row(b(controls[0],controls[1],null,'accent'))}`;
}

function vesselImage(container,solid,depth,inside,ruler=null) {
  const result = displacement(container,solid,depth);
  const {height,length,width} = container;
  const scale = 208/height, h = n => 241-scale*n;
  const actual = inside && result ? result.final:depth;
  const blockWidth = 240*solid.length*solid.width/(length*width);
  const pieceX = 200-blockWidth/2;
  const graduation = series(2*height+1).map(i =>
    line(i%2 ? 68:60,h(i/2),78,h(i/2),'#647e73',1.5)+(i%2 ? '' : text(42,h(i/2)+5,i/2,16))).join('');
  const measure = ruler ? `${line(77,h(ruler.line/2),355,h(ruler.line/2),'#b3653c',3,'stroke-dasharray="7 4"')}
    ${text(363,h(ruler.line/2)+5,'标线',15,'#925235','start')}` : '';
  const waterBlock = inside && result ? `<rect x="${pieceX}" y="${h(solid.height)}" width="${blockWidth}" height="${solid.height*scale}"
    fill="#d7b378" stroke="#855e3c" stroke-width="2"/>
    ${ruler ? `<rect x="${pieceX+2}" y="${h(ruler.wet/2)}" width="${blockWidth-4}" height="${ruler.wet/2*scale}" fill="#447f81" opacity=".8"/>`:''}` : '';
  return svg(420,264,'容器正面按底面积比例展开，蓝色水面，虚线为自己的标记',`
    <path d="M80 32V241H320V32" fill="#fbfaf1" stroke="#597c76" stroke-width="5" stroke-linejoin="round"/>
    <rect x="82" width="236" y="${h(actual)}" height="${actual*scale}" fill="#8dc6cf"/>${waterBlock}
    ${line(82,h(actual),318,h(actual),'#35758c',3)}
    ${graduation}${measure}`,'vessel-image');
}
function waterView({v},{b,slider}) {
  const result = displacement(tank,block,v.depth/2);
  const rows = Object.entries(v.tests);
  return `${slider('depth',v.depth,1,16,'起始水深',`${v.depth/2} 分米`)}
    ${vesselImage(tank,block,v.depth/2,v.inside,v)}
    ${caption('每小格半分米 · 蓝色是实际水面，橙色虚线是你的标线。')}
    ${v.inside && result.overflow ? notice(`量杯接到 ${result.overflow} 立方分米溢水。`):''}
    ${row(v.inside ? b('lift','取出，恢复原水量')+b('log','记录水线与涂色',null,'accent') : b('sink','把测量块放到底',null,'accent'))}
    <div class="lab-split">${slider('line',v.line,0,16,'移动水线',`${v.line/2} 分米`)}
    ${slider('wet',v.wet,0,6,'从块底向上涂色',`${v.wet/2} 分米`)}</div>
    ${rows.length ? paper(label('我的观察记录')+rows.map(([n,[l,w]]) => caption(`起始 ${n/2} → 标线 ${l/2} · 浸水涂色 ${w/2} 分米`)).join('')):''}`;
}
function basinView({v,c},{b,slider,tabs}) {
  const current = c.tanks[v.mode], solid = samples[v.shape], test = v.tests[v.mode];
  const fits = basinReading(c,v.mode,v.depth,v.shape);
  const placed = test && test.shape === v.shape && test.depth === v.depth;
  const comparisons = ['甲仓更多','乙仓更多','一样多'];
  return `${tabs('mode',['甲仓 · 第一轮','乙仓 · 第二轮'],v.mode)}
    ${caption(`长 ${current.length} 米 · 宽 ${current.width} 米 · 高 ${current.height} 米 · 正视图按底面积展开`)}
    ${vesselImage(current,solid,v.depth/2,placed)}
    ${tabs('shape',['1 × 1 × 1 米','3 × 3 × 1 米'],v.shape)}
    ${slider('depth',v.depth,1,current.height*2,'起始水深',`${v.depth/2} 米`)}
    ${fits ? row(b('sink','放入并记下读数',null,'accent')) : notice('块的底面放不进这座仓。')}
    ${paper(v.tests.map((t,i) => {
      if (!t) return caption(`${i?'乙仓':'甲仓'}待测量`);
      const r = basinReading(c,i,t.depth,t.shape);
      return caption(`${i?'乙':'甲'}仓 · 初深 ${t.depth/2} 米 · 水量 ${r.water} m³ · 末深 ${number(r.final)} 米 · 上涨 ${number(r.rise)} 米${r.overflow?` · 溢出 ${r.overflow} m³`:''}`);
    }).join(''))}
    ${label('水位涨幅')}${tabs('rise',comparisons,v.rise)}
    ${label('起始水量')}${tabs('water',comparisons,v.water)}`;
}

export const spaceViews = {cut:cutView,cube:cubeView,dive:waterView,shoal:waterView,basins:basinView};
