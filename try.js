/* Things to try: a messy studio to poke at. Fifteen things from the portfolio and the CV, four secrets
   (one per case study), and Little H for hints. The list in the page works without this file; the
   picture is only drawn when the frame comes near. Needs crew.js. */
(() => {
const tg=document.querySelector('.tg');if(!tg||!window.HPCrew)return;
const $=(s,r=tg)=>r.querySelector(s),$$=(s,r=tg)=>[...r.querySelectorAll(s)];
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('calm');
const LH=n=>`assets/mood/lh/${n}.webp`,live=t=>{$('#tg-live').textContent=t};
tg.classList.add('js');let built=false;
new IntersectionObserver(en=>{const on=en.some(e=>e.isIntersecting);if(on&&!built){built=true;build()}tg.classList.toggle('live',on)},{rootMargin:'700px'}).observe($('#tg-scene'));
function build(){
let seed=11;const rnd=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;const face=HPCrew.makeFace(rnd);
const K='#17181d';
const R=(x,y,w,h,f,r=0,c='s',e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" class="${c}" ${e}/>`;
const C=(x,y,r,f,c='s',e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" class="${c}" ${e}/>`;
const El=(x,y,a,b,f,c='s')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" class="${c}"/>`;
const D=(d,f='none',c='s',e='')=>`<path d="${d}" fill="${f}" class="${c}" ${e}/>`;
const T=(x,y,t,z,f=K,a='middle',ff='Chivo',w=900)=>`<text x="${x}" y="${y}" font-size="${z}" font-family="${ff}" font-weight="${w}" fill="${f}" text-anchor="${a}">${t}</text>`;
const E=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rot=(a,x,y,s)=>`<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
const crew=(k,x,y,s=1,a=0,o={},cls='')=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s}) translate(-50 -174)"><g class="tgc bx ${cls}">${HPCrew.arms(HPCrew.T[k][1])}${HPCrew.T[k][0]}${face(HPCrew.T[k][1],{glasses:false,...o})}</g></g>`;
const hits={};const hot=(id,s,x,y,r=46)=>{hits[id]=[x,y,Math.max(r,46)];return`<g class="hot" data-id="${id}">${s}</g>`};
/* time in Markham */
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(a=>[a.type,a.value]));return{h:+p.hour,m:+p.minute}};
const t12=()=>{const{h,m}=now();return`${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'am':'pm'}`};
const isNight=(()=>{const h=now().h;return h>=18||h<7})();
/* ---- the things ---- */
const O={
 five:crew('marker',340,500,.98,-3,{mouth:0,blush:true},'cf')+crew('sticky',430,512,.98,0,{mouth:2},'cf')+crew('nib',512,500,.92,3,{mouth:0},'cf'),
 plane:`<g class="plane bx">${D('M112 150L196 112 172 184 150 160z','#fff')}${D('M150 160L196 112 138 152 140 182z','#cfe3f5')}</g>`,
 key:`<ellipse cx="536" cy="790" rx="74" ry="16" fill="rgba(60,20,10,.25)"/>`+R(470,704,132,92,'#c08a12',20)+`<g class="cap">${R(470,682,132,96,'#ffc857',20)}${R(486,692,100,68,'#ffe09a',14,'')}${T(536,746,'A',56)}</g>`,
 letter:`<g class="env pop">${`<g class="sheet pop">${R(226,770,104,74,'#fff',3)}${T(238,800,'Dear you,',24,'#0d74ce','start','Caveat',700)}${D('M240 814h70M240 828h48','none','s','stroke-width="2"')}</g>`}${D('M214 786h128v64H214z','#f7d9c9')}${D('M214 786l64 38 64-38','none')}${C(278,822,9,'#e8413a')}</g>`,
 clock:`<g class="ck bx">${C(640,112,52,'#e8413a')}${C(640,112,42,'#fff')}${E(12,i=>`<path d="M640 76v7" transform="rotate(${i*30} 640 112)" class="s" stroke-width="2.500"/>`)}<path id="tg-hh" d="M640 112v-20" class="s" stroke-width="6"/><path id="tg-mm" d="M640 112v-31" class="s" stroke-width="4"/>${C(640,112,4,K)}</g>`+T(640,186,'MARKHAM',14,K,'middle','Chivo Mono',700),
 board:D('M276 0v44M556 0v44','none')+R(250,42,332,130,'#1c1e25',10)+T(266,68,'✈ DEPARTURES',16,'#ffc857','start','Chivo Mono',700)+T(266,92,'HP1  LONAVALA    Departed',14.500,'#fff','start','Chivo Mono',700)+T(266,113,'HP2  KINGSVILLE  Departed',14.500,'#fff','start','Chivo Mono',700)+E(10,i=>R(265+i*30,124,27,36,'#363a45',4,'')+`<text class="fl" x="${278.5+i*30}" y="150" font-size="22" font-family="Chivo Mono" font-weight="700" fill="#ffc857" text-anchor="middle">${'NEXT: ????'[i]}</text>`+D(`M${265+i*30} 142h27`,'none','','stroke="#1c1e25" stroke-width="2"')),
 eyes:`<g class="peep bx pop">${C(432,612,13,'#fff')}${C(462,612,13,'#fff')}<g class="pp">${C(432,612,5.500,K,'')}${C(462,612,5.500,K,'')}</g></g>`,
 book:`<g transform="translate(190 74) scale(.85)">`+D('M1252 498l16-64q38-14 70 2 34-16 72-2l16 64q-46-12-88 2-42-14-86-2z','#7b3f25')+D('M1262 490l14-60q32-10 62 4v58q-38-12-76-2z','#fffaf0')+D('M1414 490l-14-60q-32-10-62 4v58q38-12 76-2z','#fffaf0')+D('M1282 446q22-6 42 2M1279 459q22-6 45 2M1276 472q24-6 48 2','none','s','stroke-width="2"')+C(1376,452,13,'#6cc183','s','stroke-width="2"')+D('M1356 474q20-6 44-1','none','s','stroke-width="2"')+`<g class="pg">${D('M1338 434q30-14 62-4l14 60q-38-10-76 2z','#fffaf0')}${T(1374,466,'✈',26)}</g></g>`,
 card:`<g class="bc bx">${rot(-16,850,566,R(812,542,78,48,'#fff',4)+T(851,564,'HERAMB',13)+T(851,580,'say hi',15,'#d9481f','middle','Caveat',700)+`<g class="bk">${R(812,542,78,48,'#17181d',4)}${E(16,i=>[0,2,3,5,7,8,10,13,15].includes(i)?R(836+(i%4)*8,550+(i/4|0)*8,7,7,'#fff',0,''):'')}</g>`)}</g>`,
 receipt:`<clipPath id="tg-rc"><path d="M1270 570h120v290h-120z"/></clipPath><g clip-path="url(#tg-rc)"><g class="rcp">${D('M1273 470h110v282l-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10-11-10-11 10z','#fff')}${T(1328,600,'MY RECEIPT',12.500,K,'middle','Chivo Mono',700)}${[['25%','faster'],['20%','less rework'],['+7%','engaged'],['+15%','onboard']].map((a,i)=>T(1280,624+i*22,a[0],12.500,K,'start','Chivo Mono',700)+T(1377,624+i*22,a[1],10,K,'end','Chivo Mono',400)).join('')}${D('M1282 706h92','none','s','stroke-dasharray="4 5" stroke-width="2"')}${T(1328,728,'THANK YOU',12,K,'middle','Chivo Mono',700)}${T(1328,560,'5+ YRS',12.500,K,'middle','Chivo Mono',700)}${T(1328,540,'TOTAL',12.500,K,'middle','Chivo Mono',700)}</g></g>`,
 term:R(1128,470,34,26,'#8b909b')+R(1100,490,90,10,'#8b909b',3)+R(1036,322,216,152,'#e9e6dc',12)+R(1048,334,192,124,'#17181d',5)+T(1058,356,'~/hack-utd',13,'#7dd3fc','start','Chivo Mono',700)+T(1058,376,'$ ./results',14,'#fff','start','Chivo Mono',700)+`<text class="tl" x="1058" y="398" font-size="13" font-family="Chivo Mono" fill="#a9b0bd">judging… 100%</text><text class="tl" x="1058" y="424" font-size="19" font-family="Chivo Mono" font-weight="700" fill="#ffc857">1st place!</text>`+R(1058,434,10,15,'#6cc183',0,''),
 swit:R(1366,258,74,116,'#fff',10)+T(1403,280,'CREATIVE',11.500)+T(1403,366,'ATS',12.500)+R(1387,288,32,64,'#d6d1c4',16)+`<g class="kn">${C(1403,304,14,'#ff8a65')}</g>`,
};
Object.assign(O,{
 people:C(587,258,20,'#d23f16')+T(587,265,'H',19,'#fff')+C(624,258,20,'#0a75c8')+T(624,265,'R',19,'#fff')+C(606,290,20,'#0d7f43')+T(606,297,'D',19,'#fff')+`<g class="pal pop">${D('M600 302l9 34 9-13 15-2z','#d23f16')}${R(572,338,74,24,'#d23f16',6)}${T(609,355,'Heramb',15,'#fff')}</g>`,
 noodle:D('M932 268l28-38M940 270l34-32','none','s','stroke-width="7"')+D('M932 268l28-38M940 270l34-32','none','','stroke="#e2b077" stroke-width="3" stroke-linecap="round"')+D('M888 270q4-16 13-5 6-15 14-2 8-13 14 2 7-9 10 5','none','s','stroke-width="11"')+D('M888 270q4-16 13-5 6-15 14-2 8-13 14 2 7-9 10 5','none','','stroke="#0d99ff" stroke-width="6" stroke-linecap="round"')+D('M882 268h64q-2 28-19 28h-26q-17 0-19-28z','#e8413a')+D('M889 278h50','none','','stroke="#fff" stroke-width="3" stroke-dasharray="7 5"')+`<path class="nd" pathLength="1" d="M906 268C850 236 846 352 892 350" fill="none" stroke="#0d99ff" stroke-width="6" stroke-linecap="round"/><g class="ndc">${R(892,335,132,30,'#0b66c3',7)}${T(958,356,'# Next frame',16,'#fff')}</g>`,
 tour:D('M700 392v50','none')+`<g class="sw bx">${R(694,438,12,11,'#ffc857',2)}${C(700,474,27,'#ffc857')}${C(700,474,20,'#fff')}${T(700,481,'30',18)}</g>`,
});
const SEC={
 paws:`<ellipse cx="116" cy="800" rx="104" ry="30" fill="#3f6fb0" class="s"/><ellipse cx="116" cy="790" rx="82" ry="20" fill="#7fa8dc" class="s"/><g class="tail">${D('M182 778q34-8 28-40','none','s','stroke-width="12"')}${D('M182 778q34-8 28-40','none','','stroke="#c98a4b" stroke-width="7" stroke-linecap="round"')}</g>${D('M60 790q-8-52 60-54 68 2 68 54-60 16-128 0z','#c98a4b')}${D('M46 776q-14-44 26-48 38 2 32 42-4 24-34 24-20 0-24-18z','#c98a4b')}${D('M50 740q-22 0-20 30 8 18 22 2zM98 738q22 0 18 30-8 14-20 2z','#7a4a2b')}${D('M60 758q6 5 12 0M82 758q6 5 12 0','none')}${El(76,772,8,6,K,'')}${T(150,730,'z',24,K,'middle','Caveat',700)}`,
 cyber:D('M52 404v-84h92M52 340l20-20','none','s','stroke-width="6"')+D('M52 404v-84h92M52 340l20-20','none','','stroke="#ffc857" stroke-width="2.5"')+R(38,396,34,12,'#ffc857',2)+`<g class="hook">${D('M126 320v26','none')}${R(112,346,28,20,'#ff8a65',2)}</g>`,
 hive:R(146,436,52,82,'#e9e6dc',2)+E(9,i=>R(152+(i%3)*15,444+(i/3|0)*22,10,14,'#56627e',1,'lit','stroke="#17181d" stroke-width="1.500"'))+R(165,506,14,12,K,0,''),
 elder:`<g class="wt bx">${R(1386,404,34,98,'#4b3f72',10)}${R(1377,428,52,50,'#17181d',12)}${T(1403,461,'SOS',15,'#ff8a65')}</g>`,
};
/* ---- the room ---- */
const floor=(a,b)=>R(a,640,b-a,220,'#dba267',0,'')+[640,684,740,804].map(y=>D(`M${a} ${y}H${b}`,'none','','stroke="#b97f45" stroke-width="3"')).join('')+E(12,i=>{const r=i%3,x=[60,190,330,480,610,720,830,960,1090,1220,1340,1440][i];return x>a&&x<b?D(`M${x} ${[640,684,740][r]}v${[44,56,64][r]}`,'none','','stroke="#b97f45" stroke-width="3"'):''});
const book=(x,y,w,h,f)=>R(x,y-h,w,h,f,2)+(w>13?D(`M${x+3} ${y-h+12}h${w-6}`,'none','','stroke="#17181d" stroke-width="2"'):'');
const ball=(x,y)=>`<g transform="translate(${x} ${y}) rotate(${x%90})">${D('M-13-3l5-9 9-1 9 6 3 10-7 9-11 2-8-7z','#fff')}${D('M-8-12l5 9 13-3M-3-3l-4 10M-3-3l8 14','none','s','stroke-width="2"')}</g>`;const lights=(a,b)=>D(`M${a} 14q${(b-a)/4} 52 ${(b-a)/2} 6t${(b-a)/2}-6`,'none','s','stroke-width="2.500"');
const L=()=>R(0,0,750,640,'#a9d8cf',0,'')+E(60,i=>D(`M${30+(i%12)*64+(i/12|0)%2*32} ${50+(i/12|0)*108}l6 8M${36+(i%12)*64+(i/12|0)%2*32} ${50+(i/12|0)*108}l-6 8`,'none','','stroke="#8fc6bb" stroke-width="3" stroke-linecap="round"'))+R(0,566,750,74,'#86bfb4',0,'')+D('M0 566h750M0 626h750','none')+floor(0,750)
 // wall art
 +rot(-4,350,270,`<g id="tg-poster">${R(272,196,150,140,'#fff',2)}${T(347,226,'button_v1',16,K,'middle','Caveat',700)}<g class="bad">${R(300,244,94,34,'#ececec',17,'')}${T(347,267,'Sign up',16,'#cfcfcf')}${T(347,308,'1.6:1 fails ✕',14,'#c4302b')}</g><g class="good">${R(300,244,94,34,K,17,'')}${T(347,267,'Sign up',16,'#fff')}${T(347,308,'18.4:1 AAA ✓',14,'#1f7a4d')}</g>${C(347,202,6,'#e8413a')}</g>`)
 +rot(3,508,250,R(448,196,122,112,'#c98d52',2)+R(458,206,44,40,'#ffe28a',0)+R(512,210,46,32,'#fff',0)+R(464,256,36,42,'#cfe3f5',0)+R(510,252,48,44,'#f9c9d3',0)+D('M518 222h34M518 232h22M470 268h24M470 278h24M470 288h14','none','s','stroke-width="2"')+T(480,232,'ship!',17,K,'middle','Caveat',700)+D('M520 284l14-20 10 12 8-8','none','s','stroke-width="2.500"'))
 // shelf
 +R(26,190,190,454,'#a5622f',4)+R(38,202,166,430,'#7a4421',0)+[300,410,520].map(y=>R(32,y,178,12,'#c67d43',0)).join('')
 +book(44,300,18,74,'#e8413a')+book(62,300,12,62,'#ffc857')+book(74,300,22,80,'#2b8fe8')+book(96,300,14,58,'#fff')+rot(14,120,300,book(112,300,16,72,'#6cc183'))+R(150,262,46,38,'#ff8a65',4)+D('M158 262q15-24 30 0','none')+D('M173 256q-18-34-6-44 12 14 6 44zM175 256q16-28 24-26 0 18-24 26z','#4f9e5f')
 +R(156,372,42,38,'#fff',2)+D('M160 404l12-16 9 9 6-5 8 12','none','s','stroke-width="2.500"')+C(184,384,4,'#ffc857','s','stroke-width="2"')
 +C(84,474,28,'#8ccbea')+D('M66 458q18 2 14 16t14 20M98 452q-8 10 8 18','none','s','stroke-width="2.500"')+D('M62 504q22 14 46 0M85 504v14M70 518h30','none')
 +R(46,556,70,74,'#ffc857',4)+R(64,574,34,16,'#fff',2)+T(81,587,'misc',11)+R(126,568,66,62,'#e9e6dc',4)+R(142,584,34,16,'#fff',2)+T(159,597,'misc 2',9)
 +hot('cyber',SEC.cyber,92,360,40)+hot('hive',SEC.hive,172,476,38)
 +hot('plane',O.plane,154,150,48)+R(36,136,84,54,'#d9a86c',3)+D('M36 154h84M70 136v18h16v-18','none')+crew('eraser',74,140,.62,0,{mouth:1})
 +hot('board',O.board,415,108,70)+hot('clock',O.clock,640,112,60)
 // sofa and crew
 +D('M282 560V424q0-34 34-34h262q34 0 34 34v136z','#d9536f')+hot('five',O.five,446,420,60)+D('M446 470v0','none')+R(268,592,358,42,'#241417',6,'')+hot('eyes',O.eyes,447,612,40)
 +R(290,498,314,64,'#ef7f95',18)+D('M446 500v60','none')+R(258,450,48,146,'#ef7f95',22)+R(588,450,48,146,'#ef7f95',22)+R(296,558,302,34,'#d9536f',8)+R(276,594,16,46,'#7a4421',3)+R(602,594,16,46,'#7a4421',3)+rot(-10,572,500,R(550,470,46,44,'#ffc857',10)+T(573,500,'#',22))
 // ladder + brush
 +D('M672 344l-30 356M728 344l30 356M668 392h64M664 446h72M659 502h82M655 560h90M650 622h100','none','s','stroke-width="13"')+D('M672 344l-30 356M728 344l30 356M668 392h64M664 446h72M659 502h82M655 560h90M650 622h100','none','','stroke="#e2b077" stroke-width="7" stroke-linecap="round"')+R(660,334,80,16,'#e2b077',4)+hot('people',O.people,606,268)+hot('tour',O.tour+'<image class="lhrun" x="-190" y="450" width="170" height="170"/>',700,472)+crew('brush',700,336,.86,5,{mouth:0,blush:true},'up')
 // floor
 +crew('pencil',244,742,.98,-4,{mouth:3})+hot('letter',O.letter,268,806,50)
 +`<ellipse cx="500" cy="780" rx="218" ry="56" fill="#e8613c" class="s"/><ellipse cx="500" cy="780" rx="176" ry="42" fill="#ffd9a8" class="s"/><ellipse cx="500" cy="780" rx="128" ry="29" fill="#e8613c" class="s"/>`+E(9,i=>D(`M${318+i*3-(i>4?0:0)} ${800+i*5-(i>4?(i-4)*0:0)}l-12 4`,'none','s','stroke-width="2.500"')).slice(0,0)
 +hot('key',O.key,536,742,62)
 +hot('paws',SEC.paws,112,772,62)
 +crew('bucket',694,816,.62,0,{mouth:2})
 +ball(612,700)+ball(34,716)
 +lights(0,750)+E(9,i=>C(48+i*82,[30,40,38,28,22,12,10,10,12][i]+4,7,['#ffc857','#e8413a','#fff','#6cc183'][i%4],'s','stroke-width="2"'));
const R_=()=>R(750,0,730,640,'#f6bf94',0,'')+E(48,i=>C(790+(i%10)*76+(i/10|0)%2*38,60+(i/10|0)*112,3.500,'#e7a473',''))+D('M750 0h92q-22 34-4 70 20 30-8 58-26 34-2 66 24 34 4 72-26 26-6 62 14 30-10 58-14 26-2 60 8 30-4 60V566H750V0','#a9d8cf','')+R(746,300,46,266,'#a9d8cf',0,'')+D('M842 0q-22 34-4 70 20 30-8 58-26 34-2 66 24 34 4 72-26 26-6 62 14 30-10 58-14 26-2 60 8 30-4 60v68','none','','stroke="#ffd3ae" stroke-width="12" stroke-linecap="round"')
 +R(750,566,730,74,'#e5a273',0,'')+R(746,566,64,74,'#86bfb4',0,'')+D('M750 566h730M750 626h730','none')+floor(750,1480)
 // window
 +R(868,74,180,226,'#fffdf7',6)+R(882,88,152,196,isNight?'#25335f':'#a9dbf5',0)+(isNight?C(1000,122,17,'#ffeebc')+E(9,i=>C(894+(i*47)%130,100+(i*29)%70,1.800,'#fff','')):C(1000,122,18,'#ffc857')+D('M898 130q4-16 20-12 8-14 22-2 16-2 14 14z','#fff'))+D('M882 240q38-24 76-8t76-10v62H882z','#fff')+R(900,204,46,40,'#e8613c',0)+D('M894 206l29-26 29 26z','#7a4421')+R(914,218,14,14,isNight?'#ffe36b':'#cfe3f5',0)+D('M1000 246v-14M982 234l18-46 18 46z','#4f9e5f')+D('M958 88v196M882 186h152','none')+R(858,296,200,14,'#fffdf7',3)+hot('noodle',O.noodle,914,268)+R(1010,266,28,30,'#ff8a65',3)+D('M1024 266v-26M1024 252q-12 0-11-14M1024 256q12-2 11-16','none','','stroke="#17181d" stroke-width="13" stroke-linecap="round"')+D('M1024 266v-26M1024 252q-12 0-11-14M1024 256q12-2 11-16','none','','stroke="#6cc183" stroke-width="7" stroke-linecap="round"')
 // trophy shelf + poster
 +R(1096,206,214,14,'#a5622f',3)+D('M1116 220v18M1290 220v18','none')+D('M1120 142h42v20q0 20-21 20t-21-20zM1120 148q-16 0-12 16 4 10 16 8M1162 148q16 0 12 16-4 10-16 8M1141 182v12M1124 206v-12h34v12z','#ffc857')+T(1141,168,'1',20)+R(1182,150,66,54,'#fff',2)+R(1190,158,50,38,'#cfe3f5',0,'')+T(1215,183,'UX',20)+C(1280,180,25,'#6cc183')+C(1280,180,19,'none','','stroke="#fff" stroke-width="2.500" stroke-dasharray="5 4"')+T(1280,187,'EDU',13.500)
 +rot(2,1400,150,R(1336,64,120,166,'#2b57c9',2)+T(1396,150,'Aa',62,'#fff')+T(1396,186,'Heramb Sans',15,'#ffc857')+T(1396,210,'(not for sale)',15,'#fff','middle','Caveat',700))
 +hot('swit',O.swit,1403,316,56)
 +`<g transform="translate(1080 -6) rotate(180) scale(.74) translate(-50 -174)"><g class="tgc bx">${HPCrew.T.bulb[0]}</g></g>`+`<g transform="translate(1080 72)"><g class="tgc">${face([0,0,.72],{mouth:0,glasses:false})}</g></g>`
 // desk
 +R(916,520,22,206,'#7a4421')+R(1192,580,66,144,'#4a4f5c',5)+D('M1204 600h42M1204 614h42','none','','stroke="#17181d" stroke-width="4"')+C(1225,690,7,'#6cc183','s','stroke-width="2"')
 +D('M956 650h72l-10 78h-52z','#8fb7c9')+ball(976,644)+ball(1002,638)
 +R(1274,520,150,206,'#a5622f',4)+R(1284,640,130,36,'#c67d43',3)+R(1284,682,130,36,'#c67d43',3)+C(1349,658,5,'#ffc857')+C(1349,700,5,'#ffc857')+R(1284,532,130,40,'#2c1a10',3)
 +hot('receipt',O.receipt,1328,650,58)+R(1276,566,146,38,'#c67d43',4)+C(1300,586,5,'#ffc857')+C(1398,586,5,'#ffc857')
 +R(890,498,560,24,'#c67d43',5)
 // on the desk
 +hot('term',O.term,1144,398,72)+hot('book',O.book,1322,464,56)
 +R(1060,488,140,11,'#fffdf7',4)+D('M1072 493h116','none','','stroke="#17181d" stroke-width="2" stroke-dasharray="6 4"')
 +D('M940 498h52M966 496l-22-72 42-44','none','s','stroke-width="6"')+D('M968 366l40 34q-22 24-48 2-10-22 8-36z','#e8413a')+D('M962 404l-26 88h92l-20-90z','rgba(255,236,150,.4)','')
 +crew('mug',1004,502,.52,0,{mouth:0})
 +`<g transform="translate(22 0)">${hot('elder',SEC.elder,1403,452,40)}</g>`
 // chair
 +D('M1116 724v-60M1084 742q32-28 64 0M1116 716v28','none','s','stroke-width="8"')+C(1084,746,7,K)+C(1148,746,7,K)+C(1116,748,7,K)+R(1066,636,100,28,'#2b8fe8',12)+R(1072,532,88,92,'#2b8fe8',16)+D('M1116 624v12','none','s','stroke-width="8"')+D('M1076 540q40-20 80 0l12 74q-22 10-30 0l-4-24h-36l-4 24q-12 10-30 0z','#565c58')+D('M1104 540l-2 26M1128 540l2 26','none','','stroke="#ff8a65" stroke-width="4" stroke-linecap="round"')
 // plant with the card tucked in
 +D('M842 660q-66-54-56-124 54 32 56 124zM846 660q-34-90-4-150 36 60 4 150z','#4f9e5f')+hot('card',O.card,850,566,46)+D('M850 660q10-92 72-106 0 76-72 106zM844 660q-70-22-82-68 64 0 82 68zM852 662q36-48 78-44-12 44-78 44z','#6cc183')+D('M796 652h104l-14 88h-76z','#d9481f')+R(788,640,120,22,'#e8613c',5)
 // floor gang
 +`<g transform="translate(985 838)"><path d="M-64-14q6 12 18 12h92q12 0 18-12" fill="none" class="s" stroke-width="7"/>${C(-36,4,9,'#ffc857')}${C(36,4,9,'#ffc857')}</g>`+crew('mouse',985,834,.6,-6,{mouth:2,glasses:true},'up')+D('M900 800h-30M906 820h-44M900 840h-24','none','s','stroke-width="4"')
 +crew('cursor',1424,846,.72,4,{mouth:3})+crew('ruler',1216,846,.66,8,{mouth:1})
 +ball(1080,806)+ball(1160,836)
 +lights(750,1480)+E(9,i=>C(796+i*80,[30,40,38,28,22,12,10,10,12][i]+4,7,['#fff','#6cc183','#ffc857','#e8413a'][i%4],'s','stroke-width="2"'));
/* ---- list ---- */
const THINGS=[
['five','High five the crew','Hold out a hand. Try it ten times.',0,'Three of us are sitting around waiting for a hand.','Clap! Ten times is better.',446,345],
['key','Press A','One key fixes an unreadable button.',0,'It’s big, it’s yellow, and it’s asking for it.','Fixed: 1.6:1 is now 18.4:1.',536,672],
['term','Run the awards','A terminal that types out my wins.',0,'Somebody left the computer on.','HackUTD 2019: first place.',1144,310],
['board','Catch the next flight','It keeps flapping until it lands on you.',0,'Look up. Now boarding.','Next stop: your team?',415,258],
['clock','Check my local time','My real time in Markham, live.',0,'Tick. Tock. Need I say more?','',640,180],
['receipt','Read my receipt','My results, itemised. Tap a line.',0,'The drawer is sticking its tongue out.','Six results. No refunds.',1328,560],
['book','Turn the journal','One page for every place I’ve worked.',0,'It’s open on the desk. Bring a passport.','Next page: next city.',1322,428],
['swit','Flip me to plain','Creative desk or simple, ATS-friendly CV.',0,'For people who prefer black and white.','Plain CV mode. Still me.',1403,250],
['plane','Launch the plane','At night my note folds up and flies.',0,'I threw it. It landed somewhere high.','Loop the loop!',154,104],
['letter','Open the letter','Write your name and it’s for you.',0,'I swept something under the rug. Sorry.','Dear you, come on in.',268,690],
['card','Flip my card','Share it, save it or turn it over.',0,'The plant has been networking.','There’s a code on the back.',850,520],
['eyes','Find who’s watching','The crew’s eyes follow you.',0,'Don’t look under the sofa.','They saw you first.',447,592],
['people','Meet the team','Click a face in the top bar, then follow them.',0,'Three colourful faces, near the cork board.','Follow a teammate. Any teammate.',606,234],
['noodle','Pull a noodle','Point at a button and see where it goes.',0,'Somebody left lunch on the windowsill.','Connected. And delicious.',914,226],
['tour','Take the tour','Little H, four stops, about 30 seconds.',0,'It’s hanging about on the ladder. Tick tick.','Keep up! He’s quick.',700,436]];
const SECRET={paws:['Shh. He’s from PAWS.','A secret from the case study',116,722],cyber:['Lift that dashboard!','A secret from Cyberstruct',100,312],hive:['Lights on, floor by floor.','A secret from HiveBuilds',172,430],elder:['Help is on the way.','A secret from Elderly Watch',1425,398]};
/* ---- draw ---- */
const sc=$('#tg-scene'),mq=matchMedia('(max-width:760px)');
const left=L(),right=R_();hits.elder[0]+=22;const SN={paws:'Something asleep',cyber:'Something on the top shelf',hive:'Something on the middle shelf',elder:'Something by the journal'};const zone=side=>Object.entries(hits).filter(([,h])=>(h[0]>=750)==side).map(([k,h])=>`<circle class="hit" data-id="${k}" cx="${h[0]}" cy="${h[1]}" r="${h[2]}" fill="transparent"${SECRET[k]?` role="button" tabindex="0" aria-label="Secret: ${SN[k]}"`:''}/>`).join('');
sc.innerHTML=`<defs><clipPath id="tg-cl"><path d="M0 0h750v860H0z"/></clipPath><clipPath id="tg-cr"><path d="M750 0h730v860H750z"/></clipPath></defs><g id="tg-RR"><g class="cq" aria-hidden="true">${right}</g>${zone(true)}</g><g id="tg-LL"><g class="cq" aria-hidden="true">${left}</g>${zone(false)}</g><g id="tg-slab"></g><g id="tg-top" aria-hidden="true"></g>`;
let ph=null;const KK=750/730,pos=(x,y)=>ph&&x>=750?[(x-750)*KK,y*KK+880]:[x,y];
function layout(){const m=mq.matches;if(m===ph)return;ph=m;sc.setAttribute('viewBox',m?'0 0 750 1763':'0 0 1480 860');$('#tg-RR').setAttribute('transform',m?`translate(0 880) scale(${KK}) translate(-750 0)`:'');$('#tg-LL .cq').setAttribute('clip-path',m?'url(#tg-cl)':'');$('#tg-RR .cq').setAttribute('clip-path',m?'url(#tg-cr)':'');$('#tg-slab').innerHTML=m?R(-6,858,762,26,'#7a4421',0):'';$('#tg-top').innerHTML=''}
layout();mq.addEventListener('change',layout);
const hands=()=>{const{h,m}=now();$('#tg-hh').setAttribute('transform',`rotate(${(h%12)*30+m/2} 640 112)`);$('#tg-mm').setAttribute('transform',`rotate(${m*6} 640 112)`)};hands();
const VB={people:[562,232,94,84],noodle:[872,222,112,80],tour:[664,430,72,78],five:[296,322,300,190],key:[462,676,150,126],term:[1030,316,228,188],board:[246,36,340,140],clock:[584,56,112,112],receipt:[1264,590,130,170],book:[1248,432,156,70],swit:[1360,252,86,128],plane:[106,106,96,84],letter:[208,764,140,92],card:[800,534,100,66],eyes:[412,592,70,40]};
$$('#tg-list li').forEach(li=>{const k=li.dataset.k;$('.th',li).innerHTML=`<svg viewBox="${VB[k].join(' ')}">${O[k].replace(/ id="[^"]*"/g,'').replace(/clip-path="[^"]*"/g,'')}</svg>`});
/* ---- play ---- */
const done=new Set(),secs=new Set();let bt,hi=null,hl=0;const lhi=$('#tg-lhi');

const KEY='hp-tried';const save=()=>{const v=JSON.stringify([...done,...secs]);try{sessionStorage.setItem(KEY,v)}catch(e){}try{localStorage.setItem(KEY,v)}catch(e){}};
const mark=(id,first)=>{const li=$(`li[data-k="${id}"]`);li.classList.add('done');$('.it',li).setAttribute('aria-label',`${THINGS.find(t=>t[0]==id)[1]}, tried`)};
const count=()=>{$('#tg-n').textContent=done.size;$('#tg-sec').textContent=`Secrets found: ${secs.size} of 4`};
/* on phones the page scrolls, so bring the thing being played into view; on the board the frame is already there */
const show=id=>{if(!matchMedia('(max-width:900px)').matches)return;const r=$(`.hit[data-id="${id}"]`,sc).getBoundingClientRect();if(r.top<150||r.bottom>innerHeight-60)scrollTo({top:scrollY+r.top-innerHeight/2+r.height/2,behavior:still()?'auto':'smooth'})};

function bubble(x,y,a,b){[x,y]=pos(x,y);const w=Math.max(a.length*12.2,b.length*9)+36,W=ph?750:1480,h=b?66:46;x=Math.max(w/2+8,Math.min(W-w/2-8,x));y=Math.max(h+12,y);$('#tg-top').innerHTML=`<g id="tg-bub">${R(x-w/2,y-h-8,w,h,'#fff',14)}<path d="M${x-10} ${y-9.500}l10 14 10-14" fill="#fff" class="s"/><path d="M${x-9} ${y-10}h18" stroke="#fff" stroke-width="5"/><text x="${x}" y="${y-h+20}">${a}</text><text class="b2" x="${x}" y="${y-h+43}">${b}</text></g>`;clearTimeout(bt);bt=setTimeout(()=>$('#tg-top').innerHTML='',3600)}
const run=(g,ms=3100)=>{g.classList.remove('go');void g.getBoundingClientRect();g.classList.add('go','on');setTimeout(()=>g.classList.remove('go'),ms)};
function act(id,g){run(g);
 if(id=='five'){$$('.cf',g).forEach((c,i)=>setTimeout(()=>{c.classList.add('up','hop');setTimeout(()=>c.classList.remove('up','hop'),1500)},i*110))}
 if(id=='key')$('#tg-poster').classList.add('fixed');
 if(id=='board'){const f=$$('.fl',g),t='YOUR TEAM?';let n=0;const iv=setInterval(()=>{n++;f.forEach((e,i)=>e.textContent=n>i+5||still()?t[i]:'ABCDEFGHIJKLMNOPRSTUVWXYZ'[(n*7+i*5)%25]);if(n>16||still())clearInterval(iv)},75)}
 if(id=='tour'){const m=$('.lhrun',g);if(!m.getAttribute('href'))m.setAttribute('href',LH('fly'))}
 if(id=='swit'){g.classList.add('sw-on');sc.classList.add('ats');setTimeout(()=>{sc.classList.remove('ats');g.classList.remove('sw-on')},2400)}}
function tryIt(id,fromList){const g=$(`.hot[data-id="${id}"]`,sc);if(SECRET[id]){run(g);secs.add(id);const s=SECRET[id];bubble(s[2],s[3],s[0],s[1]);count();save();live(`${s[0]} ${s[1]}`);return}
 const a=THINGS.find(t=>t[0]==id),first=!done.has(id);act(id,g);if(id=='clock')hands();const line=id=='clock'?`It’s ${t12()} in Markham.`:a[5];bubble(a[6],a[7],a[1],line);done.add(id);mark(id);count();save();live(`${a[1]}. ${line}`);
 if(hi==id){hi=null;hl=0}
 if(first){const s=['Oh, you found that one.','Careful, that’s mine.','I was looking for that!','You’re good at this.','Don’t tell Heramb.'];$('#tg-say').textContent=done.size==15?'That’s everything! Now I have to tidy up.':s[done.size%5]}
 if(fromList)show(id);
 if(first&&done.size==15)setTimeout(party,1200)}
function party(){lhi.src=LH('cheer');$$('.tgc',sc).forEach((c,i)=>setTimeout(()=>c.classList.add('up','hop'),i*60));if(!still()){const W=ph?750:1480;$('#tg-top').innerHTML=`<g class="conf">${E(70,i=>`<rect x="${(i*137)%W}" y="0" width="14" height="22" fill="${['#e8413a','#ffc857','#2b8fe8','#6cc183','#9747ff'][i%5]}" stroke="#17181d" stroke-width="2" style="animation-delay:${(i%14)*.09}s"/>`)}</g>`;clearTimeout(bt);bt=setTimeout(()=>$('#tg-top').innerHTML='',4300)}}
sc.addEventListener('click',e=>{const g=e.target.closest('[data-id]');if(g)return tryIt(g.dataset.id);const c=e.target.closest('.tgc');if(c){c.classList.remove('hop');void c.getBoundingClientRect();c.classList.add('hop')}});
$('#tg-list').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;const a=THINGS.find(t=>t[0]==li.dataset.k);if(e.target.closest('.it'))tryIt(a[0],true)});
$('#tg-hint').onclick=()=>{const left=THINGS.filter(a=>!done.has(a[0]));if(!left.length){$('#tg-say').textContent='Nothing left. Go have a biscuit.';return}if(!hi||done.has(hi)){hi=left[0][0];hl=0}const a=THINGS.find(t=>t[0]==hi);hl++;if(hl==1)$('#tg-say').textContent=a[4];else{$('#tg-say').textContent='Fine. That one. Right there.';const q=pos(a[6],a[7]),x=q[0],y=Math.max(q[1],130),r=x>(ph?600:1330);clearTimeout(bt);$('#tg-top').innerHTML=`<g id="tg-arrow"><image href="${LH('wave')}" x="${r?x-170:x+20}" y="${y-110}" width="170" height="170"/><g class="n"><path d="M${x-14} ${y-66}h28v34h20l-34 36-34-36h20z" fill="#ffc857" class="s" stroke-width="4"/></g></g>`;bt=setTimeout(()=>$('#tg-top').innerHTML='',5000);show(hi)}};
$('#tg-again').onclick=()=>{done.clear();secs.clear();hi=null;hl=0;$$('.on,.done,.fixed').forEach(e=>e.classList.remove('on','done','fixed'));$$('.tgc.hop',sc).forEach(c=>c.classList.remove('up','hop'));$$('.it').forEach(b=>b.removeAttribute('aria-label'));count();try{sessionStorage.removeItem(KEY);localStorage.removeItem(KEY)}catch(e){}$$('.hot[data-id=board] .fl',sc).forEach((e,i)=>e.textContent='NEXT: ????'[i]);$('#tg-say').textContent='Right. Who messed it all up again?';lhi.src=LH('wave');$('#tg-top').innerHTML=''};
/* eyes under the sofa follow the pointer */
sc.addEventListener('pointermove',e=>{const p=$('.hot[data-id=eyes] .pp',sc),r=p.getBoundingClientRect(),a=Math.atan2(e.clientY-r.y,e.clientX-r.x);p.setAttribute('transform',`translate(${Math.cos(a)*6} ${Math.sin(a)*5})`)});
/* Reveal all: circle and name everything, secrets included. Nothing is struck out until it is tried. */
const NAME={five:'High five',key:'Press A',term:'Awards',board:'Next flight',clock:'Local time',receipt:'Receipt',book:'Journal',swit:'Plain CV',plane:'Plane',letter:'Letter',card:'Card',eyes:'Watching',people:'People',noodle:'Noodles',tour:'Tour',paws:'PAWS',cyber:'Cyberstruct',hive:'HiveBuilds',elder:'Elderly Watch'};
const tag=([k,[x,y]])=>{const w=NAME[k].length*12+30,up=['letter','paws','book','cyber','swit'].includes(k),ty=up?y-84:y+52,side=x>=750,cx=Math.max((side?750:0)+w/2+6,Math.min((side?1480:750)-w/2-6,x)),c=SECRET[k]?'#7a35d6':'#ffc857';return`<g class="tag"><circle cx="${x}" cy="${y}" r="46" fill="none" stroke="#fff" stroke-width="13"/><circle cx="${x}" cy="${y}" r="46" fill="none" stroke="${K}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="46" fill="none" stroke="${c}" stroke-width="5"/>${R(cx-w/2,ty,w,34,c,17)}${T(cx,ty+25,NAME[k],22,SECRET[k]?'#fff':K)}</g>`};
const allBtn=$('#tg-all');let open=false;
[['#tg-RR',true],['#tg-LL',false]].forEach(([g,side])=>$(g).insertAdjacentHTML('beforeend',`<g class="tags" data-side="${side}" aria-hidden="true"></g>`));
const reveal=on=>{open=on;allBtn.textContent=on?'Hide them':'Reveal all';$$('.tags',sc).forEach(g=>{g.innerHTML=on?Object.entries(hits).filter(([,h])=>String(h[0]>=750)==g.dataset.side).map(tag).join(''):''})};
allBtn.onclick=()=>{reveal(!open);if(!open)return;clearTimeout(bt);$('#tg-top').innerHTML='';$('#tg-say').textContent='Spoilers! Fine. Purple ones are secrets.';live('Everything is now circled and named in the picture.');if(matchMedia('(max-width:900px)').matches)scrollTo({top:scrollY+sc.getBoundingClientRect().top-70,behavior:still()?'auto':'smooth'})};
$('#tg-again').addEventListener('click',()=>reveal(false));
/* a press on something in the room plays it; anywhere else still drags the board */
sc.addEventListener('pointerdown',e=>{if(e.target.closest('[data-id],.tgc'))e.stopPropagation()});
sc.addEventListener('keydown',e=>{const g=e.target.closest('.hit');if(g&&(e.key=='Enter'||e.key==' ')){e.preventDefault();tryIt(g.dataset.id)}});
/* pick up where this visit left off (kept for next time only with the visitor's yes) */
let got=[];try{got=JSON.parse(localStorage.getItem(KEY)||sessionStorage.getItem(KEY)||'[]')}catch(e){}
if(Array.isArray(got)){got.forEach(k=>{if(SECRET[k])secs.add(k);else if(O[k]){done.add(k);mark(k);if(k=='key')$('#tg-poster').classList.add('fixed')}});count()}
}
})();
