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
  256 + x + .72 * y,
  734 + .108 * x - .435 * y - z + .00074 * Math.max(0, z - 80) * y,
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
      <path d="M0 0H${width}V${height}H0Z" filter="url(#paper)" opacity=".29"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="name description">
<title id="name">The night apothecary</title>
<desc id="description">An isometric Gothic shop with two slate gables, blue lancet windows, pale ivy, illuminated lanterns, market stalls, and a cobblestone plinth.</desc>
<defs>
  <radialGradient id="studio" cx=".49" cy=".35" r=".72"><stop stop-color="#919098"/><stop offset=".62" stop-color="#73747f"/><stop offset="1" stop-color="#4f525f"/></radialGradient>
  <linearGradient id="blue-glass" x2=".22" y2="1"><stop stop-color="#253549"/><stop offset=".43" stop-color="#456381"/><stop offset=".76" stop-color="#688eaa"/><stop offset="1" stop-color="#b9dbe9"/></linearGradient>
  <linearGradient id="amber-glass" x2=".2" y2="1"><stop stop-color="#554652"/><stop offset=".51" stop-color="#a99478"/><stop offset=".9" stop-color="#f8e6bf"/></linearGradient>
  <linearGradient id="awning-shade" x2=".1" y2="1"><stop stop-color="#251f2e" stop-opacity=".36"/><stop offset=".65" stop-color="#a69ead" stop-opacity="0"/><stop offset="1" stop-color="#29232d" stop-opacity=".17"/></linearGradient>
  <linearGradient id="under-eave" x2=".17" y2="1"><stop stop-color="#151720" stop-opacity=".78"/><stop offset=".25" stop-color="#181a25" stop-opacity=".38"/><stop offset="1" stop-color="#151720" stop-opacity="0"/></linearGradient>
  <linearGradient id="roof-light" x2=".76" y2="1"><stop stop-color="#c5bbc5" stop-opacity=".14"/><stop offset=".48" stop-color="#4f536b" stop-opacity="0"/><stop offset="1" stop-color="#141a2a" stop-opacity=".24"/></linearGradient>
  <linearGradient id="well-shadow" x2=".07" y2="1"><stop stop-color="#171720" stop-opacity=".88"/><stop offset="1" stop-color="#201e29" stop-opacity=".14"/></linearGradient>
  <radialGradient id="light"><stop stop-color="#ffe4a8" stop-opacity=".36"/><stop offset=".38" stop-color="#ffe1a3" stop-opacity=".14"/><stop offset="1" stop-color="#ffe1a3" stop-opacity="0"/></radialGradient>
  <filter id="shadow" x="-.3" y="-.7" width="1.6" height="2.4"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" seed="91"/><feColorMatrix type="saturate" values="0"/></filter>
</defs>
${background ? '' : '<style>.studio-shadow{display:none}</style>'}
${backdrop}<g stroke-linejoin="round" stroke-linecap="round">${this.parts.join('\n')}</g>
</svg>\n`;
  }
}
