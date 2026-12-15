// All scenery is drawn here. SVG stays sharp at phone size and has no asset requests.
import {range} from './tools.mjs'

export const svg=(box,inside,klass='',stretch=false)=>'<svg class="'+klass+'" xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" aria-hidden="true" focusable="false"'+(stretch?' preserveAspectRatio="none"':'')+'>'+inside+'</svg>'
export const group=(x,y,k,draw,deg=0)=>'<g transform="translate('+x+' '+y+') rotate('+deg+') scale('+k+')">'+draw+'</g>'
export const path=(d,fill='none',stroke='none',width=1,extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" '+extra+'/>'
export const oval=(x,y,a,b,fill,stroke='none',width=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
export const dot=(x,y,a,fill,stroke='none',width=1)=>oval(x,y,a,a,fill,stroke,width)
export const box=(x,y,w,h,r,c,s='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+sw+'"/>'
export const stroke=(d,c,w=2,extra='')=>path(d,'none',c,w,extra)
export const ink='#203b50',cream='#fffbeb',red='#e55239',gold='#ffbe39',jade='#19766f'
export const round=draw=>'<g stroke-linecap="round" stroke-linejoin="round">'+draw+'</g>'
export const label=(x,y,c,size,t,more='')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-weight="800" text-anchor="middle" '+more+'>'+t+'</text>'
export function sparkle(x,y,k,c='#fff7b8'){
  return group(x,y,k,path('M0 -20 Q3 -3 15 0 Q3 3 0 20 Q-3 3 -15 0 Q-3 -3 0 -20Z',c))
}
export function mail(x=0,y=0,k=1,deg=0){
  return group(x,y,k,round(
    box(-60,-39,120,78,7,'#fff3cb',ink,4)+
    path('M-58 30 L-12 -7 Q0 -16 12 -7 L58 30 Q58 36 53 36 H-53 Q-58 36 -58 30Z','#fff9e1','#ddab71',2)+
    path('M-58 -33 Q-58 -37 -52 -37 H52 Q58 -37 58 -33 L8 7 Q0 14 -8 7Z','#fffef3','#b78259',2.5)+
    range(8).map(i=>stroke('M'+(-51+14*i)+' -33 l-6 6',i%2?'#3892ac':red,4)+stroke('M'+(-45+14*i)+' 33 l6 -6',i%2?'#3892ac':red,4)).join('')+
    dot(0,4,12,'#d74d30','#9e422b',2)+dot(0,3,8,'#f7693e')+
    path('M0 9 L-5 4 C-10 -2 -2 -5 0 0 C3 -5 10 -2 5 4Z','#ffe79d')
  ),deg)
}
function badge(x,y,k,deg=0){
  return group(x,y,k,round(path('M-9 0 L-31 -5 L-27 2 L-19 4 L-23 5 L-17 10 L-8 10 M9 0 L31 -5 L27 2 L19 4 L23 5 L17 10 L8 10',gold,ink,2)+
  dot(0,2,11,'#f49b26',ink,2)+dot(0,1,8,'#ffdf6a')+path('M0 -5 L2 -1 6 0 3 3 4 7 0 5 -4 7 -3 3 -6 0 -2 -1Z',ink)),deg)
}

export function pip(klass='pip',wink=false) {
  // Pip is a long-tailed tit with a flight satchel and a postman's cap.
  const outline=(d,c,w=6)=>path(d,c,ink,w)
  const feather=outline('M361 332 C395 338 462 389 481 437 Q489 459 466 451 L407 422 Q456 469 428 471 Q407 468 351 406Z','#284c62')+
    path('M415 385 L457 432 431 420 403 394Z','#8fb4bc')
  const feet=outline('M315 394 q9 29 -3 42 q-10 11 -13 24 q1 9 13 4 l9 -7 q2 13 11 8 q10 -9 5 -27 l9 -36Z','#f7a536',5)+
    outline('M253 385 q-11 25 -28 35 q-22 12 -17 22 q4 7 16 0 q-6 18 5 18 q12 0 21 -17 l30 -43Z','#ffb439',5)
  const scarfTail=outline('M360 305 C443 313 476 234 562 260 L537 280 564 297 C500 284 479 354 373 339Z',red)+
    path('M399 324 Q466 317 493 277 Q474 323 395 336Z','#b23832')+
    stroke('M515 259 l15 37 M500 262 l13 40','#ffbf61',6)
  const body=outline('M151 255 C122 342 179 419 285 430 C378 438 427 381 412 310 C402 252 357 227 281 223Z','#f9f4d9')+
    path('M164 308 C174 413 304 438 376 373 C291 466 132 399 151 312Z','#edd8b1')+
    path('M223 358 q8 11 15 -1 m8 18 q6 8 13 -1 m12 -19 q6 8 12 -2','none','#ddc797',4)
  const wing=outline('M350 300 Q391 257 435 180 C455 147 473 158 466 198 Q517 142 514 189 Q512 202 500 218 Q551 190 537 226 Q523 258 454 293 Q476 298 458 314 Q421 337 357 336Z','#305570')+
    path('M439 191 Q434 221 403 259 Q431 234 460 205 L435 245 Q457 221 484 201 Q465 240 426 266 Q490 237 505 243 Q477 274 409 290Z','#557c8a')+
    path('M431 258 Q418 290 382 313 L359 305 Q380 281 396 247Z','#fcf1d1')
  const bag=outline('M311 326 L398 341 Q412 342 413 361 L407 412 Q406 423 393 424 L315 414 Q299 410 298 397 L300 346Z','#ae5b30',5)+
    path('M338 340 L410 352 401 420 332 410Z','#d47a39')+
    outline('M327 333 L403 343 Q418 346 415 362 L411 380 Q406 389 391 387 L334 377 Q320 374 320 365Z','#faad4a',4)+
    box(362,371,19,19,5,'#ffdb6e',ink,4)+dot(372,381,3,ink)
  const strap=path('M230 291 Q285 349 332 357 L338 334 Q279 310 262 275Z','#c0753a',ink,5)+stroke('M248 296 Q284 333 325 344','#ffd68a',3,'stroke-dasharray="5 6"')
  const head=outline('M146 128 Q187 67 282 78 C367 78 390 154 390 200 Q408 197 418 184 Q426 208 405 227 Q419 228 430 224 Q418 255 386 265 C348 328 217 335 143 279 Q87 240 119 170Z','#fffbed')+
    path('M129 251 Q177 293 261 291 Q355 291 385 228 Q388 252 374 273 Q332 315 249 314 Q166 308 129 251Z','#f4e4c2')+
    path('M378 187 Q370 216 351 229 Q374 206 383 213 Q398 226 405 205 Q399 224 386 226 Q391 233 405 235 Q387 245 373 241 L347 250 Q358 212 378 187Z','#dfcfad')
  const face=oval(152,235,22,12,'#ffb699')+oval(316,239,25,13,'#ffb699')+
    oval(174,205,11,15,'#182f44')+dot(177,200,3.5,'white')+
    (wink?stroke('M265 208 Q279 192 292 209',ink,6):oval(276,206,12,16,'#182f44')+dot(280,201,4,'white'))+
    outline('M199 224 Q217 201 239 223 Q222 254 199 224Z','#e89026',4)+path('M199 224 Q218 207 238 223 Q221 230 199 224Z','#ffce46')+
    stroke('M204 225 Q220 229 234 225',ink,3)+stroke('M140 232 l-3 7 M152 232 l-3 7 M306 236 l-3 7 M316 236 l-3 7','#ed7f6d',3)
  const scarf=outline('M151 275 Q247 318 374 264 Q404 257 406 279 Q419 309 369 320 Q255 361 161 310 Q144 301 151 275Z','#d54134')+
    path('M154 282 Q261 323 383 269 Q396 267 401 277 Q266 342 159 300Z','#f8683e')+
    stroke('M290 308 Q307 320 307 331 M303 305 Q318 317 319 328','#ffca55',6)+
    outline('M364 291 Q379 272 400 282 Q422 295 402 317 Q372 326 364 291Z','#ee563a',4)
  const cap=group(258,116,1,
    outline('M-141 -3 Q-171 -19 -162 -38 Q-154 -62 -112 -74 Q-58 -94 10 -97 C74 -103 139 -88 146 -51 Q151 -21 110 5 L93 26 L-117 25Z','#245575')+
    path('M-154 -34 Q-103 -52 -13 -60 Q87 -70 129 -53 C114 -90 56 -95 3 -91 Q-125 -79 -154 -34Z','#3d7891')+
    stroke('M-124 -55 Q-75 -77 -14 -81','#78a8ad',5)+
    outline('M-137 -5 Q-17 -24 114 -10 L104 21 Q-19 4 -140 26Z','#183b58',5)+
    path('M-135 -3 Q0 -20 111 -6 L109 3 Q-2 -10 -135 8Z','#ef9345')+
    outline('M82 17 Q49 72 -80 58 C-122 57 -173 43 -180 27 Q-186 14 -132 10 Q-24 3 82 17Z','#193a52',5)+
    path('M-168 28 Q-82 10 70 20 Q49 37 -54 38 Q-138 42 -168 28Z','#36627b')+
    stroke('M-158 35 Q-54 72 64 33','#ffcb66',4)+
    dot(102,8,10,gold,ink,3)+badge(-42,-27,1.72),-8)
  const letter=mail(126,341,1.36,-16)
  const nearWing=outline('M192 299 C164 276 143 298 153 323 Q165 352 209 355 Q238 353 223 340 Q244 339 224 321Z','#2c526b',5)+
    path('M159 308 Q181 289 204 316 Q185 308 180 315 L198 334 Q172 328 159 308Z','#517e8f')
  return svg('0 0 590 505',round(feather+feet+scarfTail+body+wing+strap+bag+head+face+cap+scarf+letter+nearWing),klass)
}

function cloud(x,y,k,flip=false) {
  const d='M-128 0 Q-139 -11 -104 -16 Q-91 -53 -53 -41 Q-41 -90 18 -75 Q43 -70 57 -41 Q85 -49 100 -24 Q130 -29 140 -8 Q207 4 91 4 H-98Z'
  return group(x,y,flip?-k+' '+k:k,path(d,'#fffcdf')+
    path('M-118 -5 Q-86 -22 -60 -12 Q-29 -41 1 -26 Q33 -48 65 -24 L84 -14 Q113 -22 138 -3 Q123 4 -118 -5Z','#e0f2dc')+
    oval(-159,6,32,4,'#fffbe6')+oval(104,15,48,4,'#e2f2da'))
}

export function pine(x,y,k,c='#237763',shade='#176254'){
  return group(x,y,k,box(-3,-30,6,32,2,'#936344')+path('M0 -100 L16 -60 10 -61 25 -35 17 -37 31 -11 Q0 0 -31 -11 L-18 -36 -25 -33 -10 -60 -16 -57Z',c)+
    path('M0 -100 L16 -60 10 -61 25 -35 17 -37 31 -11 3 -6 L7 -24 -2 -21 0 -46 -7 -43 0 -57Z',shade))
}

function peak(x,y,k,c='#71afbb',shade='#589bad'){
  return group(x,y,k,
    path('M-200 10 L-48 -164 -35 -163 -10 -197 2 -201 34 -145 54 -139 180 10Z',c)+
    path('M1 -199 L-18 -81 14 -104 32 -55 27 -83 103 0 180 10 54 -139 34 -145Z',shade)+
    path('M-90 -115 L-48 -164 -35 -163 -10 -197 2 -201 34 -145 54 -139 82 -104 36 -125 14 -113 2 -149 -14 -132 -24 -145 -34 -117 -47 -131Z','#f9f9e4')+
    path('M2 -201 L1 -149 15 -114 34 -125 77 -106 54 -139 34 -145Z','#bee1db'))
}
export function house(x,y,k,roof='#dd5531',w=0){
  return group(x,y,k,
    oval(0,1,46,6,'#43775e')+
    box(-31,-46,59,46,1,'#fff1c4')+box(4,-44,24,44,0,'#e8bf8c')+
    box(11,-69,8,26,1,'#f6deaa')+box(9,-70,12,5,1,roof)+
    path('M-31 -41 L-13 -65 6 -41Z','#fff5ce')+
    path('M-14 -68 L21 -67 39 -39 3 -41Z',roof)+stroke('M-37 -41 L-13 -68 7 -40','#984c36',5)+
    box(-23,-23,12,23,5,'#376375')+box(-6,-23,7,10,1,'#397685')+box(12,-24,8,12,1,'#397685')+
    dot(-14,-43,5,'#468492','#edaf65',2)+
    (w?stroke('M-24 -30 h22 M11 -28 h10',roof,5):''))
}

function balloon(x,y,k,c){
  return group(x,y,k,round(stroke('M-17 25 L-7 51 H8 L17 25 M0 27 V51','#996048',2)+
    box(-8,49,16,11,3,'#975736')+box(-9,47,18,5,1,'#d68a42')+
    path('M-12 33 Q-43 6 -41 -22 C-37 -79 42 -76 42 -22 Q44 3 13 33Z',c)+
    path('M-7 32 Q-65 -58 0 -62 Q-26 -44 -3 32 M7 32 Q63 -57 0 -62 Q26 -43 3 32Z','#fff0c2')+
    box(-13,30,26,6,2,'#965341')+path('M24 -52 Q55 -35 34 7 L13 32 H-12 Q33 -2 24 -52Z','#584048','none',1,'opacity=".14"')))
}

export function mailbox(x,y,k){
  return group(x,y,k,round(box(-6,-50,12,50,2,'#975336',ink,2)+
    path('M-21 -49 V-73 Q-21 -96 4 -96 H23 Q43 -96 43 -73 V-49Z','#cd3929',ink,3)+
    path('M-31 -49 V-73 C-31 -102 8 -103 8 -74 V-49Z','#f35d3a',ink,3)+
    box(-25,-78,27,6,3,ink)+stroke('M17 -66 V-99 H34 V-90 H17','#ffc856',5)+
    box(-35,-53,83,8,3,'#904627',ink,2)+group(-12,-63,.20,mail())))
}

function postHouse(){
  const windows=range(4).map(i=>group(46*i-59,0,1,box(-12,-67,25,45,11,'#3b7080','#eeeece',4)+stroke('M0 -63v41 M-12 -46h24','#f7ebc5',3)+box(-15,-26,31,6,1,'#a05332'))).join('')
  const tower=box(-36,-148,72,145,0,'#f9dda4')+box(19,-146,18,145,0,'#e5b77e')+
   box(-39,-161,81,20,2,'#784932')+box(-35,-186,70,31,1,'#ffedc7')+
   range(4).map(i=>box(-28+i*15,-181,9,20,4,'#36758c')).join('')+
   path('M-47 -184 Q-17 -207 -2 -247 Q8 -220 47 -184Z','#cc4932')+
   path('M-42 -188 Q-17 -209 -2 -247 L3 -190Z','#fb6740')+
   stroke('M-2 -245v-39',ink,4)+path('M0 -283 L33 -274 0 -265Z','#e34e34')+
   dot(-3,-104,24,'#fff7d4','#a64f2d',6)+stroke('M-3 -119v16 l9 4',ink,3)+dot(-3,-104,3,ink)
  return round(
    box(-109,-87,219,87,2,'#ffebba')+box(94,-92,32,92,1,'#e7b176')+
    path('M-131 -77 L-92 -139 H93 L140 -77Z','#da452b')+
    path('M-120 -87 L-91 -139 H94 L130 -87Z','#ee5b32')+
    range(4).map(i=>stroke('M'+(-96-i*8)+' '+(-130+i*11)+' h'+(202+16*i),'#ff8952',2)).join('')+
    group(59,-68,.77,tower)+windows+
    box(-75,-109,69,109,0,'#fff1b9')+
    path('M-78 -109 L-40 -149 0 -109Z','#ffe2a4')+
    stroke('M-92 -103 L-41 -154 10 -103','#9d4329',11)+stroke('M-92 -109 L-41 -160 10 -109','#f34e2d',7)+
    badge(-41,-105,.86)+box(-64,-61,46,61,21,'#296374','#dca369',6)+
    stroke('M-41 -55v55 M-63 -36 h44','#ffce7b',3)+
    box(-79,-89,77,22,3,'#a3452b')+label(-40,-73,cream,14,'POST')+
    box(-76,-7,72,8,1,'#bd7142')+box(-84,0,89,6,2,'#db9b62')
  )
}
const rnd=(i,z=0)=>{const a=Math.sin(i*19.335+z*321.3)*1831.522;return a-Math.floor(a)}
function forest(count,x,y,w,k,far=0){
  return range(count).map(i=>pine(x+w*i/count,y+rnd(i,3)*40,(.35+.76*rnd(i,5))*k,far?'#47958a':'#277866',far?'#328a80':'#14685c')).join('')
}
function flower(x,y,k,c){
  return group(x,y,k,stroke('M0 12l2 -12 M1 8l-6 -4 M0 10l5 -4','#467942',2)+range(5).map(i=>group(2,0,1,oval(0,-3.2,2.5,3.3,c),i*72)).join('')+dot(2,0,2.4,'#ffab2d'))
}
function blossoms(x,y,w,h,n,k) {
  return range(n).map(i=>flower(x+w*rnd(i,1),y+h*rnd(i,6),k*(.4+.6*rnd(i,4)),['#ffefb7','#fffbe2','#ffd653','#ff9170'][i%4])).join('')
}
export function landscape(){
  const sky='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#66c4e5"/><stop offset=".49" stop-color="#bdebe8"/><stop offset=".75" stop-color="#fff099"/></linearGradient><linearGradient id="grass" x2=".02" y2="1"><stop stop-color="#aace5b"/><stop offset="1" stop-color="#5da551"/></linearGradient></defs>'+box(0,0,1600,960,0,'url(#sky)')+
    cloud(40,136,1.21)+cloud(530,64,.69)+cloud(1123,165,.82)+cloud(1585,250,1.8)+
    cloud(119,487,2.2)+cloud(502,512,1.34)+cloud(870,441,1.27)+cloud(1413,496,2.2)+cloud(945,525,1.9,true)+
    balloon(192,262,.9,red)+balloon(1481,166,.68,'#ef9034')+balloon(806,425,.48,red)+
    stroke('M-20 320 Q100 355 171 302 C262 245 124 204 144 298 M720 203 Q648 78 826 95 Q950 114 870 180 Q827 205 809 157 Q780 60 1015 -25','white',4,'stroke-dasharray="11 15" opacity=".8"')+
    group(827,100,.74,path('M-41 1 L43 -23 7 27 -5 9 -14 21 -14 4Z','#fffbe5','#398aa3',3)+path('M-14 5 L43 -23 -4 11 -14 21Z','#73bbc6'),17)+
    sparkle(666,121,.7)+sparkle(1552,362,.75)+sparkle(267,149,.56)+sparkle(96,392,.85)+
    range(6).map(i=>group(824+105*rnd(i),278+65*rnd(i,2),.65+.4*rnd(i,3),stroke('M-11 -5 Q0 -5 0 3 Q4 -5 13 -5','#548ca2',3.4),i%2?-12:17)).join('')
  const mountains=peak(36,707,1.34)+peak(267,699,1.15)+peak(1377,685,1.44)+peak(1595,712,1.3)+peak(846,690,.73)+
    path('M0 560 Q233 493 496 631 Q795 541 929 630 Q1234 520 1600 591 V960 H0Z','#77bbb0')+
    path('M0 628 Q205 564 523 641 T1045 642 Q1250 565 1600 606 V960 H0Z','#64ad92')+
    forest(42,0,655,1600,.62,1)+range(15).map(i=>house(565+i*42,690-rnd(i)*40,.4+.35*rnd(i,4),i%2?'#d96939':'#4d8790')).join('')+
    path('M0 677 Q244 611 498 667 T1000 663 Q1315 580 1600 618 V960 H0Z','#9ccd73')+
    path('M340 693 Q561 668 980 679 L1360 883 1120 960H202Z','#60bec5')+
    range(25).map(i=>oval(465+535*rnd(i,8),692+118*rnd(i,2),5+rnd(i,9)*33,2,'#bfe7cf')).join('')
  const town=forest(13,0,740,393,1.23)+forest(21,1049,712,634,1.38)+
    path('M691 785 Q915 705 1145 692 Q1370 645 1600 644 V960 H730Z','#98c55b')+
    house(944,732,.8)+house(1045,710,1.05,'#377a80')+
    group(1275,732,1.03,postHouse())+
    house(1514,723,1.35,'#dd5632',1)+house(1440,733,.92,'#418089')+
    pine(1093,755,1.47)+pine(1136,757,.92)+pine(1416,762,1.37)+pine(1516,789,1.66)+pine(1576,776,2.28)+
    path('M726 810 Q804 717 1017 745 Q1246 767 1600 718 V960 H812Z','url(#grass)')+
    path('M1268 738 Q999 798 1366 827 Q1502 853 1305 960 H972 Q1426 880 1234 855 Q932 784 1233 738Z','#f6d384')+
    path('M1234 738 Q979 784 1231 853 Q1367 892 954 961 H899 Q1351 887 1209 860 Q984 796 1213 738Z','#ffe8a4')
  const ground=path('M0 684 Q230 659 630 766 T1203 960 H0Z','#91bd58')+
    house(95,741,1.4)+house(193,737,.93,'#467382',1)+house(259,750,.77)+pine(17,802,2.13)+pine(234,786,1.01)+
    path('M0 751 Q368 725 627 806 Q785 858 1143 960 H0Z','url(#grass)')+
    path('M0 824 Q233 755 459 839 Q616 904 739 960 H0Z','#458e54')+
    path('M0 895 Q290 844 502 960 H0ZM1285 960 Q1493 801 1600 832V960Z','#28755b')+
    blossoms(0,802,450,148,56,1.6)+blossoms(1440,816,160,126,30,1.65)+blossoms(999,775,181,74,17,1.05)+
    group(130,875,1.73,mailbox(0,0,1),-6)+
    pine(1630,902,2.17)+pine(1565,946,1.69)
  return svg('0 0 1600 960',round(sky+mountains+town+ground),'landscape',true)
}
