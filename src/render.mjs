import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Drawing, front, offset, point, random, range, side } from './drawing.mjs';
import { beam, ground, box, roofField } from './materials.mjs';
import { building, buttress, portal } from './architecture.mjs';
import { awning, barrel, crate, ivy, lantern, market, sack, tuft } from './details.mjs';

const target = process.argv[2] ?? 'assets';
const d = new Drawing();
const rng = random(810384);
const left = {x:0, y:0, w:294, depth:229, wall:328, rise:209};
const right = {x:319, y:61, w:331, depth:252, wall:387, rise:293};
const P = (coords) => coords.map(point);

ground(d,rng);
for(const [x,y,rx,ry,angle] of [
  [134,6,171,29,6],[457,50,175,32,6],[652,169,94,23,-25],
  [491,-43,128,26,6],[26,-35,31,13,6],[81,-44,27,12,6],
  [327,-21,48,17,6],[617,-8,40,17,6],[671,74,19,10,-16],
]){
  const p=point([x,y,4]);
  d.ellipse(p,rx,ry,'url(#contact)','none',0,`transform="rotate(${angle} ${p.join(' ')})"`);
}

roofField(d,rng,(u,v)=>point([247+v*.31,29+u,306+v]),267,178,{shade:true,tile:25,pitch:19});
building(d,rng,right,{major:true});
ivy(d,rng,P([[565,59,441],[594,58,420],[607,58,383],[623,58,342],[630,58,296]]),{density:12,scale:.93});
ivy(d,rng,P([[608,60,416],[592,58,397],[560,58,388],[539,58,375]]),{density:13,scale:.83});
ivy(d,rng,P([[651,133,331],[650,117,302],[653,99,262],[653,94,222],[653,101,176]]),{density:12,scale:.85});
buttress(d,rng,605,55,441);
building(d,rng,left);
buttress(d,rng,371,39,448,{inset:true});

const stall = front(0);
const stallLip = front(-61);
const stallLamp=stallLip(192,190);
d.rect(stall,4,126,262,103,'url(#under-eave)','none',0);
d.ellipse(offset(stallLamp,-1,47),93,93,'url(#lamp-spill)');

const support = (a,b,w,fill)=>beam(d,rng,point(a),point(b),w,{fill});
for(const x of [17,265]){
  support([x,-58,205],[x,1,131],7.2,'#514c57');
  support([x,-58,205],[x,1,200],6.1,'#474651');
}
for(const v of [10,70,115,173,222,279])
  support([v,-4,310],[v,-4,325],6.4,'#615a62');
for(const offset of [2,273])box(d,offset,-6,4,22,22,19,'#9b9097','#7f7881','#555766');
market(d,rng,61,-12,7,160);
market(d,rng,306,33,8,58,{small:true});

awning(d,rng,(u,v)=>stall(u+2,v+262),(u,v)=>stallLip(u+2,v+262),266,{depth:61,drop:62,panels:8});
const nook = side(296);
support([331,32,144],[294,32,96],5.3,'#47434e');
awning(d,rng,(u,v)=>nook(u+17,v+188),(u,v)=>side(330)(u+17,v+188),89,{depth:39,drop:43,panels:4});
lantern(d,stallLamp,{scale:.89,hang:11});

const entranceX=389, entranceY=35, entranceW=208;
portal(d,rng,entranceX,entranceY,entranceW,289,(map,w,floor,recessY)=>{
  const innerLamp=map(w*.38,floor+143);
  d.ellipse(offset(innerLamp,-3,33),63,79,'url(#lamp-spill)');
  market(d,rng,entranceX+w*.201,recessY+2,floor+9,57,{small:true});
  market(d,rng,entranceX+w*.61,recessY-2,floor+8,66,{small:true});
  awning(d,rng,front(recessY+5,entranceX+120,floor+139),front(recessY-21,entranceX+120,floor+139),64,{depth:26,drop:39,panels:4});
  lantern(d,innerLamp,{scale:.63,hang:9});
});

const leftEntryLamp=point([368,25,231]);
const rightEntryLamp=point([615,29,243]);
d.ellipse(offset(leftEntryLamp,21,37),68,87,'url(#lamp-spill)');
d.ellipse(offset(rightEntryLamp,-10,42),73,98,'url(#lamp-spill)');
d.ellipse(point([495,22,47]),93,28,'url(#lamp-spill)','none',0,'opacity=".50"');
lantern(d,leftEntryLamp,{scale:.93,bracket:16});
lantern(d,rightEntryLamp,{scale:.98,bracket:-11});

barrel(d,rng,19,-39,5,55,77);
crate(d,rng,51,-51,4,44,37,8,{open:true,produce:true});
crate(d,rng,55,-55,4,43,38,34,{open:true,produce:true});
barrel(d,rng,338,-2,5,44,62,{produce:true});
crate(d,rng,306,-30,4,46,37,48);
barrel(d,rng,612,-10,5,55,78,{produce:true});
crate(d,rng,568,-41,4,39,34,32,{open:true});
crate(d,rng,575,-27,34,23,20,6,{open:true});
sack(d,rng,point([671,86,5]),.74);
sack(d,rng,point([680,74,5]),.62);
box(d,110,-9,325,76,15,12,'#8a8084','#716973','#45434f');

ivy(d,rng,P([[107,-2,351],[78,-3,336],[39,-5,330],[11,-6,315],[-8,-5,275],[-11,-6,220],[-16,-3,175]]),{density:12,scale:.97});
ivy(d,rng,P([[189,-7,343],[164,-13,343],[142,-16,341],[115,-17,333],[125,-18,312],[111,-17,287]]),{density:8,scale:1.04});
ivy(d,rng,P([[156,-18,338],[153,-19,322],[144,-18,302],[140,-17,289]]),{density:10,scale:.84});
ivy(d,rng,P([[228,-14,414],[235,-16,395],[247,-16,377],[262,-15,343],[270,-12,318],[273,-10,286]]),{density:11,scale:1.04});
ivy(d,rng,P([[634,25,345],[647,30,313],[641,27,267],[656,26,221],[662,28,183],[659,28,133],[669,30,91],[665,26,43]]),{density:13,scale:1.08});
ivy(d,rng,P([[633,30,352],[626,37,370],[603,40,393],[581,45,410],[565,45,411]]),{density:9,scale:1.10});
ivy(d,rng,P([[644,27,271],[655,26,254],[660,30,240],[677,33,221],[676,39,203]]),{density:10,scale:.88});
ivy(d,rng,P([[656,27,156],[674,31,142],[678,38,122],[684,43,113]]),{density:10,scale:.84});
ivy(d,rng,P([[616,44,77],[610,46,89],[592,42,110]]),{density:13,scale:.62});
ivy(d,rng,P([[17,-17,84],[6,-19,76],[-7,-18,54],[-8,-20,31]]),{density:9,scale:.82});

for(let i=0;i<30;i++){
  const x = range(rng,-38,697);
  const y = x>656 ? range(rng,-58,252) : range(rng,-87,-57);
  const scale = range(rng,.29,1.05);
  tuft(d,rng,x,y,4.2,scale);
}
for(const [x,y,scale] of [[-21,-34,1.2],[11,-73,.9],[137,-45,.6],[264,-27,1],[289,-57,.8],[353,-84,.8],[608,-58,.75],[653,-16,.83],[684,43,1],[672,93,.7],[696,113,.75]])
  tuft(d,rng,x,y,4.2,scale);

await mkdir(target,{recursive:true});
await Promise.all([
  writeFile(join(target,'night-apothecary.svg'),d.svg()),
  writeFile(join(target,'studio.svg'),d.svg({background:true})),
]);
