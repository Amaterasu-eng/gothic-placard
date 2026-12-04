import { cubic, front, lerp, offset, path, pick, point, range, side } from './drawing.mjs';
import { beam, boards, box, ink, masonry, openArch, rock, roofField, stoneColors } from './materials.mjs';

export function rosette(d, map, x, z, radius, fill = '#222633', accent = '#8c8994') {
  const shape = [];
  for(let i=0;i<64;i++){
    const angle=Math.PI*2*i/64;
    const r=radius*(.79+.2*Math.cos(angle*4));
    shape.push(map(x+Math.cos(angle)*r,z+Math.sin(angle)*r));
  }
  d.poly(shape,fill,'#211f29',2.45);
  d.line([...shape,shape[0]],accent,1.35,'opacity=".92"');
  for (const index of [1,17,33,49]) {
    d.line(shape.slice(index,index+5),'#d0c4ca',.66,'opacity=".72"');
  }
  d.ellipse(map(x,z),1.5,1.5,accent,ink,.55);
}

export function lancet(d, rng, map, x, z, w, h, glass = 'blue', { twin = true } = {}) {
  const bronze=glass==='amber';
  const recess=glass==='dark';
  const rim=bronze?'#777078':'#777683';
  const color=recess?'#42404b':`url(#${glass}-glass)`;
  const outer=Math.max(3,Math.min(w*.14,8));
  d.shape(openArch(map,x-3,z-3,w+6,h+9), '#262730', ink, 2.2);
  d.shape(openArch(map,x,z,w,h), rim, '#292a35', 1.15);
  d.shape(openArch(map,x+outer*.43,z+outer*.55,w-outer*.86,h-outer*.8), '#34343e', '#aba3ac', .84);
  const inner=openArch(map,x+outer,z+outer,w-outer*2,h-outer*1.65);
  d.shape(inner,color,'#161c27',1.45);
  if(recess){
    const id=`blind-${Math.round(map(x,z)[0])}-${Math.round(map(x,z)[1])}`;
    d.masked(id,inner,()=>{
      masonry(d,rng,map,x+outer,z+outer,w-outer*2,h-outer*1.65,{shade:true,course:13,block:15});
      d.rect(map,x+outer,z+outer,w-outer*2,h-outer*1.65,'url(#well-shadow)','none',0);
    });
  }
  const lo=x+outer, hi=x+w-outer, floor=z+outer;
  const mid=x+w/2;
  const top=z+h*.74;
  if(twin){
    const lmid=(lo+mid)/2, rmid=(mid+hi)/2;
    const lead=path([map(lo,floor),map(lo,z+h*.5)])+
      cubic(map(lo,z+h*.59),map(lmid-1,z+h*.64),map(lmid,top))+
      cubic(map(lmid+2,z+h*.66),map(mid,z+h*.60),map(mid,z+h*.50))+
      cubic(map(mid,z+h*.60),map(rmid-2,z+h*.66),map(rmid,top))+
      cubic(map(rmid+2,z+h*.64),map(hi,z+h*.59),map(hi,z+h*.50));
    d.shape(lead,'none','#202534',2.45);
    d.shape(lead,'none','#b8aeb0',.7,'opacity=".83"');
    d.line([map(mid,floor),map(mid,z+h*.50)],'#242832',2.2);
    rosette(d,map,mid,z+h*.77,Math.min(w*.19,h*.095),recess?'#282936':'#83b1c8');
  }
  if(bronze){
    const id=`leaded-${Math.round(map(x,z)[0])}-${Math.round(map(x,z)[1])}`;
    d.masked(id,inner,()=>{
      for(let u=x-h;u<x+w+h;u+=10){
        d.line([map(u,z),map(u+h*.5,z+h)],'#4b3b40',.82);
        d.line([map(u,z),map(u-h*.5,z+h)],'#4b3b40',.82);
      }
    });
  }else if(!recess){
    for(const level of [.24,.42,.55]){
      d.line([map(lo,z+h*level),map(hi,z+h*level)],'#243141',1.3);
      d.line([map(lo,z+h*level-1),map(hi,z+h*level-1)],'#97bcd7',.51);
    }
    for(const u of [lo+(hi-lo)*.21,lo+(hi-lo)*.74]){
      d.line([map(u,floor+1),map(u,z+h*.53)],'#253848',1.2,'opacity=".93"');
      d.line([map(u+.9,floor+5),map(u+.9,z+h*.51)],'#c0e0ec',.57,'opacity=".83"');
    }
  }
  if(!recess){
    for(const u of [x+3,x+w-3]){
      d.line([map(u,z+6),map(u,z+h*.5)],'#a5a0ac',.67,'opacity=".8"');
      d.line([map(u+1.5,z+9),map(u+1.5,z+h*.46)],'#282932',.64);
    }
    const sill=[[x-5,z-5],[x+w+5,z-5],[x+w+4,z+1],[x-4,z+1]].map(([u,v])=>map(u,v));
    rock(d,rng,sill,'#86818c',.93);
  }
}

function trim(d,rng,map,a,b,w,opts) {
  beam(d,rng,map(...a),map(...b),w,opts);
}

function gable(d,rng,map,w,base,rise,major) {
  const apex=[w/2,base+rise];
  const sillLine=major?base:base-64;
  const outline=path([[0,sillLine],[w,sillLine],[w,base],apex,[0,base]].map(([u,v])=>map(u,v)))+' Z';
  d.masked(major?'high-gable':'low-gable',outline,()=>{
    boards(d,rng,map,0,sillLine,w,base+rise-sillLine,{stride:12,shaded:major});
    trim(d,rng,map,[0,base+10],[w/2,base+rise-8],10);
    trim(d,rng,map,[w,base+10],[w/2,base+rise-8],10);
    trim(d,rng,map,[w/2,sillLine],[w/2,base+rise],10);
    for (const sign of [-1,1]) {
      const u=(distance)=>w*.5+sign*distance*w;
      trim(d,rng,map,[u(.33),sillLine],[u(.33),base+rise*.35],9);
      trim(d,rng,map,[u(.43),sillLine+3],[u(.16),base+rise*.45],7.2);
      trim(d,rng,map,[u(.22),sillLine],[u(.34),base+rise*.27],6.3);
      trim(d,rng,map,[u(.082),base+rise*.77],[u(.148),base+rise*.65],4.6,{fill:'#77717a'});
    }
    trim(d,rng,map,[0,base+rise*.64],[w,base+rise*.64],8);
    d.rect(map,0,sillLine,w,base+rise-sillLine,'url(#gable-wash)','none',0);
  });
  const window=major
    ? [w*.415,base+93,w*.17,rise*.355]
    : [w*.382,sillLine+29,w*.236,(base+rise-sillLine)*.47];
  lancet(d,rng,map,...window);
  trim(d,rng,map,[0,sillLine+3],[w,sillLine+3],14);
  if(major){
    trim(d,rng,map,[w*.11,base+rise*.224],[w*.89,base+rise*.224],10);
    for (const [a,b] of [[.135,.22],[.30,.225],[.365,.443],[.865,.78],[.70,.775],[.635,.557]]){
      trim(d,rng,map,[w*a,base+rise*.208],[w*b,base+5],5.9,{fill:'#58535d'});
    }
  }
}

function halfTimber(d,rng,map,x,z,w,h,panels,levels,{shade=false}={}){
  boards(d,rng,map,x,z,w,h,{shaded:shade,stride:13});
  const run=w/panels;
  const rise=h/levels;
  for(let j=0;j<levels;j++){
    const base=z+j*rise;
    for(let i=0;i<panels;i++){
      const left=x+i*run;
      const right=left+run;
      const direction=(i+j)%2;
      if(j===0&&levels>=2){
        trim(d,rng,map,[left+4,base+2],[(left+right)/2,base+rise-4],5.5);
        trim(d,rng,map,[right-4,base+2],[(left+right)/2,base+rise-4],5.5);
      }else{
        trim(d,rng,map,[direction?right-4:left+4,base+3],[direction?left+4:right-4,base+rise-3],6.1);
      }
    }
  }
  for(let i=0;i<=panels;i++)trim(d,rng,map,[x+i*run,z],[x+i*run,z+h],9.2);
  for(let i=0;i<=levels;i++)trim(d,rng,map,[x,z+i*rise],[x+w,z+i*rise],11);
}

function finial(d, p, size, light = '#9291a0') {
  const t=(x,y)=>offset(p,x*size,y*size);
  d.poly([t(-10,1),t(-9,-7),t(0,-11),t(9,-7),t(10,1),t(0,6)],'#424451',ink,1.4);
  d.poly([t(-6,-8),t(-2,-24),t(-3,-29),t(-1,-33),t(-1,-40),t(0,-47),t(2,-40),t(2,-33),t(5,-29),t(2,-24),t(6,-8),t(0,-5)],'#484b57',ink,1.35);
  d.ellipse(t(0,-27),4.5*size,3.8*size,'#656875',ink,1.07);
  d.line([t(-.5,-43),t(-.7,-34),t(-2,-29),t(-1,-24),t(-3,-12),t(-7,-8),t(0,-6)],light,.8);
  d.line([t(-8,-2),t(0,1),t(8,-2)],light,.79);
}

function chimney(d,rng,x,y,z,w,depth,h,pipes) {
  const f=front(y,x,z), s=side(x+w,y,z);
  masonry(d,rng,s,0,0,depth,h,{shade:true,course:15,block:15});
  masonry(d,rng,f,0,0,w,h,{course:15,block:18});
  box(d,x-1,y-2,z+h-3,w+5,depth+6,10,'#87828f','#696774','#52545e');
  box(d,x-4,y-4,z+h+5,w+10,depth+10,7,'#8e8995','#81808c','#575967');
  for(let i=pipes-1;i>=0;i--){
    const u=x+w*(i+1)/(pipes+1);
    const v=y+depth*(.51+(i%2)*.29);
    const base=point([u,v,z+h+11]);
    const pipeH=i===1?32:23;
    const top=offset(base,0,-pipeH);
    d.ellipse(base,8.5,3.3,'#575865',ink,1);
    d.poly([offset(base,-8,0),offset(base,8,0),offset(top,7,0),offset(top,-7,0)],'#65646e',ink,1.1);
    d.line([offset(base,-3,-1),offset(top,-3,1)],'#a9a0aa',1.35);
    d.line([offset(base,4,-1),offset(top,4,0)],'#393b45',1.5);
    d.ellipse(top,8.8,3.1,'#858491',ink,1.25);
    d.ellipse(top,5.4,1.6,'#32343e',ink,.65);
  }
}

function roof(d,rng,b,{major,drawGable}) {
  const {x,y,w,depth,wall,rise}=b;
  const ridge=x+w*.5, eave=wall-3, high=wall+rise;
  const back=depth+33;
  const riseTo=(u,v,sign)=> {
    const t=v/(high-eave);
    const along=u/back;
    const lip=(major?18:22)*(1-t)**3;
    const fall=along*(major?87:62)*(.35+.65*t)-Math.sin(along*Math.PI)*4*t;
    const liftedEave=major?along*15*(1-t):0;
    return point([ridge+sign*(w*.5*(1-t)+lip),y-17+u,eave+v-fall+liftedEave]);
  };
  roofField(d,rng,(u,v)=>riseTo(u,v,-1),back,high-eave,{pitch:23,tile:29,shade:true});
  drawGable();
  roofField(d,rng,(u,v)=>riseTo(u,v,1),back,high-eave,{pitch:major?23:21,tile:major?27:26});
  for(let u=0;u<back;u+=21){
    const a=riseTo(u,0,1), b=riseTo(Math.min(back,u+21),0,1);
    beam(d,rng,offset(a,0,1.5),offset(b,0,1.5),9,{fill:'#333642'});
    const t=offset(a,-1,11);
    d.poly([offset(t,-4,-1),offset(t,-8,17),offset(t,-3,15),offset(t,6,-5)],'#424350',ink,.86);
    d.poly([offset(t,-8,17),offset(t,-3,15),offset(t,-1,19),offset(t,-7,22)],'#282b37',ink,.75);
    d.line([offset(t,-7,17),offset(t,-5,9),offset(t,1,-1),offset(t,5,-3)],'#a39ca6',.72,'opacity=".53"');
  }
  for(let u=back;u>=0;u-=25){
    const a=riseTo(Math.max(0,u-25),high-eave,1), b=riseTo(u,high-eave,1);
    beam(d,rng,a,b,6,{fill:'#525462',nail:false});
    d.ellipse(a,4.6,2.4,'#757686',ink,.7);
    if(u<back-10 && u>16 && (major || u%2>0))finial(d,offset(b,0,-1),major?.33:.24);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++){
      const a=riseTo(0,(high-eave)*i/7,sign), b=riseTo(0,(high-eave)*(i+1)/7,sign);
      beam(d,rng,offset(a,0,2),offset(b,0,2),major?10:9,{fill:'#545560'});
      d.line([offset(a,sign*4,2),offset(b,sign*4,2)],'#a4a0aa',.76,'opacity=".8"');
    }
  }
  finial(d,riseTo(0,high-eave,1),major?1.62:1.41);
  return riseTo(back*.76,(high-eave)*.244,1);
}

function roofPinnacle(d,p) {
  const at=(x,y)=>offset(p,x,y);
  d.poly([at(-9,2),at(10,4),at(10,-36),at(-8,-43)],'#484a55',ink,1.4);
  d.poly([at(2,1),at(10,4),at(10,-36),at(1,-39)],'#30333d',ink,.85);
  d.poly([at(-11,0),at(12,2),at(12,8),at(-11,6)],'#777481',ink,1.2);
  d.poly([at(-11,-37),at(-1,-82),at(12,-36),at(1,-32)],'#595a67',ink,1.4);
  d.line([at(-9,-37),at(-1,-80),at(2,-35)],'#a9a2ad',.93);
  d.line([at(-5,-4),at(-5,-22),at(-2,-30),at(0,-21),at(0,-5)],'#a8a0aa',.85);
  d.line([at(3,-40),at(6,-54),at(8,-43)],'#31333e',1);
  finial(d,at(-1,-83),.54);
}

export function building(d,rng,b,{major=false}={}){
  const {x,y,w,depth,wall,rise}=b;
  const f=front(y,x), s=side(x+w,y);
  const foundation=major?144:30;
  masonry(d,rng,s,0,4,depth,foundation,{shade:true,course:17,block:25});
  masonry(d,rng,f,0,4,w,foundation,{course:17,block:25});
  if(major){
    masonry(d,rng,s,0,foundation,depth,wall-foundation,{shade:true,course:20,block:27});
    masonry(d,rng,f,0,foundation,w,wall-foundation,{course:19,block:33});
    for(let i=0;i<2;i++){
      const left=38+i*depth*.365;
      lancet(d,rng,s,left+7,236,depth*.212,121,'blue');
      lancet(d,rng,s,left-4,69,depth*.278,104,'dark',{twin:false});
    }
    for (const u of [17,58,99,140,165]) {
      lancet(d,rng,s,u,27,17,36,'dark',{twin:false});
    }
    for(const line of [28,64,185,215,wall-15])
      trim(d,rng,s,[0,line],[depth,line],line===185?14:8,{fill:'#575866'});
    for (const u of [26,107,183]) {
      const pilaster=side(x+w+7,y+u);
      masonry(d,rng,pilaster,-4,36,12,320,{shade:true,course:15,block:15});
      for (const z of [65,175,218,347]) {
        d.rect(pilaster,-8,z,19,7,'#6d6c77',ink,1);
        d.line([pilaster(-7,z+5),pilaster(10,z+5)],'#a49da7',.8);
      }
    }
    d.rect(s,0,4,depth,wall-4,'url(#side-depth)','none',0);
    halfTimber(d,rng,f,0,wall-75,w,75,5,1);
    d.rect(s,0,wall-101,depth,101,'url(#under-eave)','none',0);
    for(const u of [13,77,w-89,w-59])
      lancet(d,rng,f,u,177,28,88,'dark',{twin:false});
  }else{
    halfTimber(d,rng,s,0,foundation,depth,wall-foundation,4,2,{shade:true});
    halfTimber(d,rng,f,0,foundation,w,wall-foundation,4,2);
    for(const u of [12,w*.37,w-41])lancet(d,rng,f,u,59,33,110,'amber');
    for(const u of [16,78])lancet(d,rng,s,u,49,43,99,'amber');
    trim(d,rng,f,[2,34],[w-1,34],11);
    trim(d,rng,s,[0,34],[depth,34],11);
    trim(d,rng,f,[3,211],[w-2,211],13);
    for (const z of [257,310]) {
      trim(d,rng,s,[0,z],[depth,z],8.3,{fill:'#48434e'});
    }
    for (let bay=0;bay<4;bay++){
      const start=depth*bay/4+3;
      const end=depth*(bay+1)/4-3;
      const mid=(start+end)/2;
      trim(d,rng,s,[start,261],[mid,305],4.7,{fill:'#6a626a'});
      trim(d,rng,s,[end,261],[mid,305],4.2,{fill:'#534e59'});
    }
    d.rect(s,0,foundation,depth,wall-foundation,'url(#side-depth)','none',0);
    d.rect(s,0,wall-79,depth,79,'url(#under-eave)','none',0);
  }
  d.rect(f,0,wall-64,w,67,'url(#under-eave)','none',0);
  const accessory=roof(d,rng,b,{major,drawGable:()=>gable(d,rng,f,w,wall,rise,major)});
  if(major){
    chimney(d,rng,x+w*.68,y+depth*.70,wall+116,47,37,153,2);
    roofPinnacle(d,accessory);
  }else{
    chimney(d,rng,x+w*.68,y+depth*.77,wall+62,48,41,164,3);
  }
}

export function buttress(d,rng,x,y,top,{inset=false}={}){
  const width=inset?25:42, depth=inset?24:47;
  box(d,x-6,y-5,3,width+12,depth+8,15,'#949099','#706e7b','#575a67');
  const baseF=front(y-3,x-3), baseS=side(x+width+3,y-3);
  masonry(d,rng,baseS,0,16,depth+4,35,{shade:true,course:15,block:18});
  masonry(d,rng,baseF,0,16,width+6,35,{course:15,block:19});
  box(d,x-4,y-4,51,width+8,depth+6,9,'#a29ca3','#777580','#51535e');
  const bodyTop=top-62;
  const f=front(y,x), s=side(x+width,y);
  masonry(d,rng,s,0,60,depth,bodyTop-60,{shade:true,course:18,block:20});
  masonry(d,rng,f,0,60,width,bodyTop-60,{course:18,block:18});
  for(const height of [bodyTop*.46,bodyTop*.73,bodyTop-5]){
    box(d,x-2,y-2,height,width+4,depth+5,7,'#aaa2a9','#81808a','#5a5c69');
  }
  const reduction=inset?4:8;
  const towerW=width-reduction*2, towerDepth=depth-reduction*2;
  const towerFront=front(y+reduction,x+reduction);
  const towerSide=side(x+width-reduction,y+reduction);
  masonry(d,rng,towerSide,0,bodyTop,towerDepth,62,{shade:true,course:16,block:14});
  masonry(d,rng,towerFront,0,bodyTop,towerW,62,{course:16,block:14});
  lancet(d,rng,towerFront,3,bodyTop+10,towerW-6,43,'dark',{twin:false});
  lancet(d,rng,towerSide,4,bodyTop+10,towerDepth-8,43,'dark',{twin:false});
  box(d,x+reduction-2,y+reduction-2,top-4,towerW+4,towerDepth+4,7,'#aaa2a9','#81808a','#5a5c69');
  const cap=point([x+width*.48,y+depth*.49,top+49]);
  const a=point([x+reduction-2,y+reduction-2,top+3]);
  const b=point([x+width-reduction+2,y+reduction-2,top+3]);
  const c=point([x+width-reduction+2,y+depth-reduction+2,top+3]);
  d.poly([b,c,cap],'#454856',ink,1.48);
  d.poly([a,b,cap],'#6b6b7b',ink,1.48);
  d.line([a,cap,b],'#aaa4af',1.16);
  d.line([lerp(a,b,.44),cap],'#9c98a7',.85);
  d.line([lerp(a,b,.59),cap],'#282a35',1.25);
  finial(d,cap,.42);
}

function entryMoulding(d,rng,map,x,z,w,h){
  const bands=[
    [0,0,w,h,'#4e4c59'],
    [5,2,w-10,h-10,'#85818d'],
    [10,4,w-20,h-18,'#555462'],
    [15,5,w-30,h-30,'#a09aa1'],
    [22,6,w-44,h-42,'#625f69'],
    [28,7,w-56,h-54,'#87818a'],
    [34,8,w-68,h-65,'#282630']
  ];
  for(const [inset,rise,wide,high,fill] of bands)
    d.shape(openArch(map,x+inset,z+rise,wide,high,.52),fill,ink,1.15);
  for(const center of [x+10,x+w-10,x+26,x+w-26]){
    for(let v=z+evolve(center);v<z+h*.44;v+=13.5){
      d.line([map(center-3.1,v),map(center+3.1,v)],'#2b2c36',.61);
      d.line([map(center-3.1,v+1),map(center+3.1,v+1)],'#b6aab0',.52);
    }
  }
  const arc=(band,t,mirror)=>{
    const [inset,rise,wide,high]=band;
    const u=inset+2*t*(1-t)*wide*.06+t*t*wide*.5;
    const v=rise+(1-t)*(1-t)*high*.52+2*t*(1-t)*high*.8+t*t*high;
    return map(x+(mirror?w-u:u),z+v);
  };
  for(const mirror of [false,true]){
    for(let j=0;j<10;j++){
      const t=j/10;
      for(const [from,to] of [[1,2],[3,4],[5,6]]){
        const a=arc(bands[from],t,mirror), b=arc(bands[to],t,mirror);
        const c=arc(bands[to],Math.min(1,t+.093),mirror);
        const e=arc(bands[from],Math.min(1,t+.095),mirror);
        const fill=pick(rng,['#292533','#d0bcc0','#bdb3b5','#594e59']);
        d.poly([a,b,c,e],fill,'none',0,'opacity=".18"');
        d.line([a,b],'#30303b',.72);
        d.line([offset(a,.55,1.2),offset(b,.55,1.2)],'#c0b3b8',.52,'opacity=".65"');
      }
    }
  }
  for(const center of [x+13,x+27,x+w-27,x+w-13]){
    trim(d,rng,map,[center,z+5],[center,z+h*.493],5.4,{fill:'#9b9293',nail:false});
    for (const [level,breadth] of [[z+3,12],[z+9,9],[z+h*.477,9],[z+h*.493,12]]) {
      d.rect(map,center-breadth/2,level,breadth,4.7,'#8f878c',ink,.75);
      d.line([map(center-breadth/2+1,level+3.1),map(center+breadth/2-1,level+3.1)],'#c4b5b3',.57);
    }
  }
}

const evolve=(x)=>((Math.round(x)*13)%11+11)%11;

export function portal(d,rng,x,y,w,h,contents){
  const map=front(y,x);
  const recessY=y+24;
  const back=front(recessY,x);
  const floor=57;
  const roofTop=h+46;
  const roofLeft=map(-17,floor+h*.56);
  const roofRight=map(w+17,floor+h*.56);
  const crest=map(w*.5,floor+roofTop);
  d.poly([roofLeft,crest,roofRight,map(w-1,floor+h*.48),map(0,floor+h*.48)],'#575663',ink,1.6);
  for(const edge of [roofLeft,roofRight]){
    beam(d,rng,edge,crest,10,{fill:'#686674',nail:false});
    d.line([offset(edge,0,2),offset(crest,0,3)],'#b3a9b0',1.1);
  }
  finial(d,crest,.58);
  rosette(d,map,w*.5,floor+h+11,20,'#353441','#a29ca7');
  d.shape(openArch(map,w*.5-22,floor+h-9,44,48,.43),'none','#9b909b',1.8);
  entryMoulding(d,rng,map,0,floor,w,h);
  const opening=[33,floor+7,w-66,h-64,.52];
  const center=openArch(map,...opening);
  const inner=openArch(back,...opening);
  d.masked('entry-recess',center,()=>{
    d.shape(center,'url(#entry-reveal)','none');
    for(let v=floor+11;v<floor+h*.47;v+=13){
      d.line([map(33,v),back(33,v)],'#0e0e16',1.0,'opacity=".8"');
      d.line([map(33,v-1),back(33,v-1)],'#938681',.63,'opacity=".34"');
    }
    d.masked('entry-inner',inner,()=>{
      boards(d,rng,back,33,floor+7,w-66,h-64,{shaded:true,stride:12});
      d.rect(back,w*.37,floor+6,w*.34,h*.7,'#201e27','none');
      d.rect(back,33,floor+13,w-66,h-65,'url(#well-shadow)','none',0);
      d.rect(back,31,floor+13,w-62,10,'#5d5054',ink,1);
      contents(back,w,floor,recessY);
    });
    d.shape(inner,'none','#1b1921',1.25);
    rosette(d,map,w*.5,floor+h-103,23,'#24232b','#a5a0aa');
    const l=map(w*.5-33,floor+h-120), r=map(w*.5+33,floor+h-120), peak=map(w*.5,floor+h-154);
    const tracery=path([l])+cubic(map(w*.5-21,floor+h-100),map(w*.5-6,floor+h-121),peak)+cubic(map(w*.5+6,floor+h-121),map(w*.5+21,floor+h-100),r);
    d.shape(tracery,'none','#28252e',3.3);
    d.shape(tracery,'none','#ada1a1',1.25);
  });
  for(let i=3;i>=0;i--){
    const width=w+15+(3-i)*7;
    const left=x+(w-width)*.5+(i%2?1.5:-1.9);
    const depth=19.5;
    const frontY=y-(4-i)*depth;
    const z=4+i*13;
    box(d,left,frontY,z,width,depth+4,13,'#9b9095','#7f7780','#60606d');
    const joints=Array.from({length:7},(_,step)=>left+step*(width/6)+(step>0&&step<6?range(rng,-8,8):0));
    for(let step=0;step<6;step++){
      const a=joints[step]+.25;
      const b=joints[step+1]-.28;
      rock(d,rng,[[a,frontY,z+.3],[b,frontY,z+.3],[b,frontY,z+13],[a,frontY,z+13]].map(point),pick(rng,stoneColors),.93);
      rock(d,rng,[[a,frontY,z+13],[b,frontY,z+13],[b,frontY+depth,z+13],[a,frontY+depth,z+13]].map(point),pick(rng,['#9c939b','#928a94','#a8a0a5','#837e87']),.79);
    }
  }
}
