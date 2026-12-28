# Light, touch and return visits

The child should see where a hand can go, see the result of their action and be able to do it again. A prop can suggest a destination. Only the child changes rooms. An early reader, a child playing on mute and two children sharing a screen should all get the joke.

## Light the stage

- **Sunbeams.** A small mask painted with angular and radial gradients is baked into the sky at resize. The bedroom window has its own shafts and dust that fade with the lamp. Show uses soft stage lights. No ray marching or extra full-screen pass.
- **Surfaces.** In `world/craft.ts`, the seeded grain on plush supplies colour, roughness and a tileable tangent-space normal map. A stretched roughness texture breaks up the sharp highlight on brass. The jewels, enamel and painted cheeks stay clean. Shared casts carry UVs for the finishes that sample these maps.
- **Water.** The fragment shader in `play/water-play.ts` intersects the reflected viewing direction with simple silhouettes at Bear’s and Duck’s positions. A ripple bends them. This is a deliberate approximation. It does not redraw the whole set or make a second camera texture.
- **Distance.** Look through the train window. Cooler, softer hills sit behind green fields, carved trees and the child’s village. If the child supplied a painting, preserve its colours.
- **Focus.** Only the two small distant clouds and the far hills on the printed scenery get lens softness. A browser without canvas filters still gets the colour separation. Eyes, grab handles, thumbnail pictures and the sheet a child draws on stay sharp.

## How the design review translated into play

The [Game Dev Cheat Sheet](https://gamedev-cheatsheet.com/) supplied the review topics. These are the decisions for this toy box, including where to leave a technique out.

| Review area | What to try and what to protect |
| --- | --- |
| Contact and timing | Release a dragged toy just beyond the lit seam. The same finger has 115 ms of grace within 14 extra CSS pixels. Clear it on cancellation or a second hand. Never buffer a tap across a room transition. Use a local recoil, squash and stretch, or a short reaction in place of freezing the scene, shaking the camera or blocking unrelated fingers. |
| Moving targets | A scoop follows the finger. Bear eases his gaze toward it. Duck thanks the child for every flavour. The camera stays fixed so no tracking dead zone is needed. Check the actual hit volumes by raycasting through the projected pictures, especially after rotation. Test fast sweeps across a narrow target for tunnelling and both lift orders for shared props. |
| Simulation | Let elapsed time drive easing, steering, damping and friction. Bound physics steps on the jelly. Give the pocket explicit storage, flight and landing phases. A marble uses the moving arch’s local position. A train uses its rails. Path search and a general spatial index would add work for these small, constrained sets. |
| Drawing | Check normals and depth separation at the crown, bed, waterline and print. Keep large flat elements clear of coplanar geometry. Screen-facing sparkles use points. Printed clouds, the train landscape and the damp reflection each have a specific depth in the composition. |
| Textures | Inspect UV seams and mip filtering on fur and metal in close-up and at drawer size. Keep the existing shared strip for the three drawer faces. Independent toy photos stay lazy. A sprite sheet would lose the poses of the moving hands and heads. |
| Cost | Load the room on demand. A return photo can request its toy on press or focus. Keep optional actors off the critical path. Reuse scoop meshes and particle slots. Watch draw calls, alpha overdraw and triangle counts. Use compact geometry for small actors and keep culling bounds valid for moving batches. |
| Recovery | Try a missing image, blocked storage, a lost graphics context and a cancelled gesture. A missed save leaves the full drawing playable. With unavailable storage a pinned copy lasts in the current tab. No network request carries the artwork. |

## Repeat the checks

1. Run `npm run build`. Use `npm run smoke:homecoming`, `smoke:bedroom`, `smoke:kept-art` and `smoke:drain` for the connected paths. The test pages start with a fresh local profile.
2. Run `npm run smoke:play` for a complete circuit. Inspect the smallest landscape and portrait views with the drawer open. Use `node scripts/play-icons.mjs 55 --proof` to check the bedroom portrait without overwriting it.
3. Run `npm run smoke:startup` with `STARTUP_CPU=1,4`. Separate first paint, first visible room, the Play transition and first touch response. The browser throttle changes CPU time. It cannot reproduce mobile GPU throughput, battery limits or real download latency.
4. Use `node scripts/play-soak.mjs` to revisit the same rooms with several fingers, rotate the viewport and exercise reduced motion. Check resource counts over repeated circuits. Capture at a steady frame rate without competing renders before quoting frame timings.
