# Pet Yard Pick-Up — Implemented Gameplay Rules

*We Do Doggy Doo-Doo So You Don't Have To*

Self-contained offline browser game delivered in `index.html` using vanilla HTML, CSS, and JavaScript with no network requests or runtime external dependencies.

## 1. Opening Title Screen, Rolling High Score & Retirement

- **Title Screen (`ui = 'TITLE'`)**: Every page load opens on a full-bleed inline SVG scene (`100vw × 100dvh`) depicting a blue sky, clouds/sun, front-facing house, wooden fence, green front lawn, friendly dog, scoop, and green bucket, with the compact translucent Rolling High Score strip (and sound toggle) at the top of the screen above **Pet Yard Pick-Up** and **We Do Doggy Doo-Doo So You Don't Have To**, and the action buttons anchored low over the front lawn.
  - **Continue**: Displayed only when an active saved run exists, showing `Day X · $Y.YY` and restoring the player to their exact saved screen without losing progress or overwriting storage on reload.
  - **Start New Game**: Starts a fresh Day 1 immediately when no active run exists; if an active run exists, prompts confirmation and retires the previous run into the Rolling High Score before starting Day 1.
  - **How to Play**: Accessible on both the Title Screen and the Office Room footer; opens a concise in-game Field Guide covering daily routes, fog of war & scooping, trash bins & gate exit, yard dogs, zoom slider, and desktop shortcuts (`M` / `Esc`).
  - **Save & Menu**: Available in the Office footer; explicitly saves the checkpoint, stops any active timers, and returns to the Title Screen with **Continue** ready to resume.
- **Retro Web Audio Sound Table**: Zero-dependency Web Audio API synth driven by `CONFIG.sounds` and `SOUND_TABLE` (`click`, `step`, `spot`, `scoop`, `dogBark`, `dogTreat`, `cash`, `disposal`) with lazy `AudioContext` initialization on first user tap and a **Sound On / Muted** toggle persisted in `pet_yard_pickup_muted_v1`. Dog barks play once on dog spawn and only occasionally (~15% chance) on movement ticks with a strict `6000ms` cooldown, never while muted or calmed.
- **Procedural Music**: A zero-dependency lookahead-scheduled Web Audio music engine (`MUSIC_SONGS`) plays short looping two-voice (lead + bass) chiptune tracks — "Pickup Polka", "Route Rhythm", and "Greensleeves" — previewable from the Settings overlay, independent of the sound-effect mute toggle.
- **Rolling High Score (`pet_yard_pickup_highscore_v1`)**: Stored in its own persistent `localStorage` key so starting a new game, resetting a save, or retiring never erases it. Tracks the best single career by **Cash Earned** (primary, tie-broken by piles scooped), along with **Days Worked** and **Total Piles Scooped** (`world.careerScooped`, incremented on every scoop and defaulted to `0` on legacy save migration).
- **Retirement (`ui = 'RETIRED'`)**: Accessible from the **Retire** button in the Office footer (with confirmation). Displays a Retirement Card thanking the player for keeping the neighborhood clean with Days Worked, Final Cash, Total Piles Scooped, Active Clients, and a **New High Score!** badge when achieved. Dismissing the card records the high score if beaten, clears the active run save (keeping the Rolling High Score), and returns to the Title Screen.

## 2. Yard Scale & Pricing

All yard dimensions, pricing ranges, and modifiers are centralized in `CONFIG.yardSizes` and `CONFIG.pricing`.

| Category | Grid | Base Rate Range | Max Persistent Piles |
|---|---|---|---|
| Small | 8 × 8 | $14.00–$15.00 | 48 |
| Small-Medium | 10 × 10 | $17.00–$19.00 | 60 |
| Medium | 12 × 12 | $20.00–$22.00 | 72 |
| Large | 18 × 18 | $25.00–$28.00 | 90 |

- Extra dog modifier: `+$4.00` per dog beyond 1 (`1–3` dogs).
- Difficulty modifier: `Easy +$0.00`, `Medium +$2.50`, `Tough +$5.00`.
- Each client's rolled service rate is persisted permanently on the client record.
- Yards use property-first residential composition: one cohesive house footprint (`VOID`), an enclosed perimeter fence with a residential gate always placed **0–2 tiles away from the house** (Manhattan distance `1–3` to `VOID`), a clickable **trash bin (`TRASH_CAN`)** spawned directly beside the gate, grouped landscaping zones (patio apron, mulch/rock borders, shade-tree leaf drift, tall grass corner, open central lawn), and intentionally placed features (`BLOCKED`), all validated by BFS reachability from the gate.
- A discreet **Zoom slider (`100%–240%`)** sits cleanly below the yard frame so players can smoothly scale and pan any yard without leaving the board. Small, Small-Medium, and Medium yards start at `100%` (full width), while Large yards (`>= 16 × 16`) auto-default to `170%` on narrow phone viewports (`< 500px`).

## 3. Movement, Scooping Strategy & Live Yard Dog

- Tap any walkable tile to walk along a predictable straight-line or turn-minimizing cardinal shortest path; tapping a new destination mid-walk redirects smoothly from the current tile.
- Tapping an unreachable or blocked tile (yard obstacle, house wall, or dog-blocked corridor) walks fluidly toward that tapped spot and stops cleanly upon reaching the blocking object.
- Footsteps are counted per tile moved (never per tap), and each footstep consumes `8s` of in-game working time.
- **Fog of War**: Unsearched walkable tiles are shaded with a clearly visible dark mist overlay (`.uninspected`), glanced tiles (`Manhattan distance <= 2`, single pass) lift half the shadow (`.inspected-1`), and directly walked or double-checked tiles clear completely into bright lawn (`.inspected-2`)—showing exactly where you have searched without ever revealing whether hidden waste remains.
- **Live Yard Dog**: Visits that roll a dog event spawn a live SVG dog actor (`visit.dog = { x, y, name, personality, calmed }`) on a walkable tile adjacent to the house (`VOID`) or `DOGHOUSE` (fallback: any walkable tile at least 2 tiles from the gate; never on the gate).
  - **Personalities**: `WANDER` (steps to random adjacent walkable tiles) or `FOLLOW` (steps toward the scooper to crowd and get in the way).
  - **Cadence & Reduced Motion**: Moves 1 tile every `900ms` while in `YARD` with no modal open (timer stops when a modal opens or when leaving the yard). Under `prefers-reduced-motion: reduce`, the dog instead moves 1 tile every 2 player footsteps. The dog never steps onto the scooper's tile or the gate.
  - **Blocking**: While active (`!calmed`), the dog's tile is treated as `BLOCKED` during pathfinding. If the dog steps onto the scooper's next queued path tile mid-walk, scooper movement halts cleanly without collision.
  - **Give Treat**: Tapping the dog directly (or the compact **Give Treat** button in the yard HUD) consumes 1 unit of `world.treatSupply`, spends `90s` (`CONFIG.time.dogPlaySeconds`), adds `+3` client satisfaction, pops a treat feedback effect, and sets `dog.calmed = true`—stopping movement and making the tile passable. Out of treats, the dog won't calm down until the player restocks at the Store.

## 4. Inspection & Persistent Waste

- Waste positions for the full day's visit are rolled in one shot, the moment the player enters that client's yard (never topped up incrementally mid-visit), and persisted in `world.wasteByClientId[clientId]`.
- Uncollected waste persists between visits and across days; each scheduled visit adds **12–16 piles per dog per client** (e.g., `12–16` for 1 dog, `24–32` for 2 dogs, `36–48` for 3 dogs). A client's yard grid is sized at generation time to comfortably fit that worst-case roll for their dog count (`getEffectiveYardDims`) — a 2–3 dog client never gets a yard too small to physically hold their own daily waste.
- Each client's yard remembers every tile that has ever hosted a pile (`client.usedWasteTiles`). New waste strongly prefers tiles that have never been used before, only falling back to a previously-used (and currently empty) tile once the yard has genuinely run out of fresh spots — so poop doesn't keep turning up in the same places visit after visit.
- Detection combines low-probability peripheral glances with reliable direct inspection: walking past a pile rolls terrain visibility (`Short Grass 0.75`, `Gravel 0.56`, `Rock Bed 0.52`, `Tall Grass 0.36`, `Mulch 0.34`, `Leaves 0.30`) multiplied by Manhattan distance factor (`d=0 pass-through: 0.62`, `d=1: 0.24`, `d=2: 0.09`, `d=3: 0.03`), clamped to `[0.015, 0.96]`, so peripheral walk-bys frequently miss hidden waste and make double-checking yards genuinely worthwhile. Directly clicking a tile and inspecting it spots any pile on that exact tile (`100%`).
- Overlapping cross-hatch passes improve spotting odds naturally; stationary tapping never triggers peripheral detection rolls (only checking the exact tile underfoot), and reloading an unfinished yard never regenerates waste or re-rolls gate detection.
- Discovered waste stays visible until scooped (`25s` per scoop, incrementing both `visit.scoopedCount` and persistent `world.careerScooped`).

## 5. Job Completion & Customer Feedback

- Completion is strictly player-controlled by **tapping the yard gate**: the scooper walks to the gate (or prompts immediately if already standing there) and asks whether you are done (**Leave Yard**) or want to **Keep Scooping**. Automatic perfect-yard completion and automatic perfect-yard tips are removed.
- Hidden waste counts and remaining counts are never disclosed in the HUD, Job Summary, Daily Receipt, or Performance Log.
- Completing a visit pays the agreed `client.rateCents` once.
- Overlooked waste queues delayed customer feedback processed at day end: complaints reduce satisfaction (`-10` base, `-5` per extra missed pile, up to `-35`) and post customer messages; spotless yards quietly gain `+4` satisfaction with occasional appreciation notes.
- Clients whose satisfaction drops below `30` cancel service at day rollover.
- Desktop convenience shortcuts: `Escape` closes active confirmation modals and `M` toggles retro sound mute.

## 6. Working Time, Seasons & Gas-Gated Travel

- Action-driven clock starting at `8:00 AM` each day (zero time passes while idle or in menus).
- **Weekly Route Assignment**: Every `ACTIVE` client is pinned to one weekday (`client.serviceDay`, Mon–Fri, reusing the existing 5-day season cycle). The Client Manager's Client Database is a compact, sortable (by name or day) list of just name + day + a contract icon; tapping the icon opens a Contract popup with the day as a dropdown plus everything else (dogs, rate, yard size, difficulty, disposal, satisfaction). A client's regulars run **every time their day comes up**, with no daily job-count limit — the player controls how heavy each day gets by how many clients they stack onto it.
- **Inbox**: Incoming leads live in their own Office screen (separate from the Client Manager), listed compactly by name with a proximity hint ("Between X & Y", based on existing map-grid order) suggesting where the lead would geographically slot in. Tapping a lead opens its detail popup (same info as a Contract, plus a day-pill picker) with Accept/Decline.
- **Daily Route Padding (`CONFIG.dailyJobs`)**: After today's regulars are added, remaining slots up to a rolled daily target (**4–20 jobs**, weighted so **4–14 is typical**) are filled with one-day `ON_CALL` neighborhood dispatch jobs that clean up cleanly at day rollover — unrelated to the weekly schedule, just texture on light days.
- Four rotating seasons (`Spring`, `Summer`, `Autumn`, `Winter`, `5` days per season) with distinct sunset times (`7:30 PM`, `8:45 PM`, `6:15 PM`, `5:00 PM`).
- Travel between Office, customer properties, and locations consumes distance-based time (`6m` base + `3m` per neighborhood block), plus each location's own visit time once parked.
- **Dynamic Location Coordinates**: Location map positions are calculated dynamically at `y = maxClientRow + 1` from active clients (never hardcoded to fixed rows), so travel time scales accurately as the client list grows.
- Each completed job drains the truck's gas tank by a flat amount (`world.gasPct`, `CONFIG.supplies.gasPctPerJob`) rather than by distance driven, so fuel cost tracks how busy the day was, not how far-flung the route happened to be; at `0%` gas every destination except the Gas Station is blocked until the tank is topped off, and if the player can't afford even one unit of gas, the day is forced to end on the spot.
- Past sunset, new yards cannot be started while locations and office return remain accessible to end the day cleanly.

## 7. Locations & Supplies

Disposal is now menu-driven through six map locations across three areas, each with its own detail screen (`openLocationScreen`), rather than a walkable mini-scene:

- **Areas (`CONFIG.areas`)**: the neighborhood is organized into named clusters - Maple Lane, Cedar Court, Oakridge Ave - each with a single bottleneck connector back to the Office; there are no cluster-to-cluster links yet, the Office is the one hub. Every client/lead carries an `areaId` tying it to one cluster. It doesn't change how the daily route or scheduling works today.
- **Map screen**: a new Office button opens a schematic (office hub, the three areas as minimaps around it, roads connecting each back to the office). Each area minimap draws its actual houses (the same house icon the route screen uses) and its amenities (the same disposal-bin icon, labeled by kind), each placed at its own real local position within the area rather than just wrapped in a row. Tapping a house opens the same Client Contract or Lead Detail popup the Client Manager/Inbox use - same data, same close-by-tapping-outside behavior, no new popup. It's still a map of the existing data, not yet a way to travel anywhere - visiting a location is only possible from the daily route. This is the intended primitive for an eventual rework of the Route screen itself into the same minimap-plus-office layout, which is what will give travel between areas (and therefore gas spend) a real choice instead of an automatic list.
- **Organic growth placement**: a new client's area (`pickAreaForNewClient`) is chosen by inverse-density weighted random, not a uniform roll - the emptier an area is relative to the fullest one, the bigger its share of the odds, so growth drifts toward balance over many clients instead of landing uniformly or clumping wherever it started. Within the chosen area, `assignLocalPosition` picks a small random open-space position (not a tile grid), rerolling a few times if it lands too close to another house or POI so nothing visually overlaps on the minimap.
- **Distance-based gas economy**: gas now drains by real driving distance (`estimateBlockDistance`, read off each client/disposal's real `areaId`+`localPos` - same-area is a straight line, cross-area goes through the office hub, no pathfinding needed since the map is a star) instead of a flat amount per completed job. The rate (`gasPctPerBlock`) isn't hand-picked - it's derived from four named anchors in `CONFIG.supplies`: `targetJobsPerDay` (8), `targetPoiStopsPerDay` (2), `blocksPerHop` (5), and `targetGasPctForTypicalDay` (50). Change any of those and the rate recalculates - that's the one global dial for re-balancing the whole gas economy. `LOCAL_UNITS_PER_BLOCK` and `CONFIG.areas.officeHopBlocks` convert the minimap's pixel-placement coordinates into that same block scale, tuned via a 300-trial simulation of a real randomly-placed 8-job+2-POI day until its average matched the anchors' target.
- **Per-area amenity scarcity**: every area has its own Gas branch (all three share the same chain name, "Pitstop Gas & Go" - gas is never the scarce resource), but each area has only one of Store or Park, never both. `QuikMart Convenience Store` - the only source of Bags/Gloves/Treats restocking - exists in exactly one area (Cedar Court), making a supply run a real trip; Park (free dump + fountain + bathroom) exists in the other two, each named after its own street ("Oakridge City Park", "Maple Lane Park"). All disposal behavior (gas-gating, the once-a-day dumpster/bathroom flags, which controls a location's detail screen shows) is keyed off each location's `kind` (`GAS`/`STORE`/`PARK`), not its id, so adding another branch of an existing kind is just a new `CONFIG.disposal.locations` entry. More location kinds (e.g. a vet, a dog park) can join the same `areaId`+`kind` pattern later, once a mechanic actually needs one.
- **Shop/Cart layout**: at the Gas Station and Store, the overlay header is sticky (shows current cash and, if there's anything to buy, a **Cart** button with a running total) while the item list below it scrolls independently. The default "shop" view is plain tap-to-add rows (no stepper) - one tap adds a whole pack to the cart. Tapping **Cart** switches the same body to a review view with a `+`/`-` stepper per line, a per-pack price, a subtotal, and the **Checkout** button; tapping **← Shop** switches back. A purchase is capped at `CONFIG.supplies.maxPacksPerTransaction` (`5`) packs per item per checkout.
- **Pitstop Gas & Go** (`disp-gas`, `8 min`): Toss bags in the dumpster (`$1.50 + $0.40/bag`, empties all carried bags, once per day - a second same-day visit is turned away), buy gas by the gallon or liter (`CONFIG.supplies.gasPctPerGallon` tank-% per gallon, `CONFIG.supplies.gasCentsPerGallon` price), buy Coffee/Soda/Water/Snack Bar (`CONFIG.supplies.drinkOptions`, capped at one of each per stop - the row toggles to a picked/disabled state once bought and resets on the next visit), and use the bathroom (also once per day).
- **QuikMart Convenience Store** (`disp-store`, `8 min`): Bags, Gloves, and Dog Treats are sold by the pack, not the loose unit - `CONFIG.supplies.cartItems` gives each item's `packSize` (Bags `20`, Gloves `20`, Treats `25`) and its per-unit price - plus the same Coffee/Soda/Water/Snack Bar drink menu as the Gas Station.
- **Oakridge City Park** (`disp-park`, `6 min`): Toss bags in the trash can (free, up to `4` bags per trip, no daily cap - unlike the Gas Station's dumpster, the Park can be revisited for more dumping the same day), use the water fountain, and use the bathroom (once per day).
- **Region (Gas Units) setting**: A Settings-overlay toggle (`audioState.unitSystem`, `us`/`metric`) switches gas purchase display between gallons and liters (`CONFIG.supplies.litersPerGallon`) without changing the underlying tank-%-per-gallon math.
- **Inventory supplies**: `world.bagSupply` (starting `20`) gates entering a yard, and `world.treatSupply` (starting `50`) gates calming a dog with **Give Treat** — running out of either blocks the matching action until the player restocks at the Store. `world.gloveSupply` (starting `30`) wears out by one pair per completed job but never blocks starting one — it's a flavor consumable, not a hard gate. A bag-icon button next to Settings opens a read-only Inventory panel showing all of these plus cash and truck waste.
- **Starting state**: a new game begins with `CONFIG.supplies.startingCashCents` (`$42.00`) cash and `CONFIG.supplies.startingGasPct` (`60%`) gas - a mid-career snapshot to test against, not an empty-handed Day 1.
- **Truck bag overflow**: any bags still in the truck at day's end are tossed for free at the Office rather than carrying over (`world.truckBags` resets to `0` every rollover) - but leaving more than `CONFIG.disposal.officeOverflowFineThresholdBags` (`5`) piled up draws a flat `CONFIG.disposal.officeOverflowFineCents` (`$5.00`) fine from the trash company, shown on the Daily Receipt and folded into that day's net earnings.
- Each client has a persistent `ONSITE` (`Onsite bin OK`) or `HAUL_AWAY` (`Haul-away`) preference displayed in the yard HUD.
- Every yard spawns a clickable **trash bin** directly next to the gate. Tapping the bin walks the scooper beside it and deposits the current bucket contents into the client's bin (`visit.depositedCount = visit.scoopedCount`, `visit.usedClientTrash = true`, playing the disposal sound and emptying the bucket readout to `0`).
- Any scooped piles still in the bucket when leaving through the gate are carried out to the truck (`ceil(carryOutCount / 12)` bags added to `world.truckBags`, each one drawn from `world.bagSupply`).
- If the player drops a bag into a **Haul-away** client's personal bin anyway, `unauthorizedTrash` is queued for day-end feedback with a `65%` chance of a customer complaint (`-12` satisfaction and a complaint note).
- Remaining truck bags persist overnight and are highlighted on the Daily Receipt.

## 8. Customer Personality & Performance History

- Clients have named dogs, live in-yard dog encounters, contextual messages, and infrequent holiday (`day 4` of each season) or pup-birthday tips.
- The last `7` working days are logged in `world.history` (yards cleaned, footsteps, work time, net earnings) without exposing hidden waste data.

## 9. State Separation & Persistence

- One authoritative `world` object separates physical `location` (`OFFICE | NEIGHBORHOOD | YARD`) and `vehicleNode` from displayed `ui` (`TITLE | OFFICE_ROOM | CLIENT_MANAGER | ROUTE | YARD | JOB_SUMMARY | DAILY_RECEIPT | RETIRED`).
- All progress—including `careerScooped`, active `visit.dog` state, unfinished yards (`scooper`, `footsteps`, `inspectedTiles`, `scoopedCount`, `depositedCount`, `usedClientTrash`), completed `JOB_SUMMARY` and `DAILY_RECEIPT` overlays, persistent yard waste, clock, truck bags, messages, and history—is saved to `localStorage` and restored cleanly via **Continue** on the Title Screen without duplicate payments or day rollovers.
- Valid saved yards of any supported dimension (`6 × 6` to `32 × 32`) and their accumulated waste are preserved across updates, automatically assigning a safe adjacent trash bin next to the gate if a legacy save predates bins; newly generated properties use the updated dimensions and property-first layouts.
