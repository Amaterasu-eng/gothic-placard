import { lerp, offset, path, pick, point, quad, range } from './drawing.mjs';

export const ink = '#1c1e26';
export const stoneColors = ['#666571','#716d77','#7c7881','#8a848d','#777481','#666975','#89858b'];
export const shadeStone = ['#4e4e58','#55545e','#62616a','#676571','#575965','#6f6b74'];
export const woodColors = ['#45454b','#545158','#5e5960','#484951','#626068','#515059'];
const slateColors = ['#3d404c','#484b5a','#505260','#555563','#404451','#5e6070','#454858','#515564','#565867'];

export function rock(d, rng, corners, fill, weight = .85) {
  const edges = corners.map((corner, i) => {
    const previous = corners[(i + 3) % 4];
    const next = corners[(i + 1) % 4];
    const bite = lerp(lerp(corner, previous, .105), lerp(corner, next, .105), .52);
    return [lerp(corner, previous, range(rng, .09, .25)), offset(bite, range(rng, -.9, .9), range(rng, -.65, .65)), lerp(corner, next, range(rng, .09, .27))];
  });
  const outline = edges.flat();
  d.poly(outline, fill, ink, weight);
  d.line([edges[2][2], edges[3][0], edges[3][1], edges[3][2]], '#c7bcc2', .73, 'opacity=".48"');
  d.line([edges[0][2], edges[1][0], edges[1][1], edges[1][2]], '#22232c', .86, 'opacity=".59"');
  const a = lerp(corners[0], corners[1], range(rng, .15, .76));
  const b = lerp(corners[3], corners[2], range(rng, .18, .72));
  const c = lerp(a, b, range(rng, .48, .79));
  const chip = offset(c, range(rng, -3, 3), range(rng, -2, 2));
  d.poly([edges[2][1], edges[3][1], lerp(edges[3][1],a,.24), lerp(edges[2][1],a,.29)],'#e0cdd1','none',0,'opacity=".093"');
  d.poly([edges[0][1], edges[1][1], lerp(edges[1][1],b,.24), lerp(edges[0][1],b,.23)],'#24242f','none',0,'opacity=".17"');
  if (rng() < .72) {
    d.line([b, chip, offset(chip, range(rng, -2.0, 3.2), range(rng, 1, 4))], '#26232c', .59, 'opacity=".73"');
    d.line([offset(b,.6,.7), offset(chip,.6,.7)], '#b7adb5', .56, 'opacity=".52"');
  }
  for (let i = 0; i < 5; i++) {
    const u = range(rng, .15, .84);
    const p = lerp(lerp(corners[0],corners[1],u),lerp(corners[3],corners[2],u),range(rng,.21,.81));
    const mark = offset(p,range(rng,1,3.8),range(rng,-.7,1.3));
    d.line([p,mark,offset(mark,range(rng,.4,2.4),range(rng,-1,1))], pick(rng,['#242733','#d7cbd0']), range(rng,.45,.82), 'opacity=".36"');
  }
}

export function masonry(d, rng, map, x, z, w, h, { shade = false, course = 17, block = 28 } = {}) {
  const palette = shade ? shadeStone : stoneColors;
  const count = Math.max(1, Math.round(h / course));
  const rise = h / count;
  d.rect(map,x,z,w,h,'#35353f',ink,1.3);
  for (let row = 0; row < count; row++) {
    let edge = 0;
    while (edge < w - .2) {
      const remaining = w - edge;
      let length = edge === 0 && row % 2 ? block * .52 : range(rng, block * .73, block * 1.16);
      if (remaining < length + block * .45) length = remaining;
      const left = x + edge + .28;
      const right = x + edge + length - .26;
      const base = z + row * rise + .25;
      const top = base + rise - .52;
      rock(d,rng,[[left,base],[right,base],[right,top],[left,top]].map(([u,v])=>map(u,v)),pick(rng,palette));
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
    d.rect(map,left,z,piece,h,fill,'#282832',.77);
    d.line([map(left+1,z+2),map(left+1,z+h-2)],'#b9aab0',.6,'opacity=".27"');
    const marks = Math.ceil(h / 23);
    for (let j = 0; j < marks; j++) {
      const u = left + range(rng,2,piece-.8);
      const start = z + range(rng,0,h);
      const length = Math.min(z+h-start,range(rng,5,40));
      const bend = range(rng,-1.7,1.7);
      d.line([map(u,start),map(u+bend,start+length*.41),map(u,start+length)],pick(rng,['#1e2029','#a59a9d']),.58,'opacity=".54"');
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
  d.poly([side(a,-w/2),side(b,-w/2),side(b,w/2),side(a,w/2)],fill,ink,1.25);
  d.line([side(a,normal*(w/2-1.3)),side(b,normal*(w/2-1.3))],'#a79ba0',Math.min(1.05,w*.15),'opacity=".63"');
  d.line([side(a,-normal*(w/2-1.1)),side(b,-normal*(w/2-1.1))],'#171921',.92,'opacity=".76"');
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
  const rows = Math.round(h / pitch);
  const step = h / rows;
  for(let row=rows-1;row>=0;row--){
    const bottom=row*step;
    const top=Math.min(h,bottom+step+2.7);
    let cursor=0;
    while(cursor<w-.1){
      let span=cursor===0&&row%2 ? tile*.52 : range(rng,tile*.81,tile*1.17);
      if(w-cursor<span+tile*.38)span=w-cursor;
      const l=cursor;
      const r=cursor+span;
      const nick=range(rng,.55,3.4);
      const chip=l+span*range(rng,.33,.72);
      const corners=[[l,top],[r,top],[r,bottom+nick],[r-3,bottom+.48],[chip+2,bottom+.12],[chip,bottom+1.3],[chip-2,bottom+.28],[l+range(rng,1.2,3.2),bottom+.35],[l,bottom+2.7]];
      const fill=shade?pick(rng,['#333642','#3d404d','#464958','#4d4d5a','#41444f']):pick(rng,slateColors);
      d.plane(map,corners,fill,'#22252e',.86);
      d.line([map(l+2,bottom+2),map(chip-2,bottom+1.66),map(chip,bottom+2.14),map(chip+3,bottom+1.3),map(r-3,bottom+1.7),map(r-1,bottom+nick+1)],'#a5a1b1',.79,'opacity=".65"');
      d.plane(map,[[l+.7,bottom+3],[r-.5,bottom+3],[r-.9,bottom+5.9],[l+1.4,bottom+6.8]],'#242734','none',0,'opacity=".22"');
      const u=l+range(rng,span*.25,span*.76);
      if(rng()<.73) {
        const crack=range(rng,2,step*.41);
        d.line([map(u,bottom+.6),map(u-1.7,bottom+crack*.62),map(u+.7,bottom+crack)],'#1e202b',.59,'opacity=".68"');
      }
      for(let j=0;j<6;j++){
        const k=l+range(rng,span*.12,span*.78);
        const z=bottom+range(rng,3,step*.87);
        d.line([map(k,z),map(k+range(rng,.4,4.2),z+range(rng,.2,3.6))],pick(rng,['#a1a0af','#242733','#9d929e']),range(rng,.43,.86),'opacity=".47"');
      }
      if(rng()<.15){
        const u=l+range(rng,4,span*.7), v=bottom+range(rng,3,step*.65);
        d.plane(map,[[u-2,v],[u,v+2],[u+2,v+1],[u+3,v+2.4],[u+5,v-.4],[u+2.5,v-1.6],[u+1,v-.9]],'#aa9ca8','none',0,'opacity=".3"');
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
  const x = -56, y = -93, z = -12, w = 765, depth = 456, h = 16;
  d.ellipse([686,758],515,75,'#20202a','none',0,'class="studio-shadow" filter="url(#shadow)" opacity=".38" transform="rotate(-5 686 758)"');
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
  for(let row=15;row>=0;row--){
    const v=y+row*depth/16;
    const v2=y+(row+1)*depth/16;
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
