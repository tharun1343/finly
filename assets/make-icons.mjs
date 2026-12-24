// Renders the one Finly icon (src/logo.js) into every Android, web and email size. Run: node assets/make-icons.mjs
import sharp from 'sharp';
import { writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { logoSVG } from '../src/logo.js';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const res = at('../android/app/src/main/res/'), pub = at('../public/');
const BG = '#070708';
const png = (svg, size, file) => sharp(Buffer.from(svg), { density:144 }).resize(size, size).png({ compressionLevel:9 }).toFile(file);
const square = logoSVG(), rounded = logoSVG({ rounded:true });

// Android: legacy icon (48dp) and the two adaptive layers (108dp, of which the middle 72dp is visible)
for(const [d, k] of Object.entries({ ldpi:.75, mdpi:1, hdpi:1.5, xhdpi:2, xxhdpi:3, xxxhdpi:4 })){
  const dir = `${res}mipmap-${d}/`;
  await png(rounded, Math.round(48 * k), dir + 'ic_launcher.png');
  await sharp(Buffer.from(square)).resize(Math.round(48 * k)).composite([{ input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${48 * k}" height="${48 * k}"><circle cx="${24 * k}" cy="${24 * k}" r="${24 * k}"/></svg>`), blend:'dest-in' }]).png().toFile(dir + 'ic_launcher_round.png');
  await png(logoSVG({ mark:false }), Math.round(108 * k), dir + 'ic_launcher_background.png');
  await png(logoSVG({ back:false, scale:.68 }), Math.round(108 * k), dir + 'ic_launcher_foreground.png');
}
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_mono" />
</adaptive-icon>
`;
for(const n of ['ic_launcher', 'ic_launcher_round']) writeFileSync(`${res}mipmap-anydpi-v26/${n}.xml`, adaptive);

// splash screens, one per size the project already has
for(const d of readdirSync(res).filter(x => x.startsWith('drawable') && existsSync(`${res}${x}/splash.png`))){
  const f = `${res}${d}/splash.png`, { width:w, height:h } = await sharp(f).metadata(), s = Math.round(Math.min(w, h) * .3);
  const logo = await sharp(Buffer.from(rounded)).resize(s, s).png().toBuffer();
  const out = await sharp({ create:{ width:w, height:h, channels:3, background:BG } }).composite([{ input:logo, gravity:'centre' }]).png({ compressionLevel:9 }).toBuffer();
  writeFileSync(f, out);
}
for(const n of ['splash.png', 'splash-dark.png']) await sharp({ create:{ width:2732, height:2732, channels:3, background:BG } })
  .composite([{ input: await sharp(Buffer.from(rounded)).resize(600, 600).png().toBuffer(), gravity:'centre' }]).png({ compressionLevel:9 }).toFile(at('./') + n);

// web + home-screen icons, favicon, email logo, and the sources @capacitor/assets expects
for(const s of [180, 192, 512]) await png(square, s, `${pub}icons/icon-${s}.png`);
writeFileSync(pub + 'favicon.svg', rounded);
await png(rounded, 192, pub + 'email-logo.png');
writeFileSync(at('./icon.svg'), square);
await png(square, 1024, at('./icon-only.png'));
await png(logoSVG({ mark:false }), 1024, at('./icon-background.png'));
await png(logoSVG({ back:false }), 1024, at('./icon-foreground.png'));
console.log('icons ready');
