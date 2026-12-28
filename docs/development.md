# Working on Cityscale VR

[English](../README.md) · [日本語](../README.ja.md) · [遊び方](guide.md)

## Build from source

Use Node.js 22.12 or newer and npm. Run the commands below from the root of the checkout. The font, textures and audio are included.

```sh
npm ci
npm test
npm run quest
```

[The game packer](../tools/build.mjs) bundles the application, assets and notices into `dist/Cityscale-VR.html`. Open it directly in a desktop browser. For a faster edit loop, `npm run build` repeats just this step.

[The transfer packer](../tools/quest/build.mjs) compresses that file and produces two more files.

| File | Contents | Where to use it |
| --- | --- | --- |
| `dist/Cityscale-VR-Quest-Send.html` | Sender and compressed game | Local file on the sending computer |
| `receiver/index.html` | Receiver, expected length and SHA-256 digest | HTTPS origin on the headset |

For the optional bilingual launcher, run `node tools/start.mjs` after `npm run quest`. This embeds seven gallery images and generates a sample city from the funded campaign. `node tools/check-start.mjs` verifies local links, seven viewport widths and both languages. The launcher is a local file. Only the receiver belongs on an HTTPS host.

Keep the pair together. Changes to the source, dependencies or compression implementation can change the digest. If you host a separate build, set the receiver hostname in the transfer packer before building. An existing city is stored under the browser origin where you play. Changing origins creates a separate set of saves.

## Check a change

The unit suite exercises the city economy, movement and translation catalogs. Use the dense map test to compare an ordinary month and a 12-month policy forecast at full occupancy.

```sh
node tools/stress.mjs
node tools/campaign.mjs
```

[The campaign](../tools/campaign.mjs) buys each upgrade and street layout with the regular starting treasury. It checks that none of the projects pushes the city into debt, validates each goal and exports a playable example to `review/Cityscale-Grown-City.json`. The test suite also runs this playthrough.

The browser tests require Google Chrome on the development machine. They open fresh Playwright contexts and use software WebGL when needed. Run them individually after rebuilding.

```sh
mkdir -p review
node tools/desktop.mjs
node tools/power.mjs
TEST_LOCALE=en-US node tools/xrpower.mjs
node tools/cards.mjs
TEST_LOCALE=en-US node tools/xrcards.mjs
node tools/courses.mjs
TEST_LOCALE=en-US node tools/xrcourses.mjs
node tools/visibility.mjs
node tools/festival.mjs
TEST_LOCALE=en-US node tools/festival.mjs --regional
TEST_LOCALE=en-US node tools/xrfestival.mjs
node tools/ducklings.mjs
TEST_LOCALE=en-US node tools/xrducklings.mjs
node tools/diorama.mjs
TEST_LOCALE=en-US node tools/xrdiorama.mjs
node tools/plan.mjs
TEST_LOCALE=en-US node tools/xrplan.mjs
node tools/language.mjs
TEST_LOCALE=en-US node tools/xrbuild.mjs
node tools/transport.mjs
node tools/guidance.mjs
TEST_LOCALE=en-US node tools/xrguidance.mjs
node tools/traffic.mjs
node tools/roads.mjs
TEST_LOCALE=en-US node tools/xrroads.mjs
node tools/buses.mjs
TEST_LOCALE=en-US node tools/xrbus.mjs
node tools/freight.mjs
TEST_LOCALE=en-US node tools/xrfreight.mjs
node tools/crane.mjs
TEST_LOCALE=en-US node tools/xrcrane.mjs
node tools/journey.mjs
TEST_LOCALE=en-US node tools/xrjourney.mjs
node tools/save.mjs
TEST_LOCALE=en-US node tools/xrsave.mjs
node tools/mail.mjs
TEST_LOCALE=en-US node tools/xrmail.mjs
node tools/tour.mjs
TEST_LOCALE=en-US node tools/xrtour.mjs
```

[Dense-city rendering](performance.md) records stereo geometry costs, draw calls and memory measurements for the same map before and after the detail changes.

The IWER tests simulate a headset and controllers. They check input paths and state changes. To evaluate frame pacing and comfort, repeat on a physical headset in both graphics modes. Include a dense downtown, a train arriving at a station and a walk through City Hall.

To exercise the transfer, start `python3 -m http.server 5241 --bind 127.0.0.1 --directory receiver` in a separate terminal. Then run `node tools/transfertest.mjs` and `TEST_LOCALE=en-US node tools/transfertest.mjs`. These checks require an internet connection for signaling. They verify reception, storage and reopening in isolated browser contexts. Keep the test server limited to the receiver directory.

## Follow one decision through the game

![Comparing policy outcomes at the mayor’s desk](images/en-policy-ui.jpg)

- [District planning](../src/planning.js) tests street alignments on a temporary road network. Approval checks the quote again and uses a single undo record.
- [Road assignment](../src/commute.js) makes one deterministic pass over the initial paths. Once employment and transport mode are known, A* searches for a quicker route between the same two curb blocks. A binary search splits a group if only some drivers could save more than a second. The monthly calculation is an approximation and makes no assumption that the network has reached equilibrium.
- [A road project](../src/roadworks.js) reassesses the city with one altered road. It identifies the largest increase in congestion on any other street. Normal streets can carry 45 commuters before queuing starts. An improved block carries 81, takes three seconds under free flow and costs six budget units per month on top of ordinary maintenance. Traffic reports measure lost time across all drivers in a representative morning. One busy road and the network as a whole can change in opposite directions.
- [Rail networks](../src/transit.js) find a path that accounts for platform changes. Each commuter group needs space on every segment of its journey. The same station graph powers the in-game journey planner. The moving two-car trains show a representative service, with one train on each of up to 60 straight lines.
- [Bus services](../src/bus.js) join adjacent stops over the road graph using a multi-source breadth-first search followed by a minimum spanning tree. Each line has its own capacity. A transfer uses a seat on every line but generates one fare. The budget includes stop upkeep and distance-dependent running expenses. [Bus tests](../tests/bus.test.js) cover the empty, disconnected and shared-curb cases, rerouting, transfers, costs, policy changes, save compatibility and signs.
- [Street traffic](../src/traffic.js) samples up to 56 cars and six buses. The busiest bus routes appear first. Each vehicle turns along an arc, brakes behind traffic, and checks the same intersection clock used for the visible signals. [Walkers](../src/sidewalk.js) wait for a crossing interval long enough to clear the road. This is a visual simulation and does not enforce collisions or driving rules on the player. [Chrome traffic test](../tools/traffic.mjs) follows a real stop, pause and restart and verifies a bus arrival. [Desktop](../tools/buses.mjs) and [emulated WebXR](../tools/xrbus.mjs) cover the dispatch desk in both languages.
- [City simulation](../src/sim.js) computes service areas, commuting, demand, jobs, population and the monthly budget. Compare a forecast with advancing a copy of the same city for 12 months.
- [Desktop controls](../src/main.js) and [WebXR](../src/xr.js) offer the same city to the player. Check both paths when adding a new action.
- [Graphics](../src/graphics.js) sets up the camera, lighting and materials. [Models](../src/models.js) builds the city in chunks. [Vehicles](../src/vehicles.js) handles driving, the rail network and interiors.
- [Screenshots](../tools/screenshots.mjs) captures the built game in Chrome at matching camera positions for both languages. Run `node tools/screenshots.mjs` for the city views. For the walking sequence, daytime wheel and VR settings, run [the street gallery](../tools/street-gallery.mjs) once with `TEST_LOCALE=en-US node tools/street-gallery.mjs` and once with `TEST_LOCALE=ja-JP node tools/street-gallery.mjs`. The script advances the game at 24 steps per second so the same two pedestrians are mid-stride in both languages. It saves the VR panel directly from its texture in emulated WebXR. Check the images before committing.

## Portable saves

[The file codec](../src/save.js) writes a versioned JSON envelope with a city and its local history. Imported files are limited to 2 MiB. The reader copies the supported fields into fresh data objects, checks map coordinates, validates population limits and requires the gateway and one City Hall. Add new persistent state to this codec and [its round-trip tests](../tests/save.test.js) alongside changes to the model. The stress test exports and reopens a full map. A file import requires a preview and confirmation before a backup and an autosave are written.

### Send a city with the game

The [local sender](../tools/quest/send.js) validates a selected JSON file with the game codec and encodes a new copy using only known fields. The [receiver](../tools/quest/receive.js) accepts one optional save on the same channel as the game. The [frame reader](../tools/quest/parcel.js) requires a declared length and checksum for the save. It limits individual frames to 16 KiB and separates the two byte streams. Only a game matching the independently embedded release digest can start. A save is untrusted data, including when its transport checksum matches.

If the current game is already in IndexedDB, **Receive a city only** uses that verified copy and skips the game transfer. The receiver hands the save to the game as a single in-memory string. The game deletes that property, validates the save, pauses time and presents the usual confirmation dialog. The receiver never writes a city directly into a save slot.

Serve `receiver/` on loopback port 5241 after `npm run quest`. Run `node tools/transfertest.mjs` for a game-only transfer and `node tools/citytransfer.mjs` for combined delivery, a second city, cancellation and backup restoration. Both tests use isolated browser profiles. Use `TEST_LOCALE=en-US` to repeat in English. The city test writes preview screenshots without transfer codes. Run `node tools/linkshots.mjs` after both locales to update the two READMEs.

## Scenarios

[Scenario setup](../src/courses.js) creates ordinary cities. The harbor start funds the project and runs the same monthly simulation that a player would until the crane unlocks. The transit start removes Central Station and cuts the passenger service. [Award rules](../src/assignments.js) have no dependency on rendering. The commuter streak uses the closed month's ridership, traffic and operating result plus the actual closing balance. A forecast only settles its own copy. Stamp, crane and mail milestones can settle even while paused. Awards stay on the desk in that city after subsequent edits. The [browser](../tools/courses.mjs) and [headset](../tools/xrcourses.mjs) scripts follow the highlighted lots through to the desk.

## City mail

[Resident requests](../src/letters.js) use the simulation’s service radii and reach function. The short list contains homes below 43% access with at least one connected, unoccupied site that could reach 55%. Sites are ranked by the sum of improvements across residents. The population figure counts all residents whose access improves. The second bus stop can activate service near both stops. [Tests](../tests/letters.test.js) compare these estimates against building each proposed site and running the model.

## Freight and city finances

[Port projects](../src/port-project.js) check available funds and recalculate the quote before committing changes. A custom railway that already connects to South Pier takes precedence over the suggested southbound extension. The project never removes occupied sites.

[Monthly dispatch](../src/freight.js) uses the passenger graph. Each staffed factory can contribute to one nearby station. The stations with the lowest unit cost ship first. Distance and transfers increase that cost. Exports consume inventory after production and before building work. Each path carries up to six units a month. Passenger service has priority. A freight plan set to zero stops the monthly cargo costs while the city still pays for the roads and stations.

[Container trains](../src/cargo-rail.js) take turns with the commuter trains on active corridors. The visible round trips illustrate the service mix. They do not advance the city's inventory. [Training](../src/crane.js) records completed manifests and uses the same three shape cues in both languages. It never awards resources. [Tests](../tests/terminal.test.js) check all six layouts, the visitor path, shape mismatch handling, save validation, mesh sizes and train assignments.

## A playable harbor after the campaign

[The harbor year](../tools/harbor-city.mjs) starts with the normal charter award, converts five power plants, opens the freight terminal, schedules the regional festival and runs 12 more monthly closes. It checks the electricity balance, city funds and crane access, then round-trips the save. Run `node tools/harbor-city.mjs` followed by `node tools/harbor-view.mjs` to check the import and both activities in Chrome. Use `TEST_LOCALE=en-US` for the English screenshots.

## Planning for a summer peak

[Power dispatch](../src/power.js) pools generation from connected lots. Conventional and efficient plants supply a fixed amount. A wind plant uses the current calendar month, can take up to 80 surplus renewable units per turn, keeps 90% rounded down and stores up to 156. If generation is short, the same site can release up to 80 units. Only the monthly close commits charge to the lots. Repeated inspection, loading a save or looking at a map never charges the battery.

[The annual estimate](../src/grid-plan.js) copies the city, applies the chosen conversion once and advances the standard monthly simulation one step at a time. The implementation yields between months to let the player keep looking around. [The graph](../src/grid-board.js) compares raw generation, battery discharge, unmet demand and total demand. Replacing an existing plant requires a fresh quote and enough funds. To reproduce the January comparison, start a new model city, keep it paused and press X. Current, Efficient and Wind + storage give one, zero and two shortfall months respectively. You can verify the same choices with the VR panel.

| From street level | Inside the mayor’s office |
| --- | --- |
| ![Looking up between brick factories at a moving rotor](images/turbine.jpg) | ![Framed rail postcard on the west wall](images/en-gallery.jpg) |

## Postcards

[The camera](../src/postcards.js) makes a 3∶2 JPEG when requested. The game does not access a physical camera. It draws the city name on a canvas and adds one of the existing hand-drawn seals. The tab keeps the last three shots in session storage, with an in-memory fallback. The office picture is replaced in place and lasts until reload. City exports, the Quest sender and the receiver carry no photo data.

For the README examples, run both `tools/cards.mjs` and `tools/power.mjs` under each of `TEST_LOCALE=ja-JP` and `TEST_LOCALE=en-US`. Then run `node tools/featured.mjs`. The browser tests download the same JPEGs available to players. The VR check takes pictures while looking down at the city and standing outside City Hall, changes the selected print, visits the office and checks that the controller panel closes.

## Schools and hospitals

```sh
node tools/services.mjs
TEST_LOCALE=en-US node tools/services.mjs --grown
TEST_LOCALE=en-US node tools/xrservices.mjs
node tools/charter.mjs
node tools/charter-view.mjs
node tools/materials.mjs
```

[The allocator](../src/public-services.js) uses a sparse flow network for each service. A home may share its demand between nearby providers. A residual path can reassign a place so another household with fewer choices can use it. The [site planner](../src/service-plan.js) ranks vacant land near unmet demand. Each displayed proposal runs the normal assessment on a copy, including the effect on utilities and the budget. Confirming a project rechecks it against the current month.

[The extended campaign](../tools/charter.mjs) buys four schools, three hospitals and one hospital extension for a combined 8,340 budget units. It validates all eight projections, plays twelve months with a save and reload halfway through, and exports a city with the gold crest. The browser check earns the award using the month button and inspects the emblem and lobby after reload. The materials check compares close views with and without packed texture coordinates.

## After dark

Press T twice from daylight to see the night view. Run `node tools/xrnight.mjs` to cycle the three states, board a car, check its headlights and restore daylight with emulated controllers. The desktop festival test returns to a night walk after replay. Use `node tools/dense-render.mjs midday` and `node tools/dense-render.mjs dark --night` for matching desktop and stereo views.

## Harbor fireworks

[Booking and turnout](../src/harbor-fest.js) reserve evening capacity on every rail segment used, then limit attendance by room at the venue, access, spare power and spare water. [The booking desk](../src/festival-plan.js) advances a copy of the city to the scheduled month and shares that forecast across all three sizes. The player prepays once. The month-end ledger credits sponsors and vendors once. A saved booking carries the month and size, and the most recent result unlocks a replay without touching the city ledger.

[The show](../src/fireworks.js) uses city coordinates and a clock independent of the simulation. Tests compare the projection against settlement, restore a booking between turns, and exercise the full finale at both particle limits. Sound uses a short filtered noise burst with a delay based on the distance to the pier.

## Excursions

[The tour rules](../src/tour.js) keep the stamp dates inside a city save. A tour begins only when the player selects a picture. Ordinary trips do not change the album. A player can earn a ticket in a town without any parks or rail infrastructure. [Seal artwork](../src/stamp-art.js) is drawn once and reused on the map marker, the desktop album and the VR panel.

[The observation wheel](../src/wheel.js) uses one instanced draw for the suspended cabins. Their centers follow the rim, while the rotation of the frame stays independent of each cabin floor. Boarding hides one instance and loads a detailed cabin. The ride clock runs independently of the simulation.

[The harbor cruise](../src/cruise.js) uses a level open deck, linear acceleration ramps and a continuous tangent heading. A second boat represents the docked hull when the passenger model is absent. [Clearance tests](../tests/cruise.test.js) sample the full 160-second trip against the coast, moorings, island and bridge piers.

## Languages and type

Keep Japanese source labels inside `tr()` and add their English translations in [the game catalog](../src/en.json) or [the transfer catalog](../tools/quest/en.json). Use [the locale module](../src/locale.js) for language selection. Keep city names as player data. Check narrow windows and in-world signs as well as the menus.

When adding Japanese characters, install FontTools with Brotli support in a local virtual environment and rebuild the embedded font. Check changes to the font before repacking the game.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install fonttools brotli
sh tools/font.sh
```

## Assets and notices

The fictional city, building geometry and vehicle models are made for this game. [Art notes](../ART.txt) record the generation prompts for surface textures. OpenAI Sound supplied the ambient loops. [Credits](../credits.txt) include the Poly Haven sources for skies and ground textures, Three.js and Lucide notices. The font is distributed under the [SIL Open Font License](../fonts/OFL.txt). Both transfer pages carry the notices for [PeerJS](../tools/quest/lib/peerjs.txt) and [its dependencies](../tools/quest/lib/peerjs-deps.txt).

![A street-level view of the city](images/streets.jpg)

## Walking through the city

The [comfort controls](../src/comfort.js) follow [Meta's locomotion guidance](https://developers.meta.com/vr/design/locomotion-best-practices/). Stick travel, room-scale motion and head orientation have separate inputs. The default stick bearing persists until release. A snap pivots around the current head pose, including a lean in a seat. The per-eye shader uses the asymmetric projection to dim the outer field during artificial movement. It stops drawing at rest. The walk height option adds a constant floor offset to local-floor tracking. Vehicle anchors use the eye point of the actual seat.

[Transport feedback](../src/ride-sound.js) computes the engine load and gear, axle travel and door events. The ambient loops, locally synthesized motor harmonics and short sound effects share one vehicle state. Controller pulses are optional and independent of the sound switch. Holding the left grip pauses a ride. No effect adds camera shake. Run `node tools/xrcomfort.mjs` to check the menu, movement, pause, audio state and pulse values in IWER. Check perceived comfort, gaze while turning, sustained frame time and vibration strength on the target headset before drawing conclusions about device performance.

### Pedestrian art

The [four CC0 characters](https://mint.gg/free-3d-everyday-people-models) are adapted from Mint. The free animated Realistic Man file credits Mesh2Motion for its [CC0 motion](https://mint.gg/animated-3d-characters). See the [source links and notices](../credits.txt). The wheel, station and cabin geometry are built in code. The seat upholstery uses [Denim Fabric 04](https://polyhaven.com/a/denim_fabric_04) from Poly Haven under [CC0](https://polyhaven.com/license).

The checked-in crowd data and wardrobe are ready to build offline. For a new bake, use the three static GLBs named `realistic-young-asian-man.glb`, `chinese-woman-in-casual-clothes.glb` and `realistic-woman.glb`. Save the animated Realistic Man GLB with the walk and idle-subtle clips as `moving.glb` in the same input directory. Run `node tools/people.mjs /path/to/input` from this repository with the development dependencies installed. This tool expects the original single-mesh files. It transfers a shared rig, smooths joint weights across UV seams and stores the first three harmonics of the displacement of each vertex. The runtime can evaluate every stride with a few multiply-adds per vertex. [The renderer](../src/people.js) uses 16 vertex attribute slots, including the instance matrix.

After a build, `node tools/detail.mjs` captures pedestrians, the pier and a ride under daylight and evening lighting. Use `TEST_LOCALE=en-US` for English. The QA camera can also view the waterfront from the sea.

The [sidewalk simulation](../src/sidewalk.js) allocates separate lanes for opposite travel directions and checks the spacing of new walkers after placing them at signal lines. A list of intersecting routes limits the work of queueing and yielding at corners. The [traffic tests](../tests/traffic.test.js) check all pairs on the starter map, including after a route refresh. They also detect cloth triangles joining feet in opposite phases of the walk. [The mesh repair](../tools/tailor.mjs) runs offline. The car uses the rear camera's own visibility filter only when its mirror texture is due to refresh.
