// Gör om next_recorders PNG-bilder till WebP i det här repot.
// Kör:  node tools/convert.js "<sökväg till next_recorder\shots>"
// Hoppar över bilder som redan finns och är nyare än originalet.
// Kräver sharp:  npm install sharp
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SRC = path.resolve(process.argv[2] || '');
const DST = path.resolve(__dirname, '..');
const SIZE = 320;      // px, korten zoomas 1.45x så 320 räcker
const QUALITY = 80;

if (!process.argv[2] || !fs.existsSync(SRC)) {
  console.error('Ange sökvägen till next_recorder/shots');
  process.exit(1);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.png$/i.test(e.name) ? [p] : [];
  });
}

(async () => {
  const files = walk(SRC);
  let done = 0, skipped = 0, inBytes = 0, outBytes = 0;
  for (const file of files) {
    const rel = path.relative(SRC, file).replace(/\.png$/i, '.webp');
    const out = path.join(DST, rel);
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(file).mtimeMs) { skipped++; continue; }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await sharp(file)
      .resize(SIZE, SIZE, { fit: 'inside', kernel: 'lanczos3' })
      .webp({ quality: QUALITY, alphaQuality: 90, effort: 6, smartSubsample: true })
      .toFile(out);
    inBytes += fs.statSync(file).size;
    outBytes += fs.statSync(out).size;
    if (++done % 250 === 0) console.log(`${done}/${files.length}`);
  }
  const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
  console.log(`Klar: ${done} gjorda, ${skipped} fanns redan. ${mb(inBytes)} -> ${mb(outBytes)}`);
})();
