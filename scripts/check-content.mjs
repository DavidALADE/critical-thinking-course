// Fails if a practice or level 2 case can't be played, or gives its answer away.
// Run: node scripts/check-content.mjs [file]
import { readFileSync } from "node:fs";
import { SKILLS } from "../js/questions.js";

const content = JSON.parse(readFileSync(process.argv[2] || new URL("../content/rounds.json", import.meta.url), "utf8"));
const GAMES = ["crowd", "shop", "dive", "gap", "ask"];
const errors = [];
const ids = new Set();

const RULES = {
  crowd(c, err) {
    if (c.sides?.length !== 2 || c.values?.some((v) => v.length !== 6)) return err("needs two sides of six people");
    if (c.asks?.length !== 3 || c.asks.filter((a) => a.key).length !== 1) return err("needs three questions, one of them the key");
    const yes = (a) => a.who.map((w) => [...w].filter((x) => x === "1").length);
    for (const a of c.asks) {
      if (a.who.some((w) => !/^[01]{6}$/.test(w))) err(`"${a.q}" needs six answers a side`);
      const gap = Math.abs(yes(a)[0] - yes(a)[1]);
      if (a.key && !c.sound ? gap < 3 : gap > 0)
        err(`"${a.q}" ${a.key && !c.sound ? "should clearly differ between the sides" : "should be the same on both sides"}`);
    }
    if (!c.means) err("needs what the shirt numbers mean");
    if (!c.sound) {
      // The key question must fully explain the numbers, or the answer isn't true.
      const key = c.asks.find((a) => a.key);
      const by = { 0: new Set(), 1: new Set() };
      c.values.forEach((side, s) => side.forEach((v, i) => by[key.who[s][i]].add(v)));
      if (by[0].size !== 1 || by[1].size !== 1) err("the key question doesn't explain the numbers");
    }
  },
  shop(c, err) {
    if (!(c.dials?.length >= 2 && c.dials.length <= 3)) return err("needs two or three lines");
    for (const d of c.dials) {
      if (!(d.set.length >= 2 && d.set.length <= 3)) err(`"${d.name}" needs two or three settings`);
      if (d.breaks?.[0]) err(`"${d.name}" has a best deal that makes the sign false`);
    }
    // Otherwise the worst on every line would always win.
    if (!c.dials.some((d) => d.breaks?.[d.set.length - 1])) err("needs a line where the worst deal makes the sign false");
  },
  dive(c, err) {
    if (c.sources?.length !== 3 || c.sources.filter((s) => s.key).length !== 1) err("needs three sources, one of them the key");
    if (!Array.isArray(c.wrong) || c.wrong.some((w) => !c.post[w])) err("wrong words must be in the post");
    if (c.sound !== (c.wrong.length === 0)) err("holds up only if no words are wrong");
  },
  gap(c, err) {
    if (c.blocks?.length !== 3 || c.blocks.some((b) => !b.t || !b.s || !b.after)) err("needs three blocks, each with a suppose and an after");
    if (c.sound !== !c.blocks.some((b) => b.needed)) err("holds up only if no block is needed");
    for (const b of c.blocks) if (!b.after.startsWith(b.needed ? "Down it came. " : "Still standing. ")) err(`"${b.t}" has the wrong kind of after`);
  },
  ask(c, err) {
    if (!(c.lines?.length >= 3 && c.lines.length <= 4)) err("needs three or four lines");
    if (c.lines.some((l) => !!l.push === !!l.need)) err("each line either pushes or is needed");
    if (c.sound !== !c.lines.some((l) => l.push)) err("holds up only if no line pushes");
    if (!c.thin || !c.good || (!c.sound && !c.pushed)) err("needs the AI's replies");
  },
};

for (const game of [...GAMES, "mix"]) {
  const list = content[game] || [];
  for (const c of list) {
    const err = (m) => errors.push(`${game} ${c.id}: ${m}`);
    if (!/^[a-z0-9-]{1,40}$/.test(c.id || "") || ids.has(c.id)) err("needs its own short id");
    ids.add(c.id);
    if (typeof c.sound !== "boolean") err("sound must be true or false");
    if (!c.why) err("needs a why");
    if (game === "mix" ? !c.claim || !GAMES.includes(c.game) : ![1, 2, 3].includes(c.difficulty))
      err(game === "mix" ? "needs a claim and a game" : "difficulty must be 1, 2 or 3");
    RULES[c.game || game]?.(c, err);
  }
  const sound = list.filter((c) => c.sound).length;
  if (list.length < 3 || !sound || sound === list.length) errors.push(`${game}: needs at least three cases, with some that hold up and some that don't`);
  if (game === "mix")
    for (let i = 0; i < list.length; i += 5) {
      const set = list.slice(i, i + 5);
      const holds = set.filter((c) => c.sound).length;
      if (set.length < 5 || !holds || holds === 5) errors.push(`mix: set ${i / 5 + 1} needs five cases, with some that hold up and some that don't`);
    }
  console.log(`${game}: ${list.length} cases, ${sound} hold up`);
}

// docs/formats.md says what each game is built on, so its wording has to match the game's.
const plain = (t) => t.toLowerCase().replaceAll("’", "'");
const formats = plain(readFileSync(new URL("../docs/formats.md", import.meta.url), "utf8"));
for (const { question, name } of Object.values(SKILLS))
  for (const words of [`: ${question}\n`, `**Skill:** ${name}.`]) if (!formats.includes(plain(words))) errors.push(`docs/formats.md doesn't have "${words.trim()}"`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log("Content checks passed.");
