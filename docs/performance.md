# Drawing a dense city

[Development guide](development.md) · [Rendering test](../tools/dense-render.mjs)

The same 2,311 developed lots, 22,775 residents, 545 commuter routes and 52 rail segments were used for each view. These are structural counts recorded in Chrome with an emulated stereo headset. The scene has an initial pause to keep traffic and the simulation consistent between runs. Triangle counts are totals for both views on the sampled frame. Draw calls include both eyes.

| View | Triangles before | Triangles after | Calls before | Calls after |
| --- | ---: | ---: | ---: | ---: |
| City model | 358,216 | 267,608 | 60 | 60 |
| City Hall entrance | 149,908 | 92,896 | 38 | 40 |
| Train | 176,244 | 120,552 | 46 | 48 |
| City model, light mode | 290,396 | 205,580 | 52 | 52 |
| City Hall entrance, light mode | 140,528 | 80,544 | 36 | 38 |
| Train, light mode | 154,832 | 97,220 | 44 | 46 |

The geometry and instance transform arrays tracked by the test in the city model view took 65,937,380 bytes before and 39,517,208 bytes after. This excludes textures, driver allocations, CPU scratch space and framebuffers. Some views use two additional calls to draw a simpler fleet at a distance. The close-up vehicle models and the interiors remain intact.

## How it works

- City vertex buffers store colors and material IDs in unsigned bytes, and unit normals in normalized signed bytes. Positions and UV coordinates retain full precision.
- The railway stores near and distant versions of each segment and station. Only the active index ranges are submitted. Construction elsewhere reuses the rail geometry while the track layout stays the same.
- Distant cars and trains share the vehicle atlas with nearby traffic. Their meshes omit small rooftop equipment, mirrors and wheel details.
- The monthly economy and passenger counts use the same inputs at either graphics setting.

## Platform and cabin detail

A second pass added station benches, edge markings, lift doors, railings and canopy lights. The dense fixture originally needed another 2,561,328 bytes to hold those details. One mesh now serves all platforms. Geometry and instance data increased by only 39,504 bytes. Up close, the fittings use one extra draw per eye. They disappear in the overhead model.

The train uses a small shared fabric pattern, a 512 × 512 illustrated decal sheet and one passenger display texture shared by both sides. The same emulated train view with the revised seats, fittings and signs measured 124,000 triangles and 48 calls in standard mode, 100,668 triangles and 46 calls in light mode. The overhead model measured 264,872 triangles and 60 calls, or 202,844 and 52 in light mode.

## Run a comparison

Build with `npm ci` and `npm run build`. Run `node tools/dense-render.mjs sample` on a machine with Chrome. Look at the JSON summary and images under `review/`. Repeat with another label on the build you want to compare. For the original baseline, use commit `004efd8` with the same test harness, dense map fixture and review-only instrumentation.

Counts can shift as the art and traffic evolve. The next hardware check should capture frame times and sustained performance on Quest 3S in the same three places, including a moving train, with both graphics presets. Emulator timing cannot establish device performance.

## City skyline

A later pass varied the silhouettes of office and residential towers. The upper floors now use tiers of shared wall surfaces and lip strips. The tops of balconies and machine rooms stay visible while interior slab faces disappear. On the same map the overhead model dropped to 252,472 triangles, or 196,724 in light mode. The geometry and instance buffers measured 35,005,832 bytes. An extra 1,254 × 1,254 cladding atlas costs about 8 MiB of texture memory with RGBA mipmaps. The geometry savings do not include that texture.

## Pedestrians and vehicles

At the street level, one shared walker mesh uses 196 triangles. A 42-triangle mesh takes over beyond 28 m on mobile or 43 m on desktop. Tiny pedestrians disappear at a distance. The shader moves arms and legs and applies the walker's clothing color without extra passes. Each vehicle instance carries a wheel angle and a brake flag. Signals use the same simulation clock as the cars, with the lights drawn directly on the signal face. A single masked quad draws all 13 bars in each zebra crossing.

In the same dense scene after these changes, the city model used 238,004 triangles and 58 calls or 197,304 triangles and 52 calls in light mode. City Hall used 90,800 triangles and 38 calls. The train used 120,460 triangles and 50 calls. The tracked geometry and instance arrays used 34,971,160 bytes in the city view.

## Route signs and viaducts

The stop signs reuse two cells of the existing city atlas. Signs redraw after a network, frequency, city name or language change. Each bus carries its line ID in the motion buffer and displays it on one extra quad. Girder shadows, formwork ties and the striped pier bases reuse the street shader and an existing texture. For version 0.6 the dense stereo overview measured 238,772 triangles and 58 calls in standard mode and 198,048 and 52 in light mode. The standard train view measured 120,808 triangles across 50 calls. Geometry and instance buffers in the overview measured 35,276,892 bytes.

## The harbor

Distant boats, shared terrain and detailed boats occupy consecutive ranges in a single indexed mesh. Sliding the draw range switches the outer section without rebuilding the coastline. The close passenger deck is created at first boarding, with 3,064 triangles. The water reuses the baked solar depth map for shadows and the existing surface noise for the wake.

The initial version of this harbor pushed the dense stereo overview to 241,034 triangles. With the distance switch, reduced ridge detail and fewer degenerate faces, the same shot measured 227,918 triangles in 58 calls, or 189,394 in 52 calls in light mode. The City Hall view measured 85,990 in 38 calls. The train interior and exterior together took 114,822 in 50 calls. Overview geometry and instance arrays occupied 35,353,344 bytes.

## City Hall and the car

The desk, lobby model and signs are built when someone approaches City Hall at street level. Ten boards share a 2,048 × 1,024 canvas and a single draw per eye. Changes to zoning, building size or active tracks can rebuild the model. An increase in occupancy alone leaves the vertex buffers alone. The touch label redraws its canvas when the label changes.

The 0.8 comparison uses the same developed map and the new driving cabin on both sides of the City Hall changes. Each pair shows the sum for both eyes. The new lobby and desk views include the pointer and its label when aimed at an interactive object.

| Scene | Triangles before | Triangles after | Calls before | Calls after |
| --- | ---: | ---: | ---: | ---: |
| City model | 227,918 | 220,194 | 58 | 44 |
| City model, light mode | 189,394 | 181,670 | 52 | 38 |
| City Hall entrance | 85,990 | 93,294 | 38 | 30 |
| Lobby | 98,350 | 100,406 | 40 | 36 |
| Mayor’s seat | 107,054 | 108,774 | 42 | 36 |
| Driver’s seat | 119,194 | 111,498 | 40 | 40 |
| Train | 114,822 | 107,098 | 50 | 36 |

The overview uses 35,121,484 bytes for geometry and instance data. In particular, the entrance now submits more triangles to show the lobby model and furniture. The overhead view saves work by excluding them. The car interior has a separate wheel and cabin shell, limited to a combined 5,400 triangles. The digital instruments and navigator have independent update checks. A stopped vehicle with no changes to its instruments can skip both canvas uploads.

## South Pier

The terminal allocates its static mesh when the city first opens a port. A single indexed draw uses 3,137 triangles at a distance and 6,581 near the water. The shared sign texture now contains a second local station board. The cargo train uses two instanced levels with 616 and 84 triangles per car, and replaces a visual passenger service on selected round trips. A separate small buffer updates the crane's moving parts without invalidating the shadow map. The practice display refreshes when an instruction changes.

The 0.9 run compares the same central view with all 2,311 sites occupied. The center view includes the railway. It does not keep the entire port in the camera frustum. The last two rows move to the quay and the operator's cab.

| IWER stereo view | Triangles, both eyes | Draw calls, both eyes |
| --- | ---: | ---: |
| Center before opening | 220,194 | 44 |
| Center after opening | 221,966 | 46 |
| Center before opening, light | 181,670 | 38 |
| Center after opening, light | 182,662 | 40 |
| On foot at the terminal | 64,870 | 26 |
| Operating the crane | 77,812 | 30 |

During this sequence, tracked geometry and instance buffers rose from 36,816,516 to 37,389,622 bytes between the last pre-port view and the training session. This excludes textures, render targets and driver allocations. The final camera sets the milestone directly to keep the dense benchmark map fixed. The separate gameplay tests reach it by advancing the starting city for 13 months.

## Front gardens, parks and both eyes

A residential lot describes four front doors with their own paths and collision shapes. Two shared porch meshes add lamps, mail slots, heat pumps, planted hedges and rails within 23 m on desktop, 16 m on mobile or 11 m in light mode. The solar bake and overhead view skip these instances. The four house finishes also supply side windows. The park reuses one fountain and flower bed mesh for nearby sites. Two bird meshes follow only the family in the park the player has entered. The save includes a three-bit field per visited park with a rescue.

The [visibility pass](../src/visibility.js) builds each eye's frustum in city coordinates using the latest pose. It preserves a district or rail section seen by either eye, with margins on both levels of detail. The shadow pass remains independent of the viewer. The [comparison test](../tools/visibility.mjs) freezes the clock and compares two browser captures for each view. The first run matched every pixel across 3 desktop and 12 emulated headset views, including a turn, the train and light mode.

| Dense map, 0.11 | Stereo triangles before filtering | Stereo triangles after filtering | Draw calls after filtering |
| --- | ---: | ---: | ---: |
| Overview | 221,442 | 194,846 | 44 |
| Car | 111,994 | 81,314 | 40 |
| Train | 107,482 | 85,154 | 36 |
| Front gardens | 96,738 | 77,786 | 32 |
| Park | 111,338 | 94,190 | 38 |
| Park in light mode | 72,894 | 64,190 | 32 |
| Overview in light mode | 182,534 | 155,938 | 38 |

Both columns use the updated houses, flowers, jets and birds. Counts can vary with a moving object or the sample time. The overview vertex, index and instance arrays reached 35,773,280 bytes, up from 35,121,484 bytes in 0.10. The filter changes draw ranges, so it reduces geometry submitted per frame without shrinking those arrays. A physical headset is still needed to measure GPU time, thermals and sustained frame rate.

## Fireworks from the pier

The first viewing creates an instanced ribbon mesh, one additive pass for the bridge and halos, and a batch of lanterns. The ribbons are hidden outside playback. The bridge and lanterns are also available for night walks. A shared uniform colors the water and the night sky. There is no new reflection camera, shadow pass or full-screen bloom. The same star buffers are reused until the page is closed. The GPU evaluates drag, wind and gravity from the show clock. The CPU only changes the instance attributes when a shell enters or leaves the active set or the player changes quality.

On the initial city, frame 41.1 seconds into the local show, [the stereo controller test](../tools/xrfestival.mjs) measured 69,606 triangles in 16 draws at standard quality, and 59,622 in 16 at light quality. Repeated player launches share the cap of 1,190 instances at standard quality and 714 at light quality. The ribbons still incur transparent overdraw. Check the GPU frame time on hardware during the finale.

## Schools, clinics and vertex storage

[Campus detail](../src/campus.js) shares the building batch. Furniture and entrance details sit at the end of the index buffer so a distant district can omit them with a shorter draw range. The near district batches store texture coordinates as two 16-bit values. Coordinates that need more than eight repeats can use a coarser scale, marked in the high bit of the tint attribute. Large coordinates trigger a full precision fallback. Positions retain their precision.

With all 2,311 lots developed, the same emulated stereo overview used 33,047,952 bytes of vertex, index and instance arrays, down from 37,033,280 before packing and detail culling. The standard overview fell from 198,974 to 197,306 triangles in 44 draws. Light mode fell from 157,670 to 156,966 in 38 draws. These are submitted geometry and array sizes, not measurements of headset performance or total GPU memory.

Run `node tools/materials.mjs` to compare nine frozen views against full precision. Across the sampled school, hospital, houses, City Hall and other views, the largest observed channel change was 3 out of 255. Run `node tools/stress.mjs` separately for the economy. A Mac Node.js run measured a 14.24 ms median monthly update for 22,775 initial residents, with the same population and cash after twelve months as the forecast.

## Power stations and photography

A wind plant shares its district's material. The blade vertices carry a dedicated tag and rotate with the existing time uniform. The cached ground shadow uses a fixed blade angle. There is no per-turbine animation loop. The 12-month forecast starts only when the power panel requests it. The forecast advances by one simulated month per frame and stops once the results are ready.

The desktop shutter reads the game canvas on the frame the player requests. A headset shot renders one additional 1,026 × 540 view centered between the eyes, hides controller overlays, restores the XR target, waits for asynchronous pixel readback and disposes of the target. This can still cost time on the shutter frame. JPEG encoding uses the browser's asynchronous canvas API. The office print allocates one 768 × 512 texture when first hung, reuses it when replaced and submits one plane only in the office. Unused cameras, thumbnails and albums have no per-frame geometry.

## A night drive

Road materials encode the orientation of each lamp. The [lighting shader](../src/after-dark.js) adds a pool under it, plus a pair of beams that follow the player’s car. They approximate light on nearby surfaces and do not cast individual shadows. The display uses the existing vehicle atlas for window and lamp masks. The bridge batch includes the rotating lighthouse beam. Nine pairs of lanterns share a single instanced shape. Beyond 128 m only the glow remains.

The same dense city and pose gave the following results with IWER. Each entry counts both eyes. A frame in the cabin can also involve an intermittent mirror refresh.

| View | Day draws | Night draws | Day triangles | Night triangles |
| --- | ---: | ---: | ---: | ---: |
| Standard overview | 44 | 46 | 197,810 | 198,434 |
| Light overview | 38 | 40 | 157,218 | 157,842 |
| Driver | 40 | 42 | 83,466 | 84,090 |
| Train | 36 | 38 | 86,794 | 87,418 |

The overview used 33,109,104 bytes of geometry arrays by day and 33,222,944 at night. Instancing and the distance cutoff reduced a night driving sample from 91,074 to 84,090 triangles. The revised fireworks finale at 41.1 seconds took 16 draws and 69,614 triangles, or 59,630 in light mode. These counters omit fragment shader time, transparent overdraw and thermal effects.

## Comfort, pedestrians and the observation wheel in 0.17

The two-eye measurements below use the same dense fixture. They count geometry submitted on one frame. They do not measure Quest frame time, thermals or the cost of the extra texture samples.

| View | Standard triangles | Standard draws | Light triangles | Light draws |
| --- | ---: | ---: | ---: | ---: |
| City model | 202,826 | 44 | 162,238 | 40 |
| City Hall entrance | 78,330 | 32 | 71,834 | 32 |
| Park | 96,478 | 38 | 65,830 | 32 |
| Train | 86,798 | 38 | 72,558 | 36 |
| Port | 204,438 | 46 | 163,066 | 40 |

The standard city model was 197,810 triangles in 0.16. The 0.17 sample adds about 2.5% with no change in draw count. Cars, stations and pedestrians depend on the camera and traffic phase.

- Walkers share a 1,536 × 1,536 wardrobe atlas. Each character uses one set of animated vertices, with index buffers capped at 3,420, 576 and 88 triangles. Proximity determines which walkers get detailed geometry. XR budgets are four inside 11 m, or two inside 7 m in light mode. Recent near walkers retain a 1.65 m margin. Vertex colors take over as the clothing texture fades out. A separate instanced pass supplies contact shadows.
- The 36 cabins share a draw and switch between 104 and 536 triangles each. The occupied cabin hides its exterior and draws its own interior. The indicator texture updates on a change in rounded elevation, city, language or cabin number. The pier details share the existing nearby waterfront batch.
- The peripheral shade and blink share one full-screen triangle pair per eye. The pass is skipped when both are inactive. Test transitions in both directions, temporarily leave and re-enter VR, and check settings with more than one eye height.

In 0.17.1 the main camera and the mirror refresh share the same device check. The [visibility test](../tools/visibility.mjs) compares the frozen framebuffer with city culling off and on at 16 viewpoints. It covers the desktop windshield separately because the XR path skips the mobile device check. All 16 comparisons matched pixel for pixel in Chrome with IWER enabled for the stereo views.
