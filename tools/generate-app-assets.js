// Generates the Android app icon (adaptive + legacy) and splash screen PNGs
// by reusing the game's own title-screen illustration (house/fence/dog/scoop/
// bucket), so the app's "first impression" art matches what's inside the game
// instead of introducing new, unrelated artwork.
//
// Run with: node tools/generate-app-assets.js

const path = require('path');
const sharp = require('sharp');

const RES_DIR = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

// Exact scoop + green bucket (with paw-print decal) group, copied verbatim
// from svgTitleIllustration() in index.html (ground shadow + leaning scoop +
// bucket). Original bounding box: x 413-527, y 412-511 (in an 800x800 scene).
const SCOOP_BUCKET_GROUP = `
  <ellipse cx="478" cy="498" rx="52" ry="11" fill="rgba(30,48,22,0.22)"/>
  <g>
    <line x1="434" y1="494" x2="458" y2="414" stroke="#6d4b2f" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M415 490h36l-5 14a3.5 3.5 0 0 1-3.3 2.4h-19.4a3.5 3.5 0 0 1-3.3-2.4l-5-14Z" fill="#dce2e3" stroke="#2c352c" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M472 448h48l-5.5 46a5 5 0 0 1-4.8 4.4h-27.4a5 5 0 0 1-4.8-4.4L472 448Z" fill="#3a8652" stroke="#1e3c27" stroke-width="2.6"/>
    <rect x="467" y="442" width="58" height="10" rx="3.5" fill="#4aa065" stroke="#1e3c27" stroke-width="2.4"/>
    <path d="M478 446a18 18 0 0 1 36 0" stroke="#525f53" stroke-width="3" stroke-linecap="round"/>
    <circle cx="496" cy="472" r="10" fill="#f7f4eb" stroke="#1e3c27" stroke-width="1.8"/>
    <circle cx="492.4" cy="469.6" r="1.7" fill="#2f6a44"/>
    <circle cx="496" cy="468.2" r="1.7" fill="#2f6a44"/>
    <circle cx="499.6" cy="469.6" r="1.7" fill="#2f6a44"/>
    <ellipse cx="496" cy="474.2" rx="3.8" ry="2.7" fill="#2f6a44"/>
  </g>
`;

const ICON_BG = '#f4ecd8'; // cream house-wall color from the title scene

// Original artwork bounding box (measured by hand from the source coords above)
const ART_BBOX = { x0: 413, y0: 412, x1: 527, y1: 511 };
const artW = ART_BBOX.x1 - ART_BBOX.x0;
const artH = ART_BBOX.y1 - ART_BBOX.y0;
const artCx = (ART_BBOX.x0 + ART_BBOX.x1) / 2;
const artCy = (ART_BBOX.y0 + ART_BBOX.y1) / 2;

// Builds a <g transform=...> that centers the art group inside a square
// `canvas`x`canvas` viewBox, scaled to fill `fillFrac` of the canvas.
function centeredArtGroup(canvas, fillFrac) {
  const scale = Math.min((canvas * fillFrac) / artW, (canvas * fillFrac) / artH);
  const tx = canvas / 2 - scale * artCx;
  const ty = canvas / 2 - scale * artCy;
  return `<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${SCOOP_BUCKET_GROUP}</g>`;
}

// Foreground-only layer for Android adaptive icons: transparent background,
// art confined to the ~66/108 safe zone (61% of canvas) so no launcher mask
// (circle, squircle, rounded square) clips it.
function foregroundSvg(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 108 108" fill="none" xmlns="http://www.w3.org/2000/svg">
    ${centeredArtGroup(108, 0.61)}
  </svg>`;
}

// Legacy flat icon (pre-API26 launchers + the round variant): solid cream
// background behind the same art, filling more of the canvas since there's
// no adaptive mask to worry about clipping it.
function legacyIconSvg(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 108 108" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="108" height="108" fill="${ICON_BG}"/>
    ${centeredArtGroup(108, 0.82)}
  </svg>`;
}

// Full title-screen scene (sky/clouds/sun/lawn/fence/house/dog/scoop/bucket),
// copied verbatim from svgTitleIllustration() in index.html, reused as-is for
// the splash screen with preserveAspectRatio="slice" so it fills whatever
// aspect ratio the device screen is, exactly like it does in-game.
function splashSvg(w, h) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="titleSkyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#94c9e8"/>
        <stop offset="56%" stop-color="#cbe7f6"/>
        <stop offset="100%" stop-color="#e3f2fa"/>
      </linearGradient>
      <linearGradient id="titleLawnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#87bc64"/>
        <stop offset="45%" stop-color="#75ab53"/>
        <stop offset="100%" stop-color="#5d913f"/>
      </linearGradient>
    </defs>
    <rect width="800" height="430" fill="url(#titleSkyGrad)"/>
    <circle cx="526" cy="242" r="30" fill="#fae07d" stroke="#d9ae43" stroke-width="2.5"/>
    <g fill="#f7fcff" opacity="0.92">
      <ellipse cx="145" cy="255" rx="56" ry="18"/>
      <ellipse cx="182" cy="246" rx="34" ry="16"/>
      <ellipse cx="292" cy="222" rx="44" ry="15"/>
      <ellipse cx="324" cy="215" rx="26" ry="13"/>
      <ellipse cx="645" cy="264" rx="52" ry="17"/>
      <ellipse cx="680" cy="255" rx="32" ry="15"/>
      <ellipse cx="436" cy="186" rx="36" ry="12"/>
    </g>
    <path d="M-20 392c140-26 280-28 420-12 140 16 280 12 420-18v440H-20V392Z" fill="#92c272"/>
    <rect x="-20" y="408" width="840" height="410" fill="url(#titleLawnGrad)"/>
    <g opacity="0.14" fill="#ffffff">
      <rect x="-20" y="438" width="840" height="26"/>
      <rect x="-20" y="492" width="840" height="28"/>
      <rect x="-20" y="550" width="840" height="32"/>
      <rect x="-20" y="616" width="840" height="36"/>
      <rect x="-20" y="692" width="840" height="40"/>
    </g>
    <g stroke="#4f3b26" stroke-width="2">
      <rect x="-10" y="366" width="820" height="7" fill="#b48d5e"/>
      <rect x="-10" y="394" width="820" height="7" fill="#b48d5e"/>
      <rect x="10" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="34" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="58" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="82" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="106" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="130" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="154" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="178" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="202" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="226" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="250" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="274" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="298" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="486" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="510" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="534" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="558" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="582" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="606" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="630" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="654" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="678" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="702" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="726" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="750" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
      <rect x="774" y="352" width="16" height="60" rx="2" fill="#cfa97b"/>
    </g>
    <g>
      <rect x="318" y="324" width="164" height="90" rx="3" fill="#f4ecd8" stroke="#2c352c" stroke-width="2.6"/>
      <polygon points="304,328 400,276 496,328" fill="#b6523b" stroke="#2c352c" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="448" y="284" width="18" height="28" fill="#853927" stroke="#2c352c" stroke-width="2.2"/>
      <rect x="383" y="356" width="34" height="58" rx="2" fill="#7d5333" stroke="#2c352c" stroke-width="2.2"/>
      <circle cx="409" cy="387" r="2.6" fill="#f3d48a"/>
      <rect x="336" y="350" width="32" height="28" rx="2" fill="#cfe6f5" stroke="#2c352c" stroke-width="2.2"/>
      <line x1="352" y1="350" x2="352" y2="378" stroke="#2c352c" stroke-width="1.6"/>
      <line x1="336" y1="364" x2="368" y2="364" stroke="#2c352c" stroke-width="1.6"/>
      <rect x="432" y="350" width="32" height="28" rx="2" fill="#cfe6f5" stroke="#2c352c" stroke-width="2.2"/>
      <line x1="448" y1="350" x2="448" y2="378" stroke="#2c352c" stroke-width="1.6"/>
      <line x1="432" y1="364" x2="464" y2="364" stroke="#2c352c" stroke-width="1.6"/>
      <path d="M372 414h56l8 16h-72l8-16Z" fill="#d9d1bf" stroke="#6f6758" stroke-width="1.6"/>
    </g>
    <ellipse cx="330" cy="496" rx="44" ry="11" fill="rgba(30,48,22,0.22)"/>
    <g>
      <path d="M359 472c13-8 18-18 14-29" stroke="#a66c33" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="330" cy="476" rx="30" ry="20" fill="#d89f5a" stroke="#3b2615" stroke-width="2.6"/>
      <rect x="309" y="484" width="10" height="17" rx="4.5" fill="#d89f5a" stroke="#3b2615" stroke-width="2.2"/>
      <rect x="338" y="484" width="10" height="17" rx="4.5" fill="#d89f5a" stroke="#3b2615" stroke-width="2.2"/>
      <circle cx="316" cy="448" r="22" fill="#e5b06a" stroke="#3b2615" stroke-width="2.6"/>
      <ellipse cx="295" cy="449" rx="7.5" ry="13.5" fill="#a66c33" stroke="#3b2615" stroke-width="2.2"/>
      <ellipse cx="336" cy="449" rx="7.5" ry="13.5" fill="#a66c33" stroke="#3b2615" stroke-width="2.2"/>
      <circle cx="308.5" cy="445" r="3.1" fill="#2c1d11"/>
      <circle cx="323.5" cy="445" r="3.1" fill="#2c1d11"/>
      <ellipse cx="316" cy="454" rx="5.4" ry="3.8" fill="#2c1d11"/>
      <path d="M310 460c3.2 3 8.8 3 12 0" stroke="#3b2615" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M303 468h26" stroke="#c44536" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="316" cy="472.5" r="3.4" fill="#f5d57a" stroke="#5c4212" stroke-width="1.4"/>
    </g>
    ${SCOOP_BUCKET_GROUP}
    <circle cx="256" cy="468" r="3.5" fill="#f6d55c"/>
    <circle cx="268" cy="478" r="2.8" fill="#fff8de"/>
    <circle cx="552" cy="462" r="3.5" fill="#f6d55c"/>
    <circle cx="566" cy="474" r="2.8" fill="#fff8de"/>
    <circle cx="176" cy="492" r="3.5" fill="#fff8de"/>
    <circle cx="634" cy="496" r="3.5" fill="#f6d55c"/>
  </svg>`;
}

const ICON_SIZES = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const FOREGROUND_SIZES = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
const SPLASH_PORT = { mdpi: [320, 480], hdpi: [480, 720], xhdpi: [640, 960], xxhdpi: [960, 1440], xxxhdpi: [1280, 1920] };
const SPLASH_LAND = { mdpi: [480, 320], hdpi: [720, 480], xhdpi: [960, 640], xxhdpi: [1440, 960], xxxhdpi: [1920, 1280] };

async function writePng(svg, outPath) {
  await sharp(Buffer.from(svg)).png().toFile(outPath);
  console.log('wrote', outPath);
}

async function main() {
  for (const [density, size] of Object.entries(ICON_SIZES)) {
    await writePng(legacyIconSvg(size), path.join(RES_DIR, `mipmap-${density}`, 'ic_launcher.png'));
    await writePng(legacyIconSvg(size), path.join(RES_DIR, `mipmap-${density}`, 'ic_launcher_round.png'));
  }
  for (const [density, size] of Object.entries(FOREGROUND_SIZES)) {
    await writePng(foregroundSvg(size), path.join(RES_DIR, `mipmap-${density}`, 'ic_launcher_foreground.png'));
  }
  for (const [density, [w, h]] of Object.entries(SPLASH_PORT)) {
    await writePng(splashSvg(w, h), path.join(RES_DIR, `drawable-port-${density}`, 'splash.png'));
  }
  for (const [density, [w, h]] of Object.entries(SPLASH_LAND)) {
    await writePng(splashSvg(w, h), path.join(RES_DIR, `drawable-land-${density}`, 'splash.png'));
  }
  // Default (non-densitized) fallback bucket matches the land-mdpi canvas size
  await writePng(splashSvg(480, 320), path.join(RES_DIR, 'drawable', 'splash.png'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
