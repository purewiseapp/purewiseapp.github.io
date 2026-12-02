// Checks the PDF: page count, bookmarks, internal links (each must land on a page) and renders sample pages.
// Usage: node tools/check-pdf.mjs [outDirForPreviews]
import * as mupdf from "mupdf";
import fs from "node:fs";
const doc = mupdf.Document.openDocument(fs.readFileSync(process.env.PDF || "private/The-pure-wise-Handbook.pdf"), "application/pdf");
const n = doc.countPages();
console.log("pages:", n);
const outline = doc.loadOutline() || [];
const flat = (items, d = 0) => items.flatMap((o) => [{ title: o.title, page: o.page, d }, ...flat(o.down || [], d + 1)]);
const ol = flat(outline);
console.log("bookmarks:", ol.length);
console.log(ol.map((o) => "  ".repeat(o.d) + o.title + " → p." + (o.page + 1)).join("\n"));
let internal = 0, broken = 0, external = 0;
for (let i = 0; i < n; i++) {
  for (const l of doc.loadPage(i).getLinks()) {
    if (l.isExternal()) { external++; continue; }
    internal++;
    const dest = doc.resolveLink(l);
    if (dest == null || dest < 0 || dest >= n) { broken++; console.log("BROKEN link on page", i + 1, l.getURI()); }
  }
}
console.log(`internal links: ${internal}, broken: ${broken}, external links: ${external}`);
const out = process.argv[2];
if (out) for (const i of [0, 1, 2, 3, 4, 6, n - 6].filter((x) => x >= 0 && x < n)) {
  const pix = doc.loadPage(i).toPixmap(mupdf.Matrix.scale(0.9, 0.9), mupdf.ColorSpace.DeviceRGB, false, true);
  fs.writeFileSync(`${out}/pdf_p${i + 1}.png`, pix.asPNG());
}
