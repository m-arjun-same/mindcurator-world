# Mind Curator World

A drivable city for Mind Curator Studio (Hyderabad). Every landmark is one step of how a website gets made. You drive to a landmark, park in its bay, and the step opens.

Live: https://m-arjun-same.github.io/mindcurator-world/

This is a work in progress, built in the open. The Studio stands first; the other landmarks follow.

## How it is made

Own code, no build step, plain ES modules served as static files (GitHub Pages).

| File | What it does |
| --- | --- |
| `index.html`, `css/world.css` | The page: loader, start screen, HUD, panel, plan, plain page |
| `js/main.js` | Boot, loading progress, the one frame loop |
| `js/env.js` | Renderer, quality tiers, HDRI sky and lighting, sun and shadows, post-processing |
| `js/city.js` | Roads, roundabout, kerbs, paving, road paint, turntable bay, street lighting |
| `js/blocks.js` | The surrounding city blocks and skyline |
| `js/studio.js` | The Studio landmark |
| `js/car.js` | The car, built in code |
| `js/drive.js` | Driving, cameras, route line, docking |
| `js/ui.js` | Blueprint loader, start screen, HUD, panel, plan, plain page, input |
| `js/data.js`, `js/work.js`, `img/w/` | The studio's own content: facts, steps, packages, live work and its screenshots |

Quality adapts to the device: `low`, `mid` and `high` tiers, and it steps down by itself if the frame rate drops. Add `?q=low`, `?q=mid` or `?q=high` to the address to force one.

Controls: W A S D or arrow keys, space to brake, M for the plan, Esc to leave a stop. On a phone: a steering line and two keys.

## Third-party files

Everything else in this repository is written for this project.

| What | Files | Source | Licence |
| --- | --- | --- | --- |
| three.js 0.182.0 (module build) | `vendor/three/build/three.module.min.js`, `three.core.min.js` | https://github.com/mrdoob/three.js, npm package `three@0.182.0` (also served by jsDelivr) | MIT, see `vendor/three/LICENSE` |
| three.js 0.182.0 add-ons | `vendor/three/examples/jsm/`: `loaders/HDRLoader.js`, `math/SimplexNoise.js`, `math/ConvexHull.js`, `geometries/RoundedBoxGeometry.js`, `geometries/ConvexGeometry.js`, `utils/BufferGeometryUtils.js`, `postprocessing/` (`EffectComposer`, `RenderPass`, `ShaderPass`, `MaskPass`, `Pass`, `GTAOPass`, `UnrealBloomPass`, `OutputPass`), `shaders/` (`CopyShader`, `GTAOShader`, `PoissonDenoiseShader`, `OutputShader`, `LuminosityHighPassShader`) | same package | MIT |
| Sky: Kloofendal 48d Partly Cloudy (Pure Sky) | `assets/sky_1k.hdr` (lighting), `assets/sky_4k.jpg` and `assets/sky_2k.jpg` (the visible sky, resized from the tonemapped JPG) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 |
| Asphalt 04 | `assets/asphalt_04_*.jpg` | https://polyhaven.com/a/asphalt_04 | CC0 |
| Concrete Pavers 02 | `assets/concrete_pavers_02_*.jpg` | https://polyhaven.com/a/concrete_pavers_02 | CC0 |
| Granite Tile 04 | `assets/granite_tile_04_*.jpg` | https://polyhaven.com/a/granite_tile_04 | CC0 |
| Concrete Panels | `assets/concrete_panels_*.jpg` | https://polyhaven.com/a/concrete_panels | CC0 |
| Concrete Wall 008 | `assets/concrete_wall_008_*.jpg` | https://polyhaven.com/a/concrete_wall_008 | CC0 |
| Metal Plate 02 | `assets/metal_plate_02_*.jpg` | https://polyhaven.com/a/metal_plate_02 | CC0 |
| Container Side | `assets/container_side_*.jpg` | https://polyhaven.com/a/container_side | CC0 |
| Box Profile Metal Sheet | `assets/box_profile_metal_sheet_*.jpg` | https://polyhaven.com/a/box_profile_metal_sheet | CC0 |
| Brown Planks 09 | `assets/brown_planks_09_*.jpg` | https://polyhaven.com/a/brown_planks_09 | CC0 |
| Rectangular Facade Tiles | `assets/rectangular_facade_tiles_*.jpg` | https://polyhaven.com/a/rectangular_facade_tiles | CC0 |
| Marble 01 | `assets/marble_01_*.jpg` | https://polyhaven.com/a/marble_01 | CC0 |

The Poly Haven texture sets are the 1k JPG maps (colour, OpenGL normal, and the packed occlusion/roughness/metal map), re-encoded smaller for the web.

## Contact

Mind Curator Studio, Hyderabad. WhatsApp +91 93983 59538 · themindcuratorstudio@gmail.com

## Added after the first push

- `js/landmarks.js`: the Understand shell, the Build container stack with its crane and phone, and the Go-Live tower.
- Poly Haven `white_plaster_02` (CC0, https://polyhaven.com/a/white_plaster_02), 1k normal and ARM maps, re-encoded; used on the Go-Live tower under white paint.
- Derived files made here from Poly Haven CC0 maps: `metal_plate_02_grey_diff.jpg` (desaturated `metal_plate_02`), and `container_side_orange/teal/char/grey_diff.jpg` (recoloured `container_side`).
- The sky HDR's lower half is overwritten in code at load with a paving-coloured bounce so undersides are lit.
- A minimap is always on screen while driving; tap it or press M for the full plan, and tap a place there to make it the next stop.
