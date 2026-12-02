// Builds QUOTES_VERIFICATION.md from content/handbook.json (single source of truth).
// Run after tools/verify.mjs has passed:  node tools/verification.mjs
import fs from "node:fs";

const data = JSON.parse(fs.readFileSync("content/handbook.json", "utf8"));
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const rows = [];
let n = 0;
for (const ch of data.chapters) for (const q of ch.quotes || []) {
  n++;
  rows.push(`| ${n} | ${ch.number}. ${cell(ch.title)} | ${cell(q.text)} | ${cell(q.original)} | ${q.author} | *${q.work}* ${q.reference} | ${q.translator} | [source](${q.source_url}) | ${q.adapted ? "adapted" + (q.adaptation_note ? ": " + cell(q.adaptation_note) : "") : "exact"} |`);
}

const md = `# Quotes verification — The pure.wise Handbook

Every quote in the Handbook is listed here, with the translator's exact wording and the public-domain source it was checked against.

- **exact** = the displayed text is word for word the translator's text.
- **adapted** = light change for readability; meaning unchanged. The app shows "adapted from …" and the original wording behind the "Original translation" toggle.
- Quotes were checked by downloading the source text and matching the \`original\` field automatically (\`node tools/verify.mjs\`), then reading the surrounding passage by hand.
- Seneca section numbers (e.g. 9.9) were cross-checked against the Latin text on Latin Wikisource (*Epistulae morales ad Lucilius*, Liber I).
- Epictetus is cited by book and chapter of the *Discourses* (2.22 = Book 2, Chapter 22, "On friendship").

## Translations used

| Author | Work | Translator | Public-domain source |
|---|---|---|---|
| Marcus Aurelius | *Meditations* (*The Thoughts of the Emperor Marcus Aurelius Antoninus*, 1862) | George Long | [Wikisource](https://en.wikisource.org/wiki/The_Thoughts_of_the_Emperor_Marcus_Aurelius_Antoninus) · [Project Gutenberg #15877](https://www.gutenberg.org/ebooks/15877) |
| Seneca | *Moral Letters to Lucilius* (Loeb, 1917–1925) | Richard M. Gummere | [Wikisource](https://en.wikisource.org/wiki/Moral_letters_to_Lucilius) |
| Seneca | *On Anger*, *On the Firmness of the Wise Man*, *On the Shortness of Life* (*Minor Dialogues*, 1889) | Aubrey Stewart | [Project Gutenberg #64576](https://www.gutenberg.org/ebooks/64576) |
| Epictetus | *Discourses* and *Enchiridion* (1877) | George Long | [Wikisource](https://en.wikisource.org/wiki/The_Discourses_of_Epictetus;_with_the_Encheiridion_and_Fragments) · [Project Gutenberg #10661](https://www.gutenberg.org/ebooks/10661) |

## All quotes (${n})

| # | Chapter | Quote as displayed | Original wording | Author | Work + reference | Translator | Source | Exact / adapted |
|---|---|---|---|---|---|---|---|---|
${rows.join("\n")}
`;
fs.writeFileSync("QUOTES_VERIFICATION.md", md);
console.log("QUOTES_VERIFICATION.md written:", n, "quotes");
