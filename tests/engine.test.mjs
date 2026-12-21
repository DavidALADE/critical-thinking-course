import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "../js/engine.js";

const move = JSON.parse(readFileSync(new URL("../content/move1.json", import.meta.url), "utf8"));
const DAY = 86400000;
const fixedRng = () => 0;

test("mastery needs 4 of the last 5", () => {
  assert.equal(E.isMastered([true, true, true]), false);
  assert.equal(E.isMastered([true, true, true, false, true]), true);
  assert.equal(E.isMastered([true, true, true, false, false, true]), false);
  assert.equal(E.isMastered([false, true, true, true, true]), true);
});

test("mastery also needs two right answers on harder cases", () => {
  assert.equal(E.isMastered([true, true, true, true, true], [1, 1, 1, 1, 2]), false);
  assert.equal(E.isMastered([true, true, true, true, false], [1, 1, 2, 3, 3]), true);
  assert.equal(E.isMastered([true, true, false, true, true], [1, 1, 2, 2, 1]), false);
});

test("practice ends at mastery or after 15 drills", () => {
  assert.equal(E.practiceFinished({ recent: [true, true, true, true], practiceCount: 4 }), false);
  assert.equal(E.practiceFinished({ recent: Array(15).fill(false), practiceCount: 15 }), true);
});

test("a reason is asked for on every third practice drill", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(E.needsReason), [false, false, true, false, false, true]);
});

test("difficulty rises after two right and falls after a miss", () => {
  assert.equal(E.nextDifficulty(1, [true, true]), 2);
  assert.equal(E.nextDifficulty(3, [true, true]), 3);
  assert.equal(E.nextDifficulty(2, [true, false]), 1);
  assert.equal(E.nextDifficulty(1, [false]), 1);
  assert.equal(E.nextDifficulty(2, [false, true]), 2);
});

test("first practice drill is unseen, level 1 and never a reserved review drill", () => {
  const s = E.emptyState(0);
  const d = E.pickPracticeDrill(move, s, 0, fixedRng);
  assert.equal(d.difficulty, 1);
  assert.notEqual(d.role, "review");
});

test("after a miss the next drill is a fresh case on the same sub-skill", () => {
  const s = E.emptyState(0);
  const first = move.drills.find((d) => d.sub === "scope" && d.role !== "review");
  E.recordAttempt(s, { move, drill: first, correct: false, confidence: 0.75, phase: "practice" }, 1000);
  const next = E.pickPracticeDrill(move, s, 2000, fixedRng);
  assert.equal(next.sub, "scope");
  assert.notEqual(next.id, first.id);
});

test("drills are not repeated until the pool is used up, then only after a night's rest", () => {
  const s = E.emptyState(0);
  const pool = move.drills.filter((d) => d.role !== "review");
  const seen = new Set();
  let t = 1000;
  for (let i = 0; i < pool.length; i++) {
    const d = E.pickPracticeDrill(move, s, t, fixedRng);
    assert.ok(d, "a drill should be available");
    assert.ok(!seen.has(d.id), `repeated ${d.id}`);
    seen.add(d.id);
    E.recordAttempt(s, { move, drill: d, correct: true, confidence: 0.75, phase: "practice" }, t++);
  }
  assert.equal(E.pickPracticeDrill(move, s, t, fixedRng), null);
  assert.ok(E.pickPracticeDrill(move, s, t + DAY / 2, fixedRng), "seen cases come back the next day");
  assert.ok(E.pickPracticeDrill(move, s, t + 8 * DAY, fixedRng));
});

test("practising a sub-skill schedules its review drill for the next day", () => {
  const s = E.emptyState(0);
  const d = move.drills.find((x) => x.sub === "vague" && x.role !== "review");
  E.recordAttempt(s, { move, drill: d, correct: true, confidence: 0.5, phase: "practice" }, 0);
  assert.equal(E.dueReviews(s, DAY - 1).length, 0);
  const due = E.dueReviews(s, DAY);
  assert.equal(due.length, 1);
  const reviewDrill = move.drills.find((x) => x.id === due[0].drillId);
  assert.equal(reviewDrill.role, "review");
  assert.equal(reviewDrill.sub, "vague");
});

test("review steps out to 3 and 7 days, resets on a miss, and finishes", () => {
  const s = E.emptyState(0);
  const d = move.drills.find((x) => x.sub === "vague" && x.role !== "review");
  E.recordAttempt(s, { move, drill: d, correct: true, confidence: 0.5, phase: "practice" }, 0);
  const r = move.drills.find((x) => x.id === s.review[0].drillId);
  E.recordAttempt(s, { move, drill: r, correct: true, confidence: 0.75, phase: "review" }, DAY);
  assert.equal(s.review[0].due, DAY + 3 * DAY);
  E.recordAttempt(s, { move, drill: r, correct: false, confidence: 0.75, phase: "review" }, 4 * DAY);
  assert.equal(s.review[0].step, 0);
  assert.equal(s.review[0].due, 5 * DAY);
  E.recordAttempt(s, { move, drill: r, correct: true, confidence: 0.75, phase: "review" }, 5 * DAY);
  E.recordAttempt(s, { move, drill: r, correct: true, confidence: 0.75, phase: "review" }, 8 * DAY);
  E.recordAttempt(s, { move, drill: r, correct: true, confidence: 0.75, phase: "review" }, 15 * DAY);
  assert.equal(s.review.length, 0);
});

test("calibration and confidence gap ignore the unscored cold case", () => {
  const attempts = [
    { confidence: 0.95, correct: true, phase: "practice" },
    { confidence: 0.95, correct: false, phase: "practice" },
    { confidence: 0.5, correct: true, phase: "practice" },
    { confidence: null, correct: false, phase: "cold" },
  ];
  const cal = E.calibration(attempts);
  assert.equal(cal.find((c) => c.value === 0.95).accuracy, 0.5);
  assert.equal(cal.find((c) => c.value === 0.25).accuracy, null);
  assert.equal(E.confidenceGap(attempts), null, "too few answers for a verdict");
  const many = Array.from({ length: 4 }, () => attempts.slice(0, 3)).flat();
  assert.ok(Math.abs(E.confidenceGap(many) - (0.8 - 2 / 3)) < 1e-9);
});

test("streak counts consecutive days ending today or yesterday", () => {
  const now = Date.UTC(2026, 11, 20, 12);
  assert.equal(E.streak(["2026-12-18", "2026-12-19", "2026-12-20"], now), 3);
  assert.equal(E.streak(["2026-12-18", "2026-12-19"], now), 2);
  assert.equal(E.streak(["2026-12-17"], now), 0);
});

test("progress code round-trips and rejects junk", () => {
  const s = E.emptyState(5);
  s.attempts.push({ drillId: "x", reason: "naïve – “quotes”", at: 1 });
  assert.deepEqual(E.importCode(E.exportCode(s)), s);
  assert.throws(() => E.importCode("bm90IHZhbGlk"));
});

test("text and number scoring", () => {
  assert.equal(E.scoreText({ checklist: ["a", "b", "c"], passMark: 2 }, [1, 2]), true);
  assert.equal(E.scoreText({ checklist: ["a", "b", "c"], passMark: 2 }, [1]), false);
  assert.equal(E.scoreNumber({ answer: 1, tolerance: 0 }, "1"), true);
  assert.equal(E.scoreNumber({ answer: 50, tolerance: 5 }, "56"), false);
});

test("talk-it-through prompt never asks the AI for the answer", () => {
  const d = move.drills.find((x) => x.type === "choice");
  const p = E.talkItThroughPrompt(d, "A. something", "because");
  assert.match(p, /don't tell me whether I'm right/);
  assert.ok(p.includes(d.stem));
  assert.ok(!/correct answer is/i.test(p));
});

test("check forms: first is random, the final check is the other form, and the choice sticks", () => {
  const s = E.emptyState();
  assert.deepEqual(E.checkForms(s, () => 0.9), { start: "B", end: "A" });
  assert.deepEqual(E.checkForms(s, () => 0.1), { start: "B", end: "A" });
  const t = E.emptyState();
  assert.deepEqual(E.checkForms(t, () => 0.1), { start: "A", end: "B" });
});

test("check score counts right answers per move, treating unanswered as wrong", () => {
  const items = [{ id: "a", move: "m1" }, { id: "b", move: "m1" }, { id: "c", move: "m2" }];
  const sc = E.checkScore([{ id: "a", correct: true }, { id: "c", correct: false }], items);
  assert.equal(sc.right, 1);
  assert.equal(sc.of, 3);
  assert.deepEqual(sc.byMove, { m1: { right: 1, of: 2 }, m2: { right: 0, of: 1 } });
});

test("launch moves are done only when every one is completed", () => {
  const s = E.emptyState();
  assert.equal(E.launchMovesDone(s, ["m1", "m2"]), false);
  E.moveState(s, "m1").completedAt = 1;
  assert.equal(E.launchMovesDone(s, ["m1", "m2"]), false);
  E.moveState(s, "m2").completedAt = 2;
  assert.equal(E.launchMovesDone(s, ["m1", "m2"]), true);
});

const practise = (s, correct, t) => {
  const d = E.pickPracticeDrill(move, s, t, fixedRng);
  E.recordAttempt(s, { move, drill: d, correct, confidence: 0.75, phase: "practice" }, t);
};

test("a skill unlocks the moment it is mastered, and stays unlocked", () => {
  const s = E.emptyState(0);
  for (let i = 0; i < 5; i++) practise(s, true, 1000 + i);
  const ms = s.moves.m1;
  assert.equal(ms.completedAt, 1004);
  E.startMorePractice(ms);
  assert.equal(E.practiceFinished(ms), false, "extra practice is a real round");
  for (let i = 0; i < E.EXTRA_PRACTICE; i++) practise(s, false, 2000 + i);
  assert.equal(E.practiceFinished(ms), true);
  assert.equal(ms.completedAt, 1004);
});

test("a learner who hasn't mastered a skill always has cases the next day", () => {
  const s = E.emptyState(0);
  for (let day = 1; day <= 6; day++) {
    if (day > 1) {
      assert.equal(E.readyToResume(s, "m1", day * DAY), true);
      E.startMorePractice(s.moves.m1);
    }
    for (let i = 0; i < E.MAX_PRACTICE; i++) practise(s, i % 2 === 0, day * DAY + i);
    s.moves.m1.stage = "mission";
    assert.equal(E.readyToResume(s, "m1", day * DAY + 60000), false, "not straight away");
  }
});

test("an unfinished check keeps its answers until it is recorded", () => {
  const s = E.emptyState(0);
  const items = [{ id: "a" }, { id: "b" }];
  const { start } = E.checkForms(s, () => 0);
  assert.deepEqual(E.checkDraft(s, "start", start, items), []);
  E.saveCheckDraft(s, "start", start, [{ id: "a", correct: true }]);
  assert.equal(E.checkDraft(s, "start", start, items).length, 1);
  assert.deepEqual(E.checkDraft(s, "end", start, items), [], "not shared between checks");
  assert.deepEqual(E.checkDraft(s, "start", start, [{ id: "x" }, { id: "b" }]), [], "ignored if the questions changed");
  E.recordCheck(s, "start", start, [], 1);
  assert.equal(s.checks.draft, undefined);
});
