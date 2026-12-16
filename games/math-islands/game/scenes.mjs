import {levels,regions,mirrorLeft} from './levels.mjs';
import {resolveLevel} from './journey.mjs';

export const icons={
  boat:'<path d="M3 15h18l-3 5H7zM12 3v12M12 4l7 7h-7M9 7l-5 5h5"/>',
  leaf:'<path d="M20 3C8 2 2 8 5 15s16 7 15-12ZM6 19l10-10M11 14V9M11 14h5"/>',
  house:'<path d="m3 11 9-8 9 8M6 10v11h12V10M10 21v-7h4v7"/>',
  blocks:'<path d="m3 8 5-3 5 3-5 3zM3 8v7l5 3 5-3V8M8 11v7M13 14l5-3 4 3-4 3zM14 16v4l4 2 4-2v-6M18 17v5"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',
  flag:'<path d="M5 22V3q4-3 8 0t7 0v10q-4 3-7 0t-8 0"/>',
  book:'<path d="M12 5Q7 2 2 4v16q5-2 10 1 5-3 10-1V4q-5-2-10 1v16"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5z"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  undo:'<path d="M4 9h10a6 6 0 0 1 0 12M4 9l5-5M4 9l5 5"/>',
  hint:'<path d="M8 17c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 21h6M9 17h6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  sound:'<path d="M4 9v6h4l5 4V5L8 9ZM17 8q5 4 0 8"/>',
  reset:'<path d="M4 10a8 8 0 1 1 0 5M4 4v6h6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
export const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.compass}</svg>`;
const txt=(x,y,t,size=18,fill='#344d4d',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${t}</text>`;
const line=(x,y,a,b,color='#456a68',width=3,extra='')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const rect=(x,y,w,h,fill,rx=6,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const tree=(x,y,scale=1)=>`<use href="#tree" transform="translate(${x} ${y}) scale(${scale})"/>`;
const defs=`<defs>
<pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#6f9992" stroke-opacity=".2"/></pattern>
<pattern id="waves" width="70" height="28" patternUnits="userSpaceOnUse"><path d="M5 14q12-8 24 0t24 0" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/></pattern>
<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#d4e6df"/><stop offset="1" stop-color="#b4d8d5"/></linearGradient>
<linearGradient id="glass" x2="1" y2="1"><stop stop-color="#e0eeeb" stop-opacity=".8"/><stop offset="1" stop-color="#82b4bb" stop-opacity=".5"/></linearGradient>
<g id="tree"><path d="M0 0v-25" stroke="#8d7559" stroke-width="5"/><path d="m-20-15 20-43 20 43z" fill="#597e62"/><path d="m-16-30 16-35 16 35z" fill="#7a9b75"/></g>
<g id="crate"><rect width="45" height="39" rx="3" fill="#d5ab75" stroke="#9c764c" stroke-width="2"/><path d="M3 5l39 29M42 5 3 34M0 12h45" stroke="#b28855" stroke-width="3"/></g>
<g id="house"><path d="m-25-26 25-25 25 25" fill="#cb8065" stroke="#a96553" stroke-width="3"/><path d="M-20-26h40V9h-40z" fill="#f4e7c9"/><path d="M-5 9v-20h12V9" fill="#628582"/><path d="M-14-19h7v7h-7" fill="#d0b36b"/></g>
</defs>`;

export function archipelago(completed=[]){
  const positions=[[155,155],[380,105],[590,170],[175,330],[400,300],[590,355]];
  return `<svg viewBox="0 0 750 470" class="archipelago" role="img" aria-label="六座等待修复的数学群岛">${defs}
  ${rect(0,0,750,470,'url(#sea)',20)}${rect(0,0,750,470,'url(#waves)',20)}
  <path d="M155 155Q260 10 380 105T590 170Q710 310 590 355T400 300Q290 460 175 330T155 155" stroke="#f4f6ec" stroke-width="3" stroke-dasharray="6 10" fill="none"/>
  ${positions.map(([x,y],i)=>{
    const here=levels.filter(l=>l.region===i);
    const n=here.filter(l=>completed.includes(l.id)).length, done=n===here.length;
    return `<g class="map-island" style="--delay:${i*.2}s" transform="translate(${x} ${y})">
      <ellipse cy="27" rx="83" ry="34" fill="#548c87" opacity=".16"/>
      <path d="M-80 0Q-70-38-20-35Q20-62 67-23Q100 4 70 25Q0 52-62 25Z" fill="#d8c8a0"/>
      <path d="M-75-7Q-70-40-20-39Q25-58 64-29Q85-10 65 12Q0 32-60 16Z" fill="${done?'#86a782':'#a5b79b'}"/>
      ${tree(-45,-6,.7)}${tree(45,-10,.8)}<use href="#house" transform="translate(0 -25)"/>
      <circle cx="54" cy="-47" r="15" fill="${done?'#3b817f':'#fff7e8'}"/>${txt(54,-42,done?'✓':i+1,15,done?'white':'#4a6e68','text-anchor="middle"')}
      ${txt(0,59,regions[i].name,18,'#375e5b','text-anchor="middle" font-weight="600"')}
      ${txt(0,79,`${n}/${here.length} 已修复`,12,'#5d807a','text-anchor="middle"')}
    </g>`;
  }).join('')}
  <g transform="translate(290 210) rotate(-10)"><path d="M-28 4h60L19 23h-36Z" fill="#c48263"/><path d="M0-58v62" stroke="#8b7259" stroke-width="4"/><path d="M5-53 31-2H5Z" fill="#fff8e6"/><path d="M-5-42-26-4h21Z" fill="#e8c87a"/></g>
  ${txt(665,45,'N',14,'#4e7d77','text-anchor="middle"')}${line(665,55,665,90)}${line(650,73,680,73)}
  </svg>`;
}

function tilesScene(s){
  if(levels[s.level].kind==='mirror'){
    const rows=Array.from({length:5},(_,r)=>`<div class="mirror-row">${[0,1].map(c=>`<span class="mosaic fixed ${mirrorLeft[r*2+c]?'planted':''}" aria-label="左侧参考${mirrorLeft[r*2+c]?'有图案':'空白'}"></span>`).join('')}<span class="mirror-axis"></span>${[0,1].map(c=>`<button class="mosaic ${s.values.tiles[r*2+c]?'planted':''}" data-ga-action="tile-${r*2+c}" aria-label="右侧第${r+1}行第${c+1}列" aria-pressed="${!!s.values.tiles[r*2+c]}" ${s.solved||s.paused?'disabled':''}></button>`).join('')}</div>`).join('');
    return `<div class="mosaic-scene"><span class="scene-label">沿中轴对折，花纹会重合吗？</span><div class="mirror-board">${rows}</div><span class="scene-caption">左侧是旧图案 · 点击右侧铺砖</span></div>`;
  }
  return `<div class="mosaic-scene"><span class="scene-label">一片绿洲 · ${s.values.tiles.length}块土地</span><div class="land-board">${s.values.tiles.map((v,i)=>`<button class="land-tile ${v?'restored':''}" data-ga-action="tile-${i}" aria-label="第${i+1}块土地" aria-pressed="${!!v}" ${s.solved||s.paused?'disabled':''}>${icon(v?'leaf':'sun')}</button>`).join('')}</div><span class="scene-caption">已修复 ${s.values.tiles.filter(Boolean).length} / ${s.values.tiles.length} 块</span></div>`;
}

export function scene(s){
  const l=resolveLevel(s.level,s),v=s.values,rules=l.rules;
  if(['mirror','percent'].includes(l.kind))return tilesScene(s);
  let art='';
  switch(l.kind){
    case 'cargo':{
      const sink=s.feedback&&s.feedback.metrics.mass>180?Math.min(45,(s.feedback.metrics.mass-180)/3):0;
      art=`${rect(0,250,720,180,'url(#sea)',0)}${rect(0,250,720,180,'url(#waves)',0)}
      <g transform="translate(0 ${sink})"><g class="vessel"><path d="M115 280h440l-65 75H190Z" fill="#ad7255" stroke="#885d49" stroke-width="3"/><path d="M140 306h385" stroke="#d6aa7b" stroke-width="8"/>
      ${rect(85,256,500,20,'#7d6858',2)}<path d="M80 340q80-20 160 0t160 0 160 0" fill="none" stroke="#edf5ee" stroke-width="3"/>
      ${Array.from({length:Math.min(v.a+v.b,12)},(_,i)=>`<g transform="translate(${140+i%6*65} ${211-Math.floor(i/6)*49})"><use href="#crate"/>${txt(22,27,i<v.a?'24':'36',15,'#725236','text-anchor="middle"')}</g>`).join('')}</g></g>
      ${txt(360,100,'第 01 航次 · 物资入港',16,'#66847c','text-anchor="middle"')}${txt(360,139,`${v.a+v.b} 只箱子已装船`,26,'#375b57','text-anchor="middle"')}
      ${txt(360,399,'总载重 180 kg · 甲板最多 6 箱',16,'#486e69','text-anchor="middle"')}`;break;
    }
    case 'angle':{
      const a=v.angle*Math.PI/180,x=340+155*Math.cos(a),y=236-155*Math.sin(a),tx=340+155*Math.cos(135*Math.PI/180),ty=236-155*Math.sin(135*Math.PI/180);
      art=`<circle cx="340" cy="236" r="159" fill="#d6e6dd" stroke="#9dbcb0" stroke-width="2"/><circle cx="340" cy="236" r="119" fill="none" stroke="#b6cdbb" stroke-dasharray="4 9"/>
      ${Array.from({length:24},(_,i)=>{const r=i*Math.PI/12;return line(340+148*Math.cos(r),236-148*Math.sin(r),340+158*Math.cos(r),236-158*Math.sin(r),'#71958a',2);}).join('')}
      ${line(340,236,510,236,'#91ada0',2)}<path d="M340 236L${x} ${y}L${x+18} ${y+30}Z" fill="#e8bd58" opacity=".5"/>
      ${line(340,236,x,y,'#d4a348',7)}<circle cx="340" cy="236" r="20" fill="#fff6d6" stroke="#cf9851" stroke-width="4"/>
      <circle cx="${tx}" cy="${ty}" r="16" fill="#c77c61" stroke="#fff4dd" stroke-width="5"/>${txt(tx-10,ty-30,'入口浮标',15)}
      ${txt(526,241,'东 · 起始边',15)}${txt(331,51,'北',15)}${txt(305,423,`已转动 ${v.angle}°`,23)}`;break;
    }
    case 'schedule':{
      art=`${txt(75,62,'一位工人，也可以让事情同时发生',22)}${Array.from({length:16},(_,i)=>`${line(160+i*31,100,160+i*31,330,'#bfd0bf',1)}${txt(157+i*31,356,i,13)}`).join('')}
      ${[['浸泡',v.soak,6,'#7ba4ad'],['锯木',v.saw,4,'#d3ad6e'],['装配',v.assemble,3,'#8da279']].map(([label,start,dur,color],i)=>`${txt(75,142+i*77,label,18)}${rect(160+start*31,114+i*77,dur*31,42,color,5)}${txt(169+start*31,141+i*77,`${dur}分钟`,16,'#fffdf2')}`).join('')}
      ${line(439,88,439,337,'#c48063',2,'stroke-dasharray="5 5"')}${txt(414,385,'9分钟',14,'#ab6b53')}${txt(534,385,'时间 →',14)}`;break;
    }
    case 'budget':{
      art=`${rect(95,310,530,36,'#cfb58c')}${rect(120,346,20,57,'#aa8966',2)}${rect(582,346,20,57,'#aa8966',2)}
      ${txt(125,77,'花园的小小采购台',23)}${txt(125,112,'钱包 · 10.00 元',16,'#8c7754')}
      ${Array.from({length:v.plants},(_,i)=>tree(130+i%4*62,290-Math.floor(i/4)*80,.8)).join('')}
      ${Array.from({length:v.stones},(_,i)=>rect(400+i%3*60,276-Math.floor(i/3)*35,49,27,'#9cad9f')).join('')}
      ${txt(135,380,`树苗 ${v.plants} 株`,18)}${txt(405,380,`石块 ${v.stones} 块`,18)}${txt(135,408,'1.50元 / 株',15,'#7b8b7b')}${txt(405,408,'0.80元 / 块',15,'#7b8b7b')}`;break;
    }
    case 'triangle':{
      const scale=45,b=v.base*scale,a=v.left*scale,c=v.right*scale,x0=360-b/2,y0=325;
      const x=(a*a+b*b-c*c)/(2*b),h2=a*a-x*x,h=Math.sqrt(Math.max(0,h2)),valid=v.left+v.right>v.base&&v.base+v.left>v.right&&v.base+v.right>v.left;
      art=`${rect(100,335,525,65,'#d7e4dc')}${rect(235,343,250,57,'url(#waves)')}
      ${line(x0,y0,x0+b,y0,'#b78d5b',10)}
      ${valid?`<path d="M${x0} ${y0}L${x0+x} ${y0-h}L${x0+b} ${y0}Z" fill="#d1b378" fill-opacity=".25" stroke="#bc8c58" stroke-width="9" stroke-linejoin="round"/>`:`${line(x0,y0,x0+a*.85,y0-15,'#bc8c58',9)}${line(x0+b,y0,x0+b-c*.85,y0-15,'#bc8c58',9)}`}
      ${txt(360,68,'三根木杆 · 一个稳定的结构',22,'#4c6c60','text-anchor="middle"')}${txt(360,375,`跨度 ${v.base} m`,21,'#4c6c60','text-anchor="middle"')}
      ${txt(90,183,`左杆 ${v.left} m`,17)}${txt(540,183,`右杆 ${v.right} m`,17)}`;break;
    }
    case 'ropes':{
      art=`${txt(80,70,'让每一面风旗都有自己的绳',23)}${line(95,165,630,165,'#a18b67',3)}
      ${Array.from({length:rules.pieces},(_,i)=>`<path d="M${105+i%9*57} ${166+Math.floor(i/9)*60}v${i<v.pieces?50:20}l32-${i<v.pieces?16:5}v-${i<v.pieces?34:15}Z" fill="${i<v.pieces?['#c88b70','#d7b86d','#7f9e84'][i%3]:'#d9d8c6'}"/>`).join('')}
      ${Array.from({length:v.rolls},(_,i)=>`<g transform="translate(${100+i*76} 335)"><circle r="32" fill="#dfc99d" stroke="#ae9265" stroke-width="3"/><circle r="22" fill="none" stroke="#ae9265" stroke-width="3"/><circle r="11" fill="#f8f1df"/>${txt(-20,59,'2.4m',16)}</g>`).join('')}`;break;
    }
    case 'balance':{
      const angle=Math.max(-12,Math.min(12,(rules.count*v.mass+rules.offset-rules.right)*1.2));
      art=`<path d="m318 356 42-145 42 145Z" fill="#9da995"/>${rect(282,354,156,18,'#7e8d7b')}
      <g transform="rotate(${-angle} 360 204)">${line(160,204,560,204,'#a17d4e',9)}${line(180,204,180,283,'#a99472',3)}${line(540,204,540,283,'#a99472',3)}
      <path d="M110 285h140q-12 30-70 30t-70-30M470 285h140q-12 30-70 30t-70-30" fill="#c2b38b"/>
      ${Array.from({length:rules.count},(_,i)=>`<use href="#crate" transform="translate(${119+i*43} 242) scale(.85)"/>`).join('')}${txt(162,236,`+ ${rules.offset} kg`,16)}
      ${rect(506,235,68,50,'#8ba399')}${txt(514,266,`${rules.right} kg`,17,'#fff')}
      </g>${txt(360,82,'相同的箱子，相同的份量',23,'#3c635b','text-anchor="middle"')}${txt(360,414,`每只箱子暂定 ${v.mass} kg`,20,'#3c635b','text-anchor="middle"')}`;break;
    }
    case 'area':{
      const x=160,y=330,w=270,h=v.height*37,shift=v.shift*30;
      art=`${rect(105,70,520,300,'url(#grid)')}<path d="M${x} ${y}h${w}l${shift}-${h}h-${w}Z" fill="#a8bd8d" stroke="#62876e" stroke-width="3"/>
      ${line(x,y,x+shift,y-h,'#d9a85e',3,'stroke-dasharray="5 5"')}${line(x+shift,y,x+shift,y-h,'#547d73',2,'stroke-dasharray="5 5"')}
      ${txt(x+105,y+35,'底 6 m',19)}${txt(x+shift+12,y-h/2,`高 ${v.height} m`,18)}${txt(360,418,`上边缘错位 ${v.shift} m`,18,'#4d7061','text-anchor="middle"')}${tree(575,310,1.1)}`;break;
    }
    case 'gears':{
      art=`${rect(75,90,570,265,'#c6dedb')}${rect(75,90,570,265,'url(#waves)')}
      ${[4,6].map((p,i)=>{const open=v.time>0&&v.time%p===0;return `${rect(210+i*240,82,28,285,'#779c93')}${rect(180+i*240,open?60:126,90,open?35:175,open?'#86ac95':'#b38c66')}${txt(175+i*240,397,`每 ${p} 拍开启`,20)}${txt(190+i*240,51,open?'开闸':'关闭',16,open?'#3b817f':'#957656')}`;}).join('')}
      <path d="M95 235h70l-15 29h-41Z" fill="#be7d61"/>${txt(360,425,`航行时刻 · 第 ${v.time} 拍`,19,'#456b65','text-anchor="middle"')}`;break;
    }
    case 'fractions':{
      const used=Math.min(rules.whole,v.a+v.b);
      art=`${txt(360,63,'同一池水，同一个整体',23,'#426d69','text-anchor="middle"')}
      ${Array.from({length:rules.whole},(_,i)=>rect(90+i*540/rules.whole,100,540/rules.whole-4,80,i<v.a?'#78a8b1':i<used?'#c4af70':'#e2ebe2')).join('')}
      ${txt(360,215,`本次整体 ${rules.whole} m³ · 每格 1 m³`,16,'#6b8b7c','text-anchor="middle"')}
      ${line(240,195,190,260,'#76a9ae',5)}${line(480,195,530,260,'#bda363',5)}
      ${rect(95,280,200,80,'#b5c7a1')}${rect(425,280,200,80,'#d9c59b')}${tree(155,330,.6)}${tree(500,330,.6)}
      ${txt(195,391,`菜园 ${v.a} m³ · 需要整体的 1/3`,17,'#4c6f66','text-anchor="middle"')}${txt(525,391,`果园 ${v.b} m³ · 需要整体的 1/4`,17,'#806e45','text-anchor="middle"')}`;break;
    }
    case 'volume':{
      const x=230,y=310,w=v.length*40,d=v.width*23,h=v.height*38;
      art=`${rect(95,75,525,310,'url(#grid)')}
      <path d="M${x} ${y}h${w}v-${h}h-${w}Z" fill="#a6c8c7" stroke="#5b8b8c" stroke-width="2"/>
      <path d="M${x+w} ${y}l${d}-${d*.5}v-${h}l-${d} ${d*.5}Z" fill="#81b0b3" stroke="#5b8b8c" stroke-width="2"/>
      <path d="M${x} ${y-h}l${d}-${d*.5}h${w}l-${d} ${d*.5}Z" fill="#d6e6df" stroke="#5b8b8c" stroke-width="2"/>
      ${Array.from({length:v.height-1},(_,i)=>line(x,y-(i+1)*38,x+w,y-(i+1)*38,'#6d9fa0',1)).join('')}
      ${Array.from({length:v.length-1},(_,i)=>line(x+(i+1)*40,y,x+(i+1)*40,y-h,'#6d9fa0',1)).join('')}
      ${txt(x+30,y+36,`长 ${v.length} m`,18)}${txt(x+w+d+10,y-h/2,`高 ${v.height} m`,18)}${txt(360,420,`宽 ${v.width} m · 每个小方块代表 1 m³`,17,'#4d706b','text-anchor="middle"')}`;break;
    }
    case 'ratio':{
      const total=v.a+v.b,remaining=Math.max(0,rules.total-total);
      art=`${txt(360,64,'同一批余水，分到两条水路',23,'#416e6b','text-anchor="middle"')}
      ${rect(110,120,95,195,'#e1ede7',18)}${rect(120,305-v.a*10,75,v.a*10,'#80aeb7',5)}
      ${rect(510,120,95,195,'#e1ede7',18)}${rect(520,305-v.b*10,75,v.b*10,'#d2b36c',5)}
      ${rect(275,150,170,190,'url(#glass)',16)}${rect(285,330-remaining*14,150,remaining*14,'#a2c5c0',8)}${txt(360,140,`本批 ${rules.total} m³`,17,'#5a7f74','text-anchor="middle"')}
      ${line(185,340,300,360,'#94ada0',3)}${line(535,340,420,360,'#94ada0',3)}
      ${txt(156,385,`蓝线 ${v.a} m³`,19,'#497f8c','text-anchor="middle"')}${txt(556,385,`金线 ${v.b} m³`,19,'#9b7b3d','text-anchor="middle"')}${txt(360,416,`水量比 2 : 3 · 本批 ${rules.total} m³`,18,'#4b6d64','text-anchor="middle"')}`;break;
    }
    case 'circle':{
      const r=v.radius*26;art=`${rect(110,55,500,350,'url(#grid)')}<circle cx="360" cy="230" r="${r}" fill="#b3c6a2" stroke="#ac8954" stroke-width="5" stroke-dasharray="8 4"/>
      ${Array.from({length:18},(_,i)=>{const a=i*2.399,rr=Math.sqrt((i+1)/20)*r*.8;return `<circle cx="${360+Math.cos(a)*rr}" cy="${230+Math.sin(a)*rr}" r="6" fill="${i%2?'#e3be77':'#c89177'}"/>`;}).join('')}
      ${line(360,230,360+r,230,'#698568',3)}<circle cx="360" cy="230" r="4" fill="#698568"/>${txt(365,217,`r = ${v.radius} m`,18)}${txt(360,421,'围栏是边界，花海在圆内',19,'#56775c','text-anchor="middle"')}`;break;
    }
    case 'altitude':{
      const end=-3+3*v.up-2*v.down,clamped=Math.max(-6,Math.min(6,end)),y=230-clamped*25;
      art=`${rect(95,230,530,170,'#c1dad7')}${line(90,230,635,230,'#87b1ad',3)}${txt(500,218,'海平面 0 m',17,'#527d76')}
      ${line(200,65,200,395,'#78978c',2)}${Array.from({length:13},(_,i)=>{const n=i-6;return `${line(194,230-n*25,208,230-n*25,'#78978c',2)}${txt(156,235-n*25,n>0?'+'+n:n,14)}`;}).join('')}
      ${rect(415,174,150,12,'#bba379')}${txt(450,161,'目标 +2 m',18)}
      <g transform="translate(320 ${y})"><ellipse rx="40" ry="23" fill="#d4ac67" stroke="#a98b56" stroke-width="3"/><circle r="12" fill="#a1c8ca" stroke="#f7e9c3" stroke-width="5"/><path d="M-42 0h-13v-20h9" fill="#b68e54"/></g>
      ${txt(360,51,`计划终点 ${end>0?'+':''}${end} m · ${v.up+v.down} 次指令`,23,'#476d68','text-anchor="middle"')}`;break;
    }
    case 'discount':{
      art=`${[0,1].map(i=>`<g transform="translate(${i*290+90} 110)">${rect(-8,70,250,190,i===v.shop?'#e4d4ac':'#e8e7d8')}
      <path d="M-20 70 15 0h180l55 70Z" fill="${i===v.shop?'#bd8166':'#9cab91'}"/>
      ${txt(115,46,i?'乙补给站':'甲补给站',24,'#fff9e9','text-anchor="middle"')}${txt(115,119,i?'90元 / 箱':'80元 / 箱',21,'#496c62','text-anchor="middle"')}${txt(115,158,i?'七折 · 免运费':'七五折 · 运费12元',18,'#7b7659','text-anchor="middle"')}
      ${Array.from({length:i===v.shop?v.quantity:0},(_,j)=>`<use href="#crate" transform="translate(${j*41+8} 200) scale(.8)"/>`).join('')}
      ${i===v.shop?`<circle cx="210" cy="83" r="16" fill="#3b817f"/>${txt(210,89,'✓',18,'white','text-anchor="middle"')}`:''}</g>`).join('')}${txt(360,423,`预算 ${rules.budget} 元 · 本次 ${rules.quantity} 箱`,20,'#5b7567','text-anchor="middle"')}`;break;
    }
    case 'cone':{
      const rx=v.radius*26,h=v.height*27,cap=v.radius*v.radius*v.height,fill=Math.min(1,v.pours*rules.coneRadius**2*rules.coneHeight/3/cap),x=425,y=340;
      art=`${txt(360,51,'从图纸，到真正的水塔',23,'#476d68','text-anchor="middle"')}
      <path d="M110 295 175 ${295-rules.coneHeight*27} 240 295Z" fill="#d9c796" stroke="#ab9464" stroke-width="3"/><ellipse cx="175" cy="295" rx="65" ry="18" fill="#cbb67e"/>
      ${txt(175,350,`圆锥桶 · r ${rules.coneRadius}m / h ${rules.coneHeight}m`,17,'#7c7655','text-anchor="middle"')}
      ${rect(x-rx,y-h,rx*2,h,'url(#glass)',0)}${rect(x-rx+2,y-h*fill,rx*2-4,h*fill,'#83b7ba',0)}
      <ellipse cx="${x}" cy="${y-h}" rx="${rx}" ry="17" fill="#d7e5dc" stroke="#789e95" stroke-width="2"/>
      <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="17" fill="#96bdba" stroke="#789e95" stroke-width="2"/>
      <ellipse cx="${x}" cy="${y-h*fill}" rx="${rx-2}" ry="15" fill="#a9cfcb" stroke="#72a4a5" stroke-width="1"/>
      ${line(x+rx+20,y,x+rx+20,y-h,'#89a298',2)}${txt(x+rx+30,y-h/2,`${v.height} m`,17)}
      ${txt(360,416,`图纸 1:50 · 当前已倒入 ${v.pours} 桶`,19,'#4e756c','text-anchor="middle"')}`;break;
    }
  }
  return `<svg viewBox="0 0 720 440" role="img" aria-label="${l.title}，当前方案的场景预览">${defs}${rect(0,0,720,440,'#f0f1e3',18)}${art}</svg>`;
}
