import { lerp, offset, path, pick, point, quad, random, range } from './drawing.mjs';

export const ink = '#25252f';
export const stoneColors = ['#62646e','#73747b','#81828a','#8e8d92','#787783','#6d707b','#88868b'];
export const shadeStone = ['#4c4e59','#555661','#60616b','#696a74','#575a65','#6f6e77'];
export const woodColors = ['#45454b','#545158','#5e5960','#484951','#626068','#515059'];
const slateColors = ['#383d49','#424754','#4d505d','#50535f','#3c424e','#555964','#444855','#4e5261','#535663'];

export function rock(d, rng, corners, fill, weight = .85) {
  const at=(u,v)=>lerp(lerp(corners[0],corners[1],u),lerp(corners[3],corners[2],u),v);
  const edges = corners.map((corner, i) => {
    const previous = corners[(i + 3) % 4];
    const next = corners[(i + 1) % 4];
    const bite = lerp(lerp(corner, previous, .15), lerp(corner, next, .15), .52);
    return [lerp(corner, previous, range(rng, .10, .29)), offset(bite, range(rng, -1.35, 1.35), range(rng, -.95, .95)), lerp(corner, next, range(rng, .10, .30))];
  });
  const tenon = at(range(rng,.34,.64),range(rng,.025,.10));
  const crown = at(range(rng,.34,.69),range(rng,.91,.985));
  const outline = [...edges[0],tenon,...edges[1],...edges[2],crown,...edges[3]];
  d.poly(outline, fill, ink, weight*.87);
  d.poly(outline,'url(#stone-wash)','none',0);
  const upperLeft=at(.16,range(rng,.56,.77)), upperRight=at(.83,range(rng,.64,.83));
  d.poly([edges[2][1],edges[2][2],crown,edges[3][0],edges[3][1],upperLeft,at(.48,.74),upperRight],
    'url(#stone-chamfer)','none',0);
  d.poly([edges[0][1],edges[0][2],tenon,edges[1][0],edges[1][1],at(.9,.35),at(.68,.24),at(.49,.30),at(.14,.20)],
    'url(#stain)','none',0,'opacity=".68"');
  d.poly([edges[1][1],edges[1][2],edges[2][0],edges[2][1],upperRight,at(.75,.52),at(.91,.28)],
    'url(#stain)','none',0,'opacity=".55"');

  const wear=random(Math.round(corners[0][0]*167+corners[0][1]*463));
  d.line([lerp(edges[2][2],crown,range(wear,.05,.80)),crown,lerp(crown,edges[3][0],range(wear,.35,.93))],
    '#e1d6d3',range(wear,.53,1.3),'opacity=".49"');
  d.line([edges[3][0],edges[3][1],lerp(edges[3][1],edges[3][2],range(wear,.27,.87))],'#c9c4c7',.81,'opacity=".44"');
  d.line([tenon,edges[1][0],edges[1][1],lerp(edges[1][1],edges[1][2],.70)],'#292733',range(wear,.61,1.07),'opacity=".70"');

  for(let i=0;i<4;i++){
    const u=range(wear,.13,.64),v=range(wear,.18,.63),wide=range(wear,.14,.29),high=range(wear,.14,.34);
    const patch=[at(u,v),at(u+wide*.35,v+high*.88),at(u+wide*.64,v+high*.70),at(u+wide,v+high*.85),at(u+wide*.86,v+high*.26),at(u+wide*.4,v-high*.28)];
    d.poly(patch,pick(wear,['url(#chalk)','url(#stain)']),'none',0);
  }
  if(wear()<.73){
    const u=range(wear,.26,.73), direction=pick(wear,[-1,1]);
    const points=[at(u*.7+.1,.965),at(u,.77),at(u+.105*direction,.63),at(u+.055*direction,.48)];
    if(wear()<.42)points.push(at(u+.17*direction,.26),at(u+.12*direction,.13));
    d.line(points.map(p=>offset(p,-.6,.80)),'#dcd0cd',.69,'opacity=".56"');
    d.line(points,'#26252f',range(wear,.61,1.04),'opacity=".66"');
    if(wear()<.43)d.line([points[2],at(u-.07*direction,.55),at(u-.15*direction,.58)],'#2d2b37',.55,'opacity=".57"');
  }
  for(let i=0;i<7;i++){
    const u=range(wear,.11,.86),v=range(wear,.15,.86);
    const p=at(u,v), mark=at(u+range(wear,.02,.11),v+range(wear,-.05,.05));
    d.line([p,mark],pick(wear,['#242733','#d7cbd0']),range(wear,.42,.90),'opacity=".45"');
    if(i<3)d.ellipse(p,range(wear,.30,.83),range(wear,.28,.65),'#2d2c37','none',0,'opacity=".42"');
  }
}

export function masonry(d, rng, map, x, z, w, h, { shade = false, course = 17, block = 28 } = {}) {
  const palette = shade ? shadeStone : stoneColors;
  const count = Math.max(1, Math.round(h / course));
  const rise = h / count;
  const joints=Array.from({length:count+1},(_,row)=>z+row*rise+(row>0&&row<count?range(rng,-.14,.14)*rise:0));
  d.rect(map,x,z,w,h,'#2c2d36',ink,1.3);
  for (let row = 0; row < count; row++) {
    let edge = 0;
    while (edge < w - .2) {
      const remaining = w - edge;
      let length = edge === 0 && row % 2 ? block * .52 : range(rng, block * .73, block * 1.16);
      if (remaining < length + block * .45) length = remaining;
      const left = x + edge + .4;
      const right = x + edge + length - .33;
      const base = joints[row] + .20;
      const top = joints[row+1] - .44;
      const lean=range(rng,-1.7,1.7);
      rock(d,rng,[[left,base],[right,base],[right+(edge+length<w?lean:0),top],[left+(edge>0?lean:0),top]].map(([u,v])=>map(u,v)),pick(rng,palette));
      edge += length;
    }
  }
}

export function boards(d, rng, map, x, z, w, h, { shaded = false, stride = 13 } = {}) {
  const sections = Math.ceil(w / stride);
  const piece = w / sections;
  for (let i = 0; i < sections; i++) {
    const left = x + i * piece;
    const fill = shaded ? pick(rng,['#34343d','#3b3a43','#41424a','#4e4b54','#46444e']) : pick(rng,woodColors);
    d.rect(map,left,z,piece,h,fill,'#2d2b35',.66);
    d.rect(map,left,z,piece,h,'url(#wood-wash)','none',0);
    const marks = Math.ceil(h / 23);
    for (let j = 0; j < marks; j++) {
      const u = left + range(rng,2,piece-.8);
      const start = z + range(rng,0,h);
      const length = Math.min(z+h-start,range(rng,5,40));
      const bend = range(rng,-1.7,1.7);
      const startPoint=map(u,start), middle=map(u+bend,start+length*.41), end=map(u,start+length);
      d.poly([startPoint,map(u+1.5,start+length*.19),offset(middle,.8,.2),end,middle],
        j%3===0?'url(#stain)':'url(#chalk)','none',0,'opacity=".75"');
      d.line([startPoint,middle,end],pick(rng,['#272632','#a59a9d']),.53,'opacity=".43"');
    }
    if (rng()>.52) {
      const knot = map(left+piece*.6,z+range(rng,h*.15,h*.91));
      d.ellipse(knot,1.35,3.7,'#33313a','#777079',.51);
    }
  }
}

export function beam(d, rng, a, b, w, { fill = '#373740', nail = true } = {}) {
  const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
  if (length < 1) return;
  const dx = (b[0]-a[0])/length;
  const dy = (b[1]-a[1])/length;
  const side = (p,f) => offset(p,-dy*f,dx*f);
  const normal = dy < 0 ? 1 : -1;
  const fiber=random(Math.round(a[0]*137+b[1]*323));
  const cross=(t,f)=>side(lerp(a,b,t),f*w*.5);
  const edgeCount=Math.max(2,Math.ceil(length/15));
  const edge=(sign)=>Array.from({length:edgeCount+1},(_,i)=>
    cross(i/edgeCount,sign*(i===0||i===edgeCount?1:range(fiber,.76,1.14))));
  const contour=[...edge(-1),...edge(1).reverse()];
  d.poly(contour,fill,ink,1.09);
  d.poly(contour,'url(#wood-wash)','none',0,'opacity=".85"');
  for(let i=0;i<edgeCount;i++){
    const t=(i+range(fiber,.04,.45))/edgeCount, end=(i+range(fiber,.6,.98))/edgeCount;
    d.line([cross(t,normal*.65),cross((t+end)*.5,normal*range(fiber,.61,.90)),cross(end,normal*.70)],
      '#b9aaab',Math.min(range(fiber,.56,1.48),w*.19),'opacity=".63"');
    d.line([cross(t,-normal*.69),cross(end,-normal*range(fiber,.53,.80))],'#1b1a25',.72,'opacity=".62"');
  }
  for(let i=0;i<Math.floor(length/13);i++){
    const t=range(rng,.02,.94);
    const edge=range(rng,-w*.31,w*.31);
    d.line([side(lerp(a,b,t),edge),side(lerp(a,b,Math.min(.98,t+range(rng,3,35)/length)),edge+range(rng,-.85,.85))],pick(rng,['#afa2a5','#1e2029']),.56,'opacity=".48"');
  }
  if(nail && length>10){
    for(const t of [.09,.91]){
      const p=lerp(a,b,t);
      d.ellipse(p,Math.min(w*.13,1.5),Math.min(w*.13,1.5),'#99919a','#1c1e25',.52);
    }
  }
}

export function roofField(d, rng, map, w, h, { shade = false, pitch = 22, tile = 27 } = {}) {
  d.rect(map,0,0,w,h,'#252631',ink,2.1);
  const rows = Math.max(1,Math.round(h / pitch));
  const step = h / rows;
  const slate=(u,v)=>map(u,v+(1.40*Math.sin(u*.078+v*.061)+.83*Math.sin(u*.133-v*.052))*Math.sin(v/h*Math.PI));
  for(let row=rows-1;row>=0;row--){
    const bottom=row*step;
    const top=Math.min(h,bottom+step+2.7);
    let cursor=0;
    while(cursor<w-.1){
      let span=cursor===0&&row%2 ? tile*.52 : range(rng,tile*.81,tile*1.17);
      if(w-cursor<span+tile*.38)span=w-cursor;
      const l=cursor;
      const r=cursor+span;
      const nick=range(rng,.6,3.9);
      const chip=l+span*range(rng,.33,.72);
      const curl=range(rng,0,2.1);
      const corners=[[l,top],[r,top],[r,bottom+nick],[r-3,bottom+.48+curl],[chip+2,bottom+.24],[chip,bottom+range(rng,1.2,3.1)],[chip-2,bottom+.28],[l+range(rng,1.4,3.5),bottom+.50],[l,bottom+2.7]];
      const fill=shade?pick(rng,['#333642','#3d404d','#464958','#4d4d5a','#41444f']):pick(rng,slateColors);
      const exposedEdge = corners.slice(2);
      d.plane(slate,corners,fill,'#262832',.93);
      d.plane(slate,corners,'url(#slate-wash)','none',0);
      d.plane(slate,exposedEdge.map(([u,v])=>[u,v+.63]).concat([
        [l+.75,bottom+6.55],[chip-2,bottom+5.60],[chip+5,bottom+3.45],[r-.6,bottom+nick+1.80],
      ]),'url(#stone-chamfer)','none',0,'opacity=".85"');
      d.plane(slate,[[l+.7,bottom+6],[chip,bottom+4],[r-.5,bottom+4+curl],[r-1,bottom+7.6],[chip+2,bottom+7.9],[l+1.4,bottom+9.3]],
        'url(#stain)','none',0,'opacity=".75"');

      const wear=random(Math.round(bottom*127+l*461+w*659));
      for(let edge=0;edge<exposedEdge.length-1;edge++){
        if(wear()>.73)continue;
        const [u,v]=lerp(exposedEdge[edge],exposedEdge[edge+1],range(wear,.0,.25));
        const [x,z]=lerp(exposedEdge[edge],exposedEdge[edge+1],range(wear,.57,.99));
        d.line([slate(u,v+.61),slate(x,z+.69)],'#c6bfc7',range(wear,.61,1.16),'opacity=".56"');
      }
      const u=l+range(wear,span*.20,span*.77);
      if(wear()<.78) {
        const crack=range(wear,4,step*.66);
        const splinter=[[u,bottom+1],[u-1.7,bottom+crack*.51],[u+.68,bottom+crack*.72],[u-.75,bottom+crack]];
        d.line(splinter.map(([x,z])=>slate(x+.6,z+.5)),'#aba8b2',.54,'opacity=".56"');
        d.line(splinter.map(([x,z])=>slate(x,z)),'#1c202b',.72,'opacity=".82"');
      }
      for(let j=0;j<9;j++){
        const k=l+range(wear,span*.11,span*.84);
        const z=bottom+range(wear,3,step*.80);
        const tip=slate(Math.min(r-.6,k+range(wear,.2,3.6)),Math.min(top-.6,z+range(wear,.5,4.4)));
        d.line([slate(k,z),tip],pick(wear,['#a1a0af','#242733','#9d929e']),range(wear,.46,.91),'opacity=".55"');
      }
      if(Math.sin(l*.048+bottom*.071)+Math.cos(l*.032-bottom*.031)+wear()>.89){
        const v=bottom+range(wear,4,step*.64), k=l+span*range(wear,.31,.71);
        const spread=span*range(wear,.15,.29);
        d.plane(slate,[[k-spread,v],[k-spread*.48,v+2.6],[k-.9,v+1.7],[k+2,v+4.4],[k+spread,v+3.3],[k+spread*.86,v-1.6],[k+1,v-.4],[k-2,v-2.0]],
          pick(wear,['#a09b98','#7e817d','#9e9aa4','#303743']),'none',0,'opacity=".48"');
        for(let i=0;i<5;i++){
          const x=k+range(wear,-spread,spread), z=v+range(wear,-.9,3.3);
          d.ellipse(slate(x,z),range(wear,.28,.84),range(wear,.26,.59),'#bdb8ae','none',0,'opacity=".50"');
        }
      }
      cursor=r;
    }
  }
  d.rect(map,0,0,w,h,'url(#roof-light)','none',0);
}

export function box(d, x, y, z, w, depth, h, top, face, shade, border = ink) {
  const a=[x,y,z], b=[x+w,y,z], c=[x+w,y+depth,z], k=[x,y+depth,z];
  const up = ([u,v,t])=>[u,v,t+h];
  d.world([b,c,up(c),up(b)],shade,border,1);
  d.world([a,b,up(b),up(a)],face,border,1);
  d.world([up(a),up(b),up(c),up(k)],top,border,1);
  d.line([point(up(a)),point(up(b)),point(up(c))],'#b4aab1',.84,'opacity=".65"');
}

export function ground(d, rng) {
  const x = -56, y = -93, z = -18, w = 765, depth = 378, h = 22;
  d.world([[x,y,z],[x+w,y,z],[x+w,y+depth,z],[x,y+depth,z]],'#494852',ink,2);
  for(let cursor=y;cursor<y+depth;){
    const len=Math.min(y+depth-cursor,range(rng,22,36));
    const s=x+w;
    rock(d,rng,[[s,cursor,z],[s,cursor+len,z],[s,cursor+len,z+h],[s,cursor,z+h]].map(point),pick(rng,shadeStone),1.1);
    cursor+=len;
  }
  for(let edge=x;edge<x+w;){
    const len=Math.min(x+w-edge,range(rng,26,40));
    rock(d,rng,[[edge,y,z],[edge+len,y,z],[edge+len,y,z+h],[edge,y,z+h]].map(point),pick(rng,stoneColors),1.1);
    edge+=len;
  }
  const seams=Array.from({length:17},(_,row)=>y+row*depth/16+(row>0&&row<16?range(rng,-4.5,4.5):0));
  for(let row=15;row>=0;row--){
    const v=seams[row],v2=seams[row+1];
    let edge=x;
    while(edge<x+w-.4){
      let len=edge===x&&row%2 ? range(rng,14,22) : range(rng,23,39);
      if(x+w-edge<len+12)len=x+w-edge;
      const a=edge+.59;
      const b=edge+len-.58;
      rock(d,rng,[[a,v+.55,z+h],[b,v+.55,z+h],[b,v2-.58,z+h],[a,v2-.58,z+h]].map(point),pick(rng,['#77747f','#898691','#6a6874','#817e87','#797984','#96909b','#696c7a','#8a838d']),1.05);
      edge+=len;
    }
  }
}

export function openArch(map, x, bottom, w, h, spring = .56) {
  const a=map(x,bottom), b=map(x+w,bottom), right=map(x+w,bottom+h*spring), peak=map(x+w*.5,bottom+h), left=map(x,bottom+h*spring);
  return path([a,b,right])+quad(map(x+w*.94,bottom+h*.8),peak)+quad(map(x+w*.06,bottom+h*.8),left)+' Z';
}
