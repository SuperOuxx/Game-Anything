import {series} from './shared.mjs';

export const svg = (width,height,label,body,cls='') =>
  `<svg class="${cls}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid ${cls==='lab-illustration'?'slice':'meet'}" role="img" aria-label="${label}">${body}</svg>`;
export const text = (x,y,content,size=14,color='#345d59',anchor='middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${content}</text>`;
export const line = (x1,y1,x2,y2,color='#6d928b',width=2,extra='') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
export const group = (x,y,draw,scale=1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${draw}</g>`;
export const pine = (x,y,factor=1) => group(x,y,`
  <ellipse cy="2" rx="13" ry="3" fill="#416451" opacity=".17"/>
  <path d="M0 0v-25" stroke="#805e42" stroke-width="4"/>
  <path d="M0-49 -17-10H17Z" fill="#447261"/><path d="M0-54 -13-22H13Z" fill="#679371"/>
  <path d="M0-54V-22H13Z" fill="#92ac77"/><path d="M0-53 -9-32l9-5 7 1Z" fill="#bed193"/>`,factor);
export const boat = (x,y,color='#b35f43',flip=false,scale=1) => group(x,y,`
  <g transform="scale(${flip ? -1 : 1} 1)">
    <path d="M-41 3Q-10 8 43 1L30 15H-28Z" fill="${color}" stroke="#6d624a" stroke-width="1.5"/>
    <path d="M-35 8Q-5 12 36 6" fill="none" stroke="#ffe7b4" stroke-width="2"/>
    <path d="M-4 2V-57" stroke="#5b6355" stroke-width="3"/>
    <path d="M0-51Q27-24 28-4H0Z" fill="#fff9e6" stroke="#b79e70" stroke-width="1.5"/>
    <path d="M-9-40Q-25-25-28-3H-9Z" fill="#edc469"/>
    <path d="M-3-57l18 4-18 5Z" fill="${color}"/>
  </g><path d="M-48 17q10-4 20 0t20 0 20 0 20 0 20 0" fill="none" stroke="#fff9e8" stroke-width="3"/>`,scale);
export const crate = (x,y,size=1) => group(x,y,`
  <path d="M0 0v-35h40V0Z" fill="#d5a765" stroke="#896945" stroke-width="2"/>
  <path d="m0-35 10-7h40l-10 7M40 0l10-7v-35l-10 7" fill="#ebc683" stroke="#896945" stroke-width="2"/>
  <path d="M5-5l30-25M5-30 35-5" stroke="#a57843" stroke-width="4"/>
  <path d="M4-31H36V-4H4Z" fill="none" stroke="#f3cf8c" stroke-width="2"/>`,size);
export function cart(type=1) {
  const wheels = type === 1 ? [22,62] : [12,30,54,72];
  return `<path d="M3 36h78l-6 15H10Z" fill="${type===1?'#c67b50':'#397876'}" stroke="#315953" stroke-width="2"/>
    ${type===3 ? '<path d="M9 35V14M74 35V14" stroke="#876545" stroke-width="3"/><path d="M1 16 13 3H71L82 16Z" fill="#d89945"/><path d="M1 16H82V22H1Z" fill="#b6643f"/>' : ''}
    ${crate(17,35,.45)}${type!==1 ? crate(42,35,.45):''}
    ${wheels.map(x => `<circle cx="${x}" cy="53" r="8" fill="#37504a"/><circle cx="${x}" cy="53" r="4.5" fill="#f5dfab"/><circle cx="${x}" cy="53" r="2" fill="#866949"/>`).join('')}`;
}
export const treeIcon = svg(40,54,'小树',pine(20,50,.9),'little-tree');
export const wavelets = (width,rows) => series(rows).map(i =>
  series(Math.ceil(width/80)).map(j => `<path d="M${j*80+(i%2)*30} ${i*20}q9-5 18 0t18 0 18 0" stroke="#fcfff4" stroke-opacity=".64" stroke-width="2" fill="none"/>`).join('')
).join('');

const colors = {
  light:['#abc8ce','#60909a'], bridge:['#cae2d9','#80b4b3'], tree:['#d9e5c6','#a4b986'],
  crate:['#f2dfbb','#b6c4a0'], cart:['#efdbb0','#9ab69c'], ship:['#cbe3e3','#7ea9b4'],
  patch:['#e2e6bf','#a4bd94'], tank:['#c1dbd8','#7da9a8']
};
const sketches = {
  light: `<path d="M0 20 140 45 0 67Z" fill="#fff5bf" opacity=".75"/>
    <path d="M27 132 56 105 99 99 139 77 183 94 222 127Z" fill="#789586"/>
    <path d="M108 104 119 46H145L156 104Z" fill="#fff4d4" stroke="#786e57" stroke-width="2"/>
    <path d="m115 65 33-8 3 15-38 10Z" fill="#bd674c"/><path d="M125 104V88a7 7 0 0 1 14 0v16Z" fill="#39645f"/>
    <path d="M118 51V34h28v17Z" fill="#ffcf64" stroke="#685746" stroke-width="3"/>
    <path d="m111 34 21-15 21 15Z" fill="#a95f49"/><path d="M109 52h46M132 23V11" stroke="#685746" stroke-width="3"/>
    ${pine(175,107,.72)}${pine(86,109,.5)}`,
  bridge: `<path d="M0 130V79Q37 62 68 81l16 49M240 130V71q-40-5-65 13l-20 46" fill="#96ac86"/>
    ${pine(32,84,1)}${pine(209,79,.75)}
    <path d="M54 89Q120 114 184 87" fill="none" stroke="#8b6741" stroke-width="11"/>
    <path d="M54 86Q120 111 184 84" fill="none" stroke="#d5a365" stroke-width="7" stroke-dasharray="7 2"/>
    ${[54,184].map(x => line(x,48,x,98,'#765b3c',6)).join('')}
    ${series(9).map(i => line(63+14*i,58+19*Math.sin(i*Math.PI/8),63+14*i,88+10*Math.sin(i*Math.PI/8),'#806d53',1.5)).join('')}
    <path d="M54 51Q120 101 184 50" fill="none" stroke="#745d41" stroke-width="3"/>`,
  tree: `<path d="M130 71Q177 95 56 130H169Q203 108 130 71" fill="#ebd09b"/>
    ${pine(94,80,.61)}${pine(160,83,.72)}${pine(61,98,1.1)}${pine(187,101,1.25)}${pine(25,121,1.5)}${pine(219,124,1.14)}`,
  crate: `<path d="M10 99h220v14H10Z" fill="#936d47"/><path d="M23 113v17m183-17v17" stroke="#7c6448" stroke-width="11"/>
    ${crate(49,98,1.02)}${crate(100,98,1.12)}${crate(76,55,1.04)}
    <g transform="translate(165 40) rotate(9)"><rect width="44" height="54" rx="3" fill="#fffbee" stroke="#aa8d60"/>
    ${series(4).map(i => line(8,i*8+10,34,i*8+10,'#b6b491',2)).join('')}<circle cx="32" cy="42" r="7" fill="#c46549"/></g>`,
  cart: `<path d="M0 107h240v23H0Z" fill="#ddbd84"/>${pine(199,102,1.21)}${pine(25,102,.8)}${group(56,12,cart(3),1.56)}`,
  ship: `${boat(178,79,'#377775',true,.86)}${boat(79,99,'#be6a49',false,1.34)}`,
  patch: `<path d="m10 106 66-45h147l-59 60H20Z" fill="#709266"/>
    <path d="m13 100 63-44h147l-59 57H20Z" fill="#a9c181" stroke="#fff4cf" stroke-width="3"/>
    ${series(4).map(i => line(75+36*i,58,19+36*i,107,'#d7e0a9',2)).join('')}
    <path d="M15 100 83 57 78 104Z" fill="#c37a53"/><path d="M157 112 214 60v53Z" stroke="#7c7150" stroke-width="2" stroke-dasharray="5 3" fill="#f8dfa5"/>
    ${pine(51,75,.8)}${pine(184,59,.67)}${pine(205,62,.93)}`,
  tank: `<path d="M52 36h100l36-17H88Z" fill="#f1fae7" stroke="#498282" stroke-width="2"/>
    <path d="M52 36v71h100V36M152 36l36-17v72l-36 16" fill="#e6f2dc" fill-opacity=".74" stroke="#498282" stroke-width="2.5"/>
    <path d="M54 61h96v44H54Zm100 0 32-16v45l-32 15" fill="#7dbac3"/><path d="M54 61h98l34-16H88Z" fill="#abdcd7"/>
    ${group(98,94,crate(0,0),.91)}
    ${series(7).map(i => line(60,45+i*8,68+6*(i%2),45+i*8,'#466e72',2)).join('')}`
};

export function illustration(id) {
  const [sky,land] = colors[id];
  return svg(240,130,'群岛风景',`
    <path d="M0 0H240V130H0Z" fill="${sky}"/>
    <circle cx="184" cy="37" r="22" fill="#fff1b8" opacity=".86"/>
    <path d="M-15 70 33 33 62 55 92 29 155 76 221 45 254 73V99H-15Z" fill="#638c7b" opacity=".27"/>
    <path d="M0 78Q55 61 118 77T240 71V130H0Z" fill="${land}"/>
    ${['light','ship','bridge','tank'].includes(id) ? group(0,85,wavelets(240,3)) : ''}
    ${sketches[id]}
    <path d="M17 21q6-1 9 5 3-6 9-6m4 13q5-1 7 4 3-4 7-4" fill="none" stroke="#5e776d" stroke-width="1.7"/>`,'lab-illustration');
}
