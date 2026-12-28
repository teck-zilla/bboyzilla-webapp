import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, 'assets', 'images');
const ICONS_DIR = path.join(ROOT, 'assets', 'icons');
const COVER_FILES = ['bboyzilla1.jpg', 'bboyzilla2.jpg', 'bboyzilla3.jpg'];
const ICON_SOURCE = path.join(IMAGES_DIR, 'teckzilla6-removebg-preview.png');
const MAX_COVER_SIZE = 720;

function createIconBackdropSvg({ size, rounded = false }) {
  const rx = rounded ? Math.round(size * 0.22) : 0;

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="rimGlow" cx="50%" cy="48%" r="54%">
      <stop offset="0%" stop-color="#00e676" stop-opacity="0.48"/>
      <stop offset="58%" stop-color="#192231" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#0a0b0f" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${rx}" fill="#0a0b0f"/>
  <rect width="${size}" height="${size}" rx="${rx}" fill="url(#rimGlow)"/>
</svg>`.trim();
}

async function optimizeCovers() {
  console.log('Optimizing EP cover artwork...');
  let totalBefore = 0;
  let totalWebp = 0;
  let totalJpg = 0;

  for (const filename of COVER_FILES) {
    const jpgPath = path.join(IMAGES_DIR, filename);
    const webpPath = path.join(IMAGES_DIR, filename.replace(/\.jpg$/i, '.webp'));

    const inputBuffer = await fs.readFile(jpgPath);
    const meta = await sharp(inputBuffer).metadata();
    totalBefore += inputBuffer.length;

    const webpExists = await fs.access(webpPath).then(() => true).catch(() => false);
    if (meta.width <= MAX_COVER_SIZE && meta.height <= MAX_COVER_SIZE && webpExists) {
      const existingWebp = await fs.stat(webpPath);
      totalWebp += existingWebp.size;
      totalJpg += inputBuffer.length;
      console.log(`  ${filename}: already optimized (${meta.width}x${meta.height}), skipping re-encode`);
      continue;
    }

    const resized = sharp(inputBuffer).resize({
      width: MAX_COVER_SIZE,
      height: MAX_COVER_SIZE,
      fit: 'inside',
      withoutEnlargement: true
    });

    const webpBuffer = await resized.clone().webp({ quality: 82, effort: 5 }).toBuffer();
    const jpgBuffer = await resized
      .clone()
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toBuffer();

    await fs.writeFile(webpPath, webpBuffer);
    await fs.writeFile(jpgPath, jpgBuffer);

    totalWebp += webpBuffer.length;
    totalJpg += jpgBuffer.length;

    console.log(
      `  ${filename}: ${meta.width}x${meta.height} (${(inputBuffer.length / 1024).toFixed(
        1
      )} KB) -> WebP ${(webpBuffer.length / 1024).toFixed(1)} KB, JPG ${(
        jpgBuffer.length / 1024
      ).toFixed(1)} KB`
    );
  }

  console.log(
    `Total covers: ${(totalBefore / 1024).toFixed(1)} KB -> WebP ${(totalWebp / 1024).toFixed(
      1
    )} KB | JPG fallback ${(totalJpg / 1024).toFixed(1)} KB`
  );
}

async function generateIcons() {
  console.log('Generating PWA & Apple touch icons from teckzilla6-removebg-preview.png...');
  await fs.mkdir(ICONS_DIR, { recursive: true });

  const trimmed = await sharp(ICON_SOURCE).trim().png().toBuffer();

  const specs = [
    { file: 'icon-192.png', size: 192, paddingRatio: 0.08, rounded: false },
    { file: 'icon-512.png', size: 512, paddingRatio: 0.08, rounded: false },
    { file: 'icon-maskable-512.png', size: 512, paddingRatio: 0.16, rounded: false },
    { file: 'apple-touch-icon.png', size: 180, paddingRatio: 0.08, rounded: false }
  ];

  for (const spec of specs) {
    const backdrop = Buffer.from(createIconBackdropSvg(spec));
    const innerSize = Math.round(spec.size * (1 - spec.paddingRatio * 2));
    const portrait = await sharp(trimmed)
      .resize(innerSize, innerSize, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    const outPath = path.join(ICONS_DIR, spec.file);
    await sharp(backdrop)
      .composite([{ input: portrait, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toFile(outPath);

    const stat = await fs.stat(outPath);
    console.log(`  ${spec.file}: ${spec.size}x${spec.size} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

function buildIcoBuffer(entries) {
  // Standard ICO container with embedded PNG frames (supported by all modern browsers & OSes)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirEntries = [];
  let offset = 6 + entries.length * 16;

  for (const { size, buffer } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // Width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // Height
    entry.writeUInt8(0, 2); // Color palette
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(buffer.length, 8); // Image size
    entry.writeUInt32LE(offset, 12); // Image offset
    dirEntries.push(entry);
    offset += buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.buffer)]);
}

async function generateFavicons() {
  console.log('Generating favicons from teckzilla6-removebg-preview.png...');
  await fs.mkdir(ICONS_DIR, { recursive: true });

  const trimmed = await sharp(ICON_SOURCE).trim().png().toBuffer();
  const sizes = [16, 32, 48];
  const icoEntries = [];

  for (const size of sizes) {
    const innerSize = Math.max(12, Math.round(size * 0.92));
    const resized = await sharp(trimmed)
      .resize(innerSize, innerSize, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    const pngBuffer = await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      }
    })
      .composite([{ input: resized, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toBuffer();

    const fileName = `favicon-${size}x${size}.png`;
    await fs.writeFile(path.join(ICONS_DIR, fileName), pngBuffer);
    icoEntries.push({ size, buffer: pngBuffer });
    console.log(`  ${fileName}: ${size}x${size} (${(pngBuffer.length / 1024).toFixed(1)} KB)`);
  }

  const icoBuffer = buildIcoBuffer(icoEntries);
  await fs.writeFile(path.join(ROOT, 'favicon.ico'), icoBuffer);
  console.log(`  favicon.ico: 16/32/48 multi-size (${(icoBuffer.length / 1024).toFixed(1)} KB)`);
}

await optimizeCovers();
await generateIcons();
await generateFavicons();
console.log('Asset optimization complete.');
