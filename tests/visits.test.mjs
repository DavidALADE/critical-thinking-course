import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/record.js";
import { onRequestGet } from "../functions/results.js";
import { d1 } from "./d1.mjs";

const visit = (n, more = {}) => ({
  type: "visit",
  id: String(n).padStart(16, "0"),
  from: null,
  first: "home",
  screen: "home",
  step: null,
  games: [],
  answers: 0,
  seconds: 10,
  ...more,
});
const send = async (DB, body) =>
  (await onRequestPost({ request: new Request("https://x/api/record", { method: "POST", body: JSON.stringify(body) }), env: { DB } })).status;
const results = async (DB) => (await onRequestGet({ request: new Request("https://x/results?key=k"), env: { RESULTS_KEY: "k", DB } })).text();
const totals = (DB) =>
  Object.fromEntries(
    DB.db
      .prepare("SELECT what, name, n FROM visit_totals")
      .all()
      .map((t) => [`${t.what}: ${t.name}`, t.n]),
  );

test("a visit is one row, updated as it goes on", async () => {
  const DB = d1();
  assert.equal(await send(DB, visit(1, { from: "linkedin" })), 204);
  assert.equal(await send(DB, visit(1, { from: "linkedin", screen: "shop", step: "youre-the-shopper", games: ["crowd"], answers: 3, seconds: 200 })), 204);
  const rows = DB.db.prepare("SELECT * FROM visits").all();
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.values(rows[0]).slice(2), ["linkedin", "home", "shop", "youre-the-shopper", "crowd", 3, 200]);
});

test("junk in a visit is refused or dropped", async () => {
  const DB = d1();
  assert.equal(await send(DB, visit(1, { id: "me@example.com" })), 400);
  assert.equal(await send(DB, visit(1, { screen: "my name is Sam" })), 400);
  assert.equal(await send(DB, visit(1, { from: "my name is Sam", step: "Sam's words", games: ["crowd", "Sam", "crowd"], answers: "Sam", seconds: 1e9 })), 204);
  const row = Object.values(DB.db.prepare("SELECT * FROM visits").get());
  assert.deepEqual(row.slice(2), [null, "home", "home", null, "crowd", 0, 7200]);
});

test("the results page says how far visits got, where they stopped and where they came from", async () => {
  const DB = d1();
  await send(DB, visit(1));
  await send(DB, visit(2, { screen: "crowd", step: "is-it-fair", answers: 1, seconds: 70, from: "linkedin" }));
  await send(DB, visit(3, { screen: "crowd", step: "is-it-fair", answers: 1, seconds: 70 }));
  // Finished the game that's on screen, so it isn't a place where someone stopped.
  await send(DB, visit(4, { screen: "crowd", step: "what-you-learned", games: ["crowd"], answers: 2, seconds: 400, from: "linkedin" }));
  const html = await results(DB);
  assert.match(html, /4 visits\./);
  assert.match(html, /Looked, but didn’t play<\/td><td>1<\/td><td>25%/);
  assert.match(html, /Started playing, finished no game<\/td><td>2<\/td><td>50%/);
  assert.match(html, /Finished 1 game<\/td><td>1<\/td><td>25%/);
  assert.match(html, /What else is different\?<\/td><td>is it fair<\/td><td>2</);
  assert.ok(!html.includes("what you learned"));
  assert.match(html, /1 to 5 minutes<\/td><td>2</);
  assert.match(html, /linkedin<\/td><td>2<\/td><td>50%/);
  assert.match(html, /No tag<\/td><td>2<\/td><td>0%/);
});

test("old visits become totals and their rows are deleted, without changing the results page", async () => {
  const DB = d1();
  await send(DB, visit(1, { games: ["crowd", "shop"], answers: 9, seconds: 1000 }));
  await send(DB, visit(2, { screen: "gap", step: "a-big-decision", answers: 1 }));
  const before = await results(DB);
  DB.db.exec("UPDATE visits SET day = date('now', '-2 days')");
  assert.equal(await results(DB), before);
  assert.equal(DB.db.prepare("SELECT COUNT(*) n FROM visits").get().n, 0);
  assert.deepEqual(totals(DB), {
    "reach: Finished 2 to 4 games": 1,
    "reach: Started playing, finished no game": 1,
    "stop: gap a-big-decision": 1,
    "time: Over 15 minutes": 1,
    "time: Under 1 minute": 1,
    "from: No tag": 2,
    "from-finished: No tag": 1,
  });
  await send(DB, visit(3)); // yesterday's stay for now
  DB.db.exec("UPDATE visits SET day = date('now', '-1 day')");
  await results(DB);
  assert.equal(DB.db.prepare("SELECT COUNT(*) n FROM visits").get().n, 1);
});
