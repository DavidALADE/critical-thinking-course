// Fails if any practice question breaks a quality rule a machine can test.
// Run: node scripts/check-content.mjs [file]
import { readFileSync } from "node:fs";

const file = process.argv[2] || new URL("../content/practice.json", import.meta.url);
const content = JSON.parse(readFileSync(file, "utf8"));
const GAMES = ["crowd", "shop", "dive", "gap", "ask"];
const MAX_STEM_WORDS = 60;
const MIN_PER_GAME = 7;
const errors = [];
const err = (where, message) => errors.push(`${where}: ${message}`);
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;
const ids = new Set();
const all = [];

for (const extra of Object.keys(content).filter((g) => !GAMES.includes(g))) err(extra, "is not a game");
for (const game of GAMES) {
  const list = content[game] || [];
  if (list.length < MIN_PER_GAME) err(game, `has only ${list.length} questions (needs ${MIN_PER_GAME})`);
  if (!list.some((q) => q.sound)) err(game, "needs at least one claim that holds up");
  for (const q of list) {
    const where = `${game} ${q.id}`;
    all.push(q);
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(q.id || "")) err(where, "id won't be accepted by the score counter");
    if (ids.has(q.id)) err(where, "duplicate id");
    ids.add(q.id);
    if (q.type !== "choice") err(where, "must be multiple choice");
    if (![1, 2, 3].includes(q.difficulty)) err(where, "difficulty must be 1, 2 or 3");
    if (typeof q.sound !== "boolean") err(where, "sound must be true or false");
    if (!q.prompt) err(where, "missing prompt");
    if (!q.takeaway) err(where, "missing takeaway");
    if (!q.stem || words(q.stem) > MAX_STEM_WORDS) err(where, `stem is ${words(q.stem)} words (1 to ${MAX_STEM_WORDS})`);
    if (/\b(skill|move) \d/i.test(JSON.stringify(q))) err(where, "mentions a numbered skill, which learners no longer see");
    if (q.fictional !== true && !(q.sources || []).length) err(where, "real-world case needs a source");
    for (const s of q.sources || []) if (!/^https:\/\//.test(s.url)) err(where, `source must be https: ${s.url}`);
    const options = q.options || [];
    if (options.length < 2 || options.length > 4) err(where, `needs 2 to 4 options, has ${options.length}`);
    if (options.filter((o) => o.correct === true).length !== 1) err(where, "needs exactly one right answer");
    if (new Set(options.map((o) => o.id)).size !== options.length) err(where, "duplicate option ids");
    if (new Set(options.map((o) => (o.text || "").trim().toLowerCase())).size !== options.length) err(where, "two options have the same text");
    for (const o of options) {
      if (!/^[A-Za-z0-9]{1,4}$/.test(o.id || "")) err(where, `option id ${o.id} won't be accepted by the score counter`);
      if (!o.text) err(where, `option ${o.id} has no text`);
      if (words(o.feedback) < 4) err(where, `option ${o.id} needs feedback that explains`);
    }
  }
  console.log(
    `${game}: ${list.length} questions, ${list.filter((q) => q.sound).length} hold up, levels ${[1, 2, 3].map((l) => list.filter((q) => q.difficulty === l).length).join("/")}`,
  );
}

// People good at tests guess from where an answer sits or how long it is. Neither should pay off.
const choice = all.filter((q) => (q.options || []).length > 2 && q.options.some((o) => o.correct));
const share = (test) => choice.filter(test).length / choice.length;
const right = (q) => q.options.find((o) => o.correct).text.length;
const longest = share((q) => right(q) === Math.max(...q.options.map((o) => o.text.length)));
const shortest = share((q) => right(q) === Math.min(...q.options.map((o) => o.text.length)));
if (longest > 0.45) err("all", `the right answer is the longest in ${Math.round(longest * 100)}% (max 45%)`);
if (shortest > 0.45) err("all", `the right answer is the shortest in ${Math.round(shortest * 100)}% (max 45%)`);
for (const p of [0, 1, 2, 3]) if (share((q) => q.options[p]?.correct) > 0.5) err("all", `more than half the right answers sit in place ${p + 1}`);
console.log(`all: ${all.length} questions, right answer longest in ${Math.round(longest * 100)}%, shortest in ${Math.round(shortest * 100)}%`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log("Content checks passed.");
