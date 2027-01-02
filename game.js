'use strict';
{
const $=i=>document.getElementById(i),KS=Kit.sheet,popup=()=>!!document.querySelector('dialog[open]'),cv=$('game'),c=cv.getContext('2d'),TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const F=92;let R=35; // floor line, brush radius (the level sets it)
/* ---------- levels ---------- */
// zoom: how much bigger the room is. r: brush radius. mess: how much dirt. tap: a tap puts a toy away. ring: how clean before hints show. help: seconds before the right block bounces. ease: how much extra driving still counts as neat
const LEVELS=[{n:'Easy',age:'About 3 to 5',zoom:1,r:35,mess:1,tap:1,ring:.82,help:9,ease:1.5,text:'Tap toys to put them away, and blocks to drive to them. Lots of hints.'},
{n:'Medium',age:'About 6 to 8',zoom:1.32,r:24,mess:1.4,ring:.89,help:20,ease:1.3,text:'Bigger, messier rooms. The cat makes two messes.'},
{n:'Hard',age:'9 and up',zoom:1.5,r:19,mess:1.7,ring:.93,help:35,ease:1.25,text:'Biggest rooms, narrowest path, few hints.'}];
let V=LEVELS[0];

/* ---------- saved progress ---------- */
let save={done:{},stars:0,skin:0,mute:true,room:0,tre:{},v:1,bat:1,find:'mix',mix:0,abc:0,num:0,word:0,name:0,count:0,shape:0,miss:0,math:0,own:{},hat:0,walls:{},rugs:{},help:0,ev:0,pz:4,pzd:{},color:0,sup:0,lvl:0,clock:0,dark:0,lanes:0,best:{},jobs:{},far:0,snow:0,caps:1,animal:0,tune:1};
try{const raw=Saves.read('vroom1')||{};Object.assign(save,raw);if(!raw.tune)save.best=Object.fromEntries(Object.entries(save.best||{}).filter(([k])=>k[0]=='0')); // Medium and Hard rooms grew in 1.6.0, so their old times don't count
 if(save.v<2){save.mute=true;save.v=2}}catch(e){}
const keep=()=>Saves.write('vroom1',JSON.stringify(save));
// unfinished rooms and chores, so nobody loses their place. Kept apart from the stars, and each one is thrown away if it no longer fits
let wipAll=Saves.read('vroom-wip')||{};
const wipKeep=()=>Saves.write('vroom-wip',JSON.stringify(wipAll));
const wip={get:k=>{const o=wipAll[k];if(o&&o.l===save.lvl)return o;if(o)wip.drop(k);return null},set:(k,o)=>{wipAll[k]={...o,l:save.lvl};wipKeep()},drop:k=>{if(k in wipAll){delete wipAll[k];wipKeep()}},clear:()=>{wipAll={};wipKeep()}};
const flags=l=>l.map(q=>q.on?1:0).join(''),near2=n=>Math.round(n*100)/100;
// people coming from the old Claude page bring their progress in the link, after the #, so it never passes through a server. Every value is checked
// only known fields and sensible numbers get in, from the old link or from a backup
const take=o=>{const n=(v,a,b,z)=>Number.isInteger(v)&&v>=a&&v<=b?v:z,map=(q,ok,b)=>Object.fromEntries(Object.entries(q&&typeof q=='object'?q:{}).filter(([k,v])=>ok.test(k)&&Number.isInteger(v)&&v>=0&&v<=b));
  const c={done:map(o.done,/^[0-6]$/,1),tre:map(o.tre,/^([0-9]|1[01])$/,9999),own:map(o.own,/^(hats[1-5]|walls[1-6]|rugs[1-4])$/,1),walls:map(o.walls,/^[0-6]$/,6),rugs:map(o.rugs,/^[0-6]$/,4),pzd:map(o.pzd,/^[0-7]$/,1),stars:n(o.stars,0,99999,0),help:n(o.help,0,99999,0),hat:n(o.hat,0,5,0),room:n(o.room,0,6,0),pz:[4,6,9,12].includes(o.pz)?o.pz:4,lvl:n(o.lvl,0,2,0),clock:n(o.clock,0,1,0),dark:n(o.dark,0,1,0),lanes:n(o.lanes,0,1,0),best:map(o.best,o.tune?/^[0-2]-([0-6]|house)$/:/^0-[0-6]$/,99999),jobs:map(o.jobs,/^(house|endless|ride|mow|rake|laundry|car|snow|dishes|plants|hands|pet|bed|fold|pizza|company)$/,99999),far:n(o.far,0,99999,0),snow:n(o.snow,0,3,0),caps:n(o.caps,0,1,1),find:/^(mix|abc|num|word|name|miss|count|shape|math|color|sup|animal|off)$/.test(o.find)?o.find:'mix',seen:o.seen?1:0};
   for(const k of ['mix','abc','num','word','name','count','shape','miss','math','color','sup','animal','ev'])c[k]=n(o[k],0,99999,0);
   const s=n(o.skin,0,9,0);c.skin=!s||(s==8?c.help>=1:s==9?c.help>=5:c.done[s-1])?s:0;
   return c};
// what the device already holds gets the same care, so a damaged part can't stop the game. Everything that makes sense stays exactly as it was: nothing won is ever locked again or cut off
const mend=o=>{const c=take(o),whole=v=>Number.isInteger(v)&&v>=0,s={...o};
  for(const k in c)if(k in o&&!(k=='skin'?whole(o.skin)&&o.skin<=9:k=='seen'||(k=='far'?Number.isFinite(o.far)&&o.far>=0:/^(stars|help|mix|abc|num|word|name|count|shape|miss|math|color|sup|animal|ev)$/.test(k)&&whole(o[k]))))s[k]=c[k];
  s.bat=Number.isFinite(o.bat)?Math.min(1,Math.max(0,o.bat)):1;s.mute=!!o.mute;if('bag'in o&&!Array.isArray(o.bag))delete s.bag;return s};
save=mend(save);
let arrived=false;{const m=location.hash.match(/^#from=([\w-]+)$/);if(m){history.replaceState(history.state,'',location.pathname+location.search);
 try{const o=JSON.parse(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(!save.stars&&!Object.keys(save.done).length&&!Object.keys(save.pzd).length){const c=take(o);Object.assign(save,c);keep();arrived=c.stars>0||Object.keys(c.done).length>0}}catch(e){}}}

/* ---------- drawing helpers ---------- */
const box=(g,x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const dot=(g,x,y,r,f,ry=r)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,r,ry,0,0,TAU);g.fill()};
const poly=(g,f,...p)=>{g.fillStyle=f;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
const line=(g,s,w,fn)=>{g.strokeStyle=s;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();fn(g);g.stroke()};
const star=(g,x,y,r,f)=>{g.fillStyle=f;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.48:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()};
const shade=(g,o)=>box(g,o.x+5,o.y+o.h-20,o.w+4,28,12,'#0003');
const win=(g,x,y,w,h,sky)=>{box(g,x-5,y-5,w+10,h+10,8,'#fff');box(g,x,y,w,h,4,sky);g.fillStyle='#fff';g.fillRect(x+w/2-2,y,4,h)};

/* ---------- furniture: {x,y,w,h,d(g,o)} ---------- */
const sofa=(x,y)=>({x,y,w:180,h:92,d(g,o){shade(g,o);box(g,x+8,y,164,60,20,'#d9423a');box(g,x+14,y+34,152,42,10,'#f26a5c');g.fillStyle='#c93a33';g.fillRect(x+89,y+36,3,34);box(g,x+6,y+66,168,22,8,'#d9423a');box(g,x,y+26,28,62,13,'#e8544a');box(g,x+152,y+26,28,62,13,'#e8544a');box(g,x+30,y+22,32,30,8,'#ffd23f')}});
const plant=(x,y)=>({x,y,w:46,h:62,d(g,o){shade(g,o);for(let i=-3;i<4;i++){g.save();g.translate(x+23,y+34);g.rotate(i*.42);dot(g,0,-24,8,i%2?'#3f9e4d':'#5fbf5a',26);g.restore()}poly(g,'#e8873a',x+4,y+30,x+42,y+30,x+36,y+60,x+10,y+60);box(g,x+1,y+26,44,10,4,'#f59f52')}});
const counter=(x,y,w)=>({x,y,w,h:82,d(g,o){shade(g,o);box(g,x,y+14,w,68,5,'#3d7ea6');for(let i=x+6;i+40<x+w;i+=48){box(g,i,y+30,42,44,5,'#5a9cc4');dot(g,i+21,y+38,3,'#fff')}box(g,x-3,y,w+6,20,6,'#f6e7cf');dot(g,x+40,y+4,22,'#fff',9);dot(g,x+32,y-3,9,'#f0433a');dot(g,x+48,y-3,9,'#ff9f1c')}});
const fridge=(x,y)=>({x,y,w:72,h:128,d(g,o){shade(g,o);box(g,x,y,72,126,10,'#ff8fa3');box(g,x+6,y+5,60,112,7,'#ffb3c1');g.fillStyle='#ff8fa3';g.fillRect(x,y+42,72,5);box(g,x+12,y+18,6,18,3,'#fff');box(g,x+12,y+56,6,28,3,'#fff');star(g,x+46,y+68,10,'#ffd23f')}});
const table=(x,y)=>({x,y,w:104,h:80,d(g,o){dot(g,x+56,y+52,54,'#0003',36);dot(g,x+52,y+44,52,'#b4672f',36);dot(g,x+52,y+36,52,'#dd8b4a',36);dot(g,x+52,y+36,24,'#fff',16);dot(g,x+52,y+35,16,'#ffd98a',10);dot(g,x+84,y+27,8,'#54b3e8',6)}});
const bed=(x,y)=>({x,y,w:124,h:158,d(g,o){shade(g,o);box(g,x,y,124,60,16,'#8a4f2a');box(g,x+4,y+34,116,120,12,'#fff');box(g,x+22,y+42,80,32,13,'#d8e9ff');box(g,x+2,y+80,120,76,12,'#ff9f1c');box(g,x+2,y+80,120,18,9,'#ffc25e');[[30,118],[62,134],[94,116]].forEach(p=>star(g,x+p[0],y+p[1],10,'#fff3c4'))}});
const lamp=(x,y)=>({x,y,w:54,h:70,d(g,o){shade(g,o);box(g,x,y+24,54,46,6,'#8a4f2a');box(g,x+6,y+38,42,22,4,'#a9653a');dot(g,x+27,y+49,3,'#ffd23f');g.fillStyle='#6b3a1e';g.fillRect(x+25,y+8,4,18);poly(g,'#ffe27a',x+14,y+12,x+40,y+12,x+34,y-14,x+20,y-14)}});
const shelf=(x,y)=>({x,y,w:150,h:86,d(g,o){shade(g,o);box(g,x,y,150,86,8,'#fff');[['#f0433a','#2f80ed'],['#ffd23f','#27a567']].forEach((r,j)=>r.forEach((k,i)=>{box(g,x+7+i*70,y+7+j*38,66,34,5,'#e6d9f2');box(g,x+13+i*70,y+16+j*38,54,25,5,k)}));dot(g,x+124,y-12,13,'#2f80ed');dot(g,x+120,y-16,4,'#8fc0ff')}});
const blocks=(x,y)=>({x,y,w:66,h:66,d(g,o){shade(g,o);box(g,x,y+34,32,32,5,'#f0433a');box(g,x+34,y+34,32,32,5,'#2f80ed');box(g,x+17,y,32,32,5,'#ffd23f');g.fillStyle='#fff';g.font='700 21px Fredoka,sans-serif';g.textAlign='center';g.fillText('A',x+16,y+57);g.fillText('B',x+50,y+57);g.fillStyle='#2b1d3a';g.fillText('C',x+33,y+23)}});
const tub=(x,y)=>({x,y,w:176,h:88,d(g,o){shade(g,o);box(g,x,y+14,176,72,34,'#d5e6f0');box(g,x,y+8,176,60,30,'#fff');box(g,x+13,y+16,150,34,17,'#69c9ec');for(let i=0;i<9;i++)dot(g,x+30+i*14,y+20+(i%3)*5,11,i%2?'#fff':'#f1faff');dot(g,x+138,y+16,13,'#ffd23f',10);dot(g,x+146,y+4,8,'#ffd23f');poly(g,'#ff8a1f',x+152,y+2,x+162,y+6,x+152,y+9);dot(g,x+148,y+2,1.6,'#2b1d3a')}});
const sink=(x,y)=>({x,y,w:78,h:78,d(g,o){shade(g,o);box(g,x+5,y+20,68,58,8,'#f7a072');box(g,x+13,y+34,52,36,5,'#ffbd99');box(g,x,y+8,78,22,10,'#fff');dot(g,x+39,y+17,26,'#c8e3ee',6);box(g,x+36,y-6,6,20,3,'#8fa3b0')}});
const panel=(x,y,w)=>({x,y,w,h:80,d(g,o){shade(g,o);poly(g,'#5a6b9a',x+12,y,x+w-12,y,x+w,y+80,x,y+80);poly(g,'#7f92c4',x+12,y,x+w-12,y,x+w-6,y+40,x+6,y+40);const k=['#f0433a','#ffd23f','#3ddc97','#54b3e8'];for(let i=0;i*24<w-50;i++){dot(g,x+30+i*24,y+15,7,k[i%4]);dot(g,x+30+i*24,y+31,5,k[(i+2)%4])}box(g,x+w/2-26,y+48,52,24,5,'#1b2450');line(g,'#3ddc97',3,g=>{g.moveTo(x+w/2-20,y+60);g.lineTo(x+w/2-6,y+60);g.lineTo(x+w/2,y+53);g.lineTo(x+w/2+6,y+67);g.lineTo(x+w/2+20,y+60)})}});
const pod=(x,y)=>({x,y,w:70,h:92,d(g,o){shade(g,o);box(g,x,y,70,90,30,'#f0433a');box(g,x+9,y+10,52,66,24,'#ffe9e6');box(g,x+17,y+18,36,28,13,'#54b3e8');box(g,x+21,y+22,10,6,3,'#fff')}});

const LAND=130,steps=H=>{const n=Math.max(3,Math.round((H-LAND-F)/62));return{n,h:(H-LAND-F)/n}};
const rail=(x,H,m)=>({x,y:F-34,w:38,h:H-LAND-F+44,d(g,o){box(g,x,o.y,38,o.h,8,'#fff3dd');for(let y=o.y+14;y<o.y+o.h-12;y+=22)box(g,x+5,y,28,9,4,'#e3c79c');const k=m?x+4:x+22;box(g,k,o.y-6,12,o.h+8,6,'#a4552a');box(g,k+2,o.y-4,4,o.h,2,'#cf7d48');dot(g,k+6,o.y+o.h+2,13,'#a4552a');dot(g,k+3,o.y+o.h-2,4,'#e09a68')}});
const cushion=(x,y)=>({x,y,w:78,h:42,d(g,o){shade(g,o);box(g,x,y+6,78,36,18,'#2f80ed');dot(g,x+39,y+17,32,'#8fc0ff',11)}});
/* ---------- floors ---------- */
const wood=(g,W,H,a,b)=>{for(let y=F,j=0;y<H;y+=26,j++){g.fillStyle=j%2?a:b;g.fillRect(0,y,W,26);g.fillStyle='#0002';for(let x=(j*83)%140;x<W;x+=140)g.fillRect(x,y,2,26);g.fillRect(0,y,W,1.5)}};
const check=(g,W,H,s,cols)=>{for(let y=F,j=0;y<H;y+=s,j++)for(let x=0,i=0;x<W;x+=s,i++){g.fillStyle=cols[(i+j*(cols.length>2?3:1))%cols.length];g.fillRect(x,y,s,s)}};
const rug=(g,W,H,k)=>{const x=W/2,y=(F+H)/2+45,rx=Math.min(150,W*.36),ry=Math.min(105,(H-F)*.24);k.forEach((f,i)=>dot(g,x,y,rx*(1-i*.2),f,ry*(1-i*.2)))};

const ROOMS=[
{n:'Living room',wall:'#2a9d9a',prize:'Kitty vacuum',bits:['#8a5a33','#c98b4e'],floor(g,W,H){wood(g,W,H,'#e2a867','#d99c5a');rug(g,W,H,['#6b3fa0','#ffd23f','#8f63c4','#fff1c9'])},deco(g,W){win(g,24,18,64,46,'#a5e3ff');dot(g,70,34,8,'#ffe27a')},items:(W,H)=>[sofa(W/2-94,52),plant(W-48,66)],cat:(W)=>[W/2+14,104]},
{n:'Kitchen',wall:'#f08a24',prize:'Chef vacuum',bits:['#ffc93c','#e07a2f','#f0433a'],floor(g,W,H){check(g,W,H,44,['#fff6e0','#f7d67c'])},deco(g,W){win(g,W/2-30,14,64,38,'#a5e3ff')},items:(W,H)=>[fridge(0,30),counter(75,58,W-75),table(W-172,H*.6)],cat:(W)=>[W-52,62]},
{n:'Bedroom',wall:'#34509c',prize:'Sleepy vacuum',bits:['#fff','#ffd9ec','#cfe4ff'],floor(g,W,H){g.fillStyle='#8ab6ee';g.fillRect(0,F,W,H);g.fillStyle='#79a7e4';for(let y=F+12,j=0;y<H;y+=22,j++)for(let x=j%2*14+8;x<W;x+=28)g.fillRect(x,y,7,3);rug(g,W,H,['#ff8fa3','#ffc2cd','#ff8fa3'])},deco(g,W){win(g,W-110,16,72,50,'#1b2450');dot(g,W-90,38,11,'#fff3c4');dot(g,W-85,35,9,'#1b2450');star(g,W-56,30,5,'#ffd23f')},items:(W,H)=>[bed(0,46),lamp(126,56)],cat:()=>[62,154]},
{n:'Playroom',wall:'#d63f7c',prize:'Dino vacuum',bits:['#f0433a','#2f80ed','#27a567','#ff9f1c'],floor(g,W,H){check(g,W,H,67,['#ffe08a','#9fdcf5','#ffb8a8','#b9e6a5'])},deco(g,W){['#ffd23f','#fff','#54b3e8','#ffd23f','#fff','#54b3e8','#ffd23f','#fff'].forEach((k,i)=>poly(g,k,i*52,8,i*52+38,8,i*52+19,38))},items:(W,H)=>[shelf(W-150,54),blocks(1,H*.62)],cat:(W)=>[W-110,58]},
{n:'Bathroom',wall:'#1f86c1',prize:'Ducky vacuum',bits:['#7d6a55','#a89374'],floor(g,W,H){check(g,W,H,34,['#e9fbff','#bfe9f2']);const y=(F+H)/2;box(g,W/2-85,y,170,94,24,'#ffd23f');box(g,W/2-73,y+11,146,72,16,'#fff1b8')},deco(g,W){dot(g,W-40,34,30,'#fff',26);dot(g,W-40,34,25,'#c8f0ff',21)},items:(W,H)=>[tub(0,64),sink(W-78,66)],cat:(W)=>[W-39,66]},
{n:'Rocket room',wall:'#1b2450',prize:'Rocket vacuum',bits:['#ffd23f','#c9b8ff','#8ff0ff'],floor(g,W,H){check(g,W,H,80,['#aeb9dc','#a1aed5']);g.fillStyle='#7c8abb';for(let y=F;y<H;y+=80)for(let x=0;x<W;x+=80)[[8,8],[72,8],[8,72],[72,72]].forEach(p=>g.fillRect(x+p[0]-2,y+p[1]-2,4,4))},deco(g,W){for(let i=0;i<34;i++)dot(g,(i*97)%W,6+(i*41)%74,i%4?1.3:2.4,'#fff');dot(g,W-60,40,24,'#ff9f5a');line(g,'#ffe0a8',5,g=>g.ellipse(W-60,40,38,9,-.3,0,TAU))},items:(W,H)=>[panel(W/2-95,62,190),pod(W-70,H*.55)],cat:(W)=>[W/2-60,68]},
{n:'Stairs',wall:'#e0574f',prize:'Bunny vacuum',bits:['#8a5a33','#ffc93c','#54b3e8'],floor(g,W,H){wood(g,W,H,'#e2a867','#d99c5a');const{n,h}=steps(H);for(let i=0;i<n;i++){const y=F+i*h;g.fillStyle='#f3c68d';g.fillRect(0,y,W,h);g.fillStyle='#b9743f';g.fillRect(0,y+h*.68,W,h*.32);g.fillStyle='#2f9e9a';g.fillRect(70,y,W-140,h);g.fillStyle='#1f7774';g.fillRect(70,y+h*.68,W-140,h*.32);g.fillStyle='#ffd23f';g.fillRect(80,y,6,h);g.fillRect(W-86,y,6,h);g.fillStyle='#fff6';g.fillRect(0,y+h*.68-4,W,4);g.fillStyle='#0003';g.fillRect(0,y+h-3,W,3)}},deco(g,W){win(g,W/2-34,14,68,50,'#a5e3ff');[[70,'#ffd23f'],[W-116,'#54b3e8']].forEach(p=>{box(g,p[0],20,46,40,5,'#fff');box(g,p[0]+5,25,36,30,3,p[1]);star(g,p[0]+23,41,10,'#fff')})},items:(W,H)=>[rail(0,H,0),rail(W-38,H,1),cushion(1,H-44)],cat:(W,H)=>[40,H-22]}];
const ORDER=[0,1,6,2,3,4,5];
/* ---------- treasures ---------- */
const TRE=['gold coin','shiny gem','big button','old key','lost sock','glass marble','toy car','puzzle piece','jingle bell','sea shell','green crayon','toy mouse'];
const tre=(g,x,y,i,z=1)=>{g.save();g.translate(x,y);g.scale(z,z);const k='#2b1d3a';
 [()=>{dot(g,2,3,22,'#b97a0c');dot(g,0,0,22,'#ffd23f');dot(g,0,0,17,'#f5b81c');star(g,0,0,12,'#fff3c4')},
 ()=>{poly(g,'#36c5e0',-22,-6,-12,-20,12,-20,22,-6,0,22);poly(g,'#a5f0fa',-22,-6,-12,-20,0,-6);poly(g,'#7be0f0',-8,-6,8,-6,0,22);poly(g,'#d5fbff',-12,-20,12,-20,0,-6)},
 ()=>{dot(g,0,0,22,'#c02f6d');dot(g,0,0,17,'#f0609a');[-6,6].forEach(a=>[-6,6].forEach(b=>dot(g,a,b,3.5,'#7d1642')))},
 ()=>{line(g,'#d59a1a',6,g=>{g.moveTo(-4,0);g.lineTo(20,0);g.moveTo(19,0);g.lineTo(19,10);g.moveTo(10,0);g.lineTo(10,8);g.moveTo(-3,0);g.arc(-12,0,9,0,TAU)})},
 ()=>{line(g,'#f0433a',17,g=>{g.moveTo(-3,-14);g.lineTo(-3,8);g.lineTo(11,13)});line(g,'#fff',5,g=>{g.moveTo(-10,-10);g.lineTo(4,-10);g.moveTo(-10,1);g.lineTo(4,1)})},
 ()=>{dot(g,0,0,21,'#3b6fd8');line(g,'#ffd23f',6,g=>{g.moveTo(-14,8);g.quadraticCurveTo(-2,-16,14,-6)});line(g,'#7ff0c5',5,g=>{g.moveTo(-8,14);g.quadraticCurveTo(4,-4,16,4)});dot(g,-8,-10,5,'#fff')},
 ()=>{box(g,-14,-16,26,18,8,'#f0433a');box(g,-24,-4,48,14,6,'#f0433a');box(g,-9,-11,16,9,3,'#c8f0ff');[-13,13].forEach(a=>{dot(g,a,11,7,k);dot(g,a,11,3,'#fff')})},
 ()=>{box(g,-16,-12,30,30,3,'#27a567');dot(g,-1,-14,7,'#27a567');dot(g,17,3,7,'#27a567');dot(g,-1,16,6,'#1a7a4a')},
 ()=>{dot(g,0,15,5,'#8a5a10');g.fillStyle='#ffc22e';g.beginPath();g.arc(0,-2,16,Math.PI,0);g.lineTo(20,13);g.lineTo(-20,13);g.closePath();g.fill();dot(g,0,-19,4,'#d59a1a');box(g,-21,9,42,6,3,'#d59a1a')},
 ()=>{g.fillStyle='#ffb8a8';g.beginPath();g.moveTo(0,20);g.quadraticCurveTo(-34,-4,-14,-17);g.quadraticCurveTo(0,-26,14,-17);g.quadraticCurveTo(34,-4,0,20);g.fill();[-12,-4,4,12].forEach(a=>line(g,'#e07a6a',2.5,g=>{g.moveTo(0,17);g.lineTo(a*1.3,-15)}))},
 ()=>{g.rotate(.7);box(g,-24,-7,36,14,3,'#4cb944');poly(g,'#2f8a2b',12,-6,24,0,12,6);box(g,-19,-7,4,14,0,'#2f8a2b');box(g,5,-7,4,14,0,'#2f8a2b')},
 ()=>{line(g,'#e2557a',3,g=>{g.moveTo(14,6);g.quadraticCurveTo(28,8,24,-10)});dot(g,0,3,18,'#a9a3b5',13);dot(g,-9,-9,7,'#a9a3b5');dot(g,-9,-9,4,'#ffc0cb');dot(g,-11,1,2.5,k);dot(g,-18,4,2.8,'#e2557a')}][i]();g.restore()};
const trash=(g,x,y,lid)=>{dot(g,x+26,y+52,28,'#0003',8);g.save();g.translate(x+3,y+12);g.rotate(-lid*1.1);box(g,-4,-9,48,10,5,'#5a6b9a');box(g,14,-15,12,8,4,'#5a6b9a');g.restore();
 if(lid>.3)dot(g,x+22,y+13,19,'#1b2450',5);poly(g,'#7f92c4',x+2,y+13,x+42,y+13,x+37,y+54,x+7,y+54);[12,20,28].forEach(k=>box(g,x+k,y+20,3.5,27,2,'#5a6b9a'))};
const duster=(g,x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);box(g,-4,14,8,50,4,'#8a4f2a');box(g,-6,12,12,9,4,'#ffd23f');['#f0609a','#ff9ac0','#f0609a','#ff9ac0','#f0609a','#ffc4da','#ffc4da'].forEach((f,i)=>{g.save();g.translate(0,12);g.rotate([-1.15,1.15,-.75,.75,0,-.35,.35][i]);dot(g,0,-19,9,f,20);g.restore()});g.restore()};

/* ---------- the vacuum ---------- */
const SKINS=[['Red','#f0433a','#b92a24'],['Kitty','#ff9f1c','#cf7608'],['Chef','#54b3e8','#2b84b8'],['Sleepy','#8f63c4','#6b3fa0'],['Dino','#4cb944','#2f8a2b'],['Ducky','#ffd23f','#d9a30f'],['Rocket','#e9edf7','#a8b3d1'],['Bunny','#ffb3cf','#e07aa5'],['Gold','#ffc400','#c98a00'],['Rainbow','#54b3e8','#8f63c4']];
const vac=(g,x,y,s,fill,t,dust='#9b8a78')=>{const[,a,b]=SKINS[s];g.save();g.translate(x,y);
 dot(g,4,28,33,'#0003',9);
 if(s==4)[-1,0,1].forEach(i=>{g.save();g.rotate(i*.55);poly(g,'#ffd23f',-10,-28,10,-28,0,-46);g.restore()});
 if(s==7)[-1,1].forEach(i=>{g.save();g.rotate(i*.3);dot(g,0,-44,8,a,20);dot(g,0,-44,4,'#fff',14);g.restore()});
 if(s==8){poly(g,'#f0433a',-20,-24,-24,-46,-10,-35,0,-52,10,-35,24,-46,20,-24);dot(g,0,-51,4,'#fff');dot(g,-23,-46,3.5,'#fff');dot(g,23,-46,3.5,'#fff')}
 if(s==9)['#f0433a','#ff9f1c','#ffd23f','#4cb944'].forEach((k,i)=>line(g,k,5,g=>g.arc(0,-6,45-i*5,Math.PI*1.12,Math.PI*1.88)));
 if(s==1)[-1,1].forEach(i=>{poly(g,a,i*8,-27,i*29,-14,i*27,-44);poly(g,'#ffd6e0',i*14,-26,i*25,-19,i*24,-36)});
 if(s==6){[-1,1].forEach(i=>poly(g,'#f0433a',i*24,4,i*42,32,i*18,26));poly(g,'#f0433a',-20,-22,20,-22,0,-52)}
 dot(g,-23,23,9,'#2b1d3a');dot(g,23,23,9,'#2b1d3a');dot(g,-23,23,3.5,'#cfd6e6');dot(g,23,23,3.5,'#cfd6e6');
 dot(g,0,0,31,b);dot(g,-1,-2.5,29,a);dot(g,-13,-18,7,'#fff8',4);
 g.save();g.beginPath();g.roundRect(-16,8,32,15,7);g.clip();g.fillStyle='#ffffffd0';g.fillRect(-16,8,32,15);g.fillStyle=dust;g.fillRect(-16,23-15*fill,32,15);g.restore();line(g,b,2,g=>g.roundRect(-16,8,32,15,7));
 const bl=t%3.4<.13||s==3&&t%3.4<1.2;
 [-1,1].forEach(i=>{if(bl)line(g,'#2b1d3a',3,g=>g.arc(i*10,-9,5,.2,Math.PI-.2));else{dot(g,i*10,-9,7.5,'#fff');dot(g,i*10,-8,4,'#2b1d3a');dot(g,i*10+1.5,-10,1.4,'#fff')}});
 if(s==5){dot(g,0,1,10,'#ff8a1f',4.5)}else line(g,'#2b1d3a',2.6,g=>g.arc(0,-3,6,.35,Math.PI-.35));
 if(s==2){box(g,-15,-38,30,14,3,'#fff');[-12,0,12].forEach(i=>dot(g,i,-42,10,'#fff'));g.fillStyle='#d5e6f0';g.fillRect(-15,-29,30,3)}
 if(s==3){poly(g,'#54b3e8',-23,-22,20,-26,36,-48,6,-42);box(g,-25,-27,48,8,4,'#fff');dot(g,36,-46,6,'#fff')}
 if(s==5){line(g,b,4,g=>{g.moveTo(0,-30);g.quadraticCurveTo(-2,-42,9,-42)})}
 g.restore()};

/* ---------- the cat ---------- */
const cat=(g,x,y,t,mood)=>{g.save();g.translate(x,y);const o='#f49a3c',d='#d47719',k='#2b1d3a';
 line(g,d,8,g=>{g.moveTo(16,-6);g.quadraticCurveTo(36,-4,32+Math.sin(t*2)*6,-26)});
 dot(g,0,-13,19,o,16);dot(g,0,-9,10,'#ffe3c0',10);dot(g,-8,1,6,o,4);dot(g,8,1,6,o,4);
 const e=mood=='wary'?5:0;[-1,1].forEach(i=>{poly(g,o,i*3,-46,i*18,-38,i*(17+e),-56+e*1.5);poly(g,'#ffc0cb',i*7,-46,i*15,-42,i*(15+e),-51+e*1.5)});
 dot(g,0,-35,18,o,15);[-5,0,5].forEach(i=>line(g,d,2.4,g=>{g.moveTo(i,-49);g.lineTo(i,-44)}));dot(g,0,-29,8,'#ffe3c0',5.500);
 [-1,1].forEach(i=>{if(mood=='happy'||t%4<.14)line(g,k,2.4,g=>g.arc(i*8,-35,4,Math.PI+.2,-.2));else{dot(g,i*8,-36,mood=='wary'?5.5:4.5,'#fff');dot(g,i*8,-36,mood=='wary'?2:3,k)}line(g,k,1,g=>{g.moveTo(i*11,-30);g.lineTo(i*23,-32);g.moveTo(i*11,-28);g.lineTo(i*23,-26)})});
 poly(g,'#e2557a',-2.5,-32,2.5,-32,0,-29);line(g,k,1.5,g=>{g.moveTo(-4,-27);g.quadraticCurveTo(-1,-25,0,-28);g.quadraticCurveTo(1,-25,4,-27)});if(save.hat)HATS[save.hat][2](g);g.restore()};
const HATS=[['No hat',0],['Bow',1,g=>{poly(g,'#f0609a',0,-50,-14,-58,-14,-43);poly(g,'#f0609a',0,-50,14,-58,14,-43);dot(g,0,-50,4,'#c02f6d')}],['Santa hat',1,g=>{poly(g,'#e0262f',-15,-47,13,-47,27,-62,4,-68);box(g,-17,-50,33,7,3.5,'#fff');dot(g,27,-61,5,'#fff')}],['Party hat',2,g=>{poly(g,'#54b3e8',-11,-46,11,-46,0,-74);line(g,'#ffd23f',3,g=>{g.moveTo(-7,-54);g.lineTo(8,-50);g.moveTo(-4,-62);g.lineTo(5,-59)});dot(g,0,-74,4.500,'#f0433a')}],['Top hat',2,g=>{box(g,-19,-50,38,5,2.500,'#2b1d3a');box(g,-12,-71,24,22,3,'#2b1d3a');box(g,-12,-56,24,5,0,'#f0433a')}],['Crown',3,g=>{poly(g,'#ffd23f',-14,-46,-17,-65,-7,-55,0,-69,7,-55,17,-65,14,-46);dot(g,0,-52,3,'#f0433a')}]];

const WALLS=[['Room color',0],['Pink','#d6457f'],['Purple','#7a4bc2'],['Green','#2f8a4e'],['Blue','#1f6fb5'],['Gold','#c47a0a'],['Red','#c93a33']];
const RUGS=[['Room rug',0],['Rainbow',2,(g,x,y,a,b)=>['#f0433a','#ff9f1c','#ffd23f','#4cb944','#54b3e8','#8f63c4'].forEach((k,i)=>dot(g,x,y,a*(1-i*.155),k,b*(1-i*.155)))],
['Stars',2,(g,x,y,a,b)=>{dot(g,x,y,a,'#1b2450',b);dot(g,x,y,a*.92,'#34509c',b*.9);[[0,0,.34],[-.55,-.15,.17],[.55,.15,.17],[-.3,.55,.13],[.3,-.55,.13]].forEach(p=>star(g,x+p[0]*a,y+p[1]*b,p[2]*a,'#ffd23f'))}],
['Heart',2,(g,x,y,a,b)=>{dot(g,x,y,a,'#ffc2cd',b);dot(g,x,y,a*.9,'#fff',b*.88);heart(g,x,y+b*.08,b*.024,'#f0609a')}],
['Race track',3,(g,x,y,a,b)=>{dot(g,x,y,a,'#4cb944',b);dot(g,x,y,a*.9,'#4a4458',b*.88);dot(g,x,y,a*.48,'#4cb944',b*.42);g.setLineDash([a*.09,a*.08]);line(g,'#fff',a*.025,g=>g.ellipse(x,y,a*.69,b*.65,0,0,TAU));g.setLineDash([])}]];
const heart=(g,x,y,z,k)=>{g.save();g.translate(x,y);g.scale(z,z);g.fillStyle=k;g.beginPath();g.moveTo(0,24);g.bezierCurveTo(-44,-4,-24,-34,0,-14);g.bezierCurveTo(24,-34,44,-4,0,24);g.fill();g.restore()};
// house themes: wall colors shared out among the rooms, and a pattern for the wall. Floors never change, so dirt always shows
const LOOKS={teal:'Teal',garden:'Garden',beach:'Beach',night:'Night',snow:'Snow',fantastic:'Fantastic'};
const known=(set,k,z)=>typeof k==='string'&&Object.hasOwn(set,k)?k:z,cleanLook=o=>({look:known(LOOKS,o?.look,'teal'),text:known(TEXTS,o?.text,'normal'),mode:known(MODES,o?.mode,'auto'),contrast:o?.contrast===true});
let L=cleanLook(store.get('look'));
const HOMES={garden:['#2f7d46','#567a23','#2b7a68'],beach:['#1c7ea6','#0f7f86','#a8582a'],night:['#27306e','#3b2a72','#1d3b66'],snow:['#3f7196','#4a6a9c','#4d7488'],fantastic:['#750787','#b0306a','#3b4ec2']};
const flower=(g,x,y,k,z)=>{for(let a=0;a<5;a++)dot(g,x+Math.cos(a*1.257)*6*z,y+Math.sin(a*1.257)*6*z,5*z,k);dot(g,x,y,4*z,'#ffd23f')};
const flake=(g,x,y,z)=>{for(let a=0;a<3;a++)line(g,'#fff',2.2,g=>{const u=a*Math.PI/3,c=Math.cos(u)*9*z,s=Math.sin(u)*9*z;g.moveTo(x-c,y-s);g.lineTo(x+c,y+s)})};
const MOTIF={garden:(g,W)=>{for(let x=20,i=0;x<W;x+=48,i++)flower(g,x,i%2?62:22,['#fff','#ffb3c7','#ffe9a8'][i%3],i%2?.9:1.1)},beach:(g,W)=>{for(const y of [22,46,70])line(g,'#ffffff3d',4,g=>{g.moveTo(-10,y);for(let x=-10;x<W;x+=30)g.quadraticCurveTo(x+7.500,y-11,x+15,y),g.quadraticCurveTo(x+22.500,y+11,x+30,y)})},night:(g,W)=>{for(let i=0;i<W/14;i++){const x=(i*83)%W,y=8+(i*37)%70;i%4?dot(g,x,y,1.8,'#dfe3ff'):star(g,x,y,7,'#ffe27a')}},snow:(g,W)=>{for(let x=18,i=0;x<W;x+=44,i++)flake(g,x,i%2?60:24,i%2?.8:1.1)},fantastic:(g,W)=>{for(let x=20,i=0;x<W;x+=44,i++)heart(g,x,i%2?52:20,.36,['#ffafc8','#74d7ee','#ffed00','#ff8c00','#7ddf8f','#fff'][i%6]);const k=['#fff','#ffafc8','#74d7ee','#613915','#000','#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'];k.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*W/k.length,F-17,W/k.length+1,10)})}};
const baseWall=r=>{const h=HOMES[L.look],i=ROOMS.indexOf(r);return h?h[i%h.length]:r.wall};
const wallOf=r=>{const k=save.walls[ROOMS.indexOf(r)];return k?WALLS[k][1]:baseWall(r)};
const scene=(g,r,W,H)=>{g.fillStyle=wallOf(r);g.fillRect(0,0,W,H);MOTIF[L.look]?.(g,W);r.floor(g,W,H);const u=save.rugs[ROOMS.indexOf(r)];if(u)RUGS[u][2](g,W/2,(F+H)/2+45,Math.min(150,W*.36),Math.min(105,(H-F)*.24));r.deco(g,W);g.fillStyle='#fff';g.fillRect(0,F-7,W,7);g.fillStyle='#0002';g.fillRect(0,F,W,5)};

/* ---------- letters, numbers and words ---------- */
const ABC=['ABCDE','FGHIJ','KLMNO','PQRST','UVWXYZ'].map(k=>[...k]),NUM=[['1','2','3','4','5'],['6','7','8','9','10']],K='#2b1d3a';
const eyes=(g,x,y,d)=>{dot(g,x-d,y,2.6,K);dot(g,x+d,y,2.6,K)};
const WORDS=[ // word, picture inside about 56 x 50 around 0,0
['CAT',g=>{g.scale(.85,.85);cat(g,0,27,1,'')}],
['DOG',g=>{dot(g,0,2,18,'#c98b4e',17);dot(g,-19,2,7,'#7a4a25',14);dot(g,19,2,7,'#7a4a25',14);dot(g,0,9,11,'#f3dcc0',8);eyes(g,0,-3,7);dot(g,0,5,4,K,3);dot(g,0,16,3.500,'#f0609a',5)}],
['SUN',g=>{for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);poly(g,'#ff9f1c',-5,-16,5,-16,0,-25);g.restore()}dot(g,0,0,16,'#ffd23f');eyes(g,0,-2,5);line(g,K,2,g=>g.arc(0,2,5,.3,Math.PI-.3))}],
['HAT',g=>{dot(g,0,14,27,'#2f5fa8',6);box(g,-16,-18,32,32,5,'#3f78cc');box(g,-16,3,32,8,0,'#f0433a')}],
['BUS',g=>{box(g,-27,-17,54,32,7,'#ffc22e');for(let i=0;i<3;i++)box(g,-22+i*15,-11,12,11,2,'#a5e3ff');g.fillStyle=K;g.fillRect(-27,5,54,2.5);[-14,14].forEach(x=>{dot(g,x,16,7,K);dot(g,x,16,3,'#fff')})}],
['BED',g=>{box(g,-27,-16,7,34,3,'#8a4f2a');box(g,20,-2,7,20,3,'#8a4f2a');box(g,-22,0,44,12,3,'#54b3e8');box(g,-20,-8,16,10,4,'#dfe9f7');box(g,-4,-3,25,13,4,'#f0433a')}],
['CUP',g=>{line(g,'#27a567',6,g=>g.arc(15,0,9,-1.4,1.4));poly(g,'#27a567',-18,-17,16,-17,12,19,-14,19);dot(g,-1,-17,17,'#8a4f2a',4.500);box(g,-15,-4,28,6,0,'#ffd23f')}],
['STAR',g=>{star(g,0,2,25,'#ffc22e');eyes(g,0,0,5);line(g,K,2,g=>g.arc(0,4,4,.3,Math.PI-.3))}],
['FISH',g=>{poly(g,'#e07a2f',10,0,27,-14,27,14);dot(g,-4,0,20,'#ff9f1c',14);line(g,'#fff',4,g=>{g.moveTo(-2,-10);g.quadraticCurveTo(3,0,-2,10)});dot(g,-14,-3,4,'#fff');dot(g,-15,-3,2.200,K)}],
['DUCK',g=>{dot(g,4,9,21,'#ffd23f',13);dot(g,-9,-9,12,'#ffd23f');poly(g,'#ff8a1f',-19,-11,-29,-6,-18,-3);dot(g,-12,-12,2.400,K);dot(g,9,8,10,'#f0b41c',6)}],
['KEY',g=>tre(g,0,0,3)],
['MOON',g=>{g.fillStyle='#1b2450';g.beginPath();g.roundRect(-26,-22,52,44,10);g.fill();dot(g,-2,0,16,'#ffe27a');dot(g,6,-4,13,'#1b2450');star(g,16,-8,5,'#fff')}]];
// Names to spell. Each one also needs its own clip in voice.mp3 and VO.
const NAMES=['Bella','Stella','Pinto'].map((n,i)=>[n.toUpperCase(),g=>{g.fillStyle=TILE[i%TILE.length];g.beginPath();g.moveTo(0,24);g.bezierCurveTo(-44,-4,-24,-34,0,-14);g.bezierCurveTo(24,-34,44,-4,0,24);g.fill();g.fillStyle='#fff';g.font='700 24px Fredoka,"Arial Rounded MT Bold",sans-serif';g.textAlign='center';g.fillText(n[0],0,7)}]);
const TILE=['#f0433a','#2f80ed','#27a567','#e0661a','#8f63c4','#d63f7c'];
const block=(g,x,y,ch,col,z,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);box(g,-19,-15,42,42,10,'#0004');box(g,-21,-21,42,42,10,col);box(g,-16,-16,32,32,7,'#fff');g.fillStyle=K;g.font=`700 ${ch.length>1?22:28}px Fredoka,"Arial Rounded MT Bold",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,0,1.500);g.textBaseline='alphabetic';g.restore()};
const CN=[['red','#f0433a'],['blue','#2f80ed'],['green','#27a567'],['yellow','#ffc400'],['purple','#8f63c4']];
const SHAPES=[['circle','#f0433a',g=>dot(g,0,0,17,'#f0433a')],['square','#2f80ed',g=>box(g,-15,-15,30,30,3,'#2f80ed')],['triangle','#27a567',g=>poly(g,'#27a567',0,-17,18,14,-18,14)],['star','#e0a000',g=>star(g,0,1,19,'#f5b000')],['heart','#d63f7c',g=>heart(g,0,2,.62,'#e0457f')],['diamond','#8f63c4',g=>poly(g,'#8f63c4',0,-19,15,0,0,19,-15,0)]];
const plain=(g,x,y,k,z,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);box(g,-19,-15,42,42,10,'#0004');box(g,-21,-21,42,42,10,k);box(g,-15,-16,30,9,4.500,'#fff6');g.restore()};
const shapeTile=(g,x,y,i,z,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);box(g,-19,-15,42,42,10,'#0004');box(g,-21,-21,42,42,10,'#fff');g.scale(.95,.95);SHAPES[i][2](g);g.restore()};
// animals, each in two colors, so the color matters. Every one has its own clip and caption
const FUR={brown:['#a8683a','#7a4a25','#f3dcc0'],black:['#4a4458','#2b2636','#cfc9dc'],orange:['#f5923a','#c9661a','#ffe6cc'],gray:['#a3a8b8','#767c90','#eceef4'],yellow:['#ffd23f','#e0a91c','#ff8a1f'],white:['#ffffff','#c9d3e2','#ff8a1f'],green:['#5cbf4a','#36902f','#c9f0bd'],blue:['#4a9bea','#2566b8','#cfe6ff'],pink:['#f7a3bd','#dd6d92','#ffd9e4'],red:['#e8453c','#ad2820','#ffd0cb'],purple:['#9a6fd0','#6b3fa0','#e6d8f7']};
const ZOO={dog:['brown','black'],cat:['orange','gray'],duck:['yellow','white'],frog:['green','blue'],pig:['pink','black'],bunny:['white','brown'],bird:['blue','red'],fish:['orange','purple']};
const isZoo=k=>/^a-/.test(k),zooName=k=>k.slice(2).replace('-',' ');
const animal=(g,k)=>{const[,cn,n]=k.split('-'),[a,b,m]=FUR[cn],eye=(x,y,q=3)=>[-1,1].forEach(i=>{dot(g,i*x,y,q+1.4,'#fff');dot(g,i*x,y,q,K);dot(g,i*x+1,y-1.2,1.1,'#fff')}),smile=(y,w=4)=>line(g,K,2,g=>g.arc(0,y,w,.35,Math.PI-.35)),head=(rx,ry,y=0)=>{dot(g,0,y,rx+1.8,b,ry+1.8);dot(g,0,y,rx,a,ry)};
 if(n=='dog'){head(15,14);[-1,1].forEach(i=>{g.save();g.translate(i*15,-3);g.rotate(-i*.25);dot(g,0,2,5.5,b,11);g.restore()});dot(g,0,7,8.5,m,6.5);eye(6,-3);dot(g,0,4,3.4,K,2.6);smile(7,3.4)}
 if(n=='cat'){[-1,1].forEach(i=>{poly(g,b,i*17,-19,i*3,-11,i*16,0);poly(g,'#f7a3bd',i*14.5,-14.5,i*7,-10,i*14,-4)});head(16,13.500,2);[-4,0,4].forEach(x=>line(g,b,2.2,g=>{g.moveTo(x,-10);g.lineTo(x*.8,-5)}));eye(6.5,1);poly(g,'#e0457f',-2.4,5,2.4,5,0,8);smile(8,3);[-1,1].forEach(i=>[4,8].forEach(y=>line(g,'#fff',1.4,g=>{g.moveTo(i*8,y+1);g.lineTo(i*19,y-1+(y-4)*.6)})))}
 if(n=='duck'){[-3,1,5].forEach((x,i)=>line(g,b,3,g=>{g.moveTo(0,-12);g.quadraticCurveTo(x,-17,x+i-1,-20)}));head(15,14.500,0);eye(6.5,-4);dot(g,0,6,10,'#d96a10',5);dot(g,0,5,10,m,4.2);line(g,'#b8550a',1.4,g=>{g.moveTo(-9,5.5);g.quadraticCurveTo(0,8,9,5.5)})}
 if(n=='frog'){[-1,1].forEach(i=>{dot(g,i*9,-10,8,b);dot(g,i*9,-10,6.8,a);dot(g,i*9,-11,4.4,'#fff');dot(g,i*9,-11,2.8,K)});head(18,13,3);dot(g,0,9,12,m,5.5);line(g,K,2.2,g=>g.arc(0,-2,12,.55,Math.PI-.55));[-1,1].forEach(i=>dot(g,i*2.4,0,1.2,K))}
 if(n=='pig'){[-1,1].forEach(i=>poly(g,b,i*16,-17,i*4,-12,i*14,-3));head(16.500,15,1);eye(7,-3,2.7);dot(g,0,5,8,b,6);dot(g,0,4.6,7,cn=='pink'?'#fbc4d5':'#e58fae',5);[-1,1].forEach(i=>dot(g,i*2.7,4.6,1.4,K,2));smile(9,3.4)}
 if(n=='bunny'){[-1,1].forEach(i=>{g.save();g.translate(i*6,-12);g.rotate(i*.16);dot(g,0,0,5.6,b,11);dot(g,0,0,4.4,a,9.8);dot(g,0,1,2.2,'#f7a3bd',7);g.restore()});head(14,12.500,6);eye(5.5,4);poly(g,'#e0457f',-2.2,8,2.2,8,0,10.5);box(g,-2.6,12,5.2,5,1,'#fff');line(g,'#9aa5b8',1,g=>{g.moveTo(0,12);g.lineTo(0,17)})}
 if(n=='bird'){[-3,1].forEach(x=>line(g,b,3.4,g=>{g.moveTo(0,-11);g.quadraticCurveTo(x,-17,x-3,-20)}));[-1,1].forEach(i=>{g.save();g.translate(i*14,4);g.rotate(-i*.5);dot(g,0,0,5,b,9);g.restore()});head(14.500,14.500,1);dot(g,0,9,8.5,m,6);eye(6,-3);poly(g,'#ffb61f',-5,1.5,5,1.5,0,9)}
 if(n=='fish'){poly(g,b,8,0,20,-12,17,0,20,12);poly(g,b,-4,-10,5,-18,8,-8);dot(g,-3,0,16.800,b,12.300);dot(g,-3,0,15,a,10.800);[2,7].forEach(x=>line(g,'#fff',3,g=>{g.moveTo(x-3,-9);g.quadraticCurveTo(x+2,0,x-3,9)}));dot(g,-10,-3,4,'#fff');dot(g,-10.800,-3,2.5,K);line(g,K,1.8,g=>g.arc(-13,3,3.2,.1,1.5))}};
const zooTile=(g,x,y,k,z,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z*1.14,z*1.14);box(g,-20,-16,44,44,11,'#0004');box(g,-22,-22,44,44,11,'#fff');box(g,-20,-20,40,40,9,'#cdeaf7');g.scale(.92,.92);animal(g,k);g.restore()};
const mixup=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let qs=[],extra=[],yay='',slotT=0;
let toks=[],seq=[],at=0,kind='',wd=null,tokOk=true,stuck=0,cheer=0,bonk=0;
/* ---------- recorded voice: voice.mp3 holds every clip, VO says where each one starts and how long it is ---------- */
const VO={"A":[0.0,0.442],"B":[0.742,0.615],"C":[1.657,0.573],"D":[2.53,0.6],"E":[3.43,0.469],"F":[4.199,0.483],"G":[4.982,0.633],"H":[5.915,0.693],"I":[6.907,0.53],"J":[7.737,0.611],"K":[8.648,0.514],"L":[9.462,0.491],"M":[10.253,0.539],"N":[11.093,0.498],"O":[11.891,0.518],"P":[12.709,0.559],"Q":[13.567,0.569],"R":[14.437,0.536],"S":[15.273,0.5],"T":[16.073,0.577],"U":[16.95,0.551],"V":[17.801,0.537],"W":[18.638,0.795],"X":[19.734,0.58],"Y":[20.614,0.605],"Z":[21.519,0.601],"1":[22.421,0.488],"2":[23.208,0.551],"3":[24.06,0.562],"4":[24.922,0.59],"5":[25.811,0.658],"6":[26.769,0.643],"7":[27.712,0.697],"8":[28.709,0.591],"9":[29.6,0.637],"10":[30.537,0.535],"w-CAT":[31.372,0.533],"w-DOG":[32.205,0.584],"w-SUN":[33.089,0.557],"w-HAT":[33.946,0.539],"w-BUS":[34.785,0.624],"w-BED":[35.709,0.567],"w-CUP":[36.575,0.478],"w-STAR":[37.353,0.686],"w-FISH":[38.339,0.548],"w-DUCK":[39.187,0.564],"w-KEY":[40.051,0.54],"w-MOON":[40.891,0.618],"w-BELLA":[41.809,0.644],"w-STELLA":[42.753,0.71],"w-PINTO":[43.763,0.896],"circle":[44.959,0.712],"square":[45.971,0.69],"triangle":[46.962,0.878],"star":[48.14,0.686],"heart":[49.126,0.575],"diamond":[50.0,0.721],"c-red":[51.021,1.554],"g-red":[52.875,1.656],"c-blue":[54.831,1.525],"g-blue":[56.656,1.608],"c-green":[58.564,1.576],"g-green":[60.44,1.724],"c-yellow":[62.463,1.62],"g-yellow":[64.383,1.747],"c-purple":[66.431,1.653],"g-purple":[68.383,1.782],"plus":[70.465,0.58],"eq":[71.345,0.761],"eqq":[72.406,0.919],"abc":[73.625,1.452],"num":[75.377,1.474],"shape":[77.152,1.374],"spell":[78.826,0.874],"miss":[79.999,1.356],"look":[81.655,0.761],"try":[82.716,1.841],"toys":[84.857,2.001],"vac":[87.159,1.318],"dust":[88.777,1.986],"dusted":[91.063,2.161],"trash":[93.524,2.13],"paws":[95.954,1.36],"pot":[97.614,2.084],"zap":[99.998,1.063],"rest":[101.36,2.489],"shh":[104.15,2.382],"full":[106.832,2.745],"hi":[109.877,3.478],"h1":[113.655,2.025],"h2":[115.98,3.073],"h3":[119.353,2.295],"h4":[121.948,1.741],"h5":[123.989,4.689],"house":[128.978,3.554],"chore":[132.831,2.916],"y0":[136.048,0.964],"y1":[137.311,0.875],"y2":[138.486,0.812],"y3":[139.599,0.71],"y4":[140.609,0.915],"y5":[141.824,0.692],"y6":[142.816,1.125],"y7":[144.241,0.841],"r0":[145.382,3.023],"r1":[148.705,2.627],"r2":[151.632,2.02],"r3":[153.952,1.882],"r4":[156.134,2.878],"r5":[159.313,2.242],"r6":[161.855,1.928],"r7":[164.083,1.972],"two":[166.356,2.224],"three":[168.88,2.23],"five":[171.41,2.209],"room0":[173.919,1.393],"room1":[175.612,1.302],"room2":[177.213,1.274],"room3":[178.787,1.289],"room4":[180.376,1.373],"room5":[182.049,1.447],"room6":[183.796,1.299],"v0":[185.395,1.382],"v1":[187.077,1.388],"v2":[188.765,1.546],"v3":[190.611,1.565],"v4":[192.476,1.528],"v5":[194.304,1.474],"v6":[196.078,1.468],"t0":[197.846,1.452],"t1":[199.598,1.461],"t2":[201.359,1.387],"t3":[203.046,1.354],"t4":[204.7,1.416],"t5":[206.416,1.507],"t6":[208.223,1.359],"t7":[209.882,1.509],"t8":[211.691,1.54],"t9":[213.531,1.343],"t10":[215.174,1.58],"t11":[217.054,1.487],"puz":[218.84,3.02],"pz0":[222.16,0.825],"pz1":[223.285,1.149],"pz2":[224.734,0.882],"pz3":[225.916,0.86],"pd0":[227.076,2.5],"pd1":[229.876,2.208],"pd2":[232.385,1.874],"phouse":[234.559,2.821],"ptry":[237.68,1.815],"poffer":[239.795,2.834],"star2":[242.929,1.258]};
// voice2.mp3 holds the lines added since 1.2.0
const VO2={"k-red":[0,0.856],"k-blue":[1.206,0.868],"k-green":[2.425,0.9],"k-yellow":[3.675,0.865],"k-purple":[4.89,0.935],"color":[6.175,1.183],"sup":[7.708,1.504],"tap":[9.561,1.905],"dark":[11.816,1.789],"light":[13.955,0.775],"lanes":[15.08,2.115],"clock":[17.545,1.86],"late":[19.755,1.737],"beat":[21.843,1.012],"neat":[23.204,2.484],"rows":[26.038,0.983],"jhouse":[27.37,2.3],"jendless":[30.021,2.696],"jride":[33.067,2.619],"jmow":[36.037,2.228],"jrake":[38.615,1.708],"jpile":[40.673,2.137],"jlaundry":[43.16,1.757],"jcolor":[45.268,2.245],"jcar":[47.862,1.574],"jrinse":[49.786,1.405],"dhouse":[51.541,1.481],"dendless":[53.372,1.236],"dride":[54.959,1.247],"dmow":[56.555,1.142],"drake":[58.047,1.27],"dlaundry":[59.667,1.522],"dcar":[61.539,1.498],"jsnow":[63.387,2.915],"jwalk":[66.651,1.438],"jdrive":[68.439,1.447],"jdump":[70.236,2.443],"jsalt":[73.029,1.842],"jbrush":[75.221,2.598],"jscrape":[78.168,1.854],"dsnow":[80.372,1.931],"cont":[82.653,2.029],"animal":[85.032,1.262],"a-brown-dog":[86.645,0.907],"a-black-dog":[87.902,0.886],"a-orange-cat":[89.138,1.006],"a-gray-cat":[90.494,0.876],"a-yellow-duck":[91.72,0.914],"a-white-duck":[92.984,0.845],"a-green-frog":[94.179,0.928],"a-blue-frog":[95.457,0.9],"a-pink-pig":[96.707,0.839],"a-black-pig":[97.895,0.851],"a-white-bunny":[99.097,0.893],"a-brown-bunny":[100.34,0.949],"a-blue-bird":[101.639,0.798],"a-red-bird":[102.787,0.848],"a-orange-fish":[103.985,1.005],"a-purple-fish":[105.339,0.956],"racewhat":[106.645,1.777],"racego":[108.772,2.16],"rwin":[111.283,1.622],"rlose":[113.254,3.199]};
// voice3.mp3 holds the lines added in 1.12.0
const VO3={"jdish":[0,3.007],"jload":[3.357,1.532],"jsoap":[5.239,1.03],"jstart":[6.62,1.685],"ddish":[8.655,1.667],"jplant":[10.672,3.125],"jwater":[14.147,2.237],"jrefill":[16.734,2.596],"jpuddle":[19.679,1.536],"dplant":[21.566,1.469]};
// voice4.mp3 holds the lines added in 1.13.0
const VO4={"jhands":[0,2.45],"hsoap":[2.8,1.1],"hscrub":[4.25,2.671],"hback":[7.271,1.371],"hrinse":[8.992,1.216],"hdry":[10.559,1.405],"dhands":[12.314,1.556],"hoffer":[14.22,2.193],"jpet":[16.762,2.11],"pwater":[19.223,1.281],"peat":[20.854,1.462],"pwrong":[22.667,2.28],"dpet":[25.296,1.16]};
// voice5.mp3 holds the lines added in 1.14.0
const VO5={"jbed":[0,1.976],"bblanket":[2.326,1.341],"bsmooth":[4.016,1.188],"bfold":[5.555,1.46],"bpillow":[7.365,1.27],"bfriend":[8.985,1.12],"dbed":[10.455,1.043],"jfold":[11.848,2.263],"fshirt":[14.461,1.123],"faway":[15.933,1.296],"dfold":[17.579,1.82],"foffer":[19.748,1.071]};
// voice6.mp3 holds the lines added in 1.15.0
const VO6={"jpizza":[0,2.091],"nsauce":[2.441,1.127],"ntop":[3.918,1.307],"noven":[5.575,2.22],"nbake":[8.145,1.349],"dpiz":[9.844,1.663],"ghot":[11.857,1.108],"chot":[13.314,1.032],"gbehind":[14.697,0.934],"cbehind":[15.981,0.751],"gsharp":[17.082,1.927],"csharp":[19.359,1.812]};
// voice7.mp3 holds the line added in 1.16.0
const VO7={"ndust":[0,2.954]};
// voice8.mp3 holds the lines added in 1.17.0
const VO8={"jcompany":[0,1.872],"ctoys":[2.222,1.398],"cfloor":[3.97,1.162],"chands":[5.482,1.625],"clate":[7.457,2.014],"dcompany":[9.821,2.241]};
let vbuf=null,vbuf2=null,vbuf3=null,vbuf4=null,vbuf5=null,vbuf6=null,vbuf7=null,vbuf8=null,vload=0,vq=[],vnow=null,vkey='',onClip=null,vlast={},triedAt=-9,sess=0;
const loadVoice=()=>{if(vload||!ac)return;vload=1;const get=f=>fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>ac.decodeAudioData(b,y,n)));Promise.all([get('voice.mp3'),get('voice2.mp3'),get('voice3.mp3'),get('voice4.mp3'),get('voice5.mp3'),get('voice6.mp3'),get('voice7.mp3'),get('voice8.mp3')]).then(b=>{[vbuf,vbuf2,vbuf3,vbuf4,vbuf5,vbuf6,vbuf7,vbuf8]=b;nextClip()}).catch(()=>{vload=0;vq=[]})};
const nextClip=()=>{if(vnow||!vbuf||save.mute&&!asked)return;const k=vq.shift();if(!k){vkey='';if(onClip)onClip('');return}const v=VO[k]||VO2[k]||VO3[k]||VO4[k]||VO5[k]||VO6[k]||VO7[k]||VO8[k];if(!v)return nextClip();const n=ac.createBufferSource(),g=ac.createGain();n.buffer=VO[k]?vbuf:VO2[k]?vbuf2:VO3[k]?vbuf3:VO4[k]?vbuf4:VO5[k]?vbuf5:VO6[k]?vbuf6:VO7[k]?vbuf7:vbuf8;g.gain.value=1.25;n.connect(g).connect(ac.destination);vnow=n;vkey=k;if(onClip)onClip(k);n.onended=()=>{if(vnow===n){vnow=null;nextClip()}};n.start(0,Math.max(0,v[0]-.02),v[1]+.12)};
/* ---------- captions: every spoken line, in words. They work with the sound off too ---------- */
let capQ=[],capT=0;
const capText=l=>{let t='';l.forEach((k,i)=>{const w=CAPTIONS[k]??(k.startsWith('w-')?(NAMES.some(n=>'w-'+n[0]==k)?k[2]+k.slice(3).toLowerCase():k.slice(2).toLowerCase()):k);if(t&&!/[.!?]$/.test(t)&&(/^[A-Z].*[.!?]$/.test(w)||k.startsWith('w-')&&/(^|\s)[A-Z]$/.test(t)))t+='.';t+=(t?' ':'')+(/[.!?]$/.test(t)?w[0].toUpperCase()+w.slice(1):w)});return t&&(t[0].toUpperCase()+t.slice(1)+(/[.!?]$/.test(t)?'':'.'))};
// where captions go on each screen. Screens that already show the same words don't need them
const capSpot=()=>{const at=(e,y=8,x=0)=>{const b=e.getBoundingClientRect();return[b.top+y,x]};if(!$('hold').hidden||!$('intro').hidden||!$('rest').hidden)return null;if(!$('gate').hidden)return[8,0];if(!$('job').hidden)return at($('jw'),jobs.key=='snow'?46:jobs.racing?54:8,jobs.key=='house'?74:0);if(!$('puz').hidden)return at($('pw'));if(!$('win').hidden||!$('house').hidden)return[8,0];return at(cv,$('clk').hidden?8:50)};
const showCap=()=>{clearTimeout(capT);const e=$('cap'),q=capQ[0],w=q&&capSpot();if(!w){e.hidden=true;if(q)capQ=[];return}e.firstChild.textContent=q.t;e.style.top=w[0]+'px';e.style.right=w[1]+'px';e.hidden=false;capT=setTimeout(()=>{capQ.shift();showCap()},q.ms)};
// when a caption says the same thing as the white hint, only the caption shows
const SAME=/^(toys|tap|dust|dusted|trash|paws|pot|zap|late|dark|lanes|light|j.+)$/;
const caption=(l,how)=>{if(!save.caps)return;const t=capText(l);if(!t)return;const same=l.some(k=>SAME.test(k));if((same||l.includes('vac')&&$('hint').textContent.startsWith('Great job'))&&capSpot()){$('hint').hidden=$('jhint').hidden=true}const all=1000*l.reduce((n,k)=>n+((VO[k]||VO2[k]||VO3[k]||VO4[k]||VO5[k]||VO6[k]||VO7[k]||VO8[k]||[0,.5])[1]+.12),0),parts=[];
 // long lines are split at the ends of sentences, and each piece stays up about as long as it takes to say
 for(const w of t.match(/[^.!?]+[.!?]*\s*/g)||[t]){const p=parts[parts.length-1];if(p&&(p+w).length<=66)parts[parts.length-1]+=w;else parts.push(w)}
 const l2=parts.map((p,i)=>({t:p.trim(),ms:Math.max(same?4200:0,all*p.length/t.length+(i==parts.length-1?500:0),(i==parts.length-1?1100:500)+p.split(' ').length*(save.mute?270:180))}));if(how==1&&capQ.length){capQ.push(...l2);return}capQ=l2;setTimeout(showCap)};
let asked=false; // someone tapped read aloud, so the voice speaks with the sound off too
const hush=()=>{asked=false;vq=[];if(vnow){const n=vnow;vnow=null;try{n.stop()}catch(e){}}vkey='';if(onClip)onClip('');capQ=[];showCap()};
// how: 0 speak now, 1 after what is being said, 2 only when quiet
const voice=(l,how=0,ask=false)=>{l=l.map(String);const quiet=save.mute&&!ask||!ac;if(how==2&&(quiet?capQ.length:vnow||vq.length))return;if(!how)hush();caption(l,how);if(quiet)return;if(ask)asked=true;vq.push(...l);loadVoice();nextClip()};
const any=(p,n)=>{let k;do k=Math.random()*n|0;while(k===vlast[p]);vlast[p]=k;return p+k};
const cheerUp=()=>any('y',8);
const isCol=k=>CN.find(z=>z[0]==k),isShape=k=>SHAPES.findIndex(z=>z[0]==k),said=k=>isCol(k)?'k-'+k:k; // blocks are letters, numbers, shapes or plain colors
const ask=(full=1)=>{if(at>=seq.length)return[];if(kind=='count')return['c-'+qs[0]];if(kind=='math')return[qs[at][0],'plus',qs[at][1],'eqq'];if(kind=='miss')return['w-'+qs[at].w[0],'miss'];
 const l=['look',said(seq[at])];return!full?l:kind=='word'||kind=='name'?['spell','w-'+wd[0],...l]:[kind,...l]};
const picked=()=>{const k=seq[at-1],q=qs[at-1],end=at==seq.length;let l;
 if(kind=='count')l=end?[at,'g-'+k]:[at];else if(kind=='math')l=[q[0],'plus',q[1],'eq',k];else if(kind=='miss')l=[k,'w-'+q.w[0]];else l=end&&wd?[k,'w-'+wd[0]]:[said(k)];
 if(end)l.push(cheerUp());else if(['math','miss','color','sup','animal'].includes(kind))l.push(...ask(kind=='math'||kind=='miss'?1:0));voice(l)};
const goal=()=>kind=='animal'?zooName(seq[at]):kind=='count'?`${qs[0]} block`:kind=='color'?`color ${seq[at]}`:kind=='sup'?(isCol(seq[at])?'color ':/^\d+$/.test(seq[at])?'number ':isShape(seq[at])<0?'letter ':'')+seq[at]:kind=='shape'||kind=='miss'||kind=='math'?(kind=='math'?'number ':'')+seq[at]:seq[at];
const slots=prev=>{clearTimeout(slotT);$('seek').hidden=!seq.length;$('seek').classList.toggle('long',seq.length>6);const j=Math.min(prev?at-1:at,seq.length-1),done=prev||at>=seq.length;let pic=wd&&wd[1],cl=[];
 if(kind=='count'){pic=g=>plain(g,0,0,qs[1],1,0);cl=seq.map((_,i)=>[i+1,i<at?'got':i==at?'now':''])}
 else if(kind=='animal')cl=seq.map((k,i)=>[k,i<at?'got':i==at?'now':'',3]);
 else if(kind=='shape'||kind=='color'||kind=='sup')cl=seq.map((k,i)=>{const p=i<at?'got':i==at?'now':'',q=isShape(k);return q>=0?[q,p,1]:isCol(k)?[k,p,2]:[k,p]});
 else if(kind=='miss'){const q=qs[j];pic=q.w[1];cl=[...q.w[0]].map((k,i)=>i==q.i?[done?k:'?',done?'got':'now']:[k,'got'])}
 else if(kind=='math'){const q=qs[j];cl=[[q[0],'got'],['+','op'],[q[1],'got'],['=','op'],[done?q[0]+q[1]:'?',done?'got':'now']]}
 else cl=seq.map((k,i)=>[k,i<at?'got':i==at?'now':'']);
 $('seek').innerHTML=(pic?'<canvas width="100" height="88"></canvas>':'')+cl.map(k=>`<b class="${k[1]}">${k[2]==3?`<canvas data-a="${esc(k[0])}" width="72" height="72"></canvas>`:k[2]==2?`<i style="background:${isCol(k[0])[1]}"></i>`:k[2]?`<canvas data-s="${esc(k[0])}" width="64" height="64"></canvas>`:esc(k[0])}</b>`).join('');
 $('seek').querySelectorAll('b canvas').forEach(k=>{const g=k.getContext('2d');if(k.dataset.a){g.translate(36,36);g.scale(1.6,1.6);animal(g,k.dataset.a);return}g.translate(32,32);g.scale(1.45,1.45);SHAPES[k.dataset.s][2](g)});
 $('seek').setAttribute('aria-label',seq.length?'Find: '+(at<seq.length?goal():'all done'):'');
 if(pic){const g=$('seek').querySelector('canvas').getContext('2d');g.translate(50,44);g.scale(1.55,1.55);pic(g)}
 if(prev&&at<seq.length)slotT=setTimeout(()=>slots(),1100)};
const KINDS=['animal','shape','color','sup','abc','num','word','count','name','miss','math'];
// Mix deals the games like a shuffled deck, so every one comes up before any repeats
const deal=()=>{let b=Array.isArray(save.bag)?save.bag.filter(k=>KINDS.includes(k)):[];if(!b.length){b=mixup(KINDS);if(b[0]==save.lastk)b.push(b.shift())}save.bag=b;return b[0]};
const choose=()=>{extra=[];yay='';kind=save.find=='mix'?deal():save.find;at=0;wd=null;seq=[];cheer=stuck=0;
 if(kind=='abc')seq=ABC[save.abc%ABC.length];if(kind=='num')seq=NUM[save.num%NUM.length];if(kind=='word'||kind=='name'){wd=kind=='word'?WORDS[save.word%WORDS.length]:NAMES[save.name%NAMES.length];seq=[...wd[0]]}
 if(kind=='count'){const k=CN[save.count%5],n=3+save.count%4;qs=k;seq=Array(n).fill(k[0]);extra=mixup(CN.filter(z=>z!=k)).slice(0,2).flatMap(z=>[z[0],z[0]]);yay=n+' '+k[0]+' blocks!'}
 if(kind=='shape'){const l=mixup(SHAPES.map(z=>z[0]));seq=l.slice(0,5);extra=l.slice(5);yay='All the shapes!'}
 if(kind=='color'){seq=mixup(CN.map(z=>z[0]));yay='All the colors!'}
 if(kind=='animal'){const l=mixup(Object.keys(ZOO)).slice(0,4).map(n=>mixup(ZOO[n]).map(c=>`a-${c}-${n}`));seq=l.map(z=>z[0]);extra=l.slice(0,save.lvl?4:2).map(z=>z[1]);yay='You found them all!'}
 if(kind=='sup'){const L1=mixup([...'ABCDEFGHJKLMNPRSTUVWXYZ']),N1=mixup(['1','2','3','4','5','6','7','8','9']),C1=mixup(CN),S1=mixup(SHAPES.filter(z=>z[1]!=C1[0][1]&&z[1]!=C1[1][1]));seq=mixup([L1[0],N1[0],C1[0][0],S1[0][0],Math.random()<.5?L1[1]:N1[1]]);extra=[L1[2],C1[1][0]];yay='Surprise mix!'}
 if(kind=='miss'){qs=[];for(let i=0;i<WORDS.length&&qs.length<3;i++){const w=WORDS[(save.miss*3+i)%WORDS.length],o=mixup([...w[0]].map((_,i)=>i)).find(i=>!qs.some(q=>q.w[0][q.i]==w[0][i]));if(o!=null)qs.push({w,i:o})}seq=qs.map(q=>q.w[0][q.i]);extra=mixup([...'ABDEGIMNOPSTU'].filter(k=>!seq.includes(k))).slice(0,2);yay='Great spelling!'}
 if(kind=='math'){qs=[];const all=mixup([].concat(...[1,2,3,4,5].map(a=>[1,2,3,4,5].map(b=>[a,b]))).filter(q=>q[0]+q[1]<=(save.math<3&&!save.lvl?5:10)));for(const q of all)if(qs.length<3&&!qs.some(z=>z[0]+z[1]==q[0]+q[1]))qs.push(q);seq=qs.map(q=>''+(q[0]+q[1]));extra=mixup(['1','2','3','4','5','6','7'].filter(k=>!seq.includes(k))).slice(0,2);yay='Great math!'}
 tokOk=!seq.length;slots()};
// Floor the vacuum can comfortably reach: every spot that a 58-unit square of open floor can cover.
const G=4;let open,gw;
const mapOpen=()=>{const q=58,e=5,gh=Math.ceil(H/G)+1;gw=Math.ceil(W/G)+1;open=new Uint8Array(gw*gh);
 for(let y=F;;y=Math.min(y+G,H-q)){for(let x=0;;x=Math.min(x+G,W-q)){if(!items.some(o=>x<o.x+o.w&&x+q>o.x&&y<o.y+o.h&&y+q>o.y)){const a=Math.max(0,(x-e)/G|0),b=Math.min(gw,Math.ceil((x+q+e)/G));for(let j=Math.max(0,(y-e)/G|0);j<Math.min(gh,Math.ceil((y+q+e)/G));j++)open.fill(1,j*gw+a,j*gw+b)}if(x>=W-q)break}if(y>=H-q)break}};
const isOpen=(x,y)=>open[(y/G|0)*gw+(x/G|0)]==1;
const scatter=()=>{toks=[];[...seq,...extra].forEach((ch,i)=>{let best=null,bd=-1;for(let z=0;z<90;z++){const x=rnd(34,W-34),y=rnd(F+34,H-34);if(inside(x,y,27)||!isOpen(x,y))continue;const d=Math.min(Math.hypot(x-W/2,y-H*.62)-15,...toks.map(o=>Math.hypot(o.x-x,o.y-y)));if(d>85){best=[x,y];break}if(d>bd){bd=d;best=[x,y]}}
 best=best||[W/2,H*.5];toks.push({x:best[0],y:best[1],ch,c:isCol(ch)?isCol(ch)[1]:TILE[i%TILE.length],a:rnd(-.25,.25),q:0,w:0})});
 if(lanes){const l=toks.slice(0,seq.length),y=l.map(t=>[t.x,t.y]).sort((a,b)=>a[1]-b[1]);l.forEach((t,i)=>[t.x,t.y]=y[i])}
 const far=(l,d,m)=>{let b=null,bd=-1e9;for(let z=0;z<120;z++){const x=rnd(36,W-36),y=rnd(F+40,H-36);if(inside(x,y,m)||!isOpen(x,y))continue;const q=Math.min(...l.map(o=>Math.hypot(o.x-x,o.y-y)));if(q>d)return{x,y};if(q>bd){bd=q;b={x,y}}}return b||{x:W/2,y:H*.5}};
 const mid={x:W/2,y:H*.66};toys=[];for(const k of mixup([4,6,7,5,10,11,8]).slice(0,3)){toys.push({...far([mid,...toks,...toys,{x:bk.x+30,y:bk.y}],78,24),k,in:0,w:0,a:rnd(-.4,.4)})}
 zap={...far([mid,...toks,...toys],60,24),got:0};boost=0;ev=null;evDone=0;grab=sel=null;before=null};
let gx=0,gy=0,moved=0,clk=0,dash=10,goalT=0,running=false,late=false,dist=0,base=0,par=1,lanes=null,lane=0,neat=0,neatN=0,dk=0,ended=null;
let toys=[],zap={},boost=0,ev=null,evDone=0,sel=null,grab=null,before=null,bk={},kx=0,ky=0;
const tidy=()=>toys.some(t=>!t.in);
const basket=(g,x,y,z)=>{g.save();g.translate(x,y);dot(g,32,46,34,'#0003',7);dot(g,30,10,29,'#7a4a25',8);toys.filter(t=>t.in).forEach((t,i)=>tre(g,14+i*16,4-(i==1?5:0),t.k,.62));poly(g,'#d9974e',1,10,59,10,53,48,7,48);for(let j=0;j<3;j++)for(let i=0;i<5;i++)box(g,7+i*10-(j%2)*3,16+j*11,7,6,2,'#b87432');box(g,-1,7,62,8,4,'#eab06a');g.restore()};
const pot=(g,x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);line(g,'#3f9e4d',4,g=>{g.moveTo(0,-8);g.lineTo(0,-26)});for(let i=0;i<5;i++)dot(g,Math.cos(i*1.257)*7,-30+Math.sin(i*1.257)*7,5,'#f0609a');dot(g,0,-30,4,'#ffd23f');poly(g,'#e8873a',-13,-8,13,-8,9,14,-9,14);box(g,-15,-11,30,7,3,'#f59f52');g.restore()};
const bolt=(g,x,y,z)=>{g.save();g.translate(x,y);g.scale(z,z);dot(g,0,0,30,'#ffe27a55');dot(g,0,0,23,'#ffe27a88');box(g,-11,-15,22,32,5,'#27a567');box(g,-5,-20,10,6,2,'#2b1d3a');poly(g,'#ffd23f',3,-12,-8,3,-1,3,-3,14,8,-2,1,-2);g.restore()};
/* ---------- one messy room ---------- */
let W=400,H=600,S=1,ox=0,oy=0,room,items,cx,cy,bg,fg,film,fc,cells,bits,total,got,nclean,shown,state='play',endT=0,sparks=[],hearts=0,T=0;
const head={x:200,y:300,a:-Math.PI/2},can={x:200,y:380};let tgt=null,down=false,speed=0,tool='vac',dfilm,dc,dcells,nd=0,tr,lid=0,bag=0,found=0,floorOk,dustOk,hop=0,lastStep=0,treads,hintT=0;const du={x:0,y:0,a:0};
const say=t=>{$('hint').textContent=t;$('hint').hidden=false;clearTimeout(hintT);hintT=setTimeout(()=>$('hint').hidden=true,4200)};
const dusty=(x,y)=>!dustOk&&dcells.some(q=>q.on&&Math.hypot(q.x-x,q.y-y)<21);
const off=(w,h)=>{const k=document.createElement('canvas');k.width=Math.max(1,w);k.height=Math.max(1,h);return k};
const inside=(x,y,m)=>items.some(o=>x>o.x-m&&x<o.x+o.w+m&&y>o.y-m&&y<o.y+o.h+m);

const fit=()=>{const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h)return;cv.width=w*d;cv.height=h*d;S=Math.min(cv.width/W,cv.height/H);ox=(cv.width-W*S)/2;oy=(cv.height-H*S)/2;
 const mk=f=>{const k=off(Math.ceil(W*S),Math.ceil(H*S)),g=k.getContext('2d');g.scale(S,S);f(g);return k};
 bg=mk(g=>scene(g,room,W,H));fg=mk(g=>items.forEach(o=>o.d(g,o)))};
// Pro rows: straight, overlapping passes from the far wall to the front. On the stairs, every step is a row
const setLanes=()=>{lanes=null;lane=neat=neatN=0;if(!save.lanes)return;const st=treads&&steps(H),end=st?H-LAND:H,n=st?st.n:Math.ceil((end-F)/(R*1.72)),h=(end-F)/n;lanes=Array.from({length:n+(st?Math.ceil(LAND/(R*1.72)):0)},(_,i)=>({y:i<n?F+i*h:end+(i-n)*R*1.72,h:i<n?h:R*1.72,on:0,all:0}));for(const q of cells){let i=lanes.findIndex(l=>q.y<l.y+l.h);if(i<0)i=lanes.length-1;q.l=i;lanes[i].all++}while(lanes[lane]&&!lanes[lane].all)lane++};
const swept=q=>{neatN++;if(Math.abs(q.l-lane)<2)neat++;lanes[q.l].on++;let k=0;while(lanes[lane]&&lanes[lane].on>=lanes[lane].all*.9){lane++;k=1}if(k)beep(523+lane*40,0,.22,.13)};
const rows=g=>{lanes.forEach((l,i)=>{if(!l.all)return;const now=i==lane,bk=i%2;if(now){g.fillStyle='#ffd23f55';g.fillRect(0,l.y,W,l.h)}g.setLineDash([10,9]);line(g,now?'#fff':'#ffffff80',now?3:2,g=>{g.moveTo(0,l.y);g.lineTo(W,l.y);if(now){g.moveTo(0,l.y+l.h);g.lineTo(W,l.y+l.h)}});g.setLineDash([]);
  if(i<lane)return;const y=l.y+l.h/2,z=now?9:6;for(let x=W*.2;x<W*.9;x+=W*.2)if(now||x==W*.2){const u=now&&!calm?(T*40%40-20)*(bk?-1:1):0;line(g,now?'#2b1d3a':'#ffffffb0',now?5:3,g=>{const d=bk?-z:z;g.moveTo(x+u-d,y-z);g.lineTo(x+u,y);g.lineTo(x+u-d,y+z)})}})};

// more furniture for the bigger rooms
const MORE=[(W,H)=>[table(W-122,H*.42),plant(8,H*.36)],(W,H)=>[plant(10,H*.44)],(W,H)=>[shelf(W-158,H*.34),plant(8,H*.68)],(W,H)=>[table(W-122,H*.44)],(W,H)=>[plant(W-60,H*.52),plant(12,H*.34)],(W,H)=>[blocks(8,H*.36)],()=>[]];
const roomTouched=()=>nclean||got||nd||toys.some(t=>t.in);
const packRoom=()=>({W,H,s:state=='play'?0:1,c:flags(cells),d:flags(dcells),bt:bits.length,b:bits.filter(b=>!b.q).map(b=>[b.k,near2(b.x),near2(b.y),near2(b.r),near2(b.s),b.c,near2(b.h)]),k:kind,seq,extra,yay,at,wd:wd&&wd[0],qs:kind=='miss'?qs.map(q=>[q.w[0],q.i]):qs,t:toks.map(o=>[near2(o.x),near2(o.y),o.ch,o.c,near2(o.a),o.q?1:0]),
 y:toys.map(t=>[near2(t.x),near2(t.y),t.k,t.in||t.fly?1:0,near2(t.a)]),z:[near2(zap.x),near2(zap.y),zap.got?1:0],e:evDone,f:[floorOk,dustOk,tokOk,running,late].map(Number),n:[clk,goalT,dist,base,par,bag,neat,neatN,head.x,head.y].map(near2)});
const saveRoom=active=>{if((state=='play'||state=='trash')&&roomTouched()){wip.set('r'+save.room,packRoom());if(active)played(`${room.n} (${shown}% clean)`)}};
// the last thing played and the settings in use. They go with feedback, and the form shows them first
const played=t=>store.set('last',t);
// a picture of the game for feedback, taken when someone pauses or leaves. It stays in memory, and is sent only if they tick the box
const EXTRA='#gate,#update,#cap,#ktoast,#kfeed,#leave,#backnote,.working,.sr',look=()=>Snapshot.take('#house,#hold,#intro,'+EXTRA);
// the screen they're on, in words
const where=()=>{const up=k=>!$(k).hidden,menu=document.querySelector('#ksheet[open] #sheet-title');if(menu)return menu.textContent;if(up('intro'))return up('how')?'How to play':'Start';if(up('house'))return'Rooms, '+$('ht').textContent;if(up('puz'))return $('pt').textContent+(pz&&pz.done?' (finished)':'');if(up('rest'))return'Break time';if(up('win'))return room.n+' (finished)';const w=up('job')?$('jt').textContent+(up('jend')?' (finished)':''):room.n;return w+(up('hold')?', '+$('hd').textContent.replace('?','').toLowerCase():'')};
// The picture is of the screen Feedback was tapped on. From Help or the Grown-ups tab, it's the last game they paused or left, if there is one
APP.picture=b=>{const help=KS.open&&KS.querySelector('#hs'),tabbed=!KS.open&&b?.closest?.('#t-grown');if(!$('hold').hidden&&!KS.open)look();else if(!(help||tabbed)||!Snapshot.has())Snapshot.take(EXTRA);return Snapshot.data()};
const BLOCKS={mix:'Mix',abc:'ABC',num:'123',word:'Words',name:'Names',miss:'Missing letter',count:'Counting',shape:'Shapes',color:'Colors',animal:'Animals',sup:'Surprise mix',math:'Adding',off:'None'};
APP.context=()=>{const l=LEVELS[save.lvl],ch=[['clock','Beat the clock'],['dark','Vacuum in the dark'],['lanes','Pro rows']].filter(k=>save[k[0]]).map(k=>k[1]);return[`Screen: ${where()}`,`Last played: ${store.get('last')||'nothing yet'}`,`Level: ${l.n} (${l.age[0].toLowerCase()+l.age.slice(1)})`,`Challenges: ${ch.join(', ')||'none'}`,`Learning blocks: ${BLOCKS[save.find]}${save.find=='mix'&&kind?', now '+BLOCKS[kind]:''}`,`Sound ${save.mute?'off':'on'}, captions ${save.caps?'on':'off'}`].join('. ')};
// puts a half-cleaned room back. Returns false if it doesn't fit, such as after a change to the furniture
const revive=o=>{try{if(o.c.length!=cells.length||o.d.length!=dcells.length)return false;
 // every place and count has to be a number. One that couldn't be kept comes back as nothing, and that is fine
 if(![o.n,o.z,...o.t.map(t=>t.slice(0,2)),...o.y.map(t=>t.slice(0,2)),...o.b.map(b=>b.slice(1,5))].flat().every(v=>v===null||typeof v=='number'))return false;
 if(o.seq.some(k=>String(k).length>16))return false; // what to find is a letter, a number or a short name
 const w=o.k=='word'||o.k=='miss'?WORDS:NAMES;kind=o.k;seq=o.seq;extra=o.extra;yay=o.yay;at=o.at;wd=o.wd?w.find(z=>z[0]==o.wd):null;if(o.wd&&!wd)return false;qs=o.k=='miss'?o.qs.map(q=>({w:WORDS.find(z=>z[0]==q[0]),i:q[1]})):o.qs;if(o.k=='miss'&&qs.some(q=>!q.w))return false;
 toks=o.t.map(t=>({x:t[0],y:t[1],ch:t[2],c:t[3],a:t[4],q:t[5],w:0}));toys=o.y.map(t=>({x:t[0],y:t[1],k:t[2],in:t[3],a:t[4],w:0}));zap={x:o.z[0],y:o.z[1],got:o.z[2]};
 bits=o.b.map(b=>({k:b[0],x:b[1],y:b[2],r:b[3],s:b[4],c:b[5],h:b[6],q:0}));got=o.bt-bits.length;before=off(2,2);draw(true);shot(before);for(let i=0;i<got;i++)bits.push({k:'bit',x:-99,y:-99,r:0,s:1,c:'#000',h:0,q:1});
 const wipe=(g,l,f,rad)=>{g.fillStyle='#000';g.beginPath();l.forEach((q,i)=>{if(f[i]=='0'){q.on=0;g.moveTo(q.x+rad,q.y);g.arc(q.x,q.y,rad,0,TAU)}});g.fill()};wipe(fc,cells,o.c,15);wipe(dc,dcells,o.d,10);nclean=cells.filter(q=>!q.on).length;nd=dcells.filter(q=>!q.on).length;
 for(const q of cells)if(!q.on){if(treads&&q.t!=null)treads[q.t].on++;if(lanes)lanes[q.l].on++}if(treads)treads.forEach(k=>{if(k.on>=k.all*.94)k.ok=1});if(lanes)while(lanes[lane]&&lanes[lane].on>=lanes[lane].all*.9)lane++;
 evDone=+o.e||0;[floorOk,dustOk,tokOk,running,late]=o.f.map(Boolean);[clk,goalT,dist,base,par,bag,neat,neatN,head.x,head.y]=o.n;can.x=head.x;can.y=head.y+70;if(o.s)state='trash';slots();$('hint').hidden=true;shown=0;meter();if(state=='trash'){state='play';shown=0;meter();state='trash';shown=100}return true}catch(e){return false}};
const start=(i,o)=>{save.room=i;keep();if(o&&!(o.W>=400&&o.W<=1500&&o.H>=400&&o.H<=1500)){wip.drop('r'+i);o=null}room=ROOMS[i];V=LEVELS[save.lvl]||LEVELS[0];R=V.r;choose();
 const w=cv.clientWidth||400,h=cv.clientHeight||600;if(w<h*1.05){W=400;H=clamp(400*h/w,400,820)}else{H=470;W=clamp(470*w/h,470,1000)}
 W=Math.round(W*V.zoom);H=Math.round(H*V.zoom);if(o){W=o.W;H=o.H}
 items=room.items(W,H);const more=MORE.find((_,k)=>k===i);if(save.lvl&&more)items=[...items,...more(W,H).filter(o=>o.y>F+70&&o.y+o.h<H-110&&!items.some(q=>o.x<q.x+q.w+62&&o.x+o.w+62>q.x&&o.y<q.y+q.h+62&&o.y+o.h+62>q.y))];const furn=items;tr={x:W-47,y:H-60,w:46,h:58,d(){}};bk=room.n=='Stairs'?{x:80,y:H-50,w:60,h:50,d(){}}:{x:1,y:H-50,w:60,h:50,d(){}};items=[...items,tr,bk];[cx,cy]=room.cat(W,H);
 dfilm=off(W*1.5,H*1.5);dc=dfilm.getContext('2d',{willReadFrequently:true});dc.scale(1.5,1.5);furn.forEach(o=>o.d(dc,o));dc.globalCompositeOperation='source-in';dc.fillStyle='rgba(196,186,176,.74)';dc.fillRect(0,0,W,H);
 {const im=dc.getImageData(0,0,dfilm.width,dfilm.height).data;dcells=[];for(let y=5;y<H;y+=11)for(let x=5;x<W;x+=11)if(im[((y*1.5|0)*dfilm.width+(x*1.5|0))*4+3]>130&&!(Math.abs(x-cx)<22&&y>cy-14&&y<cy+4))dcells.push({x,y,on:1})}
 dc.globalCompositeOperation='source-atop';for(let k=0;k<260;k++){dc.fillStyle=pick(['#8d8278','#efe8df','#a99d92'])+'aa';const q=pick(dcells);dc.beginPath();dc.arc(q.x+rnd(-6,6),q.y+rnd(-6,6),rnd(1,3),0,TAU);dc.fill()}
 dc.globalCompositeOperation='destination-out';dc.lineCap='round';dc.lineWidth=46;nd=0;lid=0;bag=0;floorOk=dustOk=false;tool='vac';hop=0;treads=null;
 film=off(W*1.5,H*1.5);fc=film.getContext('2d');fc.scale(1.5,1.5);fc.fillStyle='rgba(112,92,74,.46)';fc.fillRect(0,F,W,H);
 for(let k=0;k<70;k++){const x=rnd(0,W),y=rnd(F,H),r=rnd(14,46);fc.fillStyle=`rgba(80,64,52,${rnd(.04,.13)})`;fc.beginPath();fc.ellipse(x,y,r,r*.6,rnd(0,3),0,TAU);fc.fill()}
 mapOpen();fc.globalCompositeOperation='destination-out';fc.fillRect(0,0,W,F);for(let y=F;y<H;y+=G)for(let x=0;x<W;x+=G)if(!isOpen(x,y))fc.fillRect(x,y,G,G);fc.fillStyle=fc.strokeStyle='#000';fc.lineCap='round';fc.lineWidth=R*2;
 cells=[];for(let y=F+9;y<H;y+=18)for(let x=9;x<W;x+=18)if(!inside(x,y,0)&&isOpen(x,y))cells.push({x,y,on:1});
 if(room.n=='Stairs'){const q=steps(H);treads=Array.from({length:q.n},()=>({on:0,all:0}));for(const k of cells){const i=(k.y-F)/q.h|0;if(i<q.n){k.t=i;treads[i].all++}}}
 setLanes();
 bits=[];const n=Math.round(W*(H-F)/2700*V.mess),put=(k,m)=>{for(let j=0;j<m;j++)for(let z=0;z<40;z++){const x=rnd(16,W-16),y=rnd(F+16,H-16);if(inside(x,y,10)||!isOpen(x,y))continue;bits.push({k,x,y,r:rnd(0,TAU),s:rnd(.8,1.25),c:pick(room.bits),q:0,h:Math.random()});break}};
 put('bit',n*.5|0);put('fur',n*.28|0);put('bun',n*.16|0);
 total=cells.length*.6/cells.length+.4;scatter();nclean=0;got=0;shown=0;state='play';clk=0;running=late=false;dist=base=0;ended=null;dk=0;dash=save.lvl?10:12;par=cells.length*324/(2*R)*1.4+(seq.length+4)*110*V.zoom;goalT=save.best[save.lvl+'-'+i]/10||Math.round(35+par/85);par*=V.ease;sparks=[];hearts=0;tgt=null;down=false;
 head.x=W/2;head.y=H*.6;head.a=-Math.PI/2;can.x=W/2;can.y=head.y+80;
 kx=cx;ky=cy;toysay();$('name').textContent=room.n;document.body.style.setProperty('--wall',wallOf(room));meter();fit();if(o&&!revive(o)){wip.drop('r'+i);start(i)}};
// The battery follows how far the vacuum travels. Neat rooms use a quarter of the charge, tidy ones a third, and the rest a half: 4, 3 or 2 rooms
const COST=[.25,1/3,.5],tier=()=>dist<=par?0:dist<=par*1.6?1:2,level=()=>clamp(save.bat-(ended??Math.min(.5,(dist-base)*.25/par)),0,1);
const meter=()=>{const raw=.6*nclean/cells.length+.4*got/bits.length,m=(floorOk?1:Math.min(1,raw/.95))*(seq.length?.66:.78)+(seq.length?.12*at/seq.length:0)+(dustOk?1:Math.min(1,nd/dcells.length/.92))*.22;shown=state=='play'?Math.max(shown,Math.min(99,Math.floor(m*100))):100;$('pct').textContent=shown+'%';$('fill').style.width=shown+'%';const l=level();$('blv').setAttribute('width',Math.max(3,28*l));$('blv').setAttribute('fill',l<.3?'#f0433a':'#4cb944');return raw};

const bit=(g,b)=>{g.save();g.translate(b.x,b.y);const s=b.s*(1-b.q*.7);g.scale(s,s);
 if(b.k=='paw'){g.rotate(b.r);dot(g,0,3,6.5,'#5b3a22',5.500);[-6,0,6].forEach(i=>dot(g,i,i?-4:-6,2.800,'#5b3a22'))}
 else if(b.k=='bun'){const w=Math.sin(T*3+b.h*9)*1.5;dot(g,2,9,14,'#0002',4);for(let i=0;i<7;i++){const a=i*TAU/7+b.r;dot(g,Math.cos(a)*8,Math.sin(a)*7+w*.4,7,'#8d8798')}dot(g,0,0,10,'#a9a3b5');dot(g,-4,-1,2.6,'#fff');dot(g,4,-1,2.6,'#fff');dot(g,-4,-1,1.3,'#2b1d3a');dot(g,4,-1,1.3,'#2b1d3a')}
 else{g.rotate(b.r);if(b.k=='fur'){for(let i=0;i<6;i++)line(g,i%2?'#f49a3c':'#c9670f',2.2,g=>{g.moveTo(-13+i*2,i*3-8);g.bezierCurveTo(-4,-14+i*4,3,8-i*2,13-i,i*3.4-9)})}
 else if(b.h<.5){dot(g,1,2,6,'#0002',5);poly(g,b.c,-6,-2,-1,-6,6,-3,5,4,-2,6)}else{dot(g,1,2,5,'#0002');dot(g,0,0,5,b.c);dot(g,-7,5,2.6,b.c);dot(g,7,-5,2,b.c)}}
 g.restore()};

/* ---------- sound ---------- */
let ac,hum,saw;
const audio=()=>{if(ac){if(ac.state!='running')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)();const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ac.createBufferSource();n.buffer=b;n.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=750;f.Q.value=.7;hum=ac.createGain();hum.gain.value=0;n.connect(f).connect(hum).connect(ac.destination);n.start();
 saw=ac.createOscillator();saw.type='triangle';saw.frequency.value=130;const sg=ac.createGain();sg.gain.value=.5;saw.connect(sg).connect(hum);saw.start()}catch(e){ac=null}};
const beep=(f,at=0,len=.12,v=.12,to=f)=>{if(!ac||save.mute)return;if(vnow)v*=.45;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)};
let lastPop=0;

/* ---------- finger ---------- */
const place=e=>{const r=cv.getBoundingClientRect(),k=cv.width/r.width;let x=((e.clientX-r.left)*k-ox)/S,y=((e.clientY-r.top)*k-oy)/S;return[x,y]};
const nearBk=m=>grab.x>bk.x-m&&grab.x<bk.x+bk.w+m&&grab.y>bk.y-m-8&&grab.y<bk.y+bk.h+m;
const toysay=()=>say(V.tap?'Tap the toys to put them away!':'Put the toys in the basket first!'),toyclip=()=>V.tap?'tap':'toys';
const stow=(t=grab)=>{t.in=1;t.fly=0;if(t==grab){grab=null;down=false}const n=toys.filter(t=>t.in).length;[523,659,784].slice(0,n).forEach((f,i)=>beep(f,i*.09,.2,.16));for(let i=0;i<12;i++)sparks.push({k:'star',x:bk.x+30,y:bk.y,vx:rnd(-90,90),vy:rnd(-150,-30),g:160,l:.9,c:pick(['#ffd23f','#fff','#f0609a'])});if(!tidy()){let fast=save.clock&&clk<=dash;if(fast){goalT+=5;clk=0}say(fast?'Fast! 5 bonus seconds!':save.lanes?'Follow the lines, one row at a time.':save.dark?'Lights out! Follow the headlight.':'Great job! Now vacuum the floor!');clk=0;voice([cheerUp(),...(save.dark?['dark']:[]),...(lanes?['lanes']:save.dark?[]:['vac']),...ask()])}};
const aim=e=>{let[x,y]=place(e);if(tool=='toy'){if(!grab)return;if(!moved&&Math.hypot(x-gx,y-gy)<14*V.zoom)return;moved=1;grab.x=clamp(x,16,W-16);grab.y=clamp(y-(e.pointerType=='mouse'?0:20),30,H-16);if(nearBk(12))stow();return}if(tool=='dust'){du.x=clamp(x,4,W-4);du.y=clamp(y-(e.pointerType=='mouse'?0:22),4,H-4);return}if(e.pointerType!='mouse')y-=38*V.zoom;const m=13;x=clamp(x,18,W-18);y=clamp(y,F+14,H-15);
 for(const o of items)if(x>o.x-m&&x<o.x+o.w+m&&y>o.y-m&&y<o.y+o.h+m){const q=[[o.x-m,y],[o.x+o.w+m,y],[x,o.y-m],[x,o.y+o.h+m]].filter(p=>p[0]>=18&&p[0]<=W-18&&p[1]>=F+14&&p[1]<=H-15).sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0];if(q)[x,y]=q}
 tgt=[x,y]};
// On Easy, tapping a block sends the vacuum to it. A finger that then slides takes over.
let pid=null,drive=null,dx0=0,dy0=0;
cv.addEventListener('pointerdown',e=>{audio();if(drive){drive=null;down=false;tgt=null}if(state!='play'&&state!='trash'||down)return;running=true;const[x,y]=place(e);if(state=='play'&&tidy()){if(sel&&!sel.in&&x>bk.x-24*V.zoom&&x<bk.x+bk.w+24*V.zoom&&y>bk.y-34*V.zoom){const t=sel;sel=null;t.fly=.001;t.fx=t.x;t.fy=t.y;$('hint').hidden=true;beep(500,0,.1,.12,700);return}const D=o=>Math.hypot(o.x-x,o.y-y),t=toys.filter(o=>!o.in&&!o.fly).sort((a,b)=>D(a)-D(b))[0];if(t&&D(t)<46*V.zoom){grab=t;gx=x;gy=y;moved=0;tool='toy';down=true;pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(_){}$('hint').hidden=true;beep(500,0,.1,.12,700);return}}
 if(V.tap&&state=='play'&&!tidy()){const D=o=>Math.hypot(o.x-x,o.y-y),t=toks.filter(o=>!o.q).sort((a,b)=>D(a)-D(b))[0];if(t&&D(t)<34){drive=t;dx0=x;dy0=y;tool='vac';down=true;tgt=[t.x,t.y];pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(_){}$('hint').hidden=true;beep(500,0,.1,.12,700);return}}
 tool=state=='play'&&dusty(x,y)?'dust':'vac';if(Math.abs(x-kx)<30&&y>ky-62&&y<ky+8){hearts=1.6;beep(620,0,.35,.12,880);for(let i=0;i<6;i++)sparks.push({k:'heart',x:kx+rnd(-20,20),y:ky-50,vx:rnd(-20,20),vy:rnd(-60,-30),l:1.4,c:'#f0433a'});if(tool!='dust')return}
 if(tidy()&&tool!='dust'){toys.forEach(t=>t.w=.7);beep(220,0,.12,.1,180);toysay();voice([toyclip()],2);return}
 pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(_){}down=true;$('hint').hidden=true;aim(e);du.px=du.x;du.py=du.y});
cv.addEventListener('pointermove',e=>{if(down&&e.pointerId===pid){if(drive){const[x,y]=place(e);if(Math.hypot(x-dx0,y-dy0)<14)return;drive=null}aim(e)}});
const up=e=>{if(e.pointerId===pid&&!drive){if(grab){if(nearBk(38))stow();else if(V.tap&&!moved){const t=grab;grab=null;t.fly=.001;t.fx=t.x;t.fy=t.y}else{if(!moved){sel=grab;say('Now tap the basket!')}grab=null}}down=false;tgt=null}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up);
document.addEventListener('touchmove',e=>{if($('house').hidden&&$('intro').hidden&&!popup())e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- each frame ---------- */
const segD=(p,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,u=l?clamp(((p.x-ax)*dx+(p.y-ay)*dy)/l,0,1):0;return Math.hypot(p.x-ax-u*dx,p.y-ay-u*dy)};
let savedAt=0;const step=dt=>{T+=dt;if(T-savedAt>4){savedAt=T;saveRoom(1)}if(save.clock&&running&&(state=='play'||state=='trash'))tock(dt);dk+=((save.dark&&state=='play'&&!tidy()&&!floorOk?1:0)-dk)*Math.min(1,dt*3);hearts=Math.max(0,hearts-dt);const px=head.x,py=head.y;
 if(tgt&&(state=='play'||state=='trash')){const k=1-Math.exp(-dt*16);head.x+=(tgt[0]-head.x)*k;head.y+=(tgt[1]-head.y)*k}
 speed=Math.hypot(head.x-px,head.y-py)/Math.max(dt,.001);
 let dx=head.x-can.x,dy=head.y-can.y,d=Math.hypot(dx,dy)||1;if(d>78){can.x=head.x-dx/d*78;can.y=head.y-dy/d*78}else if(d<52){can.x=head.x-dx/d*52;can.y=head.y-dy/d*52}
 can.x=clamp(can.x,30,W-30);can.y=clamp(can.y,F-10,H-32);
 head.a=Math.atan2(head.y-can.y,head.x-can.x);
 const on=down&&tool=='vac'&&(state=='play'||state=='trash');hop=Math.max(0,hop-dt*5);
 if(treads){const q=(can.y-F)/steps(H).h|0;if(q!=lastStep){lastStep=q;if(on)hop=1}}
 if(down&&tool=='dust'&&state=='play'){dc.beginPath();dc.moveTo(du.px,du.py);dc.lineTo(du.x+.01,du.y);dc.stroke();let m=0;for(const q of dcells)if(q.on&&segD(q,du.px,du.py,du.x,du.y)<23){q.on=0;nd++;m++;if(Math.random()<.22)sparks.push({k:'puff',x:q.x,y:q.y,vx:rnd(-40,40),vy:rnd(-45,5),l:rnd(.4,.8),c:'#d8cfc6'})}
  if(m&&T-lastPop>.07){lastPop=T;beep(rnd(900,1300),0,.05,.05,rnd(1500,2000))}du.a+=(clamp((du.x-du.px)*.06,-.6,.6)-du.a)*.2;du.px=du.x;du.py=du.y}
 if(drive&&(!down||drive.q||Math.hypot(drive.x-head.x,drive.y-head.y)<6)){drive=null;down=false;tgt=null}
 const atCan=on&&[head,can].some(p=>p.x>tr.x-27&&p.x<tr.x+tr.w+27&&p.y>tr.y-32&&p.y<tr.y+tr.h+27);
 const dirt=n=>{for(let i=0;i<n;i++)sparks.push({k:'dirt',x:can.x+rnd(-9,9),y:can.y-12,vx:(tr.x+22-can.x)*1.6+rnd(-14,14),vy:(tr.y-can.y)*1.6-60+rnd(-20,20),g:240,l:.62,c:pick([...room.bits,'#8d8798','#c9670f'])})};
 lid+=((state=='trash'||state=='dump'||state=='end'||atCan||bag==-1?1:0)-lid)*Math.min(1,dt*9);
 if(atCan&&state=='play'&&bag>.3){bag=0;dirt(24);[300,240,190].forEach((f,i)=>beep(f,i*.08,.12,.12,f*.7))}
 if(atCan&&state=='trash'){state='dump';endT=0;down=false;tgt=null;const left=TRE.map((_,i)=>i).filter(i=>!save.tre[i]);found=pick(left.length?left:TRE.map((_,i)=>i));for(let i=0;i<8;i++)beep(320-i*18,i*.12,.12,.12,170)}
 if(state=='dump'){endT+=dt;if(endT<.9&&Math.random()<dt*70)dirt(2);bag=Math.max(0,bag-dt*1.1);if(endT>1.3)party()}
 if(on){const R2=boost?R*1.75:R;fc.lineWidth=R2*2;dist+=Math.hypot(head.x-px,head.y-py);fc.globalAlpha=1;fc.beginPath();fc.moveTo(px,py);fc.lineTo(head.x+.01,head.y);fc.stroke();
  for(const q of cells)if(q.on&&segD(q,px,py,head.x,head.y)<R2-1){q.on=0;nclean++;if(lanes)swept(q);bag=Math.min(1,bag+.7/cells.length);if(treads&&q.t!=null){const k=treads[q.t];if(++k.on>=k.all*.94&&!k.ok){k.ok=1;beep([523,587,659,698,784,880,988,1047,1175,1319,1397][treads.length-1-q.t]||523,0,.4,.17);const h=steps(H).h;for(let i=0;i<7;i++)sparks.push({k:'star',x:60+(W-120)*i/6,y:F+(q.t+.4)*h,vx:0,vy:-40,l:.9,c:'#ffd23f'})}}}
  for(const b of bits)if(!b.q&&segD(b,px,py,head.x,head.y)<R2+7)b.q=.01;
  if(!zap.got&&segD(zap,px,py,head.x,head.y)<R+8){zap.got=1;boost=7;say('Super suction!');voice(['zap'],1);beep(300,0,.5,.18,1200);for(let i=0;i<14;i++)sparks.push({k:'star',x:zap.x,y:zap.y,vx:rnd(-140,140),vy:rnd(-140,140),l:.8,c:'#ffd23f'})}}
 boost=Math.max(0,boost-dt);for(const t of toys){t.w=Math.max(0,t.w-dt);if(t.fly){t.fly+=dt*2.2;const u=Math.min(1,t.fly);t.x=t.fx+(bk.x+30-t.fx)*u;t.y=t.fy+(bk.y+6-t.fy)*u-Math.sin(u*Math.PI)*90;if(u==1)stow(t)}}
 if(state=='play'&&!ev&&evDone<(save.lvl?2:1)&&!floorOk&&nclean/cells.length>(evDone?.68:.38)){evDone++;let y=0;if(save.ev++%2==0)for(let z=0;z<80&&!y;z++){const q=rnd(F+70,H-70);let ok=1;for(let x=40;x<W-40;x+=12)if(inside(x,q,14)||inside(x,q-22,6)){ok=0;break}if(ok)y=q}keep();
  if(y){const d=cx<W/2?1:-1;ev={k:'walk',t:0,y,a:d>0?46:W-46,b:d>0?W-46:46,n:0}}
  else{let q=null;for(let z=0;z<200&&!q;z++){const x=rnd(60,W-60),y=rnd(F+70,H-70);if(!inside(x,y,42)&&isOpen(x,y))q=[x,y]}if(q)ev={k:'pot',t:0,x:q[0],y:q[1]}}
  if(ev){say(ev.k=='walk'?'Uh-oh! Muddy paws!':'Oops! The cat knocked over a plant!');voice([ev.k=='walk'?'paws':'pot'],1)}}
 kx=cx;ky=cy;if(ev){ev.t+=dt;if(ev.k=='walk'){const t=ev.t,hopTo=(ax,ay,bx,by,u)=>{kx=ax+(bx-ax)*u;ky=ay+(by-ay)*u-Math.sin(u*Math.PI)*50},Z=3.6;
   if(t<.6)hopTo(cx,cy,ev.a,ev.y,t/.6);else if(t<.6+Z){const u=(t-.6)/Z;kx=ev.a+(ev.b-ev.a)*u;ky=ev.y-Math.abs(Math.sin(t*9))*4;if(u*15>ev.n){bits.push({k:'paw',x:kx,y:ev.y+(ev.n%2?7:-5),r:ev.b>ev.a?1.57:-1.57,s:1.15,c:'#5b3a22',q:0,h:1});ev.n++}}
   else if(t<1.2+Z)hopTo(ev.b,ev.y,cx,cy,(t-.6-Z)/.6);else ev=null}
  else if(ev.t>.9){const{x,y}=ev;ev=null;beep(180,0,.2,.2,70);for(let i=0;i<16;i++){const a=rnd(0,TAU),d=rnd(0,34);bits.push({k:'bit',x:clamp(x+Math.cos(a)*d,14,W-14),y:clamp(y+Math.sin(a)*d,F+14,H-14),r:a,s:rnd(.9,1.4),c:pick(['#5b3a22','#7a4a25','#e8873a','#3f9e4d','#f0609a']),q:0,h:Math.random()})}
   fc.globalAlpha=1;fc.globalCompositeOperation='source-over';for(let i=0;i<7;i++){fc.fillStyle='rgba(80,50,28,.4)';fc.beginPath();fc.ellipse(x+rnd(-18,18),y+rnd(-14,14),rnd(14,24),rnd(10,18),0,0,TAU);fc.fill()}fc.globalCompositeOperation='destination-out';fc.fillStyle='#000';for(const q of cells)if(!q.on&&Math.hypot(q.x-x,q.y-y)<30){q.on=1;nclean--;if(lanes)lanes[q.l].on--}}}
 bonk=Math.max(0,bonk-dt);cheer=Math.max(0,cheer-dt);if(state=='play'&&!tokOk)stuck+=dt;
 for(const o of toks){o.w=Math.max(0,o.w-dt);if(o.q&&o.q<1){o.q=Math.min(1,o.q+dt*3.2);o.x+=(head.x-o.x)*o.q*.4;o.y+=(head.y-o.y)*o.q*.4;o.a+=dt*14}
  else if(on&&!o.q&&state=='play'&&(!drive||drive===o)&&segD(o,px,py,head.x,head.y)<R+4){
   if(o.ch==seq[at]){o.q=.01;at++;stuck=0;slots(kind=='miss'||kind=='math');beep(440*Math.pow(2,[0,2,4,5,7,9,11,12,14,16][at-1]/12),0,.3,.18);
    for(let i=0;i<8;i++)sparks.push({k:'star',x:o.x,y:o.y,vx:rnd(-90,90),vy:rnd(-110,20),l:.7,c:pick(['#ffd23f','#fff',o.c])});
    if(at==seq.length){tokOk=true;for(const k of toks)if(!k.q)k.q=.01;cheer=2.4;save.mix++;save[kind]=(save[kind]||0)+1;if(save.find=='mix'){save.bag=(save.bag||[]).filter(k=>k!=kind);save.lastk=kind}keep();[523,659,784,1047].forEach((f,i)=>beep(f,.25+i*.1,.25,.15));}picked()}
   else if(!o.w){o.w=.7;if(!bonk){bonk=.7;beep(200,0,.12,.1,160);stuck+=3;if(T-triedAt>4){triedAt=T;voice(kind=='count'||kind=='math'||kind=='miss'?ask():['try',said(seq[at])],2)}}}}}
 for(const b of bits)if(b.q&&b.q<1){b.q=Math.min(1,b.q+dt*5);b.x+=(head.x-b.x)*b.q*.5;b.y+=(head.y-b.y)*b.q*.5;b.r+=dt*12;if(b.q>=1){got++;bag=Math.min(1,bag+.3/bits.length);if(T-lastPop>.045){lastPop=T;beep(rnd(420,760),0,.07,.09,rnd(900,1200))}}}
 if(state=='play'){const raw=meter();
  if(!floorOk&&!ev&&raw>=.95){floorOk=true;for(const b of bits)if(!b.q)b.q=.01;[659,784,1047].forEach((f,i)=>beep(f,i*.09,.2,.13));if(save.dark)voice(['light'],1);if(nd/dcells.length<.92){say('Now rub the furniture to dust it!');voice(['dust'],1)}}
  if(!dustOk&&nd/dcells.length>=.92){dustOk=true;[784,988,1175].forEach((f,i)=>beep(f,i*.09,.2,.13));if(!floorOk){say('All dusted! Now vacuum the floor.');voice(['dusted'],1)}if(tool=='dust')down=false}
  if(floorOk&&dustOk&&!tokOk&&stuck<90){stuck=99;say(`Now find the ${goal()}!`);voice(ask(0),1)}
  if(floorOk&&dustOk&&tokOk&&!cheer){state='trash';down=false;tgt=null;bag=Math.max(bag,.6);meter();say('Empty the vacuum in the trash can!');voice(['trash'],1)}}
 if(floorOk){fc.globalAlpha=.09;fc.fillRect(0,0,W,H)}
 if(dustOk){dc.fillStyle='rgba(0,0,0,.1)';dc.fillRect(0,0,W,H)}
 if(state=='end'){endT+=dt;hearts=1;if(endT>2.3){state='won';prize()}}
 for(const s of sparks){if(s.g)s.vy+=s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.l-=dt}sparks=sparks.filter(s=>s.l>0);
 if(ac&&hum){hum.gain.setTargetAtTime(on&&!save.mute?(.07+Math.min(.07,speed/9000))*(vnow?.3:1):0,ac.currentTime,.07);saw.frequency.setTargetAtTime(120+Math.min(90,speed/8),ac.currentTime,.1)}};

const party=()=>{state='end';endT=0;$('hint').hidden=true;[523,659,784,1047,1319].forEach((f,i)=>beep(f,.1+i*.11,.28,.16));for(let i=0;i<(calm?20:90);i++)sparks.push({k:'star',x:rnd(0,W),y:rnd(-140,F),vx:rnd(-25,25),vy:rnd(120,260),l:rnd(1.6,3),c:pick(['#ffd23f','#f0433a','#54b3e8','#4cb944','#fff'])})};
// vacuum in the dark: the headlight, the vacuum and the duster light the floor. It gets brighter near the end, so nobody hunts for the last specks blind
const nk=off(2,2),night=()=>{const w=Math.ceil(W/2),h=Math.ceil(H/2);if(nk.width!=w||nk.height!=h){nk.width=w;nk.height=h}const g=nk.getContext('2d'),done=clamp((nclean/cells.length-.7)/.2,0,1);g.setTransform(.5,0,0,.5,0,0);g.globalCompositeOperation='copy';g.globalAlpha=1;g.fillStyle=`rgba(9,11,38,${(.95-.4*done)*dk})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';
 const glow=(x,y,r,a=1)=>{const q=g.createRadialGradient(x,y,r*.35,x,y,r);q.addColorStop(0,`rgba(0,0,0,${a})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
 glow(can.x,can.y,62,.85);glow(head.x,head.y,R+42);{const L2=190,q=g.createRadialGradient(head.x,head.y,10,head.x,head.y,L2);q.addColorStop(0,'#000');q.addColorStop(.6,'rgba(0,0,0,.8)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.moveTo(head.x,head.y);g.arc(head.x,head.y,L2,head.a-.5,head.a+.5);g.fill()}
 if(down&&tool=='dust')glow(du.x,du.y,85);else if(!dustOk&&!down){const q=dcells.find(q=>q.on&&q.y>60&&q.x>30&&q.x<W-30);if(q)glow(q.x,q.y+10,60,.7)}for(const o of toks)if(!o.q&&o.ch==seq[at]&&stuck>V.help)glow(o.x,o.y,60,.8);if(!zap.got)glow(zap.x,zap.y,42,.6);
 c.drawImage(nk,0,0,W,H);[-1,1].forEach(i=>dot(c,kx+i*8,ky-36,3.2,`rgba(255,226,122,${dk})`))};
/* ---------- beat the clock ---------- */
const mmss=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
const tock=dt=>{clk+=dt;if(!tidy()&&!late&&clk>goalT){late=true;say('Time’s up, but you can still finish!');voice(['late'],2)}};
const clockText=()=>{const e=$('clk');e.hidden=!save.clock;if(!save.clock)return;const t=state=='play'&&tidy()?`Toys: ${mmss(dash-clk)}`:late?'Keep going!':`${mmss(goalT-clk)} left`;if(e.textContent!=t)e.textContent=t};
const draw=still=>{clockText();c.setTransform(1,0,0,1,0,0);c.fillStyle=wallOf(room);c.fillRect(0,0,cv.width,cv.height);c.drawImage(bg,ox,oy);c.setTransform(S,0,0,S,ox,oy);c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
 c.drawImage(film,0,0,W,H);if(lanes&&!still&&state=='play'&&!floorOk&&!tidy())rows(c);
 const find=state=='play'&&!floorOk&&nclean/cells.length>V.ring;
 for(const b of bits)if(b.q<1){if(find&&!b.q)line(c,'#fff',3,g=>g.arc(b.x,b.y,19+Math.sin(T*5)*3,0,TAU));bit(c,b)}
 if(find)for(const q of cells)if(q.on&&(q.x+q.y|0)%4==0)star(c,q.x,q.y,4+Math.sin(T*6+q.x)*2,'#fff');
 for(const o of toks)if(o.q<1){const next=!o.q&&o.ch==seq[at],help=next&&(stuck>V.help||floorOk),j=help&&!calm?Math.abs(Math.sin(T*5))*9:0;if(help)line(c,'#ffd23f',5,g=>g.arc(o.x,o.y,33+Math.sin(T*5)*3,0,TAU));const bx=o.x+(o.w?Math.sin(T*45)*4*o.w:0),z=1-o.q*.75;if(isZoo(o.ch))zooTile(c,bx,o.y-j,o.ch,z,o.a);else if(isCol(o.ch))plain(c,bx,o.y-j,o.c,z,o.a);else if(isShape(o.ch)>=0)shapeTile(c,bx,o.y-j,isShape(o.ch),z,o.a);else block(c,bx,o.y-j,o.ch,o.c,z,o.a)}
 if(!zap.got&&state=='play')bolt(c,zap.x,zap.y,calm?1:1+Math.sin(T*4)*.08);
 c.drawImage(fg,0,0,W,H);c.drawImage(dfilm,0,0,W,H);
 if(state=='play'&&!dustOk&&(floorOk||nd/dcells.length>.75))dcells.forEach((q,i)=>{if(q.on&&i%7==0)star(c,q.x,q.y,4+Math.sin(T*6+q.x)*2,'#fff')});
 {const tt=state=='play'&&tidy();basket(c,bk.x,bk.y-(tt&&!calm?Math.abs(Math.sin(T*4))*6:0));if(tt&&!still)toys.forEach(t=>{if(!t.in&&!t.fly&&t!=grab)line(c,'#fff',4,g=>g.arc(t.x,t.y,31+(calm?0:Math.sin(T*4)*3),0,TAU))})}
 for(const t of toys)if(!t.in){const h=t==grab||t.fly;if(t==sel&&!h){dot(c,t.x,t.y,27,'#ffd23f');line(c,'#fff',4,g=>g.arc(t.x,t.y,27+Math.sin(T*6)*2,0,TAU))}dot(c,t.x+3,t.y+(h?34:17),h?14:20,'#0003',6);c.save();c.translate(t.x+Math.sin(T*45)*5*t.w,t.y);c.rotate(h?0:t.a);tre(c,0,0,t.k,h?1.35:1.08);c.restore()}
 {const w=state=='trash'&&!still;trash(c,tr.x,tr.y-(w&&!calm?Math.abs(Math.sin(T*6))*9:0),lid);if(w){const y=tr.y-42-(calm?0:Math.sin(T*6)*6);line(c,'#fff',14,g=>{g.moveTo(tr.x+22,y-34);g.lineTo(tr.x+22,y)});poly(c,'#fff',tr.x+2,y-6,tr.x+42,y-6,tr.x+22,y+18);line(c,'#f0433a',7,g=>{g.moveTo(tr.x+22,y-34);g.lineTo(tr.x+22,y)});poly(c,'#f0433a',tr.x+8,y-3,tr.x+36,y-3,tr.x+22,y+13)}}
 const near=Math.hypot(head.x-kx,head.y-ky)<105&&down;
 if(ev&&ev.k=='pot'){const u=Math.min(1,ev.t/.9);pot(c,cx+20+(ev.x-cx-20)*u,cy-10+(ev.y-cy+10)*u-Math.sin(u*Math.PI)*70,u*7)}
 cat(c,kx,ky+(hearts&&!calm?-Math.abs(Math.sin(T*9))*5:0),T,hearts?'happy':near?'wary':'');
 const shake=down&&!calm?Math.sin(T*60)*.9:0,hx=head.x,hy=head.y,ca=Math.cos(head.a),sa=Math.sin(head.a);
 const hose=g=>{g.moveTo(can.x+ca*24,can.y+sa*24);g.quadraticCurveTo((can.x+hx)/2-sa*9,(can.y+hy)/2+ca*9,hx,hy)};
 const bs=(boost?1+Math.min(.65,boost,(7-boost)*4):1)*R/35;c.save();c.translate(hx,hy);c.rotate(head.a);c.scale(1,bs);box(c,-7,-30,24,64,9,'#0003');box(c,-12,-31,24,62,9,SKINS[save.skin][2]);box(c,-12,-31,17,62,8,SKINS[save.skin][1]);box(c,7,-26,5,52,2,'#2b1d3a');c.restore();
 line(c,'#2b1d3a',13,hose);c.setLineDash([2,9]);line(c,'#7d7391',9,hose);c.setLineDash([]);
 c.save();c.translate(can.x+shake,can.y+shake-Math.sin(hop*Math.PI)*12);if(state=='dump')c.rotate(clamp(endT*3,0,.9)*(tr.x>can.x?1:-1));if(boost){const b2=bs*35/R;dot(c,0,0,44*b2,'#ffe27a66');c.scale(1+(b2-1)*.6,1+(b2-1)*.6)}vac(c,0,0,save.skin,.05+.95*bag,state=='play'&&tidy()?0:T);c.restore();
 if(state=='play'&&!dustOk&&!still&&!tidy()){if(down&&tool=='dust')duster(c,du.x,du.y,.25+du.a+(calm?0:Math.sin(T*22)*.1));else if(!down){const q=dcells.find(q=>q.on&&q.y>60&&q.x>30&&q.x<W-30)||dcells.find(q=>q.on);if(q)duster(c,q.x+(calm?0:Math.sin(T*4)*9),q.y,.25+(calm?0:Math.sin(T*4)*.2))}}
 if(dk>.02&&!still)night();
 if(cheer&&!still){const z=Math.min(1,(2.4-cheer)*4)*Math.min(1,cheer*4),x=W/2,y=H*.5;c.save();c.translate(x,y);c.scale(z,z);if(wd){const q=Math.max(184,wd[0].length*32+40);box(c,-q/2+4,-86,q-8,172,34,'#0003');box(c,-q/2,-92,q,172,34,'#ffd23f');box(c,-80,-80,160,104,24,'#fff');c.save();c.translate(0,-28);c.scale(1.8,1.8);wd[1](c);c.restore()}else{box(c,-150,14,300,66,30,'#ffd23f')}
  c.fillStyle=K;c.textAlign='center';c.font=`700 ${wd?44:38}px Fredoka,"Arial Rounded MT Bold",sans-serif`;c.fillText(wd?wd[0]:yay||seq.join(' '),0,wd?67:60);c.restore()}
 if(state=='end'&&!still){const u=Math.min(1,endT*1.6),x=tr.x+22+(W/2-tr.x-22)*u,y=tr.y+(H*.5-tr.y)*u-Math.sin(u*Math.PI)*50;star(c,x,y,70*u,'#fff');star(c,x,y,60*u,'#ffd23f');tre(c,x,y,found,.5+u*.7)}
 if(!still)for(const s of sparks){c.globalAlpha=Math.min(1,s.l*1.5);if(s.k=='heart'){dot(c,s.x-4,s.y,5,s.c);dot(c,s.x+4,s.y,5,s.c);poly(c,s.c,s.x-8.5,s.y+2.500,s.x+8.5,s.y+2.500,s.x,s.y+12)}else if(s.k=='puff')dot(c,s.x,s.y,11-s.l*8,s.c);else if(s.k=='dirt')dot(c,s.x,s.y,4,s.c);else star(c,s.x,s.y,8,s.c)}c.globalAlpha=1;
 c.restore()};
// On a menu or while paused, nothing here moves, so it looks only a few times a second. A tap or key wakes it right away
let last=0,dozing=0;const stir=()=>{if(dozing){clearTimeout(dozing);dozing=0;requestAnimationFrame(loop)}};
const resting=()=>!$('hold').hidden||popup()||($('job').hidden&&$('puz').hidden&&$('rest').hidden&&!($('house').hidden&&$('win').hidden&&$('intro').hidden));
for(const n of ['click','pointerup','keydown'])addEventListener(n,()=>setTimeout(stir));
const loop=t=>{const dt=Math.min(.04,(t-last)/1000||0);last=t;if(!$('hold').hidden){if(hum&&ac)hum.gain.setTargetAtTime(0,ac.currentTime,.05)}else if(!$('job').hidden){if(!popup())jobs.frame(dt);else if(hum&&ac)hum.gain.setTargetAtTime(0,ac.currentTime,.05)}else if(!$('puz').hidden){pdraw(dt);if(hum&&ac)hum.gain.setTargetAtTime(0,ac.currentTime,.05)}else if(!$('rest').hidden){nap(dt);if(hum&&ac)hum.gain.setTargetAtTime(0,ac.currentTime,.05)}else if($('house').hidden&&$('win').hidden&&$('intro').hidden&&!popup()){if(!before&&bg){before=off(2,2);draw(true);shot(before)}step(dt);draw()}else if(hum&&ac)hum.gain.setTargetAtTime(0,ac.currentTime,.05);if(resting())dozing=setTimeout(()=>{dozing=0;requestAnimationFrame(loop)},200);else requestAnimationFrame(loop)};

/* ---------- reward and rooms ---------- */
const portrait=(k,s,fill=.5)=>{const g=k.getContext('2d'),q=k.width/110;g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,110,110);vac(g,55,65,s,fill,2)};
const shot=k=>{k.width=260;k.height=Math.round(260*cv.height/cv.width);k.getContext('2d').drawImage(cv,0,0,k.width,k.height)};
const prize=()=>{wip.drop('r'+save.room);played(room.n+' (finished)');draw(true);shot($('aft'));{const k=$('bef');k.width=before.width;k.height=before.height;k.getContext('2d').drawImage(before,0,0)}const tr1=tier();save.bat=clamp(save.bat-COST[tr1]*(dist?(dist-base)/dist:1),0,1);ended=0;const i=save.room,s=i+1,fresh=!save.done[i];save.done[i]=1;let wins=[],plus=0,lines=[];if(!tr1){plus++;wins.push('neat');lines.push('Super neat! You can clean 4 rooms on one charge.')}else if(tr1==1)lines.push('Nice and tidy! You can clean 3 rooms on one charge.');else lines.push('Tip: straight lines save battery.');
 if(save.clock){const k=save.lvl+'-'+i,t=Math.round(clk*10),old=save.best[k],ok=clk<=goalT;if(ok){plus++;wins.push('beat')}if(!old||t<old)save.best[k]=Math.max(1,t);lines.push(ok?`You beat the clock: ${mmss(clk)}!`:`Your time was ${mmss(clk)}. The time to beat is ${mmss(goalT)}.`)}
 if(lanes&&neatN){const q=Math.round(neat/neatN*100);if(q>=85){plus++;wins.push('rows')}lines.push(`Neat rows: ${q}%${q>=85?'. Perfect rows!':''}`)}
 if(plus)lines.push(`${plus} bonus ${plus==1?'star':'stars'}!`);$('wb').innerHTML=lines.map(l=>`<span>${l}</span>`).join('');save.stars+=1+plus;const had=save.tre[found];save.tre[found]=(had||0)+1;if(fresh)save.skin=s;keep();$('stars').textContent=save.stars;
 const all=ROOMS.every((_,k)=>save.done[k]);{const k=$('prize'),g=k.getContext('2d');portrait(k,save.skin,.05);g.globalCompositeOperation='copy';g.globalCompositeOperation='source-over';g.clearRect(0,0,110,110);vac(g,38,62,save.skin,.05,2);tre(g,88,78,found,.85)}
 $('wt').textContent=fresh&&all?'The whole house is clean!':'Sparkling clean!';$('wp').textContent=(fresh?`You won the ${room.prize}`:'You won another star')+`, and there was a ${TRE[found]} in the dust!`;sess++;voice([fresh&&all?'house':any('r',8),...(fresh&&all?[]:sess==2?['two']:sess==3?['three']:sess==5?['five']:[]),...wins,fresh?'v'+i:'star2','t'+found,'poffer']);$('win').hidden=false;$('next').focus({preventScroll:true})};
const onward=()=>{const L=ORDER.length,p=ORDER.indexOf(save.room);let n=ORDER[(p+1)%L];for(let k=1;k<=L;k++){const q=ORDER[(p+k)%L];if(!save.done[q]){n=q;break}}enter(n)};
const fresh=i=>{wip.drop('r'+i);start(i);played(room.n+' (just started)');voice(['room'+i,...(save.clock?['clock']:[]),toyclip()])};
const reminder=()=>voice(state=='trash'?['trash']:tidy()?[toyclip()]:at<seq.length?ask(0):floorOk?['dust']:['vac']);
const enter=i=>{unzoom();const o=wip.get('r'+i);if(!o)return fresh(i);start(i,o);if(!roomTouched())return fresh(i);hold('Keep going?',`You left the ${room.n.toLowerCase()} ${state=='trash'?'ready for the trash can':shown+'% clean'}.`,[['Keep going',reminder],['Start over',()=>fresh(i)]]);voice(['cont'])};
/* ---------- pause, and coming back to something unfinished ---------- */
const hold=(t,p,l,caps)=>{hush();$('hd').textContent=t;$('hp').textContent=p;$('hb').innerHTML=l.map((b,i)=>`<button type="button" data-i="${i}">${b[0]}</button>`).join('')+`<div class="${caps?'low':''}">${caps?'<button type="button" data-do="caps" class="capnow"></button>':''}<button type="button" data-do="feedback">Feedback</button></div>`;showCaps();$('hold').hidden=false;$('hb').onclick=e=>{const b=e.target.closest('button');if(!b||!b.dataset.i)return;audio();hush();$('hold').hidden=true;l[+b.dataset.i][1]()};$('hb').firstChild.focus({preventScroll:true})};
const showCaps=()=>document.querySelectorAll('.capnow').forEach(e=>e.textContent='Captions: '+(save.caps?'On':'Off'));
ACTIONS.caps=()=>{save.caps=save.caps?0:1;keep();showCaps();if(!save.caps){capQ=[];showCap()}};
// nothing is cleared without asking twice
const sure=(what,yes,no)=>hold('Start over?',`This clears what you’ve done in ${what}.`,[['Keep my place',no],['Start over',yes]]);
const inRoom=()=>(state=='play'||state=='trash')&&['hold','house','win','intro','rest','puz','job','gate'].every(k=>$(k).hidden);
const pauseRoom=()=>{if(!inRoom())return;down=false;tgt=null;grab=null;saveRoom(1);look();hold('Paused',`${room.n}: ${shown}% clean. Your place is saved.`,[['Keep going',()=>{}],['Start over',()=>sure('this room',()=>fresh(save.room),pauseRoom)],['Rooms',()=>house()]],1)};
$('pause').onclick=pauseRoom;
const STAR='<svg viewBox="0 0 48 48" aria-label="Clean"><path fill="#ffd23f" stroke="#2b1d3a" stroke-width="2.5" stroke-linejoin="round" d="M24 4l6 13 14 2-10 10 2.500 14L24 36.500 11.500 43 14 29 4 19l14-2z"/></svg>';
const unlocked=i=>!i||(i==8?save.help>=1:i==9?save.help>=5:save.done[i-1]);
const tab=t=>{$('tabs').querySelectorAll('button').forEach(b=>{const on=b.dataset.t==t;b.setAttribute('aria-pressed',on);$('t-'+b.dataset.t).hidden=!on});$('ht').textContent={rooms:'Pick a room',puzz:'Puzzles',deco:'Decorate',jobs:'Chores',vacs:'Your vacuums',tres:'Treasures from the dust',grown:'Grown-ups'}[t];if(t=='deco')shop();if(t=='puzz')plist();if(t=='jobs')jobs.menu();if(t=='grown')helped();$('house').scrollTop=0};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t=='jobs')jobs.top();tab(b.dataset.t)};
const SM='<svg viewBox="0 0 24 24"><path fill="#e0a000" d="M12 1.5l3.2 6.8 7.3.9-5.4 5.1 1.4 7.4L12 18.1l-6.5 3.6 1.4-7.4L1.500 9.200l7.300-.9z"/></svg>';
const shop=()=>{const i=save.room,st=ROOMS[i].n=='Stairs';$('purse').textContent=`You have ${save.stars} ${save.stars==1?'star':'stars'} to spend.`;$('wallh').textContent='Wall colors for the '+ROOMS[i].n.toLowerCase();$('rugh').textContent=st?'Rugs go in the other rooms':'Rugs for the '+ROOMS[i].n.toLowerCase();
 const fill=(id,l,cost,cur,pic)=>{$(id).innerHTML=l.map((o,k)=>{const own=!k||save.own[id+k],p=cost(o);return`<button data-k="${k}" aria-pressed="${cur==k}" ${own||save.stars>=p?'':'disabled'}><canvas width="152" height="152"></canvas>${o[0]}${own?'':`<br>${SM} ${p}`}</button>`}).join('');$(id).querySelectorAll('canvas').forEach((c,k)=>{const g=c.getContext('2d');g.scale(2,2);pic(g,k)})};
 fill('hats',HATS,o=>o[1],save.hat,(g,k)=>{const h=save.hat;save.hat=k;g.save();g.translate(38,72);g.scale(.86,.86);cat(g,-3,0,1,'');g.restore();save.hat=h});
 fill('walls',WALLS,()=>1,save.walls[i]||0,(g,k)=>{g.fillStyle=k?WALLS[k][1]:baseWall(ROOMS[i]);g.fillRect(0,0,76,76);win(g,22,16,32,26,'#a5e3ff');g.fillStyle='#fff';g.fillRect(0,58,76,4);g.fillStyle='#e2a867';g.fillRect(0,62,76,14)});
 $('rugs').hidden=st;fill('rugs',RUGS,o=>o[1],save.rugs[i]||0,(g,k)=>{g.fillStyle='#e2a867';g.fillRect(0,0,76,76);if(k)RUGS[k][2](g,38,38,34,25);else{g.save();g.scale(.19,.19);ROOMS[i].floor(g,400,400);g.restore()}})};
['hats','walls','rugs'].forEach(id=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=+b.dataset.k,i=save.room;if(k&&!save.own[id+k]){const p=id=='hats'?HATS[k][1]:id=='walls'?1:RUGS[k][1];if(save.stars<p)return;save.stars-=p;save.own[id+k]=1;$('stars').textContent=save.stars;[660,880,1175].forEach((f,j)=>beep(f,j*.08,.15,.14))}
 if(id=='hats')save.hat=k;else save[id][i]=k;keep();document.body.style.setProperty('--wall',wallOf(room));fit();shop();thumbs()});
/* ---------- real-life helping, behind a grown-up question ---------- */
const helped=()=>{const n=save.help;$('helped').textContent=(n?`Helped ${n} ${n==1?'time':'times'} so far. `:'')+(n<1?'After a real chore, tap the button to give 2 stars and the Gold vacuum.':n<5?`Each real chore gives 2 stars. ${5-n} more to win the Rainbow vacuum!`:'Each real chore gives 2 stars.')};
$('chore').onclick=()=>{const a=6+(Math.random()*4|0),b=6+(Math.random()*4|0),n=a*b;$('gt').textContent='Grown-ups only';$('gq').textContent=`What is ${a} × ${b}?`;$('ans').hidden=false;$('ans').innerHTML=mixup([n,n+a,n-b,n+10]).map(k=>`<button>${k}</button>`).join('');$('gx').textContent='Never mind';$('gate').hidden=false;
 $('ans').onclick=e=>{const t=e.target.closest('button');if(!t)return;if(+t.textContent!==n){$('gate').hidden=true;return}save.help++;save.stars+=2;const w=save.help==1?8:save.help==5?9:0;if(w)save.skin=w;keep();$('stars').textContent=save.stars;$('ans').hidden=true;$('gt').textContent='What a great helper!';$('gq').textContent='You earned 2 stars'+(w?` and the ${SKINS[w][0]} vacuum!`:'!');$('gx').textContent='Yay!';audio();voice(['chore']);[523,659,784,1047].forEach((f,i)=>beep(f,i*.11,.28,.16));helped();vacs()}};
$('gx').onclick=()=>$('gate').hidden=true;
/* ---------- more chores: the games are in chores.js ---------- */
const jobs=Chores({$,rnd,pick,clamp,mixup,box,dot,poly,line,star,heart,vac,cat,tre,bit,shade,scene,furniture:{sofa,plant,table,blocks,cushion,shelf},ROOMS,F,TAU,calm,save,keep,beep,voice,audio,SKINS,wip,flags,played:t=>played(t),look,hold:(...a)=>hold(...a),sure:(...a)=>sure(...a),tick:dt=>{T+=dt},
 hum:on=>{if(ac&&hum)hum.gain.setTargetAtTime(on&&!save.mute?.09*(vnow?.3:1):0,ac.currentTime,.07)},onStar:()=>{$('stars').textContent=save.stars},launch:f=>{audio();unzoom();$('house').hidden=true;f()},onExit:()=>{hush();house(1);tab('jobs')}});
const house=seen=>{hush();saveRoom();if(!seen&&$('house').hidden&&$('intro').hidden)look();setTimeout(nudge);thumbs();vacs();tab('rooms');down=false;tgt=null;if(grab)grab=null;$('house').hidden=false};
const thumbs=()=>{
 $('list').innerHTML=ORDER.map(i=>[ROOMS[i],i]).map(([r,i])=>`<button data-i="${i}"><canvas width="300" height="300"></canvas>${r.n}${save.done[i]?STAR:''}</button>`).join('');
 $('list').querySelectorAll('canvas').forEach((k,i)=>{const g=k.getContext('2d'),r=ROOMS[ORDER[i]];g.scale(.75,.75);scene(g,r,400,400);r.items(400,400).forEach(o=>o.d(g,o));cat(g,...r.cat(400,400),1,'')});
 };
const vacs=()=>{$('modes').innerHTML=[['mix','Mix'],['abc','ABC'],['num','123'],['word','Words'],['name','Names'],['miss','Missing letter'],['count','Counting'],['shape','Shapes'],['color','Colors'],['animal','Animals'],['sup','Surprise mix'],['math','Adding'],['off','None']].map(m=>`<button data-m="${m[0]}" aria-pressed="${save.find==m[0]}">${m[1]}</button>`).join('');
 $('skins').innerHTML=SKINS.map((s,i)=>{const ok=unlocked(i);return`<button data-s="${i}" aria-pressed="${save.skin==i}" ${ok?'':'disabled'}><canvas width="160" height="160"></canvas>${ok?s[0]:'Locked'}</button>`}).join('');
 $('skins').querySelectorAll('canvas').forEach((k,i)=>portrait(k,i));
 $('tre').innerHTML=TRE.map((n,i)=>`<div class="${save.tre[i]?'':'no'}"><canvas width="128" height="128"></canvas>${save.tre[i]?n[0].toUpperCase()+n.slice(1)+(save.tre[i]>1?' ×'+Number(save.tre[i]):''):'Not found'}</div>`).join('');
 $('tre').querySelectorAll('canvas').forEach((k,i)=>{const g=k.getContext('2d');g.scale(2,2);tre(g,32,32,i)})};
$('rooms').onclick=()=>{if(state=='play'||state=='trash')house()};
$('back').onclick=()=>{$('house').hidden=true;unzoom()};
/* ---------- break time ---------- */
const nc=$('nap'),n2=nc.getContext('2d');let rw=400,rh=700,rs=1,plug={x:0,y:0},held=false,inn=false,chg=0,after=null;
const rfit=()=>{const w=nc.clientWidth,h=nc.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h)return;nc.width=w*d;nc.height=h*d;rs=Math.min(nc.width/400,nc.height/600);rw=nc.width/rs;rh=nc.height/rs;if(!inn&&!held)plug={x:rw/2-5,y:rh-125};else if(inn)plug=sock()};
const sock=()=>({x:rw/2+118,y:rh-172});
const rest=f=>{after=f;inn=held=false;chg=level();down=false;tgt=null;$('rest').hidden=false;$('go').hidden=true;$('skip').hidden=false;$('rh').textContent='Break time!';$('rt').textContent='Drag the plug to the charger.';voice(['rest']);rfit()};
const wake=()=>{hush();$('rest').hidden=true;const f=after;after=null;if(inn&&chg>=1){save.bat=1;base=dist;keep()}else if(f){save.bat=1;base=dist;keep()}meter();if(f)f()};
$('go').onclick=wake;$('skip').onclick=wake;
$('batt').onclick=()=>{if(state=='play'||state=='trash'){audio();rest(null)}};
const rp=e=>{const b=nc.getBoundingClientRect(),k=nc.width/b.width/rs;return[(e.clientX-b.left)*k,(e.clientY-b.top)*k]};
nc.addEventListener('pointerdown',e=>{audio();const[x,y]=rp(e);if(!inn&&Math.hypot(x-plug.x,y-plug.y)<75){held=true;try{nc.setPointerCapture(e.pointerId)}catch(_){}}});
nc.addEventListener('pointermove',e=>{if(!held)return;const[x,y]=rp(e);plug={x:clamp(x,20,rw-20),y:clamp(y-14,120,rh-20)};const q=sock();if(Math.hypot(plug.x-q.x,plug.y-q.y)<48){held=false;inn=true;plug=q;$('rt').textContent="Quiet time. Everybody's resting.";voice(['shh']);beep(300,0,.08,.2);beep(700,.1,.25,.14,1000);[523,440,392,330,392,330,294,262].forEach((f,i)=>beep(f,2.6+i*.6,.6,.06))}});
const drop=()=>{held=false};nc.addEventListener('pointerup',drop);nc.addEventListener('pointercancel',drop);
const napper=(g,x,y,z)=>{g.save();g.translate(x,y);g.scale(z,z);const b=calm?0:Math.sin(T*1.7)*2,K='#2b1d3a';
 dot(g,15,72,125,'#0003',13);box(g,-42,40,96,28,8,'#5b2f1c');
 line(g,'#a83a32',66,g=>{g.moveTo(-28,14);g.lineTo(-84,-68)});line(g,'#cf5247',50,g=>{g.moveTo(-26,8);g.lineTo(-80,-70)});
 line(g,'#a83a32',34,g=>{g.moveTo(62,22);g.lineTo(130,10)});line(g,'#cf5247',22,g=>{g.moveTo(62,18);g.lineTo(130,6)});box(g,-50,4,122,46,14,'#a83a32');
 dot(g,-86,-92,27,'#fff3dd',21);
 line(g,'#2f5fa8',25,g=>{g.moveTo(-6,-8);g.lineTo(58,-18);g.lineTo(118,-14)});line(g,'#3f78cc',22,g=>{g.moveTo(-6,-13);g.lineTo(58,-23);g.lineTo(116,-18)});
 [0,9].forEach(k=>{line(g,k?'#ffd23f':'#e0a91c',17,g=>{g.moveTo(124+k,-18);g.lineTo(130+k,-42)});line(g,'#f0433a',4,g=>{g.moveTo(118+k,-26);g.lineTo(134+k,-23)})});
 line(g,'#3aa89f',44+b,g=>{g.moveTo(-14,-12);g.lineTo(-56,-60)});
 line(g,'#e8b08c',15,g=>{g.moveTo(-64,-76);g.lineTo(-72,-86)});
 g.save();g.translate(-80,-104+b*.4);g.rotate(-.42);dot(g,-3,-5,29,'#6b3a1e',28);dot(g,2,3,24,'#f3c19e',23);g.fillStyle='#6b3a1e';g.beginPath();g.ellipse(-1,-13,24,13,-.12,Math.PI,TAU);g.fill();dot(g,-21,4,5,'#f3c19e',6);
 [-6,13].forEach(k=>line(g,K,2.6,g=>g.arc(k,1,4.500,.2,Math.PI-.2)));dot(g,-11,10,4.500,'#f59a8a',3);dot(g,18,10,4.500,'#f59a8a',3);line(g,K,2.6,g=>g.arc(4,9,6,.3,Math.PI-.3));g.restore();
 line(g,'#2f8d86',17,g=>{g.moveTo(-50,-46);g.lineTo(-34,-14);g.lineTo(-8,-22)});dot(g,-2,-24,9,'#f3c19e');
 box(g,-52,2,112,20,10,'#cf5247');box(g,-46,5,98,5,3,'#e87a6c');
 g.save();g.translate(46,-30+b*.5);g.scale(.8,.8);cat(g,0,0,1+T*.25,'happy');g.restore();
 g.restore()};
const nap=dt=>{T+=dt;const g=n2,w=rw,h=rh,cxx=w/2,fl=h-270;if(inn&&chg<1){chg=Math.min(1,chg+dt/8);if(chg>=1){$('rh').textContent='All charged up!';$('rt').textContent='The battery is full.';voice(['full']);$('go').hidden=false;$('skip').hidden=true;[523,659,784,1047].forEach((f,i)=>beep(f,i*.12,.25,.14))}}
 g.setTransform(rs,0,0,rs,0,0);g.fillStyle='#4b3a86';g.fillRect(0,0,w,h);for(let x=(cxx%50)-50;x<w;x+=50){g.fillStyle='#56449a';g.fillRect(x,0,22,fl)}
 g.fillStyle='#b8743f';g.fillRect(0,fl,w,h-fl);g.fillStyle='#0002';for(let y=fl+34;y<h;y+=34)g.fillRect(0,y,w,2);g.fillStyle='#fff';g.fillRect(0,fl-7,w,7);
 const wy=clamp(fl-250,86,200);win(g,cxx-165,wy,96,78,'#1b2450');dot(g,cxx-95,wy+22,12,'#fff3c4');for(let i=0;i<14;i++)dot(g,cxx-162+(i*37)%90,wy+3+((i*29+(calm?0:T*12))%72),1.8,'#fff');
 dot(g,cxx+140,fl-128,92,'#ffe27a22');dot(g,cxx+140,fl-128,58,'#ffe27a2e');box(g,cxx+136,fl-130,8,146,4,'#2b1d3a');dot(g,cxx+140,fl+18,26,'#2b1d3a',7);poly(g,'#ffd23f',cxx+118,fl-160,cxx+162,fl-160,cxx+180,fl-112,cxx+100,fl-112);
 dot(g,cxx,h-105,185,'#2a9d9a',62);dot(g,cxx,h-105,160,'#5cc4bb',50);
 napper(g,cxx-12,fl-8,1.02);
 if(inn)[0,1,2].forEach(i=>{const u=(T*.35+i/3)%1;g.globalAlpha=Math.sin(u*Math.PI);g.fillStyle='#fff';g.font=`700 ${18+u*20}px Fredoka,sans-serif`;g.textAlign='center';g.fillText('Z',cxx-62+u*34+Math.sin(u*7)*5,fl-150-u*62);g.globalAlpha=1});
 const q=sock();box(g,q.x-38,q.y-34,86,104,14,'#0003');box(g,q.x-42,q.y-40,84,104,14,'#e9edf7');box(g,q.x-27,q.y-26,54,44,10,'#c3cce2');[-9,9].forEach(k=>box(g,q.x+k-3,q.y-14,6,19,3,'#2b1d3a'));
 box(g,q.x-29,q.y+30,52,22,5,'#2b1d3a');box(g,q.x+24,q.y+36,5,10,2,'#2b1d3a');const n=inn?Math.max(1,Math.floor(chg*4+.01)):0;for(let i=0;i<4;i++)box(g,q.x-25+i*11.500,q.y+34,9,14,2,i<n||inn&&i==n&&T%1<.5?'#4cb944':'#564a68');
 const vx=cxx-118,vy=h-112;if(!inn&&!held){const m=1+(calm?0:Math.sin(T*5)*.08);line(g,'#fff',4,g=>g.arc(plug.x,plug.y,33*m,0,TAU));line(g,'#fff9',4,g=>g.arc(q.x,q.y-4,36*m,0,TAU))}
 line(g,'#2b1d3a',7,g=>{g.moveTo(vx+22,vy+8);g.bezierCurveTo(vx+60,vy+62,plug.x-30,plug.y+90,plug.x,plug.y+20)});
 if(!inn)[-9,9].forEach(k=>box(g,plug.x+k-3,plug.y-26,6,16,2,'#cfd6e6'));box(g,plug.x-19,plug.y-13,38,30,9,'#f0433a');box(g,plug.x-9,plug.y+15,18,10,4,'#b92a24');poly(g,'#ffd23f',plug.x+3,plug.y-9,plug.x-8,plug.y+4,plug.x-1,plug.y+4,plug.x-3,plug.y+13,plug.x+8,plug.y-1,plug.x+1,plug.y-1);
 g.save();g.translate(vx,vy);const k=1.35+(inn&&!calm?Math.sin(T*1.7)*.02:0);g.scale(k,k);vac(g,0,0,save.skin,.05,inn&&chg<1?0:1);g.restore()};
new ResizeObserver(()=>{if(!$('rest').hidden)rfit()}).observe(nc);
/* ---------- puzzles of the cleaned rooms ---------- */
const PW=400,PH=480,HOUSE=ROOMS.length,allClean=()=>ROOMS.every((_,k)=>save.done[k]);
const roomPic=(g,i)=>{const r=ROOMS[i];scene(g,r,PW,PH);r.items(PW,PH).forEach(o=>o.d(g,o));cat(g,...r.cat(PW,PH),1,'happy');trash(g,PW-47,PH-60,0)};
const housePic=g=>{g.fillStyle='#8fd3f5';g.fillRect(0,0,PW,PH);dot(g,350,38,22,'#ffd23f');dot(g,52,40,20,'#fff',12);dot(g,72,34,20,'#fff',14);box(g,282,18,30,60,3,'#a84a35');poly(g,'#d9423a',200,6,396,96,4,96);poly(g,'#b92a24',4,96,396,96,396,104,4,104);dot(g,200,64,17,'#fff');dot(g,200,64,12,'#a5e3ff');g.fillStyle='#fff3dd';g.fillRect(14,104,372,PH-104);
 [[[2,3],110],[[4,6,5],232],[[0,1],354]].forEach(([l,y])=>{const w=(364-(l.length-1)*6)/l.length;l.forEach((i,j)=>{const x=18+j*(w+6),z=Math.max(w/400,116/400);g.save();g.beginPath();g.roundRect(x,y,w,116,5);g.clip();g.translate(x,y);g.scale(w/400,w/400);const h=116*400/w,r=ROOMS[i];scene(g,r,400,h);r.items(400,Math.max(h,340)).filter(o=>i!=6||o.x>0&&o.x<300?i!=6:true).forEach(o=>o.d(g,o));if(i!=6)cat(g,...r.cat(400,Math.max(h,340)),1,'happy');g.restore()})});g.fillStyle='#4cb944';g.fillRect(0,PH-8,PW,8)};
const pictureOf=(k,i,w)=>{k.width=w;k.height=w*PH/PW;const g=k.getContext('2d');g.scale(w/PW,w/PW);i==HOUSE?housePic(g):roomPic(g,i)};
const pc=$('pc'),pg=pc.getContext('2d');let pz=null,pAfter=null;
const pname=i=>i==HOUSE?'Whole house':ROOMS[i].n;
const puzzle=(i,after)=>{pAfter=after;$('house').hidden=$('win').hidden=true;$('puz').hidden=false;played(`${pname(i)} puzzle, ${save.pz} pieces`);$('px').textContent=after?'Skip':'Back';build(i);voice(['puz'])};
const build=i=>{const n=save.pz,[co,ro]={4:[2,2],6:[2,3],9:[3,3],12:[3,4]}[n],pic=off(2,2);pictureOf(pic,i,800);
 $('pt').textContent=pname(i)+' puzzle';$('pend').hidden=true;$('sizes').style.visibility='';$('sizes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n==n));
 const sg=()=>Math.random()<.5?1:-1,V=Array.from({length:ro},()=>Array.from({length:co-1},sg)),U=Array.from({length:ro-1},()=>Array.from({length:co},sg)),cw=PW/co,ch=PH/ro,t=Math.min(cw,ch)*.27;
 const path=(g,c,r)=>{const E=[r?-U[r-1][c]:0,c<co-1?V[r][c]:0,r<ro-1?U[r][c]:0,c?-V[r][c-1]:0],P=[[0,0,1,0],[cw,0,0,1],[cw,ch,-1,0],[0,ch,0,-1]];g.beginPath();g.moveTo(0,0);
  P.forEach(([x,y,dx,dy],e)=>{const L=e%2?ch:cw,q=(u,w)=>g.lineTo(x+dx*u+dy*w,y+dy*u-dx*w);if(E[e]){const m=L/2;q(m-.3*t,0);for(let a=0;a<=18;a++){const h=(-125-(290*a/18))*Math.PI/180;q(m+.5*t*Math.cos(h),E[e]*(.62*t+.5*t*Math.sin(h)))}q(m+.3*t,0)}q(L,0)});g.closePath()};
 const ps=[];for(let r=0;r<ro;r++)for(let c=0;c<co;c++){const m=t*1.25,k=off((cw+2*m)*2,(ch+2*m)*2),g=k.getContext('2d');g.scale(2,2);g.translate(m,m);path(g,c,r);g.save();g.clip();g.drawImage(pic,-c*cw,-r*ch,PW,PH);g.restore();path(g,c,r);g.strokeStyle='#fff';g.lineWidth=3;g.lineJoin='round';g.stroke();ps.push({c,r,k,m,x:0,y:0,z:1,in:0,w:0})}
 pz={i,co,ro,cw,ch,t,pic,ps,path,order:mixup(ps.map((_,j)=>j)),drag:null,idle:0,hold:0,done:0,sp:[]};pfit(1)};
const pfit=now=>{const w=pc.clientWidth,h=pc.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h||!pz)return;pc.width=w*d;pc.height=h*d;pz.d=d;const wide=w>h*1.05,n=pz.ps.length;let T;
 if(wide){pz.s=Math.min((h-24)/PH,w*.5/PW);pz.bx=w*.27-PW*pz.s/2;pz.by=(h-PH*pz.s)/2;pz.bx=Math.max(14,pz.bx);const x=pz.bx+PW*pz.s+20;T=[x,10,w-x-10,h-20]}
 else{pz.s=Math.min((w-32)/PW,h*.56/PH);pz.bx=(w-PW*pz.s)/2;pz.by=6;const y=pz.by+PH*pz.s+12;T=[8,y,w-16,h-y-8]}
 let b=0;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),z=Math.min(T[2]/c/(pz.cw+pz.t*1.9),T[3]/r/(pz.ch+pz.t*1.9),pz.s);if(z>b){b=z;pz.tc=c;pz.tr=r}}
 pz.tz=b;pz.order.forEach((j,q)=>{const p=pz.ps[j];p.tx=T[0]+T[2]*((q%pz.tc)+.5)/pz.tc;p.ty=T[1]+T[3]*((q/pz.tc|0)+.5)/pz.tr;if(now){p.x=p.tx;p.y=p.ty;p.z=b}});for(const p of pz.ps){p.hx=pz.bx+(p.c+.5)*pz.cw*pz.s;p.hy=pz.by+(p.r+.5)*pz.ch*pz.s}};
const pxy=e=>{const b=pc.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
pc.addEventListener('pointerdown',e=>{audio();if(!pz||pz.done||pz.drag)return;const[x,y]=pxy(e);let b=null,bd=1e9;for(const p of pz.ps)if(!p.in){const q=Math.hypot(p.x-x,p.y-y);if(q<bd){bd=q;b=p}}if(b&&bd<Math.max(48,pz.tz*Math.max(pz.cw,pz.ch)*.8)){pz.drag=b;pz.hold=0;b.id=e.pointerId;b.gx=x;b.gy=y-(e.pointerType=='mouse'?0:24);try{pc.setPointerCapture(e.pointerId)}catch(_){}beep(480,0,.08,.1,640)}});
pc.addEventListener('pointermove',e=>{const p=pz&&pz.drag;if(p&&p.id===e.pointerId){const[x,y]=pxy(e);p.gx=x;p.gy=y-(e.pointerType=='mouse'?0:24)}});
const pdrop=e=>{const p=pz&&pz.drag;if(!p||p.id!==e.pointerId)return;pz.drag=null;pz.idle=0;const lim=Math.min(pz.cw,pz.ch)*pz.s*.5;
 if(e.type!='pointercancel'&&Math.hypot(p.gx-p.hx,p.gy-p.hy)<lim){p.in=1;const n=pz.ps.filter(q=>q.in).length;beep(440*Math.pow(2,[0,2,4,5,7,9,11,12,14,16,17,19][n-1]/12),0,.25,.18);for(let i=0;i<10;i++)pz.sp.push({x:p.hx,y:p.hy,vx:rnd(-130,130),vy:rnd(-150,40),l:.8,c:pick(['#ffd23f','#fff','#f0609a','#54b3e8'])});
  if(n==pz.ps.length){pz.done=1;const first=!save.pzd[pz.i];save.pzd[pz.i]=1;save.stars++;keep();$('stars').textContent=save.stars;[523,659,784,1047,1319].forEach((f,i)=>beep(f,.15+i*.11,.28,.16));for(let i=0;i<(calm?16:70);i++)pz.sp.push({x:rnd(0,pc.clientWidth),y:rnd(-160,0),vx:rnd(-25,25),vy:rnd(140,280),l:rnd(1.6,3.2),c:pick(['#ffd23f','#f0433a','#54b3e8','#4cb944','#fff'])});voice([pz.i==HOUSE?'phouse':any('pd',3),'star2']);$('sizes').style.visibility='hidden';$('pm').textContent='You did it! You won a star!';$('pg').textContent=pAfter?'Next room':'More puzzles';$('pend').hidden=false}
  else voice([any('pz',4)],2)}
 else if(p.gy<pz.by+PH*pz.s&&p.gx>pz.bx&&p.gx<pz.bx+PW*pz.s&&e.type!='pointercancel')voice(['ptry'],2)};
pc.addEventListener('pointerup',pdrop);pc.addEventListener('pointercancel',pdrop);
const pdraw=dt=>{if(!pz)return;T+=dt;const g=pg,s=pz.s,w=pc.width/pz.d;pz.idle+=dt;if(pz.drag)pz.hold+=dt;g.setTransform(pz.d,0,0,pz.d,0,0);g.clearRect(0,0,w,pc.height);
 g.save();g.translate(pz.bx,pz.by);g.scale(s,s);box(g,-7,-3,PW+14,PH+14,16,'#0003');box(g,-7,-7,PW+14,PH+14,16,'#ffd23f');g.fillStyle='#fff';g.fillRect(0,0,PW,PH);g.globalAlpha=pz.done?1:.24;g.drawImage(pz.pic,0,0,PW,PH);g.globalAlpha=1;
 const hint=pz.drag?pz.hold>2.5&&pz.drag:pz.idle>7&&pz.order.map(j=>pz.ps[j]).find(p=>!p.in);
 if(!pz.done){for(const p of pz.ps){g.save();g.translate(p.c*pz.cw,p.r*pz.ch);pz.path(g,p.c,p.r);if(p==hint){g.fillStyle=`rgba(255,210,63,${.45+Math.sin(T*6)*.2})`;g.fill()}g.strokeStyle='#6b3fa088';g.lineWidth=2;g.stroke();g.restore()}}
 g.restore();
 const put=p=>{const z=p.z,m=p.m;g.drawImage(p.k,p.x-(pz.cw/2+m)*z,p.y-(pz.ch/2+m)*z,(pz.cw+2*m)*z,(pz.ch+2*m)*z)};
 for(const p of pz.ps){const f=1-Math.exp(-dt*(p==pz.drag?26:13)),tx=p.in?p.hx:p==pz.drag?p.gx:p.tx,ty=p.in?p.hy:p==pz.drag?p.gy:p.ty-(p==hint&&!calm?Math.abs(Math.sin(T*5))*8:0),tz=p.in?s:p==pz.drag?s*1.04:pz.tz*.98;p.x+=(tx-p.x)*f;p.y+=(ty-p.y)*f;p.z+=(tz-p.z)*f}
 if(!pz.done||pz.ps.some(p=>Math.abs(p.z-s)>.01))for(const p of pz.ps)if(p.in)put(p);for(const p of pz.ps)if(!p.in&&p!=pz.drag)put(p);if(pz.drag)put(pz.drag);
 for(const q of pz.sp){q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;if(q.l>0){g.globalAlpha=Math.min(1,q.l*1.5);star(g,q.x,q.y,9,q.c)}}g.globalAlpha=1;pz.sp=pz.sp.filter(q=>q.l>0)};
const pclose=()=>{hush();look();$('puz').hidden=true;pz=null;const f=pAfter;pAfter=null;if(f)f();else{house(1);tab('puzz')}};
$('px').onclick=$('pg').onclick=pclose;
$('sizes').onclick=e=>{const b=e.target.closest('button');if(!b||!pz||pz.done)return;save.pz=+b.dataset.n;keep();build(pz.i)};
new ResizeObserver(()=>{if(!$('puz').hidden)pfit(0)}).observe(pc);
const plist=()=>{const a=allClean();$('pinfo').textContent=a?'Put a room back together and win a star.':'Clean a room to open its puzzle. Clean them all to open the whole house!';$('plist').innerHTML=[...ORDER,HOUSE].map(i=>{const ok=i==HOUSE?a:save.done[i];return`<button data-i="${i}" ${ok?'':'disabled'}><canvas></canvas>${pname(i)}${save.pzd[i]?STAR:''}</button>`}).join('');$('plist').querySelectorAll('button').forEach(b=>pictureOf(b.firstChild,+b.dataset.i,300))};
$('plist').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){audio();puzzle(+b.dataset.i,null)}};
const moveOn=()=>{if(save.bat<=.2)rest(onward);else onward()};
$('topuz').onclick=()=>puzzle(allClean()&&!save.pzd[HOUSE]&&save.pzd[save.room]?HOUSE:save.room,moveOn);
$('next').onclick=()=>{$('win').hidden=true;moveOn()};
$('list').onclick=e=>{const b=e.target.closest('button');if(b){$('house').hidden=true;enter(+b.dataset.i)}};
$('modes').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.m==save.find)return;save.find=b.dataset.m;keep();$('modes').querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',k==b));if(state=='play'){choose();scatter();meter();wip.drop('r'+save.room);saveRoom()}};
$('skins').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;save.skin=+b.dataset.s;keep();audio();beep(660,0,.12,.12,990);$('skins').querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',k==b))};
const snd=()=>{$('slash').style.display=$('slash2').style.display=save.mute?'':'none';$('sound').setAttribute('aria-pressed',!save.mute)};
$('sound').onclick=()=>{save.mute=!save.mute;keep();snd();audio();if(save.mute)hush();else voice(state=='trash'?['trash']:tidy()?[toyclip()]:at<seq.length?ask():[cheerUp()])};
$('seek').onclick=()=>{audio();if(state=='play'&&!tidy())voice(ask(0));else if(state=='play')voice([toyclip()])};
addEventListener('pagehide',()=>{saveRoom();jobs.stash()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(inRoom()&&roomTouched())pauseRoom();else saveRoom();jobs.away();hush();if(ac)ac.suspend().catch(()=>{})}else if(ac&&!save.mute)ac.resume().catch(()=>{})});
/* ---------- the phone's Back button. The start screen, Pause and a finished room are the first screens, and leaving from them takes two presses ---------- */
const up2=k=>!$(k).hidden,asks=()=>/^(Start over|Stop this puzzle)\?$/.test($('hd').textContent),onRooms=()=>up2('t-rooms');
function depth(){return up2('gate')?4:up2('intro')?up2('how')?fromHouse?3:2:1:up2('hold')?asks()?3:1:up2('puz')||up2('job')||up2('rest')?2:up2('win')?1:up2('house')&&!onRooms()?3:2}
function goBack(){
 if(up2('gate')){$('gate').hidden=true;return true}
 if(up2('intro')){if(!up2('how'))return false;if(fromHouse)play();else{onClip=null;hush();$('how').hidden=true;$('hello').hidden=false}return true}
 if(up2('hold')){if(!asks())return false;$('hb').firstChild.click();return true}
 if(up2('puz')){if(pz&&!pz.done&&pz.ps.some(p=>p.in))hold('Stop this puzzle?','The pieces start over next time.',[['Keep going',()=>{}],['Stop',pclose]]);else pclose();return true}
 if(up2('job')){$('jx').click();return true}
 if(up2('rest')){wake();return true}
 if(up2('win'))return false;
 if(up2('house')){if(!$('t-jobs').hidden&&jobs.top())return true;if(onRooms())$('back').click();else tab('rooms');return true}
 pauseRoom();return true}
const deeper=new MutationObserver(()=>Back.need(depth()));for(const k of['gate','intro','how','hold','house','t-rooms','puz','rest','win','job'])deeper.observe($(k),{attributeFilter:['hidden']});
/* ---------- start screen and how to play ---------- */
const HOW=[g=>{tre(g,20,20,6,.6);tre(g,47,18,5,.55);g.save();g.scale(.85,.85);poly(g,'#d9974e',9,40,69,40,62,74,16,74);box(g,6,36,66,8,4,'#eab06a');for(let i=0;i<5;i++)for(let j=0;j<2;j++)box(g,17+i*9,49+j*11,6,6,2,'#b87432');g.restore()},g=>{g.scale(.72,.72);vac(g,46,46,0,.5,2)},g=>{block(g,22,26,'A',TILE[0],.72,-.12);block(g,45,42,'1',TILE[1],.72,.12)},g=>{g.scale(.72,.72);duster(g,50,28,.5)},g=>{g.scale(.95,.95);trash(g,10,9,.5)}];
const lesson=()=>{$('hello').hidden=true;$('how').hidden=false;$('intro').hidden=false;$('intro').scrollTop=0;const li=[...$('how').querySelectorAll('li')];li.forEach((l,i)=>{l.className='';const g=l.firstChild.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,66,66);g.save();HOW[i](g);g.restore()});
 onClip=k=>li.forEach((l,i)=>{const on=k=='h'+(i+1);l.className=on?'on':''});voice(['hi',...STEPS])},STEPS=['h1','h2','h3','h4','h5'];
$('ha').innerHTML=icon('aloud');$('ha').onclick=()=>{audio();voice(STEPS,0,true)};
const play=()=>{onClip=null;hush();$('intro').hidden=true;unzoom();save.seen=1;keep();if(fromHouse){fromHouse=false;return}enter(save.room)};
let fromHouse=false;
const begin=m=>{save.mute=m;keep();snd();audio()};
$('p1').onclick=()=>{begin(false);loadVoice();if(save.seen)play();else lesson()};$('p0').onclick=()=>{begin(true);if(save.seen)play();else lesson()};
$('ph').onclick=()=>{begin(false);lesson()};$('hg').onclick=play;
$('again').onclick=()=>{fromHouse=true;audio();lesson()};
{const g=$('big').getContext('2d');g.scale(4.18,4.18);vac(g,55,60,save.skin,.3,2)}

snd();$('stars').textContent=save.stars;start(ROOMS[save.room]?save.room:0);
const ro=new ResizeObserver(()=>{if(state=='play'&&!nclean&&!got&&!nd&&!grab&&!toys.some(t=>t.in))start(save.room);else fit()});ro.observe(cv);
requestAnimationFrame(loop);

/* ---------- menus for children and for grown-ups ---------- */
const paint=()=>{const d=document.documentElement.dataset;d.look=L.look;d.text=L.text;d.mode=L.mode;d.contrast=L.contrast?'high':'';store.set('look',L);const w=wallOf(room);document.body.style.setProperty('--wall',w);document.querySelector('meta[name=theme-color]').content=w;fit()};
// the game can't be zoomed, so anyone who zoomed a menu gets the full screen back
const vp=document.querySelector('meta[name=viewport]'),unzoom=()=>{if((visualViewport?.scale||1)>1.01){vp.content='width=device-width,initial-scale=1,maximum-scale=1';setTimeout(()=>{vp.content='width=device-width,initial-scale=1'},400)}};
const quiet=new MutationObserver(()=>{if(popup())hush();else{unzoom();if(!APP.busy())nudge()}});for(const d of[KS,Kit.feed])quiet.observe(d,{attributeFilter:['open']});
const LEVELNAME=()=>`${LEVELS[save.lvl].n}${save.clock+save.dark+save.lanes?' +'+(save.clock+save.dark+save.lanes):''}`;
const showLevel=()=>document.querySelectorAll('.lvnow').forEach(e=>e.textContent='Level: '+LEVELNAME());
ACTIONS.level=()=>{kitOpen('Level',`<form id="set" data-saved><fieldset class="lv"><legend>Pick an age or a level</legend>${LEVELS.map((l,i)=>`<label><input type="radio" name="lvl" value="${i}" ${i==save.lvl?'checked':''}><span><b>${l.n}</b> <i>${l.age}</i><small>${l.text}</small></span></label>`).join('')}</fieldset><fieldset class="lv"><legend>Extra challenges, for any level</legend>${[['clock','Beat the clock','Race your own best time.'],['dark','Vacuum in the dark','Only the headlight shows the dirt.'],['lanes','Pro rows','Lines show how to vacuum neatly.']].map(k=>`<label><input type="checkbox" name="${k[0]}" ${save[k[0]]?'checked':''}><span><b>${k[1]}</b><small>${k[2]}</small></span></label>`).join('')}</fieldset><p class="soft small">Changing this starts the room over.</p></form>`,'Done');
 const f=$('set'),was=[save.lvl,save.clock,save.dark,save.lanes].join();f.onsubmit=e=>e.preventDefault();f.onchange=e=>{const t=e.target;save[t.name]=t.type=='checkbox'?+t.checked:+t.value;keep();showLevel()};
 const done=()=>{KS.removeEventListener('close',done);if([save.lvl,save.clock,save.dark,save.lanes].join()!=was){wip.drop('r'+save.room);start(save.room)}};KS.addEventListener('close',done)};
ACTIONS.themes=()=>{kitOpen('House theme',`<form id="set" data-saved>${looks(LOOKS,L.look)}<p class="soft">Changes the walls and menus. Floors stay the same, so dirt is easy to see.</p><h3>Light or dark menus</h3>${seg('mode',MODES,L.mode)}</form>`,'Done');const f=$('set');f.onsubmit=e=>e.preventDefault();f.onchange=e=>{L[e.target.name]=e.target.value;paint();beep(660,0,.12,.12,990);if(!$('house').hidden){thumbs();shop()}}};
const TOPICS=[
['Cleaning a room',['First, put the toys in the basket so the vacuum can wake up. On Easy, just tap them. On Medium and Hard, drag them, or tap a toy and then the basket. Then drag a finger on the floor and the vacuum follows. On Easy, you can also tap a block and the vacuum drives to it. Rub the furniture to dust it. At 100%, take the vacuum to the trash can to finish the room and win a prize.','When a room is nearly clean, white rings and sparkles show what is left. The last tiny specks clean themselves up. Partway through, the cat makes a new mess, so a clean floor can get dirty again.','Tap the pause button at the top to stop for a while. The clock stops too. The game also pauses by itself if you leave it.']],
['Levels and challenges',['<button class="btn" type="button" data-do="level">Choose a level</button>','Easy is for about ages 3 to 5, Medium for 6 to 8, and Hard for 9 and up. Harder levels have bigger rooms, more dirt, narrower cleaning and fewer hints.','Beat the clock: put the toys away in time for 5 bonus seconds, then race your best time for that room. If time runs out, you can still finish and you lose nothing.','Vacuum in the dark: the lights go out after the toys are away, and come back on when the floor is clean.','Pro rows: clean the yellow row, following the arrows, then the next one. Rows overlap a little so no dirt is missed. On the stairs, each step is a row.']],
['More chores and adventures',['Tap Rooms, then Chores, then a group: Adventures, Outside, Home, or Kitchen and care. Each one wins a star, and nobody can lose. Your level changes how big and how tricky they are.','Whole house: vacuum six rooms, going through the doors. The little map shows what’s clean, and an arrow points to what’s left. Just clean, race the clock, or race the robot. Win the race for a bonus star, and lose nothing if you don’t. Endless room: see how far you get before the battery runs out. Glowing batteries and dirt give more power. So does dusting: rub a plant with your finger.','Company!: company is coming, so do six short jobs on one checklist, in any order, with washing your hands last. On Medium and Hard, finishing before the doorbell wins a bonus star. If it rings first, just keep going.','Obstacle course: the cat rides the vacuum. Slide your finger to steer, collect coins, and use the blue ramps to jump. Getting most of the coins wins a bonus star.','Mow the lawn: go around the flowers. Rake the leaves: push them into the circle, then jump in or bag them. Sort the laundry: drag each piece to its basket, or tap the basket. Wash the car: scrub, then rinse.','Snow day: clear the stairs from the top down, then the sidewalk, the driveway and the car. Finished parts stay done if you leave. On Medium and Hard, dump a full shovel on the side. On Hard, the snow is deep, so go over it twice, and tap icy spots to add salt.','Wash your hands: water, soap, scrub, rinse and dry. On Hard, clean the backs too. After the lawn, leaves, car, plants, dishes or feeding the cat, you can tap Wash your hands.','Feed the cat: scoop the food, fill the water bowl, and wait while the cat eats. On Hard, pick the cat food first. People food never goes in the bowl.','Make the bed: pull up the sheet and the blanket, then add the pillow and a stuffed friend. On Hard, smooth the wrinkles, fold the blanket down and use two pillows.','Make a pizza: stretch the dough, add any toppings you like and tap All done, then tap the grown-up to bake it. On Hard, spread the sauce too. A grown-up does the oven and the cutting.','Kitchen safety words: Hot! Stand back! Behind you! Sharp! A grown-up does this part. The grown-up says each one and the cat says it too.','Fold the laundry: match the socks, fold the clothes and put each one in its drawer. It’s also offered after sorting the laundry.','Load the dishwasher: scrape the food off, drag each dish to its shape, or tap the spot, then add the soap and press the green button. Water the plants: hold the can under the tap to fill it, then hold it over a plant until it perks up. The drops show how much each one needs. Too much makes a puddle, and a rub wipes it up. Both keep your place if you leave.']],
['Learning games',['The boxes at the top show what to find, and the next one is lit up. Vacuum over the matching block to pick it up. A wrong block just wiggles. After a few seconds, the right one bounces. Tap the boxes to hear what to look for.','To choose the game, tap Rooms, then Grown-ups. Pick letters, numbers, words, names, a missing letter, counting, shapes, colors, animals, adding, or a surprise mix with a bit of everything in one room. Mix shuffles all of them, and None turns them off.']],
['Super suction, battery and break time',['Vacuum up the glowing battery on the floor for a few seconds of extra-wide cleaning.','Neat vacuuming saves battery. Straight lines without extra scribbles can clean 4 rooms on one charge and win a bonus star. Tidy cleaning gets 3 rooms, and lots of extra driving gets 2. When it runs low, drag the plug to the charger while everybody rests. Tap the battery any time to take a break.']],
['Stars, puzzles and real chores',['Each clean room or finished puzzle wins a star. Spend stars under Rooms, then Decorate, on cat hats, wall colors and rugs. New vacuums and treasures are under Rooms too.','After a room is clean, tap Puzzle to put it back together. Choose 4, 6, 9 or 12 pieces. Clean every room to open the whole-house puzzle.','Under Rooms, then Grown-ups, tap the chore button after a real chore. A grown-up answers a multiplication question, and the player gets 2 stars. The first and fifth chores also win a special vacuum.']],
['Themes, sound and captions',['Themes, on the start screen and under Rooms, then Decorate, changes the walls and menus. Choose System, Light or Dark menus there too. System matches your phone. Text size and high contrast are in the grown-ups part.','Nothing plays until you choose Play with sound. The music note turns all sound on or off.','<button class="btn capnow" type="button" data-do="caps">Captions</button>','Captions show every spoken line in words at the top of the game, with the sound on or off. You can also turn them on or off from the pause screen.','The letter A with sound waves on this screen reads it in your phone’s own voice. To change that voice or its speed, use your phone’s text-to-speech settings.']],
Vote.topic('Voting is for grown-ups. Tap <b>For grown-ups</b> at the top of Help, answer the question, then tap <b>Vote on ideas</b>.'),
['The Back button',['Your phone’s Back button pauses the game, or closes what’s open. In a puzzle, it asks first, so no pieces are lost.','From Pause, or from the start screen, press it twice to leave. Your place is kept.']],
['Saving, feedback and privacy',['Anyone can send stars or a comment. Look for Feedback or the speech bubble on every screen. While you’re playing, tap Pause first.','Half-cleaned rooms, the whole house and the lawn keep your place, even if you close the game. Come back and tap Keep going or Start over. Changing the level starts them over. The other chores are short and start over, but Snow day keeps the parts you finished.','Progress is saved only on this device. There are no accounts, ads or tracking. Clearing the browser’s data erases everything.','The grown-ups part can save a backup and bring it back on any phone.','If you send feedback, it includes your stars, your comment, the game’s version and a random number that stays the same for this game on this phone. It can also include the level, the settings in use and what was played last, which the form shows you first. You can untick that. If you tick the box, it adds a picture of the screen you were on. The picture shows only this game. It never includes a name.',Vote.privacy]],
['Installing and updates',['<button class="btn" type="button" data-do="install">Put it on your phone</button>','When there’s an update, a message on the start screen or the Rooms screen says which version you have, which one is ready and the main change. It installs only when you tap Update now.']]];
document.querySelectorAll('.fbk[data-do]').forEach(b=>{b.type='button';b.innerHTML=icon('talk')});
ACTIONS.help=()=>{kitHelp(TOPICS,'<div class="two"><button class="btn main" type="button" data-do="tour">Walkthrough</button><button class="btn" type="button" data-do="feedback">Feedback</button><button class="btn" type="button" data-do="grown" style="grid-column:1/-1">For grown-ups</button></div>');showCaps()};
ACTIONS.tour=()=>{close();fromHouse=!$('house').hidden;audio();lesson()};
ACTIONS.grownmenu=()=>kitOpen('For grown-ups',`<div class="menu">${row('gear','Text size and backup','grownset')}${Vote.mark(row('talk','Vote on ideas','vote'))}${row('share','Share this app','share')}${row('phone','Put it on your phone','install')}${row('news','What’s new','news',APP.version)}${row('apps','More of our apps','apps')}${row('info','About this app','credits')}</div>`);
ACTIONS.grownset=()=>{kitOpen('Text size and backup',`<form id="set" data-saved><h3>Text</h3>${seg('text',TEXTS,L.text)}${tick('contrast',L.contrast,'High contrast')}<h3>Backup</h3>${backupHtml('stars, vacuums, treasures, puzzles and best scores')}</form>`,'Done');
 const f=$('set');f.onsubmit=e=>e.preventDefault();f.onchange=async e=>{const t=e.target;if(t.type!='file'){L[t.name]=t.type=='checkbox'?t.checked:t.value;return paint()}
  const d=await readFile(t);if(!d?.done||!d.tre){close();return kitToast('That isn’t a Vroom the vacuum backup.')}
  const mute=save.mute;Object.assign(save,take(d),{bat:typeof d.bat=='number'?clamp(d.bat,0,1):1,mute});keep();wip.clear();showLevel();L=cleanLook(d.look);close();$('stars').textContent=save.stars;start(save.room);paint();$('house').hidden=true;$('intro').hidden=$('hello').hidden=false;$('how').hidden=true;portrait($('big'),save.skin,.3);kitToast('Your stars and treasures are back.')}};
ACTIONS.bksave=()=>{saveFile({...save,look:L},'vroom-backup.json');close();kitToast('Backup saved to your downloads.')};
APP.invite='Try Vroom the vacuum, a cleaning game for young children.';
APP.thanks='With thanks to the makers of the Kokoro voice and the Fredoka font. Read aloud icon by Microsoft, from Fluent System Icons.';
// updates wait for the start screen or the Rooms screen, never the middle of cleaning
let pend=false;const nudge=()=>{if(pend){pend=false;Kit.banner()}};
APP.busy=()=>popup()||!$('hold').hidden||!$('job').hidden||!$('gate').hidden||!(!$('intro').hidden&&!$('hello').hidden||!$('house').hidden&&$('intro').hidden);
APP.waiting=()=>{pend=true;$('rooms').classList.add('dot');$('rooms').setAttribute('aria-label','Rooms. An update is ready')};
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if(arrived)$('hello').querySelector('p').textContent=`Welcome to your new home! ${save.stars} ${save.stars==1?'star':'stars'} came with you.`;
showLevel();showCaps();paint();
{let v=null;try{v=localStorage.getItem('vroom-ver');localStorage.removeItem('vroom-ver')}catch(e){}Kit.startUpdates(v)}
Back.start({back:goBack,depth});Back.need(depth());
}
