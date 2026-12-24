// Anonymous results. Stores only: the date (no time), which question, which option, right or wrong,
// check scores, and how far each visit got. A visit's number is random and forgotten when the page closes,
// and its row is folded into daily totals. No IP addresses, names, typed text or device ids. Tables: db/schema.sql.
import { foldVisits } from "../../db/fold.js";

const ID = /^[A-Za-z0-9_-]{1,40}$/;
const OPT = /^[A-Za-z0-9]{1,4}$/;
const SOURCES = new Set([
  "start", "game", "mixed", "practice", "share", "friend", // the games
  "cold", "guided", "review", "capstone", "check-start", "check-end", // the first version, for pages still open
]);
const GAMES = ["crowd", "shop", "dive", "gap", "ask", "mix"];
const SCREENS = new Set([...GAMES, "day", "home", "practice", "questions", "trap", "share", "wild", "about", "score", "challenge"]);
const ok = () => new Response(null, { status: 204 });

export async function onRequestPost({ request, env }) {
  if (!env.DB) return ok(); // preview deployments have no database: accept and drop
  const len = Number(request.headers.get("content-length") || 0);
  if (len > 8000) return new Response("Too large", { status: 413 });
  let d;
  try { d = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
  const day = new Date().toISOString().slice(0, 10);
  const opt = (c) => (typeof c === "string" && OPT.test(c) ? c : null);

  if (d && d.type === "answer") {
    if (!SOURCES.has(d.source) || !ID.test(d.item || "")) return new Response("Bad", { status: 400 });
    await env.DB.prepare("INSERT INTO answers (day, source, item, chosen, correct) VALUES (?, ?, ?, ?, ?)")
      .bind(day, d.source, d.item, opt(d.chosen), d.correct ? 1 : 0).run();
    return ok();
  }
  if (d && d.type === "check") {
    const int = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : null);
    const total = int(d.total, 30), score = int(d.score, 30), start = d.startScore == null ? null : int(d.startScore, 30);
    if (!["start", "end"].includes(d.kind) || !["A", "B"].includes(d.form) || total === null || score === null || score > total) return new Response("Bad", { status: 400 });
    const answers = Array.isArray(d.answers) ? d.answers.slice(0, 30).filter((a) => a && ID.test(a.item || "")) : [];
    const source = d.kind === "start" ? "check-start" : "check-end";
    await env.DB.batch([
      env.DB.prepare("INSERT INTO checks (day, kind, form, score, total, start_score) VALUES (?, ?, ?, ?, ?, ?)").bind(day, d.kind, d.form, score, total, start),
      ...answers.map((a) => env.DB.prepare("INSERT INTO answers (day, source, item, chosen, correct) VALUES (?, ?, ?, ?, ?)").bind(day, source, a.item, opt(a.chosen), a.correct ? 1 : 0)),
    ]);
    return ok();
  }
  if (d && d.type === "visit") {
    const id = (v) => (typeof v === "string" && ID.test(v) ? v : null);
    const upTo = (n, max) => (Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), max) : 0);
    if (!/^[0-9a-f]{16}$/.test(d.id || "") || !SCREENS.has(d.first) || !SCREENS.has(d.screen)) return new Response("Bad", { status: 400 });
    const games = Array.isArray(d.games) ? [...new Set(d.games)].filter((g) => GAMES.includes(g)) : [];
    // A visit is saved each time the page goes out of sight, so a later save replaces how far it got.
    const save = env.DB.prepare(
      `INSERT INTO visits (visit, day, came_from, first, screen, step, games, answers, seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (visit) DO UPDATE SET screen = excluded.screen, step = excluded.step, games = excluded.games, answers = excluded.answers, seconds = excluded.seconds`,
    ).bind(d.id, day, id(d.from), d.first, d.screen, id(d.step), games.join(" "), upTo(d.answers, 500), upTo(d.seconds, 7200));
    await env.DB.batch([save, ...foldVisits(env.DB)]);
    return ok();
  }
  return new Response("Bad", { status: 400 });
}
