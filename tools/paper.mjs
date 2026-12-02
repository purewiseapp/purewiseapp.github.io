// pure.wise paper generator — Node port of references/paper_ink_generator.py
// Same recipe as the TikTok images: embossed height map (coarse bumps + medium
// grain + fine grain) lit from the top-left, warm tone bright on the left and
// darker toward the right, soft light clouds, top/bottom falloff.
//
// The TikTok images are 3840 px wide and are seen on a phone ~3x smaller.
// To get the *same* visible grain we render at 2x the output size with the
// noise scales shrunk by 2/3, then downscale by 2 (same as the phone does).
//
// Usage: node tools/paper.mjs            -> writes every texture to assets/textures
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("assets/textures");
fs.mkdirSync(OUT, { recursive: true });

// --- seeded RNG (mulberry32) + Box-Muller normal -----------------------------
function makeRng(seed) {
  let a = seed >>> 0;
  const uni = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    let u = 0;
    while (u === 0) u = uni();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * uni());
  };
}

// noise(scale, blur): random field at 1/scale resolution, bicubic upscale,
// optional gaussian blur, normalised to ~[-1, 1]   (identical to the .py)
async function noise(rng, W, H, scale, blur) {
  const h = Math.max(2, Math.floor(H / scale));
  const w = Math.max(2, Math.floor(W / scale));
  const a = new Float32Array(w * h);
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < a.length; i++) {
    const v = rng();
    a[i] = v;
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  const u8 = Buffer.alloc(w * h);
  for (let i = 0; i < a.length; i++) u8[i] = Math.floor(((a[i] - mn) / (mx - mn)) * 255);
  let img = sharp(u8, { raw: { width: w, height: h, channels: 1 } })
    .resize(W, H, { kernel: "cubic", fit: "fill" });
  if (blur && blur >= 0.3) {
    // round-trip to apply blur after resize
    const buf = await img.extractChannel(0).raw().toBuffer();
    img = sharp(buf, { raw: { width: W, height: H, channels: 1 } }).blur(blur);
  }
  const raw = await img.extractChannel(0).raw().toBuffer();
  const out = new Float32Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = raw[i] / 127.5 - 1.0;
  return out;
}

const DAY = { left: [234, 231, 222], right: [176, 166, 152] };
// Evening: dark warm paper, same relief. Ivory ink is applied in CSS.
const NIGHT = { left: [104, 95, 84], right: [70, 63, 56], relief: 120 };
const NIGHT_CARD = { left: [122, 112, 99], right: [86, 78, 69], relief: 130 };

/**
 * Render a paper texture.
 * W,H   final size in px
 * k     grain scale vs. the 4K TikTok source as seen on a phone (1 = same look)
 */
async function paper({ W, H, seed = 11, tone = DAY, k = 1, gradientPow = 1.15, strength = 1.15 }) {
  const SS = 2; // supersampling
  const RW = W * SS, RH = H * SS;
  const f = (SS / 3) * k; // feature size factor (4K source viewed ~3x smaller)
  const rng = makeRng(seed);
  const n1 = await noise(rng, RW, RH, 90 * f, 6 * f);
  const n2 = await noise(rng, RW, RH, 24 * f, 2 * f);
  const n3 = await noise(rng, RW, RH, 7 * f, 0.8 * f);
  const n4 = await noise(rng, RW, RH, Math.max(1, 2 * f), 0.6 * f);
  const hmap = new Float32Array(RW * RH);
  for (let i = 0; i < hmap.length; i++) hmap[i] = 0.35 * n1[i] + 0.5 * n2[i] + 0.8 * n3[i] + 1.0 * n4[i];
  // clouds use the big scale relative to the *output* (soft light patches)
  const clouds = await noise(rng, RW, RH, Math.max(4, 220 * f), 30 * f);

  const rgb = Buffer.alloc(RW * RH * 3);
  const { left, right, relief } = tone;
  // relief: absolute brightness used for the embossed light (dark paper still shows grain)
  // shading gain: features are f times smaller, so gradients are 1/f larger.
  const gain = 1.9 * f * strength;
  for (let y = 0; y < RH; y++) {
    const yy = y / (RH - 1);
    const edge = Math.max(0, Math.abs(yy - 0.5) * 2 - 0.55) ** 2;
    const fall = 1 - 0.25 * edge;
    for (let x = 0; x < RW; x++) {
      const i = y * RW + x;
      // np.gradient: central differences, one-sided at the borders
      const xl = x > 0 ? hmap[i - 1] : hmap[i], xr = x < RW - 1 ? hmap[i + 1] : hmap[i];
      const yu = y > 0 ? hmap[i - RW] : hmap[i], yd = y < RH - 1 ? hmap[i + RW] : hmap[i];
      const gx = (xr - xl) / (x > 0 && x < RW - 1 ? 2 : 1);
      const gy = (yd - yu) / (y > 0 && y < RH - 1 ? 2 : 1);
      const shade = -(gx + gy) * gain;
      const t = Math.min(1, Math.max(0, x / (RW - 1))) ** gradientPow;
      const mul = (1 + 0.05 * clouds[i]) * fall;
      const dither = (((i * 2654435761) >>> 0) / 4294967296 - 0.5) * 1.2;
      for (let c = 0; c < 3; c++) {
        const base = left[c] * (1 - t) + right[c] * t;
        const v = relief
          ? base * mul + relief * 0.3 * shade * mul
          : base * mul * (1 + 0.3 * shade);
        rgb[i * 3 + c] = Math.max(0, Math.min(255, Math.round(v + dither)));
      }
    }
  }
  return sharp(rgb, { raw: { width: RW, height: RH, channels: 3 } })
    .resize(W, H, { kernel: "lanczos3" });
}

async function save(img, name, { webp = 62, jpg = 74, avif = false } = {}) {
  const buf = await img.png().toBuffer();
  await sharp(buf).webp({ quality: webp, effort: 6 }).toFile(path.join(OUT, name + ".webp"));
  await sharp(buf).jpeg({ quality: jpg, mozjpeg: true }).toFile(path.join(OUT, name + ".jpg"));
  if (avif) await sharp(buf).avif({ quality: 50 }).toFile(path.join(OUT, name + ".avif"));
  const s = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + "KB";
  console.log(name, s(name + ".webp"), s(name + ".jpg"));
}

const only = process.argv[2];
const jobs = {
  // full-screen page background, portrait phones (cover)
  "paper-portrait": () => paper({ W: 1290, H: 2796, seed: 11 }),
  "paper-portrait-night": () => paper({ W: 1290, H: 2796, seed: 11, tone: NIGHT, strength: 1.0 }),
  // desktop / landscape background (public site)
  "paper-landscape": () => paper({ W: 2560, H: 1440, seed: 12, k: 0.75 }),
  "paper-landscape-night": () => paper({ W: 2560, H: 1440, seed: 12, k: 0.75, tone: NIGHT, strength: 1.0 }),
  // quote card: 16:10 sheet like the TikTok frames
  "card": () => paper({ W: 1200, H: 760, seed: 21 }),
  "card-night": () => paper({ W: 1200, H: 760, seed: 21, tone: NIGHT_CARD, strength: 1.0 }),
};
for (const [name, fn] of Object.entries(jobs)) {
  if (only && only !== name) continue;
  const t = Date.now();
  await save(await fn(), name, name.includes("night") ? { webp: 82, jpg: 84 } : {});
  console.log("  ", ((Date.now() - t) / 1000).toFixed(1) + "s");
}
