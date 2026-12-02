// Turns the public-domain portraits in sources/portraits into "printed plates":
// warm ink on pure.wise paper, with soft edges. Usage: node tools/portraits.mjs
import sharp from "sharp";

const W = 900, H = 1125;
const INK = [24, 21, 20];
const JOBS = [
  { id: "marcus-aurelius", src: "sources/portraits/marcus-aurelius.jpg", fit: "cover", pos: "top", gamma: 1.15, vignette: 0.62, contrast: 1.15 },
  { id: "seneca", src: "sources/portraits/seneca.png", fit: "contain", pad: 0.1, gamma: 0.95, vignette: 0, contrast: 1.0 },
  { id: "epictetus", src: "sources/portraits/epictetus.jpg", fit: "cover", pos: "top", extract: { left: 0, top: 90, width: 1200, height: 1500 }, gamma: 1.0, vignette: 0.75, contrast: 1.1 },
];

const paper = await sharp("assets/textures/card.webp").resize(W, H, { fit: "cover" }).removeAlpha().raw().toBuffer();

for (const j of JOBS) {
  let img = sharp(j.src).flatten({ background: "#ffffff" });
  if (j.extract) img = sharp(await img.extract(j.extract).png().toBuffer());
  if (j.fit === "contain") {
    const iw = Math.round(W * (1 - 2 * j.pad)), ih = Math.round(H * (1 - 2 * j.pad));
    img = sharp(await img.resize(iw, ih, { fit: "contain", background: "#ffffff" }).png().toBuffer())
      .extend({ top: Math.round((H - ih) / 2), bottom: H - ih - Math.round((H - ih) / 2), left: Math.round((W - iw) / 2), right: W - iw - Math.round((W - iw) / 2), background: "#ffffff" });
  } else img = img.resize(W, H, { fit: "cover", position: j.pos });
  const lum = await sharp(await img.png().toBuffer()).grayscale().normalise().linear(j.contrast, -(j.contrast - 1) * 128).raw().toBuffer();
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let L = Math.min(1, Math.max(0, lum[i] / 255)) ** j.gamma;
    if (j.vignette) { // fade to paper towards the edges
      const dx = (x / W - 0.5) / 0.5, dy = (y / H - 0.45) / 0.55;
      const d = Math.sqrt(dx * dx * 1.1 + dy * dy);
      const f = Math.min(1, Math.max(0, (d - j.vignette) / (1.02 - j.vignette)));
      L = L + (1 - L) * f * f;
    }
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(INK[c] + (paper[i * 3 + c] - INK[c]) * L);
  }
  const plate = sharp(out, { raw: { width: W, height: H, channels: 3 } });
  await plate.clone().webp({ quality: 74 }).toFile(`assets/portraits/${j.id}.webp`);
  await plate.clone().jpeg({ quality: 76, mozjpeg: true }).toFile(`assets/portraits/${j.id}.jpg`);
  console.log("plate", j.id);
}
