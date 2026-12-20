// Fails if any drill breaks a quality rule a machine can test.
// Run: node scripts/check-content.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const index = JSON.parse(readFileSync(join(root, "content/index.json"), "utf8"));
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;
const MAX_STEM_WORDS = 80;
const SOUND_MIN = 0.15;
const SOUND_MAX = 0.3;
const MIN_PRACTICE = 20;

function checkDrill(d, where, { requireMeta = true } = {}) {
  if (!d.id) err(where, "missing id");
  if (!["choice", "text", "number"].includes(d.type)) err(where, `unknown type ${d.type}`);
  if (requireMeta) {
    if (![1, 2, 3].includes(d.difficulty)) err(where, "difficulty must be 1, 2 or 3");
    if (typeof d.sound !== "boolean") err(where, "sound must be true or false");
  }
  if (!d.stem) err(where, "missing stem");
  if (!d.prompt) err(where, "missing prompt");
  if (words(d.stem) > MAX_STEM_WORDS) err(where, `stem is ${words(d.stem)} words (max ${MAX_STEM_WORDS})`);
  if (d.fictional !== true && !(d.sources || []).length) err(where, "real-world case needs at least one source");
  for (const s of d.sources || []) if (!/^https:\/\//.test(s.url)) err(where, `source must be https: ${s.url}`);
  if (d.type === "choice") {
    const opts = d.options || [];
    if (opts.length < 3 || opts.length > 5) err(where, `needs 3 to 5 options, has ${opts.length}`);
    const right = opts.filter((o) => o.correct === true);
    if (right.length !== 1) err(where, `needs exactly one correct option, has ${right.length}`);
    const ids = opts.map((o) => o.id);
    if (new Set(ids).size !== ids.length) err(where, "duplicate option ids");
    for (const o of opts) {
      if (!o.text) err(where, `option ${o.id} has no text`);
      if (!o.feedback || words(o.feedback) < 6) err(where, `option ${o.id} needs real feedback, not a one-word verdict`);
    }
    const texts = opts.map((o) => o.text.trim().toLowerCase());
    if (new Set(texts).size !== texts.length) err(where, "two options have the same text");
  }
  if (d.type === "text") {
    if (!d.model) err(where, "text drill needs a model answer");
    if (!Array.isArray(d.checklist) || d.checklist.length < 2) err(where, "text drill needs a checklist of 2 or more points");
    if (!(d.passMark >= 1 && d.passMark <= (d.checklist || []).length)) err(where, "passMark must be between 1 and the checklist length");
  }
  if (d.type === "number") {
    if (typeof d.answer !== "number") err(where, "number drill needs a numeric answer");
    if (!d.feedback) err(where, "number drill needs feedback");
  }
}

const allIds = new Set();
for (const entry of index.moves.filter((m) => m.available)) {
  const move = JSON.parse(readFileSync(join(root, "content", entry.file), "utf8"));
  const w = move.id;
  if (move.id !== entry.id) err(w, `id ${move.id} does not match index ${entry.id}`);
  for (const k of ["title", "question", "why", "check", "mission"]) if (!move[k]) err(w, `missing ${k}`);
  if (!move.worked?.steps?.length) err(w, "missing worked example steps");
  checkDrill(move.cold, `${w} cold case`);
  checkDrill(move.halfWorked, `${w} half-worked`);
  if (!move.halfWorked?.steps?.length) err(w, "half-worked drill needs its solved steps");

  const subs = new Set(move.subskills.map((s) => s.id));
  const practice = move.drills.filter((d) => d.role !== "review");
  if (practice.length < MIN_PRACTICE) err(w, `only ${practice.length} practice drills (need ${MIN_PRACTICE})`);
  for (const d of move.drills) {
    const where = `${w} ${d.id}`;
    if (allIds.has(d.id)) err(where, "duplicate drill id");
    allIds.add(d.id);
    if (!subs.has(d.sub)) err(where, `unknown sub-skill ${d.sub}`);
    if (!d.takeaway) err(where, "missing takeaway");
    checkDrill(d, where);
  }
  for (const s of subs) {
    const n = move.drills.filter((d) => d.sub === s);
    if (n.length < 4) err(w, `sub-skill ${s} has only ${n.length} drills`);
  }
  const sound = move.drills.filter((d) => d.sound).length / move.drills.length;
  if (sound < SOUND_MIN || sound > SOUND_MAX) err(w, `sound cases are ${Math.round(sound * 100)}% (aim for 15% to 30%)`);
  const levels = [1, 2, 3].map((l) => move.drills.filter((d) => d.difficulty === l).length);
  if (levels.some((n) => n === 0)) err(w, `every difficulty level needs drills (got ${levels.join("/")})`);
  // The right answer shouldn't sit in the same position every time.
  const pos = move.drills.filter((d) => d.type === "choice").map((d) => d.options.findIndex((o) => o.correct));
  const top = Math.max(...[0, 1, 2, 3, 4].map((p) => pos.filter((x) => x === p).length));
  if (top / pos.length > 0.5) err(w, "more than half of the right answers sit in one position");
  // Test-wise learners pick the longest option. It shouldn't be the right one too often.
  const choice = move.drills.filter((d) => d.type === "choice");
  const longestRight = choice.filter((d) => {
    const max = Math.max(...d.options.map((o) => o.text.length));
    return d.options.find((o) => o.correct).text.length === max;
  }).length;
  if (longestRight / choice.length > 0.4) err(w, `the right answer is the longest option in ${longestRight} of ${choice.length} drills (max 40%)`);
  // Nor should it be the shortest too often: that is just the opposite cue.
  const shortestRight = choice.filter((d) => {
    const min = Math.min(...d.options.map((o) => o.text.length));
    return d.options.find((o) => o.correct).text.length === min;
  }).length;
  if (shortestRight / choice.length > 0.3) err(w, `the right answer is the shortest option in ${shortestRight} of ${choice.length} drills (max 30%)`);
  console.log(`${w}: right answer is longest in ${longestRight}/${choice.length}, shortest in ${shortestRight}/${choice.length}`);
  console.log(`${w}: ${move.drills.length} drills, ${Math.round(sound * 100)}% sound, levels ${levels.join("/")}, answer positions ${[0,1,2,3,4].map((p) => pos.filter((x) => x === p).length).join("/")}`);
}

// Starting and final checks: two matched forms, pair by pair.
const checks = JSON.parse(readFileSync(join(root, "content/checks.json"), "utf8"));
const { A, B } = checks.forms;
if (A.length !== B.length) err("checks", `forms differ in length (${A.length} and ${B.length})`);
const moveIds = new Set(index.moves.filter((m) => m.available).map((m) => m.id));
for (const [form, items] of Object.entries(checks.forms)) {
  for (const d of items) {
    const where = `check ${form} ${d.id}`;
    if (allIds.has(d.id)) err(where, "duplicate id");
    allIds.add(d.id);
    if (d.type !== "choice") err(where, "check items must be multiple choice");
    if (!moveIds.has(d.move)) err(where, `unknown or unavailable move ${d.move}`);
    checkDrill(d, where);
  }
  for (const m of moveIds) if (!items.some((d) => d.move === m)) err(`check ${form}`, `no items for ${m}`);
}
for (const a of A) {
  const b = B.find((x) => x.id === a.pair);
  if (!b || b.pair !== a.id) { err(`check ${a.id}`, "has no matching item in form B"); continue; }
  if (a.move !== b.move || a.sub !== b.sub) err(`check ${a.id}`, `pair ${b.id} tests a different move or sub-skill`);
}
for (const [form, items] of Object.entries(checks.forms)) {
  const pos = items.map((d) => d.options.findIndex((o) => o.correct));
  const top = Math.max(...[0, 1, 2, 3].map((p) => pos.filter((x) => x === p).length));
  if (top / pos.length > 0.5) err(`check ${form}`, "more than half of the right answers sit in one position");
}
console.log(`checks: ${A.length} matched pairs`);

// Thinking with AI cases.
const ai = JSON.parse(readFileSync(join(root, "content/ai-cases.json"), "utf8"));
if (!moveIds.has(ai.unlockAfter)) err("ai cases", `unlockAfter ${ai.unlockAfter} is not an available move`);
for (const d of ai.drills) {
  if (allIds.has(d.id)) err(`ai ${d.id}`, "duplicate id");
  allIds.add(d.id);
  if (!d.takeaway) err(`ai ${d.id}`, "missing takeaway");
  checkDrill(d, `ai ${d.id}`);
}
const aiSound = ai.drills.filter((d) => d.sound).length;
if (!aiSound) err("ai cases", "needs at least one case where trusting the AI is right");
console.log(`ai cases: ${ai.drills.length}, ${aiSound} where trusting it is right`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n- ` + errors.join("\n- "));
  process.exit(1);
}
console.log("Content checks passed.");
