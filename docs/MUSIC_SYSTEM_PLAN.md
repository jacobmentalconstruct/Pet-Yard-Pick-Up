# Procedural Music System — Design Plan

## Goal

2–3 short, catchy, *looping* background tracks in an NES/arcade/Sega
Master System register-chip style, defined entirely as data in code
(note sequences + a tiny synth engine) — no audio files, fully
reusable/tweakable the same way `SOUND_TABLE` already is for sound
effects.

## Why not just reuse `playSound`/`SOUND_TABLE`

That system is a one-shot "fire and forget" player: it schedules a
fixed list of short notes relative to *now* and never revisits them.
Music needs something that **keeps playing in time with itself**
indefinitely — a step sequencer with a loop. That's a different (but
related) piece of machinery, so it gets its own small engine rather
than being bolted onto `playSound`.

## Core idea: a tiny lookahead scheduler

This is the standard, well-known technique for tight audio timing in
the Web Audio API (the naive `setInterval`-plays-a-note-every-200ms
approach drifts and jitters badly; this doesn't):

1. A `setInterval` "clock" ticks every ~25ms (cheap, just bookkeeping).
2. On each tick, it looks at a *current audio time cursor*. If the
   cursor falls within the next ~100ms, it schedules that step's notes
   as real oscillators using `osc.start(exactAudioTime)` — using the
   browser's own audio clock, not JS timing — then advances the
   cursor by one step's duration.
3. Because the actual sound-producing calls (`start`/`stop`) are
   scheduled against `AudioContext.currentTime` with exact timestamps,
   playback stays sample-accurate even if the JS thread is briefly
   busy (e.g. during a render). Only the *decision to schedule* needs
   to happen roughly on time, not the sound itself.

This is maybe 40–60 lines of code, entirely separate from gameplay
logic, and matches "mathematically defined" well: frequencies are
computed from note names via equal temperament,

```
freq(note) = 440 * 2 ^ ((semitoneOffsetFromA4) / 12)
```

not hardcoded per-note, so transposing a whole song is a one-line
change.

## Voices (channels), NES-flavored

The NES has 2 pulse (square) channels, 1 triangle, and 1 noise
channel. We don't need to emulate it exactly, just capture the
*feel*. Proposed voices, reusing the oscillator/gain approach already
in `playSound`:

- **Lead** — `square` oscillator, the melody.
- **Bass** — `triangle` oscillator, lower register, simpler rhythm
  (this is the classic NES bass sound).
- *(stretch)* **Harmony** — a second `square` voice, arpeggios or
  countermelody.
- *(stretch)* **Percussion** — short noise bursts (a `square` osc
  detuned/randomized per hit, or a tiny buffer of white noise) for a
  simple kick/snare feel on strong beats.

**Recommendation:** ship v1 with Lead + Bass only (2 voices). That's
already very recognizably "chiptune" and is a fraction of the
complexity of 4 voices. Add Harmony/Percussion later if it still needs
more energy.

## Data format

Each song is one plain object — easy to write, read, and remix by
hand:

```js
const SONG_TITLE = {
  bpm: 132,
  stepsPerBeat: 2,          // 8th notes
  loopSteps: 32,            // loops back to step 0 after this many
  lead:  ['C5', null, 'E5', 'G5', null, 'E5', 'D5', null, /* ... */],
  bass:  ['C3', null, null, null, 'G3', null, null, null, /* ... */]
};
```

- `null` = rest (no note that step).
- A note held across steps is just written as consecutive identical
  entries, OR (cleaner) each array entry can be `{ note, steps }` if
  variable-length notes are wanted — simplest v1 is fixed-length
  steps (one 8th-note grid slot each), which is plenty expressive for
  this style of music and keeps the data trivially easy to hand-edit.

## Songs needed (3)

1. **Title theme** — upbeat, a few bars, loops on the title screen.
2. **Day/gameplay theme** — calmer, sits under Office/Route/Yard so it
   doesn't fight with SFX (treats, scoops, dog barks). Lower volume
   than the title theme.
3. **Stretch: Store/Night variant** — a short variation (could just be
   the gameplay theme transposed down or at half tempo) rather than a
   fully new composition, to keep scope real.

## Integration points

- One `MusicEngine` object: `playSong(song)`, `stop()`,
  `crossfadeTo(song)` (optional: quick fade instead of a hard cut).
- Lazily starts on the same first-tap `ensureAudioContext()` gesture
  already used for SFX — no separate unlock needed.
- Switches tracks on screen transitions: `TITLE` → title theme;
  entering `OFFICE`/`ROUTE`/`YARD` → gameplay theme (don't restart it
  on every screen change within gameplay, only start it once and let
  it keep looping underneath).
- Respects the existing Sound On/Muted toggle. **Open question for
  you:** one shared mute switch for music + SFX (simplest, matches
  current UI), or a separate "Music" toggle alongside "Sound"? I'd
  default to sharing the one switch for v1 — fewer UI surfaces, and
  it's easy to split later if wanted.
- Master volume for music should sit noticeably under SFX volume so a
  scoop/bark/cash sound always reads clearly over it.

## Risk / effort

Low-to-moderate. The scheduler is a known, well-bounded pattern; the
actual composition (picking notes) is the creative part and is just
data, easy to iterate on/replace without touching the engine at all.
This is a good candidate to build and ship as one self-contained
pass.
