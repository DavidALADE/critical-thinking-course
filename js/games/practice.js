// Practice after the games: five cases at a time, from one game or mixed across every game played.
import { $, ask, esc, frame, go, next, textButton } from "../ui.js";
import { played, report, save, state } from "../store.js";
import { pickRound } from "../practice-picker.js";

export const GAMES = ["crowd", "shop", "dive", "gap", "ask"];
let content;

function pool(game) {
  if (game) return content[game];
  const open = GAMES.filter(played);
  return (open.length ? open : GAMES).flatMap((g) => content[g]);
}

export default async function practice(game) {
  if (!content) {
    const [body, , foot] = frame("practice", "Practice");
    body.innerHTML = '<p class="job">Finding your cases…</p>';
    foot.parentNode.hidden = true;
    try {
      const reply = await fetch("content/practice.json");
      if (!reply.ok) throw new Error(reply.status);
      content = await reply.json();
    } catch {
      body.innerHTML = '<h1>The cases didn’t load</h1><p class="job">Check your connection, then try again.</p>';
      foot.parentNode.hidden = false;
      next(foot, "", "Try again", () => practice(game));
      return;
    }
    if (!$("practice").classList.contains("on")) return; // they've gone somewhere else
  }
  show(pickRound(pool(game), state.practice.seen), 0, [], game);
}

const size = (stem) => (stem.length <= 125 ? "case" : "case long");
const sentence = (t) => (/[.?!”]$/.test(t) ? t : t + ".");
const best = (q) => q.options.find((o) => o.correct);

function show(round, i, said, game) {
  const q = round[i];
  const [, mid, foot] = frame("practice", `Case ${i + 1} of ${round.length}`);
  mid.innerHTML = `<p class="${size(q.stem)}">${esc(q.stem)}</p>`;
  ask(
    foot,
    q.prompt,
    q.options.map((o) => ({ t: o.text, o })),
    ({ o }) => {
      const ok = o.correct === true;
      state.practice.seen[q.id] = { ok, at: Date.now() };
      save();
      report({ source: "practice", item: q.id, chosen: o.id, correct: ok });
      const right = best(q);
      const sources = (q.sources || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(", ");
      next(
        foot,
        `<p class="hint">You said: ${esc(o.text)}</p><p><strong>${ok ? "✓ Right." : "✗ Not quite."}</strong> ${esc(o.feedback.replace(/^Right[.:]\s*/, ""))}</p>` +
          (ok ? "" : `<p><strong>Best answer: ${esc(sentence(right.text))}</strong> ${esc(right.feedback.replace(/^Right[.:]\s*/, ""))}</p>`) +
          (sources ? `<p class="hint">Source: ${sources}</p>` : ""),
        i < round.length - 1 ? "Next case" : "See how I did",
        () => (i < round.length - 1 ? show(round, i + 1, [...said, ok], game) : done(round, [...said, ok], game)),
      );
    },
  );
}

function done(round, said, game) {
  state.practice.rounds += 1;
  save();
  const n = said.filter(Boolean).length;
  const [body, , foot] = frame("practice", "How you did");
  const lessons = round.filter((q, i) => !said[i] && q.takeaway);
  body.innerHTML = `<h1 class="got">You got ${n} of ${round.length} right</h1>
    <div class="sq">${said.map((ok, i) => `<i role="img" aria-label="Case ${i + 1}: ${ok ? "right" : "missed"}" style="${ok ? "background:#0b6b45;color:#fff" : "border:3px dashed #a98f86"}">${ok ? "✓" : ""}</i>`).join("")}</div>
    ${lessons.length ? `<div class="lrn"><div><small>Worth remembering</small>${lessons.map((q) => `<p>${esc(q.takeaway)}</p>`).join("")}</div></div><p class="hint gap">The ones you missed will come back another day.</p>` : ""}`;
  next(foot, "", "Five more", () => practice(game));
  foot.append(textButton("See all five questions", () => go("home")));
}
