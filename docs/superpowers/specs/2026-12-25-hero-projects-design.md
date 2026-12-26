# Hero projects (v2) — design

Approved 2026-12-25. Adds four CS180 projects to /v2/ with live wireframe icons.

## Projects
| id | Title (list, page) | Hero label | Subtitle | Tag |
| --- | --- | --- | --- | --- |
| diffusion | Fun With Diffusion Models | Diffusion Models | Generative models · PyTorch | Deep learning |
| nerf | Neural Radiance Fields | Neural Radiance Fields | 3D reconstruction · PyTorch | Computer vision |
| stitching | (Auto)Stitching Photo Mosaics | Photo Mosaics | Image stitching · Python | Computational photography |
| rgb | Images of the Russian Empire | Russian Empire | Image alignment · Python | Computational photography |

## Icons (approved sketches, revision 5)
- Diffusion: particles drift as noise at rest; hover denoises them (~0.65 s) into an image. Each new hover shows the next of three: the Campanile, a rocket ship, a man wearing a hat.
- NeRF: cameras around an empty cube at rest. Hover: each camera shoots a solid ray (staggered) that pulses; every pulse adds one piece of a Utah teapot inside the cube (base, four body rings, ribs, lid, knob, spout, handle); the scene spins slowly, a little faster the longer the pointer stays. Leaving clears the teapot.
- Mosaics: two photos apart, left tilted left and right tilted right, matching features joined by blue lines. Hover reels the right photo in and squares both until the features meet.
- Russian Empire: red plate on top, blue bottom-left, green bottom-right, each tilted and slightly overlapping. Hover straightens and merges them into one white image.
- Keyboard focus (focus-visible) counts as hover; on touch, holding a finger on the icon does. Reduced motion: still frames; hover switches straight to the end state; no spin.

## Placement
- Hero row: Ray Tracer, Cloth Simulator, Diffusion Models, Neural Radiance Fields, Photo Mosaics, Russian Empire, all the size of the existing icons. The row scrolls sideways when it overflows, with a fade on each edge that has more and a thin scrollbar; a focused icon is scrolled clear of the fade. "Scroll to explore" is removed.
- Selected work, Projects: Ray Tracer, Cloth Simulator, Diffusion, NeRF, Mosaics, Russian Empire, Filters & Frequencies, PhotoGENic. The preview panel shows the project's icon, live; hovering the panel plays it. "Next" follows this order.
- Project pages: title, tag, three paragraphs and the large icon, with a toggle button (Denoise / Cast rays / Stitch / Align) for touch and keyboard.

## Copy (draft — Christopher to review before anything goes public)
Diffusion:
1. How does a model turn pure noise into a picture? I worked through the sampling loop of a pretrained diffusion model one step at a time, from adding noise in the forward process to removing it again with iterative denoising.
2. With that loop in place, I used classifier-free guidance, image-to-image translation and inpainting to edit the Campanile and my own drawings. I then trained denoising and flow matching UNets from scratch in PyTorch.
3. Hover over the particles, or press Denoise, to watch them settle into an image. Each time you come back, they form a different one.

NeRF:
1. A neural radiance field learns a whole 3D scene from ordinary photographs. Given a position and a viewing direction, the network returns a color and a density, and volume rendering turns those values into new views.
2. I calibrated my camera with ArUco tags and photographed a dome of views around my computer mouse. I then built the ray generation, point sampling and volume rendering in PyTorch and trained a NeRF on those photos.
3. Hover over the scene, or press Cast rays, to send rays from each camera. Every pulse adds another piece of the teapot.

Mosaics:
1. Two photos taken from the same spot can be combined into one wider view, as long as you know how one image maps onto the other. That mapping is a homography.
2. I recovered homographies from point correspondences, then warped and blended photos of a plaza and a creek into mosaics. Later I automated the matching with Harris corners, feature descriptors and RANSAC.
3. Hover over the photos, or press Stitch, to reel them together until their matching features meet.

Russian Empire:
1. Sergei Prokudin-Gorskii photographed the Russian Empire on glass plates, exposing each scene three times through blue, green and red filters. Stacking the three plates gives a color photograph, but only if they line up.
2. I aligned the channels by searching for the shift with the highest normalized cross-correlation, then used an image pyramid to align the large scans from coarse to fine. A few images, such as the Emir and the Cathedral, needed extra care before they lined up.
3. Hover over the plates, or press Align, to slide the three channels into one image.

## Autoscroll (added 2026-12-25)
- The hero row glides left at about 28 px/s in an endless loop: a live copy of the six icons follows the originals and the position wraps by one set's width. Copies open their project but are hidden from screen readers and Tab.
- It pauses while the row is hovered, while an icon has focus, while a finger is on it, and for 4 s after any scroll it did not make itself (wheel, swipe, scrollbar, keys); it stops off screen, in a hidden tab and behind a project page. A pause/play button sits at the end of the row.
- Idle breathing (replaces an earlier 2-second one-cycle play): every hero icon runs a slow loop of its own effect, 5.5–6 s, offset per icon. Ray: the view sways so highlights slide. Cloth: the middle rises and falls. Diffusion: about 40% of the particles drift into a faint outline of the image the next hover will form, then dissolve. NeRF: the scene turns slowly and one faint ray at a time pulses into the empty cube. Mosaics: the right photo drifts toward the left and back. Russian Empire: the plates drift closer and apart, easing their tilt. Hover still plays the full effect and eases back into breathing on leave.
- Reduced motion: no autoscroll, no copies, no pause button, no breathing.
