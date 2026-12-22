// Practice: three quick rounds with the question a game teaches, or mixed across the games played.
import { esc, frame, fromTop, go, next, stage, textButton } from "../ui.js";
import { GAMES, reminder } from "../questions.js";
import { played, report, save, scoreFirstTry, state } from "../store.js";
import { loadRounds } from "../content.js";
import { pickRound } from "../practice-picker.js";
import { TOOLS } from "./tools.js";
import { scoreStrip } from "./score.js";

const claimOf = (c) => c.claim || (c.post ? `“${c.post.join(" ")}”` : c.plan || `${c.who}’s message`);

export default async function practice(game) {
  const content = await loadRounds(game || "practice", () => practice(game));
  if (!content) return;
  const from = game ? [game] : GAMES.filter(played).length ? GAMES.filter(played) : GAMES;
  const pool = from.flatMap((g) => content[g].map((c) => ({ ...c, game: g })));
  play(pickRound(pool, state.practice.seen), 0, [], { game, pool });
}

function play(round, i, said, set) {
  const c = round[i];
  TOOLS[c.game](c, `Round ${i + 1} of ${round.length}`, (ok, message, foot) => {
    if (!state.practice.seen[c.id]) scoreFirstTry(c.id, c.sound, ok);
    state.practice.seen[c.id] = { ok, at: Date.now() };
    save();
    report({ source: "practice", item: c.id, chosen: ok ? "A" : "B", correct: ok });
    const all = [...said, ok];
    const last = i === round.length - 1;
    next(foot, message + (ok ? "" : reminder(c.game, c.sound)), last ? "See how I did" : "Next round", () =>
      last ? done(round, all, set) : play(round, i + 1, all, set),
    );
  });
}

function done(round, said, { game, pool }) {
  state.practice.rounds += 1;
  save();
  const screen = game || "practice";
  stage(screen);
  const [body, , foot] = frame(screen, "How you did");
  const n = said.filter(Boolean).length;
  body.innerHTML = `<h1 class="got">${n} of ${round.length} right first time</h1><ul class="res">${round
    .map(
      (c, i) =>
        `<li class="${said[i] ? "" : "x"}"><i aria-label="${said[i] ? "Right" : "Missed"}">${said[i] ? "✓" : "✗"}</i><b>${esc(claimOf(c))}</b><span>${c.sound ? "This one held up. " : ""}${c.why}</span></li>`,
    )
    .join("")}</ul>${scoreStrip()}`;
  const more = pool.some((c) => !state.practice.seen[c.id]);
  next(foot, more ? "" : "<p>You’ve played every round here. You can go again to make it stick.</p>", more ? "Play three more" : "Play them again", () =>
    practice(game),
  );
  foot.append(textButton("Look back at your questions", () => go("questions")));
  foot.append(textButton("Back to the homepage", () => go("home")));
  fromTop();
}
