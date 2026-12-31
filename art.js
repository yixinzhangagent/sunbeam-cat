// 全部美术都用代码画成 SVG，不用外部图片。
(function(){
const INK='#1c2340',S=(w=5)=>`stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const r=(x,y,w,h,f,o={})=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx??8}" fill="${f}" ${o.n?'':S(o.s)} ${o.a?`opacity="${o.a}"`:''}/>`;
const p=(d,f='none',o={})=>`<path d="${d}" fill="${f}" ${o.n?'':S(o.s)} ${o.a?`opacity="${o.a}"`:''} ${o.x||''}/>`;
const c=(x,y,a,f,o={})=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${o.b??a}" fill="${f}" ${o.n?'':S(o.s)} ${o.a?`opacity="${o.a}"`:''}/>`;
const t=(x,y,s,z=32,o={})=>`<text x="${x}" y="${y}" font-size="${z}" fill="${o.f||INK}" text-anchor="${o.m||'start'}" font-weight="700" stroke="${o.f||INK}" stroke-width="${o.b??.6}">${s}</text>`;
const g=(x,y,s,b,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${Array.isArray(s)?s.join(' '):s})">${b}</g>`;
const SKIN={橘猫:['#f59a3c','#d9742a','#ffe9c7'],奶牛:['#ffffff','#3a3f55','#ffffff'],黑猫:['#3b3f58','#2a2d42','#565b78'],蓝猫:['#8fa3bd','#7289a6','#d5deea']};
function face(k,m='open'){const[a,b,d]=SKIN[k];const e=k=='黑猫'?'#ffd75e':INK;
 const eyes=m=='open'?c(-20,0,7,e,{b:9,n:1})+c(20,0,7,e,{b:9,n:1})+c(-18,-3,2.5,k=='黑猫'?INK:'#fff',{n:1})+c(22,-3,2.5,k=='黑猫'?INK:'#fff',{n:1}):m=='shut'?p('M-29 0q9 9 18 0M11 0q9 9 18 0','none',{s:4}):p('M-30-6l18 5M30-6l-18 5','none',{s:4})+c(-20,4,5,e,{n:1})+c(20,4,5,e,{n:1});
 return p('M-46-18L-44-62L-14-42ZM46-18L44-62L14-42Z',a)+p('M-39-30L-38-49L-24-40ZM39-30L38-49L24-40Z','#ff9f9a',{n:1})+c(0,-4,52,a,{b:43})
 +(k=='奶牛'?p('M4-46Q46-44 50-8Q30 2 20-14Q4-22 4-46Z',b,{n:1}):p('M-10-45q10 14 0 22M8-45q-4 12 2 20M-48-4q12-2 18 2M48-4q-12-2-18 2','none',{s:5,x:`style="stroke:${b}"`}))
 +c(0,16,21,d,{b:14,n:1})+(k=='奶牛'&&m!='shut'?c(20,0,9,'#fff',{b:11,n:1}):'')+`<g class="eyes">${eyes}</g>`+p('M-5 9h10l-5 6z','#e5533d',{n:1})+p(m=='sulk'?'M-10 25q10-9 20 0':'M0 15q-3 9-11 7M0 15q3 9 11 7','none',{s:3.5})+p('M-34 12l-24-3M-34 18l-22 5M34 12l24-3M34 18l22 5','none',{s:2.5});}
function cat(x,y,s,pose,k='橘猫'){const[a,b,d]=SKIN[k];let o='';
 if(pose=='sit'||pose=='sulk')o=p('M38 74q48 4 44-34q-2-18-18-12','none',{s:25})+p('M38 74q48 4 44-34q-2-18-18-12','none',{s:15,x:`style="stroke:${a}"`})+p('M-42 84Q-52 10 0 8Q52 10 42 84Z',a)+p('M-18 82Q-22 34 0 34Q22 34 18 82Z',d,{n:1})+c(-20,84,15,d,{b:10})+c(20,84,15,d,{b:10})+g(0,-14,1,face(k,pose=='sulk'?'sulk':'open'));
 if(pose=='sleep')o=c(0,30,86,a,{b:46})+p('M-30-10q4 16 0 24M0-15q4 16 0 26M30-10q-2 14-4 22','none',{s:6,x:`style="stroke:${b}"`})+p('M80 40Q70 84 0 76Q-30 74-40 66','none',{s:27})+p('M80 40Q70 84 0 76Q-30 74-40 66','none',{s:17,x:`style="stroke:${a}"`})+g(-48,26,.86,face(k,'shut'),-8);
 if(pose=='run'||pose=='jump'){const j=pose=='jump';o=p(j?'M-66 8Q-116 24-128 70':'M-66 0Q-108-24-128-66','none',{s:25})+p(j?'M-66 8Q-116 24-128 70':'M-66 0Q-108-24-128-66','none',{s:15,x:`style="stroke:${a}"`});
  const L=j?[['M-44 22L-92 52',1],['M-30 28L-70 66',0],['M44 22L92 14',1],['M36 28L86 40',0]]:[['M-44 22L-84 54',1],['M-34 26L-10 62',0],['M40 24L16 58',1],['M46 22L88 50',0]];
  for(const[q,z]of L)o+=p(q,'none',{s:28})+p(q,'none',{s:18,x:`style="stroke:${z?b:a}"`});
  o+=p('M-72 4Q-74-34-20-32L44-34Q74-30 70 6Q66 40 20 38L-36 38Q-68 36-72 4Z',a)+p('M-30-30q6 14 0 26M-6-31q6 14 0 26M18-31q4 12 0 22','none',{s:6,x:`style="stroke:${b}"`})+g(70,-28,.8,face(k,'open'),j?-10:0);}
 return g(x,y,s,o);}
const plant=(x,y,s=1)=>g(x,y,s,p('M0 0Q-50-40-44-92Q-6-70 0 0Q4-80 46-100Q52-40 0 0Q-6-70 2-124Q28-70 0 0','#4bab5e')+p('M-30 0H30L22 52H-22Z','#e5533d'));
const lamp=(x,y,s=1)=>g(x,y,s,p('M0 0V230','none',{s:9})+c(0,232,40,INK,{b:9})+p('M-52 0L-30-74H30L52 0Z','#ffd24a'));
function sky(x,y,w,h,sun=.4,id='a'){return `<clipPath id="k${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath><g clip-path="url(#k${id})">`+r(x,y,w,h,'#ffb24d',{n:1})+r(x,y,w,h*.35,'#ff8f5a',{n:1,rx:0})+c(x+w*.5,y+h*sun,h*.2,'#fff3b0',{n:1})
 +p(`M${x} ${y+h}V${y+h*.66}h${w*.14}v${-h*.14}h${w*.16}v${h*.2}h${w*.12}v${-h*.1}h${w*.2}v${h*.16}h${w*.1}v${-h*.24}h${w*.16}v${h*.14}h${w*.12}V${y+h}Z`,'#8a4d7d',{n:1})+'</g>';}
const win=(x,y,w,h,sun,id)=>sky(x,y,w,h,sun,id)+r(x,y,w,h,'none',{s:7,rx:6})+p(`M${x+w/2} ${y}V${y+h}M${x} ${y+h/2}H${x+w}`,'none',{s:6});
const sofaF=(x,y,s=1,f='#3d63c9',f2='#5b80e0')=>g(x,y,s,r(-130,-110,260,90,f,{rx:26})+r(-104,-52,102,44,f2,{rx:12})+r(2,-52,102,44,f2,{rx:12})+r(-150,-72,46,84,f,{rx:18})+r(104,-72,46,84,f,{rx:18})+r(-106,-8,212,24,f,{rx:4})+p('M-120 14v14M120 14v14','none',{s:10}));
const boards=(x,y,w,h,row=100)=>{let o=r(x,y,w,h,'#dba05e',{n:1,rx:0});for(let i=0;i*row<h;i++){o+=p(`M${x} ${y+i*row}H${x+w}`,'none',{s:3,a:.22});for(let j=0;j<w;j+=260)o+=p(`M${x+(j+(i%2)*130)%w} ${y+i*row}v${Math.min(row,h-i*row)}`,'none',{s:3,a:.22});}return o;};
// 俯视家具（策略版）
const TD={
 bed:(w,h)=>r(6,6,w-12,h-12,'#7b4a2f',{rx:12})+r(16,18,w-32,h-42,'#fff',{rx:12})+r(26,28,(w-64)/2,54,'#ffe9c7',{rx:12,s:4})+r(38+(w-64)/2,28,(w-64)/2,54,'#ffe9c7',{rx:12,s:4})+p(`M16 104H${w-16}V${h-34}Q${w/2} ${h-14} 16 ${h-34}Z`,'#8e74d6')+p(`M16 104H${w-16}V134H16Z`,'#b7a4ee'),
 sofa:(w,h)=>r(6,6,w-12,h-12,'#3d63c9',{rx:22})+r(34,34,(w-74)/2,h-52,'#5b80e0',{rx:10,s:4})+r(40+(w-74)/2,34,(w-74)/2,h-52,'#5b80e0',{rx:10,s:4}),
 desk:(w,h)=>r(6,6,w-12,h-12,'#c97b3f',{rx:8})+r(w/2-34,20,68,44,'#33405f',{rx:6,s:4})+c(w-34,58,12,'#fff',{s:4})+p('M24 26h30M24 40h22','none',{s:4}),
 table:(w,h)=>c(w/2,h/2,w/2-8,'#ffd24a')+c(w/2,h/2,w/2-34,'#ffe59a',{s:3})+c(w/2-18,h/2,18,'#fff',{s:4})+c(w/2+28,h/2-16,12,'#e5533d',{s:4}),
 box:(w,h)=>r(8,8,w-16,h-16,'#d9a066',{rx:4})+p(`M8 ${h/2}H${w-8}`,'none',{s:14,x:'style="stroke:#f3d6ad"'})+p(`M8 ${h/2-8}H${w-8}M8 ${h/2+8}H${w-8}`,'none',{s:3}),
 plant:(w,h)=>c(w/2,h/2,34,'#e5533d')+[0,60,120,180,240,300].map(a=>g(w/2,h/2,1,c(0,-24,12,'#4bab5e',{b:24,s:4}),a)).join(''),
 fridge:(w,h)=>r(8,8,w-16,h-16,'#dfe8ee',{rx:8})+r(14,26,w-28,46,'#e5533d',{rx:4,s:3})+t(w/2,57,'别动',26,{m:'middle',f:'#fff'}),
 shelf:(w,h)=>p(`M4 ${h-10}H${w-4}`,'none',{s:5})+r(10,18,w-20,h-40,'#2f8f7d',{rx:4})+['#e5533d','#ffd24a','#fff','#8e74d6','#ffd24a','#e5533d'].map((f,i)=>r(24+i*(w-50)/6,28,(w-62)/6,h-60,f,{rx:2,s:3})).join('')+p(`M4 ${h-10}l12-7M4 ${h-10}l12 7M${w-4} ${h-10}l-12-7M${w-4} ${h-10}l-12 7`,'none',{s:4}),
 wardrobe:(w,h)=>r(6,6,w-12,h-12,'#b8683a',{rx:6})+r(6,6,w-12,30,'#d98a55',{rx:6,s:4})+p(`M${w/2} 36V${h-6}M${w/2-16} 62v14M${w/2+16} 62v14`,'none',{s:5}),
};

// 竖放的家具：把横放的画面转 90 度
const furniture=(k,w,h)=>{const W=w*112,H=h*112;return h>w&&k!=='bed'?`<g transform="translate(${W} 0) rotate(90)">${TD[k](H,W)}</g>`:TD[k](W,H);};
window.ART={INK,r,p,c,t,g,cat,win,boards,furniture,SKIN};
})();
