# Mind Curator World

A drivable city for Mind Curator Studio (Hyderabad). Every landmark is one step of how a website gets made. You drive to a landmark, park in its bay, and the step opens.

Live: https://m-arjun-same.github.io/mindcurator-world/

This is a work in progress, built in the open. Each place is built to its approved concept image and opens on the streets as it is finished.

## How it is made

Own code, no build step, plain ES modules served as static files (GitHub Pages).

| File | What it does |
| --- | --- |
| `index.html`, `css/world.css` | The page: loader, start screen, HUD, panel, plan, plain page |
| `js/main.js` | Boot, loading progress, the one frame loop |
| `js/env.js` | Renderer, quality tiers, HDRI sky and lighting, sun and shadows, post-processing |
| `js/city.js`, `js/plan-a-logic.js` | Plan A waterfront boulevard: two N-S boulevards + E-W streets (no roundabout), kerbs, paving, white road paint, bays, street lighting |
| `js/blocks.js` | The surrounding city blocks and skyline |
| `js/studio.js` | The Studio landmark |
| `js/kit.js` | The shared building kit: metre-true geometry, the material library, signs, screens of the studio's real work, planting and street furniture |
| `js/landmarks.js`, `js/lm/<place>.js` | The landmarks, one file per place |
| `js/street.js` | The forecourt, trees, benches and bollards in front of every landmark, and the street trees |
| `js/car.js` | The car, built in code |
| `js/drive.js` | Driving, cameras, route line, docking |
| `js/ui.js` | Blueprint loader, start screen, HUD, panel, plan, plain page, input |
| `js/data.js`, `js/work.js`, `img/w/` | The studio's own content: facts, steps, packages, live work and its screenshots |

Quality adapts to the device: `low`, `mid` and `high` tiers, and it steps down by itself if the frame rate drops. Add `?q=low`, `?q=mid` or `?q=high` to the address to force one. `?solo=<place>` shows one landmark alone, for checking it against its concept.

Controls: W A S D or arrow keys, space to brake, M for the plan, Esc to leave a stop. On a phone: a steering line and two keys.

## Third-party files

Everything else in this repository is written for this project.

| What | Files | Source | Licence |
| --- | --- | --- | --- |
| three.js 0.182.0 (module build) | `vendor/three/build/three.module.min.js`, `three.core.min.js` | https://github.com/mrdoob/three.js, npm package `three@0.182.0` (also served by jsDelivr) | MIT, see `vendor/three/LICENSE` |
| three.js 0.182.0 add-ons | `vendor/three/examples/jsm/`: `loaders/HDRLoader.js`, `loaders/GLTFLoader.js`, `math/SimplexNoise.js`, `math/ConvexHull.js`, `geometries/RoundedBoxGeometry.js`, `geometries/ConvexGeometry.js`, `utils/BufferGeometryUtils.js`, `postprocessing/` (`EffectComposer`, `RenderPass`, `ShaderPass`, `MaskPass`, `Pass`, `GTAOPass`, `UnrealBloomPass`, `OutputPass`), `shaders/` (`CopyShader`, `GTAOShader`, `PoissonDenoiseShader`, `OutputShader`, `LuminosityHighPassShader`) | same package | MIT |
| Sky: Kloofendal 48d Partly Cloudy (Pure Sky) | `assets/sky_env.hdr` (lighting, the 1k HDR halved to 512 px), `assets/sky_4k.jpg` and `assets/sky_2k.jpg` (the visible sky, resized from the tonemapped JPG) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 |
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
| White Plaster 02 | `assets/white_plaster_02_*.jpg` | https://polyhaven.com/a/white_plaster_02 | CC0 |
| Japanese Cedar Planks | `assets/japanese_cedar_planks_*.jpg` | https://polyhaven.com/a/japanese_cedar_planks | CC0 |
| Wood Floor Deck | `assets/wood_floor_deck_*.jpg` | https://polyhaven.com/a/wood_floor_deck | CC0 |
| Oak Wood Planks | `assets/oak_wood_planks_*.jpg` | https://polyhaven.com/a/oak_wood_planks | CC0 |
| Cobblestone 05 | `assets/cobblestone_05_*.jpg` | https://polyhaven.com/a/cobblestone_05 | CC0 |
| White Sandstone Bricks 03 | `assets/white_sandstone_bricks_03_*.jpg` | https://polyhaven.com/a/white_sandstone_bricks_03 | CC0 |
| Rusty Metal 04 | `assets/rusty_metal_04_*.jpg` | https://polyhaven.com/a/rusty_metal_04 | CC0 |
| Rock Wall 08 | `assets/rock_wall_08_*.jpg` | https://polyhaven.com/a/rock_wall_08 | CC0 |
| Stone Tile Wall | `assets/stone_tile_wall_*.jpg` | https://polyhaven.com/a/stone_tile_wall | CC0 |
| Rectangular Paving | `assets/rectangular_paving_*.jpg` | https://polyhaven.com/a/rectangular_paving | CC0 |
| Leafy Grass | `assets/leafy_grass_diff.jpg`, `assets/leafy_grass_nor.jpg` (the lawns; colour map recoloured: the fallen leaves in the scan turned to green thatch) | https://polyhaven.com/a/leafy_grass | CC0 |
| The driver (rigged human with idle, walk, run, door and car clips) | `assets/char/driver.glb` | Ara 3D Gen character generator, https://ara3dgen.com (built on MakeHuman assets) | CC0 |
| The people in the buildings and on the street (managers, office staff, cafe worker, street walkers; rigged humans, textures reduced to 1024 px WebP and meshes quantised for this project) | `assets/npc/*.glb` (except `motions.glb` and `motions-street.glb`) | Ara 3D Gen character generator, https://ara3dgen.com (built on MakeHuman assets) | CC0 |
| Their shared motions (idle, walk, talk, wave, point, sit, carry, phone call) | `assets/npc/motions.glb`, `assets/npc/motions-street.glb` | Ara 3D Gen, retargeted from the CMU Graphics Lab Motion Capture Database | CC0 / CMU (see below) |

The Poly Haven texture sets are the 1k JPG maps (colour, OpenGL normal, and the packed occlusion/roughness/metal map), re-encoded smaller for the web.

The driver's walk and run, and the motions of the people in the buildings and on the street, are retargeted from the CMU Graphics Lab Motion Capture Database: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

To swap the character, replace `assets/char/driver.glb` (or edit the file name and clip names at the top of `js/character.js`); nothing else changes. If the file is missing, a plain figure made in code is used.

## Contact

Mind Curator Studio, Hyderabad. WhatsApp +91 93983 59538 · themindcuratorstudio@gmail.com

The managers' spoken lines in `assets/voice/` are synthesised speech generated for this project; the words are the studio's own.

The cafe's machines, crockery and food (`js/food/props.js`) are made in code for this project; nothing was downloaded for them.

## The client character

The start screen offers CEO or Client (the choice is kept in the browser; `?client` and `?ceo` force one, `?choose` shows the choice).
Chosen as the client, the visitor comes in as a skater instead of the CEO.
The skater's models and animations — the rider's skeleton, the board, the helmet, shirt, trousers and shoes, the eight clips
and the two textures in `assets/client/` — come from Shopify's BFCM skate page (https://bfcm.shopify.com/skate) and are
used here for study. They are Shopify's work, not ours, and are not offered under this repository's terms. The code that
assembles and draws them (`js/client/`) is our own. `vendor/meshopt/` is the meshoptimizer decoder (MIT, licence beside it).
None of these files is fetched unless the client is chosen.

He walks by default (W A S D, Shift runs) carrying his board. **B** or the Skateboard button puts him on it and takes him
off; **Space** jumps (an ollie on the board); on the board **K** kickflip, **L** shove-it, hold **J** manual; **G** wave,
**H** handshake; **F** as for the CEO (car, seats, lifts). Riding and tricks are 13 of Shopify's clips
(`assets/client/clips.glb`); standing, walking, running, turning, jumping, sitting and driving are made in our own code
on the same skeleton (`js/client/actions.js`).

## Slop New York techniques

The road surface and paint values, traffic signals, switchable cars, bicycle, motorcycle,
helicopter, and the HUD shell (Walk/Drive/Cycle/Fly mode bar, time-of-day toolbar with teleport,
map, sound and clean view, and the street-sign radar minimap/full map) were adapted from studying
Slop New York by mrdoob (https://github.com/mrdoob/slop-newyork, MIT licence), rebuilt in our own
WebGL/DOM code for this world. No Slop New York assets are shipped.

## GLSL Studies techniques

Procedural shader functions adapted from GLSL Studies by Gökay Aydoğan
(https://github.com/gokayfem/glsl-studies, MIT licence), ported into three.js
materials in our own code (`js/nature.js`, `js/animals.js`, `js/city.js`),
HD detail tier-gated. v224: `urban/lib/01_asphalt_aggregate_and_tar_crack`.
v225 Plan A nature/beach/animals studies adapted: terrain
`05_basalt_headland`, `01_glacial_trough`, `09_granite_tarn`,
`28_corniced_ridge`, `23_redwood_ravine` (erosion gullies, strata, snow);
liquids `12_deep_water_swell`, `08_shoreline_swash_and_retreat`,
`13_shore_break`, `15_river_riffle_over_cobbles`,
`14_rain_rings_on_a_pond`; foam `02_breaking_sea_foam_lace_web`; fur
`fur/04_red_fox_brush` + `fur/lib` strand sheen (fox/dogs/squirrel/rabbit);
animal `01_feather`, `15_feather_barbule_hooklets`, `13_fish_scales`;
leaves/plants vein detail; construction `08_flemish_brick_bond`,
`12_dry_stone_wall`, `14_cobblestones`, `15_glass_curtain_wall`; urban
`06_exposed_aggregate_sidewalk_slab`, `07_tactile_paving_truncated_domes`,
`08_cast_iron_manhole_tread_pattern`, `04_wet_asphalt_puddle_and_oil_slick`.

MIT License — Copyright (c) 2026 Gökay Aydoğan. Permission is hereby granted,
free of charge, to any person obtaining a copy of this software and associated
documentation files, to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish, distribute,
sublicense, and/or sell copies of the Software, subject to including the above
copyright notice and this permission notice in all copies or substantial
portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND.
