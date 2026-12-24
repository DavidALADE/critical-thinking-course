// Holds the styles to the design standard (docs/design.md). Run: npm run check
// The other half runs in tests/e2e.mjs, which measures contrast and tap targets on every screen it opens.
import { readdirSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("css/style.css").replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
const scripts = ["js", "js/games"].flatMap((d) =>
  readdirSync(new URL(`../${d}`, import.meta.url))
    .filter((f) => f.endsWith(".js"))
    .map((f) => `${d}/${f}`),
);
const code = Object.fromEntries([...scripts, "index.html"].map((p) => [p, read(p)]));
const allCode = Object.values(code).join("\n");
const problems = [];

const SPACES = [0, 4, 8, 12, 16, 20, 24, 40];
const WEIGHTS = ["400", "600", "800", "900"];
const end = css.indexOf("\n}");
const tokens = Object.fromEntries([...css.slice(0, end).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));

// 1. Values are named once, at the top, and used by name.
let line = css.slice(0, end).split("\n").length;
for (const text of css.slice(end).split("\n")) {
  const bad = (why) => problems.push(`css/style.css:${line} ${why}: ${text.trim().slice(0, 90)}`);
  const [, name, value] = text.match(/^\s*([\w-]+):\s*(.+?);?\s*$/) || [];
  if (name && !text.includes("url(")) {
    if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(value)) bad("a colour with no name");
    if (name === "font-size" && !value.includes("var(--")) bad("a type size off the scale");
    if (name === "font" && value !== "inherit" && !value.includes("var(--")) bad("a type size off the scale");
    if (name === "font-weight" && !/^\d+ \d+$/.test(value) && !WEIGHTS.includes(value)) bad(`a weight that isn't ${WEIGHTS.join(", ")}`);
    if (/radius$/.test(name) && !value.split(/\s+/).every((v) => /^(var\(--r-[a-z]+\)|50%|0)$/.test(v))) bad("a corner off the scale");
    if (/^(margin|padding|gap)/.test(name)) {
      const off = [...value.replace(/calc\([^;]*\)|max\([^;]*\)/g, "").matchAll(/(\d+)px/g)].find((m) => !SPACES.includes(+m[1]) && +m[1] > 2);
      if (off) bad(`a ${off[0]} space, not ${SPACES.join(", ")}`);
    }
    if (name === "transition" && /\d(m?s)\b/.test(value.replace(/\b0s\b/g, ""))) bad("a speed with no name");
  }
  line++;
}
for (const t of Object.keys(tokens)) if (!css.includes(`var(--${t}`)) problems.push(`--${t} is named and never used`);
for (const [, v] of css.matchAll(/var\(--([\w-]+)/g))
  if (!css.includes(`--${v}:`) && !allCode.includes(`--${v}`)) problems.push(`--${v} is used and never named`);

// 2. No styles left behind, and none hidden in the scripts.
const classes = new Set([...css.replace(/url\([^)]*\)|\d\.\d+/g, "").matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]));
for (const c of classes) {
  const stem = c.startsWith("c-") ? "c-" : c;
  if (!new RegExp(`(^|[^\\w-])${stem}${stem === "c-" ? "" : "($|[^\\w-])"}`, "m").test(allCode)) problems.push(`.${c} styles nothing`);
}
for (const [path, text] of Object.entries(code))
  for (const [style] of text.matchAll(/style="[^"]*(#[0-9a-f]{3,8}|color|font|margin|padding|radius)[^"]*"/gi))
    if (!text.includes(`<noscript><p ${style}`)) problems.push(`${path} has a style the stylesheet should hold: ${style}`);

// 3. Words are at least 7:1 on everything they sit on, and shapes that mean something at least 3:1.
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [light(tokens[a]), light(tokens[b])].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const PAIRS = [
  ["ink", ["wall", "paper", "off", "go", "send", "crowd", "crowd-pale", "shop-pale", "dive", "dive-pale", "gap", "gap-pale", "ask", "ask-pale", "day", "holds"], 7],
  ["ink", ["water-1", "water-2", "water-3", "water-4"], 7],
  ["paper", ["ink", "shop", "right", "wrong"], 7],
  ["ink-soft", ["wall", "paper"], 7],
  ["right", ["paper"], 7],
  ["wrong", ["paper"], 7],
];
for (const [word, grounds, least] of PAIRS)
  for (const g of grounds) if (ratio(word, g) < least) problems.push(`${word} on ${g} is ${ratio(word, g).toFixed(2)}:1, and needs ${least}:1`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Design: ${Object.keys(tokens).length} named values, ${classes.size} classes, all on the standard.`);
