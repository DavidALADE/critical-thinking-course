import { foldVisits } from "../db/fold.js";

// Private results page: /results?key=<RESULTS_KEY>. Shows totals only.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–");

// Links the course makes itself. The rest are endings we chose when posting.
const LINKS = { friend: "A friend’s challenge, score or sign" };
// The homepage's share buttons: what the results page calls each, the item its taps are counted under, and its link's ending.
const BUTTONS = [
  ["Pink Share button", "course", "shared"],
  ...[["WhatsApp", "whatsapp"], ["X", "x"], ["Facebook", "facebook"], ["LinkedIn", "linkedin"], ["Copy link", "copy"]].map(([name, id]) => [name, `course-${id}`, `shared-${id}`]),
];

// Each game, with the item recorded when someone answers its last case.
const GAMES = [
  ["crowd", "1. What else is different?", "crowd-tea"],
  ["shop", "2. What's the least this could mean?", "shop-3"],
  ["dive", "3. How would they know?", "dive-bus"],
  ["gap", "4. What has to be true?", "gap-3"],
  ["ask", "5. Did the question pick the answer?", "ask-3"],
  ["mix", "Level 2: choose the question", "mix-5"],
];

// These names are written by the visit_counts view in db/schema.sql.
const REACH = ["Looked, but didn’t play", "Started playing, finished no game", "Finished 1 game", "Finished 2 to 4 games", "Finished 5 or more"];
const TIME = ["Under 1 minute", "1 to 5 minutes", "5 to 15 minutes", "Over 15 minutes"];

export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get("key");
  if (!env.RESULTS_KEY || key !== env.RESULTS_KEY) return new Response("Not found", { status: 404 });
  if (!env.DB) return new Response("No database on this deployment", { status: 503 });
  const q = async (sql) => (await env.DB.prepare(sql).all()).results;

  await env.DB.batch(foldVisits(env.DB));
  const visits = await q(
    "SELECT what, name, SUM(n) n FROM (SELECT * FROM visit_totals UNION ALL SELECT * FROM visit_counts) GROUP BY what, name ORDER BY n DESC, name",
  );
  const about = (what) => visits.filter((v) => v.what === what);
  const visitCount = about("reach").reduce((t, v) => t + v.n, 0);
  const share = (n) => `<td>${n}</td><td>${pct(n, visitCount)}</td>`;
  // Fixed rows, in order, even when nobody is in them.
  const ladder = (what, names) => names.map((name) => `<tr><td>${name}</td>${share(about(what).find((v) => v.name === name)?.n || 0)}</tr>`).join("");
  const finishers = about("from-finished");

  const checks = await q("SELECT kind, COUNT(*) n, AVG(score) avg, AVG(total) total FROM checks GROUP BY kind");
  const paired = (
    await q(
      "SELECT COUNT(*) n, AVG(start_score) s, AVG(score) e, SUM(score > start_score) up, SUM(score = start_score) same, SUM(score < start_score) down FROM checks WHERE kind = 'end' AND start_score IS NOT NULL",
    )
  )[0];
  const items = await q(
    "SELECT item, source, COUNT(*) n, SUM(correct) r FROM answers WHERE source NOT IN ('start', 'share') GROUP BY item, source HAVING n >= 1 ORDER BY (1.0 * SUM(correct) / COUNT(*)) ASC, n DESC LIMIT 200",
  );
  const picks = await q(
    "SELECT item, chosen, COUNT(*) n FROM answers WHERE correct = 0 AND source NOT IN ('start', 'share') AND chosen IS NOT NULL GROUP BY item, chosen",
  );
  const days = await q(
    "SELECT day, SUM(source = 'start' AND item = 'crowd') s, SUM(source NOT IN ('start', 'share')) n FROM answers GROUP BY day ORDER BY day DESC LIMIT 14",
  );
  const counts = await q(
    "SELECT source, item, COUNT(*) n, SUM(correct) r FROM answers WHERE source IN ('start', 'game', 'mixed', 'share', 'friend') GROUP BY source, item",
  );
  const count = (source, item) => counts.find((c) => c.source === source && c.item === item)?.n || 0;
  const total = (source, prefix) =>
    counts.filter((c) => c.source === source && c.item.startsWith(prefix)).reduce((t, c) => ({ n: t.n + c.n, r: t.r + c.r }), { n: 0, r: 0 });
  const gameRow = ([id, name, last]) => {
    const source = id === "mix" ? "mixed" : "game";
    const begun = count("start", id),
      finished = count(source, last),
      solo = total(source, id + "-");
    return `<tr><td>${name}</td><td>${begun}</td><td>${finished}</td><td>${pct(finished, begun)}</td><td>${pct(solo.r, solo.n)}</td></tr>`;
  };
  const friends = total("friend", "trap-");
  const wrongPick = {};
  for (const p of picks) if (!wrongPick[p.item] || p.n > wrongPick[p.item].n) wrongPick[p.item] = p;

  const by = Object.fromEntries(checks.map((c) => [c.kind, c]));
  const row = (label, c) => `<tr><td>${label}</td><td>${c ? c.n : 0}</td><td>${c ? c.avg.toFixed(1) + " / " + Math.round(c.total) : "–"}</td></tr>`;
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Think It Through: results</title>
<style>body{font:16px/1.45 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1rem;color:#18181b;background:#f4f2ee}h1{font-size:1.6rem}h2{margin-top:2rem;font-size:1.15rem}table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}td,th{padding:.5rem .6rem;border-bottom:1px solid #e4e4e7;text-align:left;font-size:.92rem}th{background:#e8e6fb}.low{color:#b45309;font-weight:700}.muted{color:#52525b;font-size:.9rem}</style></head><body>
<h1>Think It Through: results</h1>
<p class="muted">Anonymous counts only. Each row is one answer or one finished check; the same person can appear more than once.</p>
<h2>How far a visit gets</h2>
<p class="muted">${visitCount} visits. One visit is one opening of the page, so a person who comes back tomorrow is counted again.</p>
<table><tr><th>Got to</th><th>Visits</th><th>Share</th></tr>${ladder("reach", REACH)}</table>
<h2>Where people stop</h2>
<p class="muted">The last thing on screen in visits that left a game unfinished, most common first. A place high on this list is the first one to fix.</p>
<table><tr><th>Game</th><th>Last thing on screen</th><th>Visits</th></tr>${
    about("stop")
      .slice(0, 20)
      .map((v) => {
        const [screen, step] = v.name.split(" ");
        return `<tr><td>${esc(GAMES.find((g) => g[0] === screen)?.[1] ?? screen)}</td><td>${esc(step.replaceAll("-", " "))}</td><td>${v.n}</td></tr>`;
      })
      .join("") || `<tr><td colspan="3" class="muted">None yet.</td></tr>`
  }</table>
<h2>How long they stay</h2>
<table><tr><th>Time with the page open in front of them</th><th>Visits</th><th>Share</th></tr>${ladder("time", TIME)}</table>
<h2>Which link they came from</h2>
<p class="muted">End a link with /linkedin (or any short name) before you post it, and it gets its own row here.</p>
<table><tr><th>Link</th><th>Visits</th><th>Finished a game</th></tr>${
    about("from")
      .filter((v) => !BUTTONS.some((b) => b[2] === v.name))
      .map((v) => `<tr><td>${esc(LINKS[v.name] ?? v.name)}</td><td>${v.n}</td><td>${pct(finishers.find((f) => f.name === v.name)?.n || 0, v.n)}</td></tr>`)
      .join("") || `<tr><td colspan="3" class="muted">None yet.</td></tr>`
  }</table>
<h2>Games</h2>
<p class="muted">"Right alone" is the share of no-hint cases answered correctly. Someone who replays a game is counted again.</p>
<table><tr><th>Game</th><th>Started</th><th>Finished</th><th>Finish rate</th><th>Right alone</th></tr>${GAMES.map(gameRow).join("")}</table>
<h2>Shared from the homepage</h2>
<p class="muted">Pink button: shares that went through. The others: taps, because only the network knows if they posted.</p>
<table><tr><th>Button</th><th>Shares</th><th>Visits they brought</th><th>Finished a game</th></tr>${BUTTONS.map(([name, item, from]) => {
    const n = about("from").find((v) => v.name === from)?.n || 0;
    return `<tr><td>${name}</td><td>${count("share", item)}</td><td>${n}</td><td>${pct(finishers.find((f) => f.name === from)?.n || 0, n)}</td></tr>`;
  }).join("")}</table>
<h2>Shared after playing</h2>
<table><tr><th>Signs sent</th><th>Real claims shared</th><th>Scores shared</th><th>Challenges sent</th><th>Game results shared</th><th>Friends who played</th><th>Friends who got it right</th></tr><tr><td>${count("share", "trap")}</td><td>${count("share", "wild")}</td><td>${count("share", "score")}</td><td>${count("share", "cases")}</td><td>${count("share", "game")}</td><td>${friends.n}</td><td>${pct(friends.r, friends.n)}</td></tr></table>
<h2>Checks (first version of the course)</h2>
<table><tr><th></th><th>Finished</th><th>Average score</th></tr>${row("Starting check", by.start)}${row("Final check", by.end)}</table>
<h2>Before and after (people who did both)</h2>
${paired && paired.n ? `<table><tr><th>People</th><th>Start avg</th><th>End avg</th><th>Went up</th><th>Same</th><th>Went down</th></tr><tr><td>${paired.n}</td><td>${paired.s.toFixed(1)}</td><td>${paired.e.toFixed(1)}</td><td>${paired.up}</td><td>${paired.same}</td><td>${paired.down}</td></tr></table>` : `<p class="muted">No one has finished both checks yet.</p>`}
<h2>Questions, hardest first</h2>
<p class="muted">"Most picked wrong option" shows which distractor pulls people in. Fewer than 5 answers is too few to judge.</p>
<table><tr><th>Question</th><th>Where</th><th>Answers</th><th>Right</th><th>Most picked wrong option</th></tr>
${items.map((i) => `<tr><td>${esc(i.item)}</td><td>${esc(i.source)}</td><td>${i.n}</td><td class="${i.n >= 5 && i.r / i.n < 0.5 ? "low" : ""}">${pct(i.r, i.n)}</td><td>${wrongPick[i.item] ? esc(wrongPick[i.item].chosen) + " (" + wrongPick[i.item].n + ")" : "–"}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No answers yet.</td></tr>`}
</table>
<h2>Answers per day</h2>
<table><tr><th>Day</th><th>Game 1 started</th><th>Answers</th></tr>${days.map((d) => `<tr><td>${esc(d.day)}</td><td>${d.s}</td><td>${d.n}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">None yet.</td></tr>`}</table>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
