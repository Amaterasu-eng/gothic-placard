import { cubic, front, lerp, offset, path, pick, point, range, side } from './drawing.mjs';
import { beam, boards, box, ink } from './materials.mjs';

export function awning(d,rng,back,lip,w,{depth=64,drop=34,panels=7}={}){
  const stripes=['#807c8a','#888493','#95909d','#888493','#a19ba6','#8e8a98','#9993a1','#868391'];
  for(let i=0;i<panels;i++){
    const u=w*i/panels, v=w*(i+1)/panels;
    const a=back(u,0),b=back(v,0),c=lip(v,-drop),e=lip(u,-drop);
    const middle=lip((u+v)/2,-drop-7.9);
    const fold=offset(middle,0,9);
    const dPath=path([a,b])
      +cubic(lerp(b,c,.34),offset(lerp(b,c,.72),-4,9),c)
      +cubic(lerp(c,middle,.29),offset(middle,5,1.8),middle)
      +cubic(offset(middle,-6.5,1.5),lerp(e,middle,.35),e)
      +cubic(offset(lerp(a,e,.75),5,7),lerp(a,e,.34),a)+' Z';
    d.shape(dPath,stripes[i%stripes.length],ink,1.12);
    d.shape(dPath,'url(#awning-shade)','none',0);
    const crease=path([lerp(a,b,.24)])+cubic(lerp(a,e,.32),offset(lerp(a,e,.72),1.2,5),lerp(fold,e,.79));
    d.shape(crease,'none','#d5c7c7',.96,'opacity=".72"');
    d.shape(path([lerp(a,b,.72)])+cubic(lerp(b,c,.32),offset(lerp(b,c,.63),-4,4),lerp(c,middle,.26)),'none','#4f4d5e',1.22,'opacity=".55"');
    d.shape(path([e])+cubic(lerp(e,middle,.45),offset(middle,-3,1),middle)+cubic(offset(middle,4,0),lerp(c,middle,.35),c),'none','#c4b8c1',.84,'opacity=".8"');
    for(let n=0;n<Math.max(3,Math.round(depth/10));n++){
      const cross=range(rng,.13,.86), along=range(rng,.12,.87);
      const mark=lerp(lerp(a,b,cross),lerp(e,c,cross),along);
      d.line([mark,offset(mark,range(rng,-4,-1),range(rng,1,6))],pick(rng,['#4a4959','#c9bec5']),.62,'opacity=".55"');
    }
    const tie=lerp(e,c,.09);
    d.line([tie,offset(tie,-.7,4.4),offset(tie,1.25,8)],'#595463',1.05);
  }
  const headerA=back(-5,.6), headerB=back(w+4,.6);
  beam(d,rng,headerA,headerB,4.7,{fill:'#605b65',nail:false});
  for(const a of [headerA,headerB])d.ellipse(a,3.8,4.6,'#7e7580','#262631',1.2);
}

export function lantern(d,base,{scale=1,hang=0,bracket=0}={}){
  const center=offset(base,bracket,hang*scale);
  const p=(x,y)=>offset(center,x*scale,y*scale);
  d.ellipse(p(0,33),32*scale,38*scale,'url(#lamp-bloom)');
  if(bracket){
    const from=offset(base,-Math.sign(bracket)*2,0), to=p(0,-8);
    d.ellipse(from,5,5,'#4b4851',ink,1.35);
    const curl=path([from])+cubic(offset(from,bracket*.78,-6),offset(to,0,-13),to);
    d.shape(curl,'none','#25232b',4.2);
    d.shape(curl,'none','#999092',.85);
  }
  if(hang>0){
    for(let i=0;i<hang*scale;i+=5)d.ellipse(offset(center,0,-i-4),1.35*scale,2.4*scale,'none','#28252c',1);
  }
  d.ellipse(p(0,0),3.7*scale,4.1*scale,'#827877',ink,1.35);
  d.poly([p(0,1),p(5,9),p(16,16),p(13,20),p(-13,20),p(-16,16),p(-5,9)],'#534a4b',ink,1.45);
  d.poly([p(-14,16),p(-5,13),p(0,4),p(1,12),p(-4,17)],'#b09273','none',0,'opacity=".68"');
  d.line([p(-13,16),p(-4,12),p(0,3),p(4,11),p(13,16)],'#b6a387',.87);
  d.line([p(-12,19),p(1,20),p(13,19)],'#f3c58c',.75,'opacity=".88"');
  d.poly([p(-13,20),p(13,20),p(8,44),p(0,48),p(-8,44)],'url(#lamp-glass)',ink,1.7);
  d.poly([p(-12,22),p(-7,22),p(-4,43),p(-8,44)],'#d6a467','none',0,'opacity=".55"');
  d.poly([p(12,22),p(7,22),p(4,43),p(8,44)],'#bc8a59','none',0,'opacity=".67"');
  d.ellipse(p(0,35),4.3*scale,8.6*scale,'#fffdf4','none',0,'opacity=".89"');
  d.line([p(-7,21),p(-4,44),p(0,48),p(4,44),p(7,21)],'#544437',1.36);
  d.line([p(-6.1,23),p(-3.3,40)],'#f2c88a',.6);
  d.line([p(6.5,23),p(4,37)],'#f4d0a0',.63);
  d.poly([p(-10,43),p(-7,47),p(-3,48),p(0,56),p(3,48),p(7,47),p(10,43),p(0,44)],'#46414b',ink,1.2);
  d.line([p(-7,45),p(0,47),p(7,45)],'#c2a282',.76);
}

export function barrel(d,rng,x,y,z,w=52,h=76,{produce=false}={}){
  const center=point([x,y,z]);
  const m=w/2;
  const a=offset(center,-m*.77,0), b=offset(center,m*.77,0), c=offset(center,m*.8,-h), k=offset(center,-m*.8,-h);
  const silhouette=path([k])+cubic(offset(k,-m*.34,h*.38),offset(a,-m*.28,-h*.23),a)
    +cubic(offset(a,m*.52,6),offset(b,-m*.5,6),b)
    +cubic(offset(b,m*.30,-h*.24),offset(c,m*.30,h*.32),c)
    +cubic(offset(c,-m*.48,4),offset(k,m*.5,4),k)+' Z';
  d.shape(silhouette,'#5d575d',ink,1.7);
  const band=(f,thick)=>{
    const y=-h*f, r=m*(.81+.21*Math.sin(Math.PI*f));
    const a=offset(center,-r,y), b=offset(center,r,y);
    d.shape(path([a])+cubic(offset(a,r*.65,7),offset(b,-r*.65,7),b)+path([offset(b,.3,thick)]).replace(/^M/,' L')+cubic(offset(b,-r*.65,7+thick),offset(a,r*.65,7+thick),offset(a,0,thick))+' Z','#484954',ink,1.05);
    d.shape(path([offset(a,1,1)])+cubic(offset(a,r*.65,6),offset(b,-r*.65,6),offset(b,-1,1)),'none','#9a9297',.72);
    for(const f of [.17,.39,.61,.83])d.ellipse(lerp(offset(a,0,4.2),offset(b,0,4.2),f),.95,1,'#a3989e','#242631',.46);
  };
  for(let i=-4;i<=4;i++){
    const u=i/5;
    const top=offset(center,m*.77*u,-h+3.3+2*(1-u*u));
    const end=offset(center,m*.76*u,2);
    const mid=offset(center,m*u,-h*.5);
    d.shape(path([top])+cubic(offset(mid,0,-h*.19),offset(mid,0,h*.21),end),'none',i%2?'#38353d':'#2e2f39',.91);
    d.shape(path([offset(top,2,4)])+cubic(offset(mid,1,-h*.16),offset(mid,1,h*.14),offset(end,2,-1)),'none','#9b9093',.53,'opacity=".66"');
    const flaw=offset(mid,1.2,range(rng,-h*.15,h*.18));
    d.line([offset(flaw,0,-3),offset(flaw,-.7,0),offset(flaw,0,4)],'#352d36',.65);
  }
  band(.14,5);
  band(.50,6);
  band(.88,6);
  d.ellipse(offset(center,0,-h),m*.82,h*.09,'#737078',ink,1.5);
  d.ellipse(offset(center,0,-h-.65),m*.69,h*.064,produce?'#34323d':'#6e6568','#9c9196',.81);
  if(produce){
    for(let i=0;i<8;i++){
      const p=offset(center,range(rng,-m*.59,m*.59),-h+range(rng,-6,2));
      fruit(d,p,range(rng,4,6.7));
    }
  }else{
    for(let i=-1;i<=1;i++)d.line([offset(center,-m*.57,-h+i*2.7),offset(center,m*.55,-h+i*2.7)],'#393641',.72);
  }
}

function fruit(d,p,r){
  d.ellipse(p,r,r*.79,'#89817d','#333039',.75);
  d.ellipse(offset(p,-r*.28,-r*.26),r*.39,r*.27,'#bcac97','none',0,'opacity=".68"');
  d.line([offset(p,-.6,-r*.5),offset(p,0,-r*.88)],'#544b42',.58);
}

export function crate(d,rng,x,y,z,w,depth,h,{open=false,produce=false}={}){
  const f=front(y,x,z), s=side(x+w,y,z);
  if(open){
    box(d,x,y,z,w,depth,h,'#73686a','#5b555f','#47444f');
    d.world([[x+3,y+3,z+h+.1],[x+w-3,y+3,z+h+.1],[x+w-3,y+depth-3,z+h+.1],[x+3,y+depth-3,z+h+.1]],'#2f2c37',ink,.85);
    if(produce){
      for(let j=2;j>=0;j--){
        for(let i=0;i<4;i++)fruit(d,point([x+7+i*(w-14)/3+range(rng,-1,1),y+5+j*(depth-10)/2,z+h+range(rng,0,4)]),range(rng,3,4.9));
      }
    }
  }else{
    box(d,x,y,z,w,depth,h,'#7a7277','#5c5863','#4c4853');
    for(let i=1;i<4;i++)d.line([point([x+i*w/4,y+1,z+h+.1]),point([x+i*w/4,y+depth-1,z+h+.1])],'#45414a',.9);
  }
  boards(d,rng,s,0,0,depth,h,{shaded:true,stride:8});
  boards(d,rng,f,0,0,w,h,{stride:8});
  for(const [map,span] of [[s,depth],[f,w]]){
    const band=(a,b)=>beam(d,rng,map(...a),map(...b),3.5,{fill:'#6a6167'});
    band([1,1],[span-1,h-1]);
    band([span-1,1],[1,h-1]);
    band([0,1],[span,1]);
    band([0,h-1],[span,h-1]);
    band([1,1],[1,h-1]);
    band([span-1,1],[span-1,h-1]);
  }
}

function bottle(d,x,y,z,r,h,variant,fill){
  const p=point([x,y,z]), m=(a,b)=>offset(p,a*r,b*h);
  const cap=variant===1?.36:.29;
  const body=variant===2?.55:.85;
  const dPath=path([m(-body,0)])
    +cubic(m(-1,-.09),m(-1,-.63),m(-cap,-.72))
    +path([m(-cap,-.93)]).replace(/^M/,' L')
    +cubic(m(-cap,-1),m(cap,-1),m(cap,-.93))
    +path([m(cap,-.72)]).replace(/^M/,' L')
    +cubic(m(1,-.63),m(1,-.07),m(body,0))
    +cubic(m(body*.54,.07),m(-body*.55,.07),m(-body,0))+' Z';
  d.shape(dPath,fill,ink,.98);
  d.shape(path([m(-body*.73,-.08)])+cubic(m(-body*.86,-.25),m(-body*.7,-.51),m(-cap*.63,-.69)),'none','#d4cdd0',.87,'opacity=".73"');
  d.line([m(-cap,-.85),m(cap,-.85)],'#afb0ad',.85);
  d.ellipse(m(0,-.96),Math.max(1.7,r*cap),1.5,'#b3a28c','#4f4550',.63);
  if(variant!==2){
    d.poly([m(-.49,-.41),m(.48,-.41),m(.47,-.15),m(-.47,-.15)],'#a29b99','#55515a',.68);
    d.ellipse(m(0,-.27),1.1,1.55,'#625f69','none');
  }
}

export function market(d,rng,x,y,z,w,{small=false}={}){
  const f=front(y,x,z);
  const ht=small?42:81;
  const depth=small?15:32;
  boards(d,rng,f,0,0,w,ht,{stride:14});
  for(const u of [2,w-2])beam(d,rng,f(u,1),f(u,ht),5.2,{fill:'#3c3a42'});
  box(d,x-4,y-4,z+ht,w+7,depth+6,5,'#858086','#65616a','#4c4a56');
  d.line([f(3,12),f(w-4,12)],'#30303a',1.5);
  const palette=['#7b8490','#9b8e86','#62656e','#64859a','#86b2cd','#909c9c','#7d7a85'];
  for(let i=0;i<(small?4:6);i++){
    const u=x+9+i*(small?13:18);
    bottle(d,u,y+range(rng,3,8),z+ht+6,small?4.8:range(rng,5.4,8.5),small?range(rng,15,24):range(rng,20,37),i%3,palette[(i+1)%palette.length]);
  }
  const shelfY=y+depth*.7;
  const shelfW=small?w-5:w*.56;
  const shelfZ=z+ht+(small?30:48);
  const bottles=small?5:6;
  box(d,x+1,shelfY,shelfZ,shelfW,7,3.5,'#9b9091','#5d565e','#47434d');
  for(let i=0;i<bottles;i++){
    const u=x+6+i*(shelfW-10)/bottles;
    bottle(d,u,shelfY+1,shelfZ+4,small?3.5:4.7,range(rng,13,22),i%3,pick(rng,palette));
  }
  if(small)return;
  for(let stack=0;stack<2;stack++){
    const edge=x+w-18-stack*17;
    for(let i=0;i<6-stack*3;i++){
      box(d,edge+range(rng,-3,1),y+7+stack*4,z+ht+6+i*5.2,range(rng,13,21),range(rng,8,13),4.6,pick(rng,['#a59485','#969098','#7b6e69']), '#82766f','#514b55');
    }
  }
  for(const u of [w*.67,w*.81]){
    const p=f(u,ht+9);
    d.ellipse(p,12,4.5,'#48434a',ink,.9);
    for(let i=0;i<5;i++)fruit(d,offset(p,range(rng,-9,9),range(rng,-7,-1)),range(rng,3.5,5));
    d.shape(path([offset(p,-12,0)])+cubic(offset(p,-8,8),offset(p,8,8),offset(p,12,0))+cubic(offset(p,7,4),offset(p,-8,4),offset(p,-12,0))+' Z','#81716c',ink,.84);
  }
  const clothX=w*.56;
  const cloth=path([f(clothX,ht+4),f(clothX+37,ht+4)])
    +cubic(f(clothX+35,ht-10),f(clothX+39,ht-37),f(clothX+30,ht-42))
    +path([f(clothX+4,ht-47),f(clothX-2,ht-36)]).replace(/^M/,' L')
    +cubic(f(clothX+2,ht-30),f(clothX-3,ht-5),f(clothX,ht+4))+' Z';
  d.shape(cloth,'#928894','#49424d',1);
  for(let i=0;i<6;i++)d.line([f(clothX+3+i*5,ht+2),f(clothX+1+i*5,ht-22),f(clothX+5+i*4,ht-34)],pick(rng,['#b7a9ac','#615b6a']),.64,'opacity=".79"');
  d.line([f(clothX+2,ht-35),f(clothX+6,ht-42),f(clothX+29,ht-37),f(clothX+33,ht-33)],'#b7acb4',1.02);
}

function leaf(d,rng,base,angle,length,colors){
  const step=(p,a,r)=>offset(p,Math.cos(a)*r,Math.sin(a)*r);
  const tip=step(base,angle,length);
  const a=step(lerp(base,tip,.43),angle-1.6,length*.29);
  const b=step(lerp(base,tip,.40),angle+1.6,length*.25);
  const a2=step(lerp(base,tip,.69),angle-1.7,length*.16);
  const b2=step(lerp(base,tip,.66),angle+1.7,length*.16);
  const dPath=path([base])+cubic(lerp(base,a,.57),step(a,angle+Math.PI,length*.10),a)
    +path([lerp(a,a2,.38),a2]).replace(/^M/,' L')+cubic(lerp(a2,tip,.58),lerp(a2,tip,.81),tip)
    +cubic(lerp(tip,b2,.7),b2,b2)+path([lerp(b2,b,.39),b]).replace(/^M/,' L')
    +cubic(lerp(b,base,.25),lerp(b,base,.75),base)+' Z';
  d.shape(dPath,pick(rng,colors),'#37313c',.76);
  d.shape(path([base])+cubic(lerp(base,tip,.38),lerp(base,tip,.73),tip),'none','#ded3d4',.55,'opacity=".78"');
  d.line([lerp(base,tip,.5),lerp(a,lerp(base,tip,.5),.3)],'#554d60',.49,'opacity=".72"');
}

const ivyColors=['#b5aebd','#cac1ce','#9993a4','#aaa6b5','#8c889b','#c2bac5','#afa4b2','#77788b'];
const grassColors=['#7b7f81','#8c8d89','#737882','#a0999b','#667071'];

export function ivy(d,rng,stem,{density=15,scale=1}={}){
  const samples=[];
  for(let i=0;i<stem.length-1;i++){
    const a=stem[i],b=stem[i+1];
    const count=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/density));
    for(let j=0;j<count;j++){
      const t=j/count;
      samples.push(offset(lerp(a,b,t),range(rng,-4,4)*scale,range(rng,-3,3)*scale));
    }
  }
  samples.push(stem.at(-1));
  d.line(samples,'#342f38',2.4*scale);
  d.line(samples,'#9a8d98',.72*scale);
  for(let i=0;i<samples.length;i++){
    const p=samples[i],next=samples[Math.min(i+1,samples.length-1)];
    const along=Math.atan2(next[1]-p[1],next[0]-p[0]);
    const taper=1-i/samples.length*.35;
    for(let j=0;j<3;j++){
      const angle=along+(j===2?range(rng,-.54,.56):(j===0?-1:1)*range(rng,.6,1.44));
      const size=range(rng,9,23)*scale*taper;
      const base=offset(p,Math.cos(angle)*size*.38,Math.sin(angle)*size*.38);
      d.line([p,base],'#77727e',.72*scale);
      leaf(d,rng,base,angle,size,ivyColors);
    }
  }
}

export function tuft(d,rng,x,y,z,scale=1){
  const p=point([x,y,z]);
  const stems=Math.round(range(rng,4,8));
  for(let i=0;i<stems;i++){
    const angle=range(rng,-2.9,-.22);
    leaf(d,rng,offset(p,range(rng,-1.7,1.7),0),angle,range(rng,6.5,16)*scale,grassColors);
  }
}

export function sack(d,rng,center,scale=1){
  const p=(u,v)=>offset(center,u*scale,-v*scale);
  const dPath=path([p(-17,5)])
    +cubic(p(-20,17),p(-12,33),p(-5,41))
    +cubic(p(-10,44),p(-11,46),p(-7,50))
    +cubic(p(-1,46),p(3,53),p(8,49))
    +cubic(p(8,46),p(6,43),p(5,40))
    +cubic(p(16,30),p(26,12),p(20,5))
    +cubic(p(14,0),p(-11,-1),p(-17,5))+' Z';
  d.shape(dPath,'#716877',ink,1.1);
  d.shape(path([p(-7,6)])+cubic(p(-14,17),p(-4,28),p(-2,40))+
    cubic(p(3,32),p(2,15),p(11,5))+cubic(p(5,2),p(-4,3),p(-7,6))+' Z','#9c8b93','none',0,'opacity=".68"');
  for(let i=0;i<8;i++){
    const u=range(rng,-14,17), v=range(rng,7,24);
    d.shape(path([p(u,v)])+cubic(p(u*.93,v+8),p(u*.54,v+12),p(u*.31,39)),'none',pick(rng,['#4c4655','#b0a2a3']),.57,'opacity=".74"');
  }
  d.shape(path([p(-6,42)])+cubic(p(1,40),p(3,44),p(7,42)),'none','#a08f87',1.72);
  d.shape(path([p(4,42)])+cubic(p(12,40),p(14,37),p(11,33)),'none','#a08f87',1);
}
