// Practice: a few quick rounds with the question a game teaches, or mixed across the games played.
import { esc, frame, fromTop, go, next, stage, textButton } from "../ui.js";
import { GAMES, reminder } from "../questions.js";
import { played, report, save, scoreFirstTry, state } from "../store.js";
import { loadRounds } from "../content.js";
import { pickRound, SIZES } from "../practice-picker.js";
import { decodeSet, encodeSet, setText } from "../challenge.js";
import { sendText } from "../send.js";
import { duration, startClock, stopClock } from "../timer.js";
import { CERTAIN, SURE, TOOLS } from "./tools.js";
import { scoreStrip } from "./score.js";

const WORDS = { 3: "three", 5: "five", 10: "ten" };
const claimOf = (c) => c.claim || (c.post ? `“${c.post.join(" ")}”` : c.plan || `${c.who}’s message`);

// Asks how many rounds to play, unless `size` says.
export default async function practice(game, size) {
  const content = await loadRounds(game || "practice", () => practice(game, size));
  if (!content) return;
  const from = game ? [game] : GAMES.filter(played).length ? GAMES.filter(played) : GAMES;
  const pool = from.flatMap((g) => content[g].map((c) => ({ ...c, game: g })));
  const start = (n) => play(pickRound(pool, state.practice.seen, n), 0, [], { game, pool, size: n });
  if (size) return start(size);
  const screen = game || "practice";
  stage(screen);
  const [body, , foot] = frame(screen, "Practice");
  body.innerHTML = `<h1 class="got">How many rounds?</h1><p class="lead">Some are traps and some are honest. You’ll see how you did at the end.</p>`;
  foot.innerHTML = `<div class="ops">${SIZES.map((n) => `<button type="button" class="op" data-n="${n}">${n} rounds</button>`).join("")}</div>`;
  foot.onclick = (e) => {
    const b = e.target.closest("[data-n]");
    if (!b) return;
    foot.onclick = null;
    start(+b.dataset.n);
  };
}

// A friend's link: the same cases they played, then both results.
export async function fromChallenge(code) {
  const content = await loadRounds("practice", () => fromChallenge(code));
  if (!content) return;
  const friend = decodeSet(code);
  const pool = GAMES.flatMap((g) => content[g].map((c) => ({ ...c, game: g })));
  const round = friend && friend.ids.map((id) => pool.find((c) => c.id === id));
  if (!round || round.includes(undefined)) return go("home");
  stage("practice");
  const [body, , foot] = frame("practice", "Think It Through");
  const met = round.filter((c) => state.practice.seen[c.id]).length;
  body.innerHTML = `<h1 class="got">Your friend got ${friend.right} of ${round.length} rounds right in ${duration(friend.secs)}</h1><p class="job">This is a critical thinking game. Each round gives you something people come across every day, such as an advert, a post or an answer from an AI. <strong>Some are traps and some are honest, and you work out which.</strong></p><p class="job">You’ll play the same ${round.length} rounds. Take as long as you need: being right matters more than being quick.</p>${met ? `<p class="job">You’ve played ${met} of these before, so it isn’t quite an even match.</p>` : ""}<div class="gap"></div>`;
  next(foot, "", "Start", () => play(round, 0, [], { pool, friend }));
}

function play(round, i, said, set) {
  const c = round[i];
  startClock();
  TOOLS[c.game](c, `Round ${i + 1} of ${round.length}`, (ok, message, foot, sure) => {
    const secs = stopClock();
    const fresh = !state.practice.seen[c.id];
    if (fresh) scoreFirstTry(c.id, c.sound, ok, { secs, sure });
    state.practice.seen[c.id] = { ok, at: Date.now() };
    save();
    report({ source: "practice", item: c.id, chosen: ok ? "A" : "B", correct: ok });
    const all = [...said, { ok, secs, fresh, sure }];
    const last = i === round.length - 1;
    next(foot, message + (ok ? "" : reminder(c.game, c.sound)), last ? "See how I did" : "Next round", () =>
      last ? done(round, all, set) : play(round, i + 1, all, set),
    );
  });
}

function done(round, said, { game, pool, friend, size }) {
  state.practice.rounds += 1;
  save();
  const screen = game || "practice";
  stage(screen);
  const [body, , foot] = frame(screen, "How you did");
  const result = { n: round.length, right: said.filter((s) => s.ok).length, secs: said.reduce((t, s) => t + s.secs, 0), fresh: said.every((s) => s.fresh), surprises: said.filter((s) => !s.ok && s.sure === CERTAIN).length };
  body.innerHTML = `<h1 class="got">${result.right} of ${result.n} right first time</h1><p class="took">You took ${duration(result.secs)}.${friend ? ` Your friend got ${friend.right} of ${result.n} in ${duration(friend.secs)}.` : ""}</p><ul class="res">${round
    .map(
      (c, i) =>
        `<li class="${said[i].ok ? "" : "x"}"><i aria-label="${said[i].ok ? "Right" : "Missed"}">${said[i].ok ? "✓" : "✗"}</i><b>${esc(claimOf(c))}</b><span>${c.sound ? "This one held up. " : ""}${c.why}${said[i].sure === undefined ? "" : `<small>You said: ${SURE[said[i].sure].toLowerCase().replace("i’m", "I’m")}</small>`}</span></li>`,
    )
    .join("")}</ul>${scoreStrip()}`;
  const more = pool.some((c) => !state.practice.seen[c.id]);
  const url = `${location.origin}${location.pathname}#c=${encodeSet(
    round.map((c) => c.id),
    result.right,
    result.secs,
  )}`;
  const footer = (note = "") => {
    if (friend && !played("crowd")) next(foot, note, "Play the first game", () => go("crowd"));
    else {
      const all = more ? "" : "<p>You’ve played every round here. You can go again to make it stick.</p>";
      next(foot, note || all, more ? `Play ${friend ? "" : WORDS[size] + " "}more` : "Play them again", () => (friend ? go("practice") : practice(game, size)));
    }
    foot.append(textButton(`Challenge a friend with these ${result.n}`, () => sendText({ text: setText(result), url, item: "cases", footer })));
    if (!friend) foot.append(textButton("Play a different number", () => practice(game)));
    foot.append(textButton("Look back at your questions", () => go("questions")));
  };
  footer();
  fromTop();
}
