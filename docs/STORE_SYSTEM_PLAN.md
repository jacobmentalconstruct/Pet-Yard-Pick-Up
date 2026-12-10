# Store / Locations System — Design Plan

## What's being replaced

Today the Route screen has 3 generic "Disposal Stops" (Clover Creek
Transfer, Gus's Bait & Compost, Oakridge Dog Park Bin) — pure menu
rows: tap one, pay a fee based on bag count, advance the clock, empty
`world.truckBags`. No real-world business this is modeled on stops at
3 separate dump sites; the actual workflow is 3 *kinds* of real stop:

- **Gas Station** — buy gas, snacks, coffee, soda, water; dump trash;
  bathroom.
- **Store** — buy gloves, dog treats, bags (and probably
  snacks/water/soda too); **no** trash dump.
- **City Park** — free trash dump, water fountain, bathroom; nothing
  to buy.

## Honesty check on "we already have the logic for this"

Some of this really is just recomposing what exists:

- **Trash dumping** at the gas station / park is the *exact* existing
  `visitDisposal()` flow (cost/time/bag math), just relabeled and with
  the other two "disposal stops" removed in favor of the Store (no
  dump there).
- The **menu-row UI pattern** (name, subtitle, cost, a tap-to-confirm
  action, a notice line) is proven and directly reusable for every
  "buy X" row in the Store and Gas Station.

But a few pieces are genuinely **new systems**, not reuse, and are
worth being upfront about before committing to a deadline:

- **Gas** doesn't exist as a resource at all today (no fuel gauge, no
  drain, nothing to run out of).
- **Bags** today are free and unlimited — they're auto-created when
  you finish a yard (`Math.ceil(carryOutCount / pilesPerBag)`), never
  purchased or in finite supply.
- **Dog treats** today are a free, unlimited, repeatable in-yard
  action (only costs time) — there's no "supply" to buy more of.
- **Gloves / snacks / coffee / soda / water** don't exist in any form.

None of these are hard, but each needs a small design decision (below)
before it's "just code."

## Decided — final resource rules

### 1. Dog treats — `world.treatSupply` (count) — **DECIDED**
- Store supply is unlimited (pure money sink, buy as many as you want
  and can afford).
- Player carries a personal `treatSupply` count, decremented by 1
  every `giveDogTreat()`.
- **If `treatSupply` is 0, `giveDogTreat()` is blocked entirely** — an
  active (non-calmed) dog simply cannot be calmed down until
  restocked. Combined with the FOLLOW/pesky personality work from this
  session, running dry on treats is a real, felt consequence, not just
  a slower day.

### 2. Gas — `world.gasPct` (0–100) — **DECIDED**
- Drains a small, slow amount per travel/footstep segment (tuned so a
  full day's route needs roughly 1 refuel).
- **Reaching the Gas Station never requires gas** — it's always a
  reachable destination regardless of current `gasPct` (you can always
  "limp in on fumes"), so a low tank can never strand the player away
  from the one place that fixes it.
- At 0%, travel to anywhere *other than* the Gas Station is blocked
  with a clear notice ("You're out of gas — head to the station!").
- **The edge case — 0% gas *and* not enough cash for even the
  smallest refuel:** this is the one state that must never be a true
  dead end. Resolution: attempting to refuel while unable to afford
  even the minimum purchase triggers an automatic, forced end-of-day —
  the truck is "parked at the Office" (a little self-deprecating
  flavor line, e.g. "You hoof it back to the Office, tail between your
  legs — today's done.") and the day rolls over normally, exactly like
  choosing to end the day early today. No debt, no soft-lock, no
  punishing failure state — just an early day-end.

### 3. Food & drink (snacks/coffee/soda/water) — **DECIDED**
- A single `world.dailySpotBuffActive` boolean, reset at the start of
  each day.
- Buying *any* food/drink item sets it to `true` for the rest of the
  day — buying a second or third item that same day does **not**
  stack further (one buff max per day, so there's no incentive to
  binge-buy).
- Effect: a flat bonus added to the pile-spotting roll in
  `detectAtPosition()` (today's `chance` calculation from
  `terrainVisibility`/`distanceFactor`), clamped to the existing
  `maxRollChance` ceiling. This is a small, surgical change to one
  function — genuinely low-hanging fruit, no new subsystem needed.
- No stacking, no separate buffs per item type for v1 — "had a snack
  today" is the whole model. Keeps balancing to a single number.

### 4. Bags — `world.bagSupply` (count) — **DECIDED (simplified)**
- Buy in packs at the Store.
- **Entering a yard requires `bagSupply > 0`.** At 0, the player
  simply cannot start a new visit (route screen shows yards as
  unavailable with a "No bags in stock — restock at the Store" notice)
  — this is the whole fix for the "accidentally strand yourself
  mid-yard with no way to carry waste out" problem, and it's enforced
  at the one single point where it matters (yard entry), nothing else
  changes.
- **Once inside a yard, nothing about scooping/depositing/finishing
  changes at all.** `finishYard()` keeps computing `bagsAdded` from
  the visit's total `carryOutCount` exactly as it does today (this
  already happens *once*, at the end of the whole visit, using the
  cumulative total — so discovering more waste partway through a visit
  is automatically folded into that same final count; there's nothing
  to "go back and reclaim" because nothing was ever spent mid-visit in
  the first place). `bagSupply` is then decremented by `bagsAdded`,
  floored at 0 — it can go into a small "used more than you had in
  stock" grace rather than blocking you from leaving a yard you're
  already inside. The entry check is the only gate; nothing inside a
  visit can ever lock up because of bags.
- This intentionally drops the originally-proposed "reclaim a bag from
  the trash" idea as unnecessary — the single end-of-visit tally
  already has the same effect without needing a dedicated mechanic for
  it.

### 5. Gloves — `world.gloveSupply` (count, minor) — not yet decided
- Lowest-priority of the five; proposal unchanged from the original
  plan (a box lasts roughly a day's yards, soft/flavor-only effect if
  you run out, never a hard gate). Can be decided alongside balancing,
  not before build starts.

## Location screens: two phases

### Phase A — menu-based (recommended to build first)

Each of the 3 locations is a screen in the same family as today's
Disposal Stops list: a header, then rows per item/service (buy gas,
buy a pack of bags, buy treats, buy gloves, buy a snack, dump trash,
"use the bathroom" as a free flavor-text row). Tap a row → confirm →
pay cost/time → notice text updates, same plumbing as
`visitDisposal()`/`calculateDisposalCost()` today, just generalized
to "buy an item" instead of "dump bags."

This delivers the **entire economy and content** (gas, bags, treats,
gloves, snacks, bathroom humor lines) with low implementation risk,
because it's almost entirely the existing menu-row pattern repeated
with new data.

### Phase B — walkable mini-scene (stretch goal, only if time allows)

Reusing the yard engine for a tiny walkable lot: a small fixed grid,
a building in place of the house, a gate as the entrance/exit, a
parked car that's simply present (not animated driving in) at a
parking-spot tile, and a couple of special tiles:

- **Gas pumps** (Gas Station) — tap to open the fuel-buy prompt.
- **Trash can** (Gas Station, Park) — exactly the existing bin
  arm/confirm flow, reused as-is.
- **Water fountain** (Park) — flavor interaction, maybe a tiny
  satisfaction/mood nudge.
- **Bathroom door** (Gas Station, Park) — tap for a short "relief"
  flavor message. Good spot for light, careful humor (not crude).
- **Shelf/counter tiles** (Store) — tap to open the buy prompt for
  that item (bags here, treats there, gloves there).

This is **not simple**: it needs a new yard-layout generator variant
(fixed small layouts instead of randomized house yards), a few new
tile types end-to-end (data model → pathfinding category → render →
CSS → tap handler), a purchase-confirm overlay (can reuse the
FINISH_YARD/JOB_SUMMARY modal pattern), and disabling
scoop/dog/fog-of-war logic in this context. It's a bounded, learnable
chunk of work, not a redesign — but it's real new surface area, not a
recompose.

**Recommendation given the timeline:** build Phase A first (it's the
whole game-mechanical feature on its own), ship and test it, then
treat Phase B as a polish layer to add afterward if there's time
before Christmas — not a blocker to calling the game "done."

## Suggested build order

1. New resources on `world` (gas, bagSupply, treatSupply, gloveSupply,
   snackSupply) + save/load migration (same pattern as other
   `world.*` fields already migrated in the load function).
2. Replace the 3 disposal stops with Gas Station / Store / Park as
   Phase A menu screens; move trash-dump logic to Gas Station + Park
   only.
3. Wire `giveDogTreat()` and `finishYard()`'s bag math to the new
   supplies per the decisions above.
4. Balance pass: prices, gas drain rate, pack sizes — needs a few
   played days to feel right.
5. *(Stretch)* Phase B walkable version, location by location (Gas
   Station first — it has the most interactive tile types, so getting
   it right de-risks the other two).
