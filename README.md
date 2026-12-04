# The Night Apothecary

A code-generated Gothic shop with two slate gables, recessed lancet windows, a carved entry, pale climbing ivy, and an apothecary stall. Iteration 4 reconstructs the scene as Blender geometry. The project also retains the earlier SVG edition.

![Three-quarter studio render of the reconstructed Night Apothecary](assets/3d/preview.png)

## 3D edition

- [Blender scene](assets/3d/night-apothecary.blend) with separate meshes for the stone, structural timber, roof, windows, props, cloth, and plants. Includes the fitted reference camera, a side inspection camera, and the lighting rig.
- [Transparent PNG](assets/3d/night-apothecary.png) at 4096 × 2731 for sprite use and compositing.
- [Studio preview](assets/3d/preview.png) with the floor and cast shadow.

### Rebuild

Use Python 3.11 and the Blender 4.5 Python wheel, or run the same entry point with Blender 4.5 in background mode. The project uses seeded mesh and shader generation and requires no external textures.

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r reconstruction/requirements.txt
.venv/bin/python reconstruction/render.py --width 1440 --samples 32 \
  --output assets/3d/preview.png --blend assets/3d/night-apothecary.blend
.venv/bin/python reconstruction/render.py --width 4096 --samples 40 --transparent \
  --output assets/3d/night-apothecary.png
```

Add `--alternate` for the side inspection camera or `--massing` for the camera and volume study. On an available Apple Metal device, select `--device METAL`.

The reference proportions are in `reconstruction/layout.py`. The construction, materials, and dressing are in `reconstruction/architecture.py`, `reconstruction/surfaces.py`, and `reconstruction/dressing.py`.

## Earlier SVG edition

The [vector SVG](assets/night-apothecary.svg), [transparent PNG](assets/night-apothecary.png), and [studio preview](assets/preview.png) retain the earlier illustrated look. Use Node.js 20 or newer to reproduce them.

```sh
npm ci
npm run render
```
