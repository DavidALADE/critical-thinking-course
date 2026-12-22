import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/record.js";
import { onRequestGet } from "../functions/results.js";

// A tiny stand-in for the D1 database that records what was written.
function fakeDB(rows = {}) {
  const writes = [];
  const stmt = (sql) => ({
    sql,
    args: [],
    bind(...a) {
      this.args = a;
      return this;
    },
    async run() {
      writes.push(this);
    },
    async all() {
      return { results: rows[Object.keys(rows).find((k) => sql.includes(k))] || [] };
    },
  });
  return {
    writes,
    prepare: stmt,
    async batch(list) {
      writes.push(...list);
    },
  };
}
const post = (body) => new Request("https://x/api/record", { method: "POST", body: JSON.stringify(body) });

test("stores an answer with only the allowed fields", async () => {
  const DB = fakeDB();
  const r = await onRequestPost({
    request: post({ type: "answer", source: "practice", item: "m1-d01", chosen: "B", correct: true, reason: "my name is Sam" }),
    env: { DB },
  });
  assert.equal(r.status, 204);
  assert.equal(DB.writes.length, 1);
  assert.deepEqual(DB.writes[0].args.slice(1), ["practice", "m1-d01", "B", 1]);
  assert.ok(!JSON.stringify(DB.writes).includes("Sam"));
});

test("stores a check and its answers", async () => {
  const DB = fakeDB();
  const answers = Array.from({ length: 12 }, (_, i) => ({ item: `chk-a${i}`, chosen: "A", correct: i % 2 === 0 }));
  const r = await onRequestPost({ request: post({ type: "check", kind: "end", form: "B", score: 6, total: 12, startScore: 4, answers }), env: { DB } });
  assert.equal(r.status, 204);
  assert.equal(DB.writes.length, 13);
  assert.deepEqual(DB.writes[0].args.slice(1), ["end", "B", 6, 12, 4]);
});

test("rejects bad input and junk option text", async () => {
  const DB = fakeDB();
  assert.equal((await onRequestPost({ request: post({ type: "answer", source: "nope", item: "x" }), env: { DB } })).status, 400);
  assert.equal((await onRequestPost({ request: post({ type: "check", kind: "start", form: "A", score: 13, total: 12 }), env: { DB } })).status, 400);
  await onRequestPost({ request: post({ type: "answer", source: "cold", item: "m1-cold", chosen: "a long typed answer", correct: false }), env: { DB } });
  assert.equal(DB.writes[0].args[3], null);
});

test("previews without a database accept and drop", async () => {
  assert.equal((await onRequestPost({ request: post({ type: "answer" }), env: {} })).status, 204);
});

test("results page needs the key", async () => {
  const env = { RESULTS_KEY: "k", DB: fakeDB() };
  assert.equal((await onRequestGet({ request: new Request("https://x/results"), env })).status, 404);
  assert.equal((await onRequestGet({ request: new Request("https://x/results?key=wrong"), env })).status, 404);
  const ok = await onRequestGet({ request: new Request("https://x/results?key=k"), env });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /No answers yet/);
});

test("results page escapes stored text", async () => {
  const DB = fakeDB({ "GROUP BY item, source": [{ item: "<b>x</b>", source: "cold", n: 1, r: 0 }] });
  const res = await onRequestGet({ request: new Request("https://x/results?key=k"), env: { RESULTS_KEY: "k", DB } });
  const html = await res.text();
  assert.ok(html.includes("&lt;b&gt;x&lt;/b&gt;") && !html.includes("<b>x</b>"));
});

test("accepts the games' answers and shows starts, finishes and shares", async () => {
  const DB = fakeDB();
  for (const [source, item] of [
    ["start", "crowd"],
    ["game", "crowd-tea"],
    ["mixed", "mix-7"],
    ["friend", "trap-1-trap"],
    ["share", "wild"],
    ["share", "score"],
  ]) {
    assert.equal((await onRequestPost({ request: post({ type: "answer", source, item, chosen: "A", correct: true }), env: { DB } })).status, 204);
  }
  assert.equal(DB.writes.length, 6);
  const counts = [
    { source: "start", item: "crowd", n: 8, r: 0 },
    { source: "game", item: "crowd-tea", n: 6, r: 3 },
    { source: "share", item: "course", n: 7, r: 0 },
    { source: "share", item: "course-whatsapp", n: 5, r: 0 },
    { source: "share", item: "wild", n: 2, r: 0 },
    { source: "share", item: "game", n: 3, r: 0 },
    { source: "friend", item: "trap-1-trap", n: 4, r: 1 },
  ];
  const res = await onRequestGet({
    request: new Request("https://x/results?key=k"),
    env: { RESULTS_KEY: "k", DB: fakeDB({ "SELECT source, item, COUNT(*) n": counts }) },
  });
  const html = await res.text();
  assert.match(html, /What else is different\?<\/td><td>8<\/td><td>6<\/td><td>75%<\/td><td>50%/);
  assert.match(html, /Pink Share button<\/td><td>7<\/td>.*WhatsApp<\/td><td>5<\/td><td>0<\/td>/s);
  assert.match(html, /<td>0<\/td><td>2<\/td><td>0<\/td><td>0<\/td><td>3<\/td><td>4<\/td><td>25%<\/td>/);
});
