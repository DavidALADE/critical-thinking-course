import test from "node:test";
import assert from "node:assert/strict";
import { SIZES, level, pickRound } from "../js/practice-picker.js";
import { readFileSync } from "node:fs";
import { decode, encode } from "../js/trap-code.js";
import { decodeSet, encodeSet, setText } from "../js/challenge.js";
import { duration } from "../js/timer.js";
import { shareText, tally, TOTAL } from "../js/score.js";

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

test("a set is three different new rounds, easiest first, with one that holds up", () => {
  for (let i = 0; i < 200; i++) {
    const round = pickRound(pool, {});
    assert.equal(new Set(round.map((q) => q.id)).size, 3);
    assert.ok(round.some((q) => q.sound));
    assert.deepEqual(
      round.map((q) => q.difficulty),
      round.map((q) => q.difficulty).sort(),
    );
  }
});

test("longer sets keep the same mix, about one in three that holds up", () => {
  for (const size of SIZES)
    for (let i = 0; i < 100; i++) {
      const round = pickRound(pool, {}, size);
      assert.equal(new Set(round.map((q) => q.id)).size, size);
      assert.equal(round.filter((q) => q.sound).length, { 3: 1, 5: 2, 10: 3 }[size]);
    }
});

test("a missed round comes back after a night, one at a time", () => {
  const seen = Object.fromEntries(["q1", "q2", "q3"].map((id) => [id, { ok: false, at: 0 }]));
  const back = (now) => pickRound(pool, seen, 3, now).filter((q) => seen[q.id]).length;
  assert.equal(back(60 * 1000), 0);
  for (let i = 0; i < 50; i++) assert.equal(back(DAY), 1);
});

test("questions get harder with right answers, and never run out", () => {
  const seen = Object.fromEntries(pool.slice(0, 10).map((q) => [q.id, { ok: true, at: 1 }]));
  assert.equal(level({}, pool), 1);
  assert.equal(level(seen, pool), 3);
  const all = Object.fromEntries(pool.map((q, i) => [q.id, { ok: true, at: i }]));
  assert.equal(pickRound(pool, all, 3, DAY).length, 3);
  assert.equal(pickRound(pool.slice(0, 2), {}).length, 2);
});

test("the real rounds give one in three that holds up, for each game and all together", () => {
  const { mix, ...games } = JSON.parse(readFileSync(new URL("../content/rounds.json", import.meta.url), "utf8"));
  for (const list of [...Object.values(games), Object.values(games).flat()]) {
    const seen = {};
    for (let day = 0; day < 40; day++) {
      const picked = pickRound(list, seen, 3, day * DAY);
      assert.equal(picked.length, 3);
      assert.equal(picked.filter((q) => q.sound).length, 1);
      picked.forEach((q, i) => (seen[q.id] = { ok: i > 0, at: day * DAY }));
    }
  }
  assert.ok(mix.some((c) => c.sound) && mix.some((c) => !c.sound));
});

const tries = (trap, right, wrong) => [...Array(right).fill({ trap, ok: true }), ...Array(wrong).fill({ trap, ok: false })];

test("doubting everything or believing everything can't win both numbers", () => {
  const doubter = tally([...tries(true, 8, 0), ...tries(false, 0, 5)]);
  assert.deepEqual([doubter.traps.right, doubter.honest.right, doubter.lean], [8, 0, "doubting"]);
  const believer = tally([...tries(true, 0, 8), ...tries(false, 5, 0)]);
  assert.deepEqual([believer.traps.right, believer.honest.right, believer.lean], [0, 5, "believing"]);
  assert.equal(tally([...tries(true, 7, 1), ...tries(false, 4, 1)]).lean, "even");
});

test("a few cases aren't enough to say which way someone leans, or whether they've changed", () => {
  const few = tally([...tries(true, 9, 0), ...tries(false, 0, 4)]);
  assert.equal(few.lean, "early");
  assert.equal(few.change, null);
  assert.deepEqual(tally([...tries(true, 3, 7), ...tries(true, 8, 2)]).change, { first: 3, latest: 8 });
});

test("the message to a friend owns up to mistakes", () => {
  const text = (...lists) => shareText(tally(lists.flat()));
  assert.equal(text(tries(true, 7, 1), tries(false, 3, 2)), "In this critical thinking game, I caught 7 of 8 traps, but I doubted 2 honest claims. Can you beat that?");
  assert.equal(text(tries(true, 1, 0), tries(false, 3, 0)), "In this critical thinking game, I caught 1 of 1 trap and I trusted all 3 honest claims. Can you beat that?");
  assert.equal(text(tries(false, 1, 0)), "In this critical thinking game, I trusted the honest claim. Can you beat that?");
  assert.equal(text(tries(false, 0, 1)), "In this critical thinking game, I doubted 1 honest claim. Can you beat that?");
  assert.equal(text(tries(true, 0, 1)), "In this critical thinking game, I caught 0 of 1 trap. Can you beat that?");
});

test("the number of scored cases is right", () => {
  const rounds = JSON.parse(readFileSync(new URL("../content/rounds.json", import.meta.url), "utf8"));
  assert.equal(Object.values(rounds).flat().length + 10, TOTAL); // tea, and three each from shop, gap and ask
});

test("a challenge survives the trip through a link, and broken links are refused", () => {
  const rounds = JSON.parse(readFileSync(new URL("../content/rounds.json", import.meta.url), "utf8"));
  for (const c of Object.values(rounds).flat()) assert.deepEqual(decodeSet(encodeSet([c.id], 1, 40)), { ids: [c.id], right: 1, secs: 40 });
  const ids = ["r-crowd-1", "r-shop-12", "r-ask-3"];
  assert.deepEqual(decodeSet(encodeSet(ids, 2, 130)), { ids, right: 2, secs: 130 });
  for (const bad of ["", "crowd-1", "crowd-1~2~9", "crowd-1.crowd-1~1~9", "crowd-1~1~0", "crowd-1~1~9~9", "<b>~1~9", "crowd-1~1~x", Array.from({ length: 11 }, (_, i) => `gap-${i}`).join(".") + "~1~9"])
    assert.equal(decodeSet(bad), null, bad);
});

test("a challenge message says when the sender had seen the cases before", () => {
  assert.equal(setText({ n: 3, right: 2, secs: 130, fresh: true }), "I got 2 of 3 rounds right in this critical thinking game, in 2 min 10 s. Same 3 rounds, your turn. How will you do?");
  assert.match(setText({ n: 3, right: 3, secs: 59, fresh: false }), /^I got 3 of 3 rounds right in this critical thinking game, in 59 seconds, but I’d seen some of them before\./);
  assert.deepEqual([1, 60, 61].map(duration), ["1 second", "1 min", "1 min 1 s"]);
});

test("time is only remarked on when misses are clearly quicker, with enough cases to say so", () => {
  const timed = (ok, ...times) => times.map((secs) => ({ trap: true, ok, secs }));
  const right = timed(true, 40, 40, 50, 60, 900);
  assert.equal(tally(timed(true, 9, 9)).pace, null);
  assert.deepEqual(tally([...right, ...timed(false, 10, 12, 14, 20, 30)]).pace.hurried, true);
  assert.equal(tally([...right, ...timed(false, 10, 12, 14, 20)]).pace.hurried, false);
  assert.equal(tally([...right, ...timed(false, 40, 45, 45, 50, 60)]).pace.hurried, false);
  assert.equal(tally(right).pace.each, 50);
});

test("being certain and wrong is pointed out, once there are enough cases", () => {
  const sure = (level, right, wrong) => tries(true, right, wrong).map((c) => ({ ...c, sure: level }));
  assert.equal(tally(tries(true, 3, 3)).sureness, null);
  assert.equal(tally(sure(2, 0, 4)).sureness.verdict, "early");
  assert.equal(tally(sure(2, 3, 2)).sureness.verdict, "over");
  const good = tally([...sure(2, 4, 1), ...sure(0, 1, 6)]).sureness;
  assert.deepEqual([good.verdict, good.levels.map((l) => [l.right, l.n])], ["good", [[1, 7], [0, 0], [4, 5]]]);
  assert.match(setText({ n: 3, right: 2, secs: 9, fresh: true, surprises: 1 }), /9 seconds\. I was certain about one that I got wrong! Same 3 rounds/);
});
