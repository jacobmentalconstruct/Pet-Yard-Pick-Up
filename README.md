# Pet Yard Pick-Up

*We Do Doggy Doo-Doo So You Don't Have To*

A cozy, click-based pet-waste-removal management game for Android.
Run your route, scoop yards, dodge (or befriend) the neighborhood
dogs, and build up your business one yard at a time.

## License

This is **proprietary software** — see [LICENSE.md](LICENSE.md). The
game is free to download and play; the source code, design, and
assets are not open for reuse, modification, or redistribution.

## What this is

Pet Yard Pick-Up started as a self-contained, offline, single-file
browser game (`index.html` — vanilla HTML/CSS/JS, no build step, no
runtime dependencies) and is wrapped with [Capacitor](https://capacitorjs.com/)
into a native Android app. See [GAME_RULES.md](GAME_RULES.md) for a
full breakdown of the implemented gameplay systems.

## Project layout

- `index.html` — the entire game (UI, logic, rendering, audio). The
  single source of truth for gameplay.
- `www/` — a synced copy of `index.html` that Capacitor packages into
  the Android app. Always copy `index.html` here before syncing.
- `android/` — the native Android project (Capacitor-generated).
- `tools/generate-app-assets.js` — regenerates the app icon and splash
  screen PNGs from the game's own title-screen art.
- `GAME_RULES.md` — detailed, implementation-level gameplay reference.

## Developing

The game itself needs nothing but a browser — open `index.html`
directly, no server or build step required.

To build the Android app:

```
npm install
cp index.html www/index.html
npx cap sync android
cd android
./gradlew.bat assembleDebug      # debug build
./gradlew.bat assembleRelease    # signed release build
```

A signed release build requires a `secrets/keystore.properties` file
(see below) pointing at a release keystore. Without it, `assembleRelease`
falls back to an unsigned build.

## Release signing

Release builds are signed using a keystore that is **never committed
to this repository**. To build a signed release locally, create
`secrets/keystore.properties` (one directory above `android/`) with:

```
storeFile=../secrets/your-keystore-file.jks
storePassword=...
keyAlias=...
keyPassword=...
```

Keep that keystore file and its passwords backed up somewhere safe
and private — it's the only thing that can sign future updates to
this app. Losing it means any future update would have to ship as a
brand-new app listing instead of an update to this one.
