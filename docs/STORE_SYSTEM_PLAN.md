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

## Proposed new resources & decisions

### 1. Gas — `world.gasPct` (0–100)
- Drains a small, slow amount per travel/footstep segment (tune so a
  full day's route needs roughly 1 refuel, not more — this should be
  a mild rhythm beat, not a punishing meter).
- Refuel at the Gas Station: pay per percent (or a flat "fill up"
  price), advances time briefly, sets back to 100.
- **Recommendation:** make it a soft, visible gauge with no hard
  failure state at first (running low just shows a warning); whether
  it should ever hard-block travel at 0% is worth deciding once it's
  in and feels tuned, rather than locking that in up front.

### 2. Bags — `world.bagSupply` (count)
- Buy in packs at the Store (e.g. a pack = enough for a few yards).
- **Open question — please pick one:**
  - **(a) Soft cap (recommended):** finishing a yard consumes bags
    from `bagSupply` same as today's math; if you don't have enough,
    the excess simply can't be carried out this trip (you keep
    whatever you *can* bag, same as a real-life "ran out of bags on
    the truck" moment) — never blocks finishing the yard outright.
  - **(b) Hard gate:** can't finish a yard with carry-out waste at all
    until restocked. Simpler to reason about, but can strand the
    player mid-route.
  - (a) keeps the existing player-controlled-completion feel intact;
    (b) is a bigger behavior change to `finishYard()`.

### 3. Dog treats — `world.treatSupply` (count)
- Buy packs at the Store.
- **Recommendation:** make `giveDogTreat()` require `treatSupply > 0`
  and consume one per use, instead of being free/unlimited as today.
  This plugs directly into the dog-personality/tension work from this
  session — "keep treats stocked" becomes a real part of the loop
  instead of a free panic button. (If you'd rather keep treats
  free/unlimited and have *purchasable* treats be a separate, better
  variant — e.g. calms faster or lasts longer — that's also doable,
  just a different, slightly bigger scope.)

### 4. Gloves — `world.gloveSupply` (count, minor)
- Buy a box at the Store; each finished yard uses one (or each day
  uses one box — simpler).
- **Recommendation:** make this low-stakes flavor with a *soft* effect
  at most (e.g. a small satisfaction dip if you finish bare-handed) —
  not a hard gate. It's realistic detail, not meant to be a punishing
  system.

### 5. Snacks / coffee / soda / water — `world.snackSupply` (or similar)
- Buy at Gas Station or Store.
- **Recommendation for v1: pure flavor, no mechanical effect.** Lets
  you spend money realistically (and adds personality/flavor text)
  without having to design and balance a whole stamina/energy system
  from scratch this close to the deadline. A mechanical effect (e.g. a
  brief small time-efficiency buff) is a clean later addition once the
  base loop is in and feels right.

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
