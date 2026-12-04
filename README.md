# The Night Apothecary · SVG Version 5

Version 5 continues the Version 3 SVG illustration. The renderer fits the cobblestone plinth and gable proportions more closely to the reference, with a higher entrance crest, two narrow side lancets, deeper timber bracing, scalloped cloth, and individually shaped ivy leaves. The entire prop is drawn with procedural SVG.

![Version 5 studio render](assets/svg-v5/preview.png)

| Version 5 asset | Dimensions |
| --- | --- |
| [Transparent PNG](assets/svg-v5/night-apothecary.png) | 4096 × 2731 |
| [Vector SVG](assets/svg-v5/night-apothecary.svg) | 1344 × 896 viewBox |
| [Studio preview](assets/svg-v5/preview.png) | 1344 × 896 |

Use Node.js 20 or newer to reproduce the artwork.

```sh
npm ci
npm run render
```

The renderer writes to `assets/svg-v5/`. The original `assets/` PNG, SVG, and studio preview on this branch are the Version 3 exports. The scene layout is in `src/render.mjs`, with roof and façade construction in `src/architecture.mjs`.
