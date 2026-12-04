# The Night Apothecary

An isometric 2D game prop built from procedural SVG. The scene includes the entire shop, from the slate towers and blue lancet windows to the market stalls, stone steps, and cobblestone plinth. The renderer draws every part from geometry and seeded material variations.

![The Night Apothecary against a gray studio backdrop](assets/preview.png)

## Asset files

| File | Dimensions | Use |
| --- | --- | --- |
| [Transparent PNG](assets/night-apothecary.png) | 4096 × 2731 | Sprite import and compositing |
| [Vector SVG](assets/night-apothecary.svg) | 1344 × 896 viewBox | Scalable artwork and custom raster exports |
| [Studio preview](assets/preview.png) | 1344 × 896 | Preview with a gray backdrop and cast shadow |

## Reproduce the renders

Use Node.js 20 or newer. The dependency is pinned in the lockfile.

```sh
npm ci
npm run render
```

The render writes to `assets/`. The scene layout is in `src/render.mjs`, with roof and façade construction in `src/architecture.mjs`. Textures and props are generated in `src/materials.mjs` and `src/details.mjs`.

The early renders established the two gables, recessed portal, stone plinth, and warm lantern light. The latest pass adds irregular contour wear, layered pigment washes, and branching ivy with individually shaded leaves. The SVG carries the same procedural finish as the PNG.
