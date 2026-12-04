import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const output = process.argv[2] ?? 'assets/svg-v5';
const images = [
  { source: 'night-apothecary.svg', filename: 'night-apothecary.png', width: 4096 },
  { source: 'studio.svg', filename: 'preview.png', width: 1344 },
];

for (const { source, filename, width } of images) {
  const svg = await readFile(join(output, source));
  const engine = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  });
  const result = engine.render();
  await writeFile(join(output, filename), result.asPng());
  console.log(`${filename} ${result.width} × ${result.height}`);
}
