export const width = 1344;
export const height = 896;

export function random(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export const range = (rng, a, b) => a + (b - a) * rng();
export const pick = (rng, values) => values[Math.floor(rng() * values.length)];
export const point = ([x, y, z]) => [
  316 + .84 * x + .84 * y,
  748 + .108 * x - .290 * y - z + .00050 * Math.max(0, z - 80) * y,
];
export const front = (y, x = 0, z = 0) => (u, v) => point([x + u, y, z + v]);
export const side = (x, y = 0, z = 0) => (u, v) => point([x, y + u, z + v]);
export const lerp = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const offset = ([x, y], dx, dy) => [x + dx, y + dy];

const n = (value) => Number(value.toFixed(2));
const xy = (p) => p.map(n).join(' ');
export const path = (points) => points.map((p, i) => (i ? 'L' : 'M') + xy(p)).join(' ');
export const quad = (control, end) => ' Q' + xy(control) + ' ' + xy(end);
export const cubic = (a, b, end) => ' C' + xy(a) + ' ' + xy(b) + ' ' + xy(end);

const attributes = (fill, stroke, weight, extra) =>
  `fill="${fill}" stroke="${stroke}" stroke-width="${weight}"${extra ? ' ' + extra : ''}`;

export class Drawing {
  parts = [];

  add(markup) { this.parts.push(markup); }

  shape(d, fill, stroke = 'none', weight = 1, extra = '') {
    this.add(`<path d="${d}" ${attributes(fill, stroke, weight, extra)}/>`);
  }

  poly(points, fill, stroke = '#1f222a', weight = 1, extra = '') {
    this.shape(path(points) + ' Z', fill, stroke, weight, extra);
  }

  line(points, stroke, weight = 1, extra = '') {
    this.shape(path(points), 'none', stroke, weight, extra);
  }

  ellipse([cx, cy], rx, ry, fill, stroke = 'none', weight = 1, extra = '') {
    this.add(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" ${attributes(fill, stroke, weight, extra)}/>`);
  }

  plane(map, points, fill, stroke, weight, extra) {
    this.poly(points.map(([u, v]) => map(u, v)), fill, stroke, weight, extra);
  }

  rect(map, x, z, w, h, fill, stroke, weight, extra) {
    this.plane(map, [[x,z],[x+w,z],[x+w,z+h],[x,z+h]], fill, stroke, weight, extra);
  }

  masked(id, d, draw) {
    this.add(`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`);
    draw();
    this.add('</g>');
  }

  world(points, fill, stroke, weight, extra) {
    this.poly(points.map(point), fill, stroke, weight, extra);
  }

  svg({ background = false } = {}) {
    const backdrop = background ? `<path d="M0 0H${width}V${height}H0Z" fill="url(#studio)"/>
      <path d="M0 0H${width}V${height}H0Z" filter="url(#paper)" opacity=".16"/>
      <ellipse cx="666" cy="789" rx="478" ry="57" fill="#1b1b24" filter="url(#shadow)" opacity=".38" transform="rotate(-2 666 789)"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="name description">
<title id="name">The night apothecary</title>
<desc id="description">An isometric Gothic shop with two slate gables, blue lancet windows, pale ivy, illuminated lanterns, market stalls, and a cobblestone plinth.</desc>
<defs>
  <radialGradient id="studio" cx=".44" cy=".37" r=".78"><stop stop-color="#96949b"/><stop offset=".66" stop-color="#787780"/><stop offset="1" stop-color="#5a5a66"/></radialGradient>
  <linearGradient id="blue-glass" x2=".22" y2="1"><stop stop-color="#253549"/><stop offset=".43" stop-color="#456381"/><stop offset=".76" stop-color="#688eaa"/><stop offset="1" stop-color="#b9dbe9"/></linearGradient>
  <linearGradient id="amber-glass" x2=".2" y2="1"><stop stop-color="#554652"/><stop offset=".51" stop-color="#a99478"/><stop offset=".9" stop-color="#f8e6bf"/></linearGradient>
  <linearGradient id="awning-shade" x2=".1" y2="1"><stop stop-color="#251f2e" stop-opacity=".36"/><stop offset=".65" stop-color="#a69ead" stop-opacity="0"/><stop offset="1" stop-color="#29232d" stop-opacity=".17"/></linearGradient>
  <linearGradient id="under-eave" x2=".17" y2="1"><stop stop-color="#11131b" stop-opacity=".87"/><stop offset=".21" stop-color="#151822" stop-opacity=".59"/><stop offset=".61" stop-color="#171a27" stop-opacity=".14"/><stop offset="1" stop-color="#151720" stop-opacity="0"/></linearGradient>
  <linearGradient id="roof-light" x2=".76" y2="1"><stop stop-color="#bbbcca" stop-opacity=".22"/><stop offset=".39" stop-color="#6e7281" stop-opacity=".08"/><stop offset=".65" stop-color="#1b2030" stop-opacity=".07"/><stop offset="1" stop-color="#111624" stop-opacity=".30"/></linearGradient>
  <radialGradient id="stone-wash" cx=".28" cy=".18" r=".92"><stop stop-color="#e4d6ca" stop-opacity=".34"/><stop offset=".48" stop-color="#aca8b1" stop-opacity=".06"/><stop offset="1" stop-color="#292e3c" stop-opacity=".28"/></radialGradient>
  <radialGradient id="chalk"><stop stop-color="#c1bac0" stop-opacity=".37"/><stop offset=".56" stop-color="#c0b9bd" stop-opacity=".18"/><stop offset="1" stop-color="#c1bac0" stop-opacity="0"/></radialGradient>
  <radialGradient id="stain"><stop stop-color="#36313d" stop-opacity=".40"/><stop offset="1" stop-color="#31333f" stop-opacity="0"/></radialGradient>
  <linearGradient id="stone-chamfer" x2=".36" y2="1"><stop stop-color="#dfd5d4" stop-opacity=".26"/><stop offset="1" stop-color="#d1cdd1" stop-opacity="0"/></linearGradient>
  <radialGradient id="slate-wash" cx=".62" cy=".76" r=".71"><stop stop-color="#b6bbc3" stop-opacity=".28"/><stop offset=".57" stop-color="#7b7f91" stop-opacity=".08"/><stop offset="1" stop-color="#1f2431" stop-opacity=".19"/></radialGradient>
  <linearGradient id="wood-wash" x1="0" y1=".3" x2="1" y2=".38"><stop stop-color="#292634" stop-opacity=".37"/><stop offset=".24" stop-color="#aba0a9" stop-opacity=".13"/><stop offset=".62" stop-color="#96909b" stop-opacity=".08"/><stop offset="1" stop-color="#1d202d" stop-opacity=".25"/></linearGradient>
  <linearGradient id="gable-wash" x1=".1" y1="0" x2=".82" y2="1"><stop stop-color="#cbc3c4" stop-opacity=".13"/><stop offset=".60" stop-color="#89849a" stop-opacity=".04"/><stop offset="1" stop-color="#242531" stop-opacity=".28"/></linearGradient>
  <radialGradient id="leaf-wash" cx=".27" cy=".17" r=".87"><stop stop-color="#eee8d9" stop-opacity=".33"/><stop offset=".52" stop-color="#d3cfcb" stop-opacity=".06"/><stop offset="1" stop-color="#343441" stop-opacity=".38"/></radialGradient>
  <radialGradient id="leaf-shadow"><stop stop-color="#25242e" stop-opacity=".52"/><stop offset=".7" stop-color="#272631" stop-opacity=".22"/><stop offset="1" stop-color="#272631" stop-opacity="0"/></radialGradient>
  <linearGradient id="well-shadow" x2=".07" y2="1"><stop stop-color="#171720" stop-opacity=".88"/><stop offset="1" stop-color="#201e29" stop-opacity=".14"/></linearGradient>
  <linearGradient id="entry-reveal" x2=".66" y2=".9"><stop stop-color="#14141b"/><stop offset=".47" stop-color="#28252d"/><stop offset="1" stop-color="#53464b"/></linearGradient>
  <linearGradient id="side-depth" x2="1" y2=".48"><stop stop-color="#252636" stop-opacity="0"/><stop offset=".52" stop-color="#1c1e2c" stop-opacity=".09"/><stop offset="1" stop-color="#111520" stop-opacity=".35"/></linearGradient>
  <radialGradient id="contact"><stop stop-color="#0f111b" stop-opacity=".79"/><stop offset=".36" stop-color="#171722" stop-opacity=".46"/><stop offset=".74" stop-color="#171722" stop-opacity=".10"/><stop offset="1" stop-color="#1b1b25" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp-spill"><stop stop-color="#fff0cf" stop-opacity=".47"/><stop offset=".31" stop-color="#f8c992" stop-opacity=".26"/><stop offset=".64" stop-color="#ecab73" stop-opacity=".095"/><stop offset="1" stop-color="#dc8f59" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp-bloom"><stop stop-color="#fff2c6" stop-opacity=".58"/><stop offset=".32" stop-color="#ffd79b" stop-opacity=".20"/><stop offset="1" stop-color="#ec9a52" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp-glass" cx=".50" cy=".61" r=".73"><stop stop-color="#fffdf3"/><stop offset=".40" stop-color="#fff2d5"/><stop offset=".71" stop-color="#eac88a"/><stop offset="1" stop-color="#8f644e"/></radialGradient>
  <filter id="shadow" x="-.3" y="-.7" width="1.6" height="2.4"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" seed="91"/><feColorMatrix type="saturate" values="0"/></filter>
  <filter id="paint-finish" filterUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".084 .125" numOctaves="3" seed="231" result="edge-noise"/>
    <feDisplacementMap in="SourceGraphic" in2="edge-noise" scale="2.40" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation=".19" result="painted"/>
    <feTurbulence type="fractalNoise" baseFrequency=".35 .48" numOctaves="3" seed="186" result="pigment"/>
    <feColorMatrix in="pigment" type="matrix" values="0 0 0 0 .12  0 0 0 0 .11  0 0 0 0 .16  .22 0 0 0 -.097" result="dark-grain"/>
    <feComposite in="dark-grain" in2="painted" operator="atop" result="granulated"/>
    <feColorMatrix in="pigment" type="matrix" values="0 0 0 0 .86  0 0 0 0 .83  0 0 0 0 .81  -.17 0 0 0 .098" result="light-grain"/>
    <feComposite in="light-grain" in2="granulated" operator="atop"/>
    <!-- A mild paint-grade curve separates the timber shadows from worn highlights. -->
    <feComponentTransfer>
      <feFuncR type="table" tableValues="0 .223 .5 .778 1"/>
      <feFuncG type="table" tableValues="0 .223 .5 .778 1"/>
      <feFuncB type="table" tableValues="0 .223 .5 .778 1"/>
      <feFuncA type="linear" slope="1.005"/>
    </feComponentTransfer>
  </filter>
</defs>
${backdrop}<g stroke-linejoin="round" stroke-linecap="round" filter="url(#paint-finish)">${this.parts.join('\n')}</g>
</svg>\n`;
  }
}
