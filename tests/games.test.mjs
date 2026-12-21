import test from "node:test";
import assert from "node:assert/strict";
import { ROUND, level, pickRound } from "../js/practice-picker.js";
import { readFileSync } from "node:fs";
import { decode, encode } from "../js/trap-code.js";

const DAY = 24 * 60 * 60 * 1000;
const pool = Array.from({ length: 24 }, (_, i) => ({ id: `q${i}`, difficulty: 1 + (i % 3), sound: i % 6 === 0 }));

test("every sign survives the trip through a link, whatever the random first character", () => {
  for (let n = 0; n < 18; n++)
    for (let r = 0; r < 36; r++) {
      const sign = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)];
      assert.deepEqual(decode(encode(sign, () => r / 36)), sign);
    }
});

test("links that aren't signs are refused", () => {
  for (const bad of ["", "a", "abc", "<b", "A1", "é1"]) assert.equal(decode(bad), null);
  const valid = Array.from({ length: 36 * 36 }, (_, i) => decode(Math.floor(i / 36).toString(36) + (i % 36).toString(36))).filter(Boolean);
  assert.equal(valid.length, 18 * 36);
});

test("a round is five different new questions, easiest first, with one that holds up", () => {
  for (let i = 0; i < 200; i++) {
    const round = pickRound(pool, {});
    assert.equal(new Set(round.map((q) => q.id)).size, ROUND);
    assert.ok(round.some((q) => q.sound));
    assert.deepEqual(
      round.map((q) => q.difficulty),
      round.map((q) => q.difficulty).sort(),
    );
  }
});

test("missed questions come back after a night, at most two a round", () => {
  const seen = Object.fromEntries(["q1", "q2", "q3"].map((id) => [id, { ok: false, at: 0 }]));
  const back = (now) => pickRound(pool, seen, now).filter((q) => seen[q.id]).length;
  assert.equal(back(60 * 1000), 0);
  for (let i = 0; i < 50; i++) assert.equal(back(DAY), 2);
});

test("questions get harder with right answers, and never run out", () => {
  const seen = Object.fromEntries(pool.slice(0, 10).map((q) => [q.id, { ok: true, at: 1 }]));
  assert.equal(level({}, pool), 1);
  assert.equal(level(seen, pool), 3);
  const all = Object.fromEntries(pool.map((q, i) => [q.id, { ok: true, at: i }]));
  assert.equal(pickRound(pool, all, DAY).length, ROUND);
  assert.equal(pickRound(pool.slice(0, 3), {}).length, 3);
});

test("the real questions always give one or two that hold up, and never near-twins", () => {
  const content = JSON.parse(readFileSync(new URL("../content/practice.json", import.meta.url), "utf8"));
  const twins = ["m2-d13", "m2-d15", "m2-d24"];
  for (const list of [...Object.values(content), Object.values(content).flat()]) {
    const seen = {};
    for (let round = 0; round < 60; round++) {
      const picked = pickRound(list, seen, round * DAY);
      const sound = picked.filter((q) => q.sound).length;
      assert.ok(picked.length === ROUND && sound >= 1 && sound <= 2, `${sound} hold up`);
      assert.ok(picked.filter((q) => twins.includes(q.id)).length <= 1);
      picked.forEach((q, i) => (seen[q.id] = { ok: i % 3 > 0, at: round * DAY }));
    }
  }
});
