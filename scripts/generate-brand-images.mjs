// Run from the project root after changing the logo or hero photo.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const FG = "#F6F4F0";

// The wordmark in the 1000px artwork is centered at (499, 465).
// Leave extra space for launchers that crop to a circle or squircle.
for (const [name, size, crop] of [
  ["icon", 128, 700],
  ["apple-icon", 180, 780],
  ["pwa-192", 192, 780],
  ["pwa-512", 512, 780],
  ["pwa-maskable", 512, 880],
]) {
  const image = sharp("public/logo.png")
    .extract({ left: 499 - crop / 2, top: 465 - crop / 2, width: crop, height: crop })
    .resize(size, size);

  if (name === "icon") {
    const mask = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 32 32"><rect width="32" height="32" rx="10"/></svg>',
    );
    image.ensureAlpha().composite([{ input: mask, blend: "dest-in" }]);
  } else {
    image.removeAlpha();
  }
  await image.png()
    .toFile(`public/${name}.png`);
}

// A single PNG-backed ICO for browsers that request /favicon.ico directly.
const favicon = await sharp("public/icon.png").resize(32).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // ICO
header.writeUInt16LE(1, 4); // one image
header[6] = header[7] = 32;
header.writeUInt16LE(1, 10); // planes
header.writeUInt16LE(32, 12); // RGBA
header.writeUInt32LE(favicon.length, 14);
header.writeUInt32LE(header.length, 18);
await writeFile("public/favicon.ico", Buffer.concat([header, favicon]));

// --- OG image: hero photo + gradient + wordmark + tagline ---
const W = 1200;
const H = 630;

const hero = await sharp("public/images/gloss-portrait.png")
  .resize(W, H, { fit: "cover" })
  .toBuffer();

const overlaySvg = Buffer.from(`
  <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="g" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="rgba(20,16,12,0.65)"/>
        <stop offset="55%" stop-color="rgba(20,16,12,0.05)"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <text x="64" y="${H - 110}" font-family="Arial, sans-serif" font-weight="700"
      font-size="72" letter-spacing="-3" fill="${FG}">theoo</text>
    <text x="64" y="${H - 60}" font-family="Arial, sans-serif" font-size="34"
      fill="${FG}">The Mood Lip Gloss — Effortless, like you!</text>
  </svg>
`);

await sharp(hero)
  .composite([{ input: overlaySvg }])
  .png()
  .toFile("public/og-image.png");

console.log("og-image.png done");
