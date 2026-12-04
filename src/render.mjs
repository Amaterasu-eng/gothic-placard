import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Drawing, front, offset, point, random, range, side } from './drawing.mjs';
import { beam, boards, ground, box, masonry, roofField } from './materials.mjs';
import { building, buttress, portal } from './architecture.mjs';
import { awning, barrel, crate, ivy, lantern, market, sack, tuft } from './details.mjs';

const target = process.argv[2] ?? 'assets/svg-v5';
const d = new Drawing();
const rng = random(810384);
const left = {x:-31, y:0, w:246, depth:193, wall:369, rise:207};
const right = {x:367, y:61, w:296, depth:192, wall:404, rise:300};
const leftEnd = left.x + left.w;
const support = (a,b,w,fill)=>beam(d,rng,point(a),point(b),w,{fill});
const vine = (coordinates,style)=>ivy(d,coordinates.map(point),style);

ground(d,rng);
for(const [x,y,rx,ry,angle] of [
  [97,4,125,23,7],[488,52,157,24,7],[672,166,88,17,-20],
  [534,-43,110,23,7],[-2,-30,29,12,7],[55,-36,25,11,7],
  [353,-17,40,15,7],[663,-4,34,14,7],[690,62,18,8,-14],
]){
  const p=point([x,y,4]);
  d.ellipse(p,rx,ry,'url(#contact)','none',0,`transform="rotate(${angle} ${p.join(' ')})"`);
}

const connector=front(61,205);
masonry(d,rng,connector,0,4,164,92,{shade:true,course:17,block:27});
boards(d,rng,connector,0,96,164,299,{shaded:true,stride:16});
for(const z of [98,180,254,338,390]){
  beam(d,rng,connector(0,z),connector(164,z-4),9.2,{fill:'#3c3b45'});
}
for(const [a,b] of [[19,71],[81,126],[140,156]]){
  beam(d,rng,connector(a,181),connector(b,254),7,{fill:'#3c3b45'});
  beam(d,rng,connector(b,255),connector(a,337),7,{fill:'#3c3b45'});
}
roofField(d,rng,(u,v)=>point([207+v*.49,43+u,363+v]),177,142,{shade:true,tile:26,pitch:22});

building(d,rng,right,{major:true});
vine([[588,58,458],[608,57,448],[630,62,405],[643,61,364],[645,61,340]],{density:12,scale:1.04});
vine([[616,59,453],[598,57,439],[572,59,429],[569,58,406]],{density:14,scale:.9});
buttress(d,rng,635,68,533);
building(d,rng,left);
buttress(d,rng,371,39,459,{inset:true});

const canopyX = left.x+4;
const canopyW = left.w+22;
const canopyBack = (u,v)=>point([canopyX+u,3+u*.049,274+u*.096+v]);
const canopyLip = (u,v)=>point([canopyX+u,-55+u*.091,274+u*.071+v]);
const stall = front(0);
const stallLamp=point([174,-39,188]);
d.rect(stall,left.x+4,127,left.w-8,103,'url(#under-eave)','none',0);
d.ellipse(offset(stallLamp,-1,48),89,90,'url(#lamp-spill)');

for(const u of [9,canopyW-13]){
  const x = canopyX+u;
  const y = -55+u*.091;
  const top = 215+u*.071;
  support([x,y,top],[x,1,132],7.2,'#514c57');
  support([x,y,top],[x,10,top+3],6.1,'#474651');
}
for(const u of [left.x+8,19,64,111,159,leftEnd-10]){
  support([u,-4,313],[u,-4,331],7,'#615a62');
}
for(const x of [left.x+3,leftEnd-11])box(d,x,-6,4,22,22,20,'#9b9097','#7f7881','#555766');
market(d,rng,37,-12,7,163);
market(d,rng,285,38,7,68,{small:true});

awning(d,rng,canopyBack,canopyLip,canopyW,{depth:61,drop:58,panels:8});
const nook = side(leftEnd+7);
const nookLip = side(leftEnd+53);
support([leftEnd+53,47,181],[leftEnd,47,108],5.3,'#47434e');
awning(d,rng,(u,v)=>nook(u+46,v+232),(u,v)=>nookLip(u+46,v+232),80,{depth:43,drop:48,panels:4});
lantern(d,stallLamp,{scale:.89,hang:11});

const entranceX=424, entranceY=35, entranceW=196;
portal(d,rng,entranceX,entranceY,entranceW,321,(map,w,floor,recessY)=>{
  const innerLamp=map(w*.36,floor+146);
  d.ellipse(offset(innerLamp,-3,34),60,80,'url(#lamp-spill)');
  market(d,rng,entranceX+w*.19,recessY+2,floor+9,52,{small:true});
  market(d,rng,entranceX+w*.54,recessY-4,floor+8,66,{small:true});
  awning(d,rng,front(recessY+5,entranceX+102,floor+171),front(recessY-21,entranceX+102,floor+171),59,{depth:26,drop:46,panels:4});
  lantern(d,innerLamp,{scale:.65,hang:9});
});

const leftEntryLamp=point([405,30,260]);
const rightEntryLamp=point([630,36,266]);
d.ellipse(offset(leftEntryLamp,17,40),63,86,'url(#lamp-spill)');
d.ellipse(offset(rightEntryLamp,-9,45),69,97,'url(#lamp-spill)');
d.ellipse(point([524,25,47]),91,24,'url(#lamp-spill)','none',0,'opacity=".50"');
lantern(d,leftEntryLamp,{scale:.94,bracket:13});
lantern(d,rightEntryLamp,{scale:.97,bracket:-11});

barrel(d,rng,1,-29,5,55,77);
crate(d,rng,40,-41,4,46,37,35,{open:true,produce:true});
barrel(d,rng,353,-1,5,44,62,{produce:true});
crate(d,rng,322,-30,4,47,37,49);
barrel(d,rng,651,-8,5,54,78,{produce:true});
crate(d,rng,594,-44,4,43,34,32,{open:true});
crate(d,rng,603,-31,34,22,20,6,{open:true});
sack(d,rng,point([687,60,5]),.74);
sack(d,rng,point([690,62,5]),.62);
box(d,60,-9,327,76,15,12,'#8a8084','#716973','#45434f');

vine([[57,-3,349],[22,-3,347],[-12,-5,344],[-24,-8,313],[-31,-8,266],[-37,-9,217],[-41,-8,179]],{density:12,scale:1});
vine([[144,-7,345],[111,-13,346],[91,-16,341],[65,-17,337],[62,-18,312],[52,-17,293]],{density:8,scale:1.05});
vine([[99,-18,342],[88,-19,320],[78,-18,302],[74,-17,291]],{density:10,scale:.85});
vine([[154,-16,502],[170,-17,473],[185,-16,433],[206,-18,404],[228,-14,370],[242,-11,326]],{density:13,scale:1.02});
vine([[658,50,451],[674,50,416],[686,53,375],[689,53,327],[697,51,279],[699,52,227],[696,57,181],[694,58,127],[687,56,74],[683,55,42]],{density:14.5,scale:1.08});
vine([[673,55,416],[655,53,454],[630,52,476],[604,52,485],[587,52,472],[580,50,450]],{density:13,scale:1.03});
vine([[677,57,374],[694,58,351],[699,55,318],[701,60,296]],{density:13,scale:.91});
vine([[678,57,216],[666,51,187],[668,52,149]],{density:12,scale:.88});
vine([[686,54,148],[695,58,128],[700,62,100],[700,62,87]],{density:12,scale:.79});
vine([[-8,-15,107],[-23,-17,97],[-36,-18,72],[-36,-20,43]],{density:10,scale:.94});

for(let i=0;i<30;i++){
  const x = range(rng,-41,693);
  const y = x>690 ? range(rng,-57,244) : range(rng,-86,-55);
  tuft(d,rng,x,y,4.2,range(rng,.32,.94));
}
for(const [x,y,scale] of [[-33,-35,1.15],[-1,-71,.88],[112,-44,.6],[210,-27,.93],[293,-57,.82],
  [378,-85,.78],[619,-60,.67],[657,-14,.82],[681,23,.91],[690,80,.72],[701,125,.78]])
  tuft(d,rng,x,y,4.2,scale);

await mkdir(target,{recursive:true});
await Promise.all([
  writeFile(join(target,'night-apothecary.svg'),d.svg()),
  writeFile(join(target,'studio.svg'),d.svg({background:true})),
]);
