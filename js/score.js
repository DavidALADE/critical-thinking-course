// The score: how many traps were caught, and how many honest cases were trusted. Two numbers, because
// either one alone can be won without thinking, by doubting everything or by believing everything.
// No page access, so it can be tested in Node.
export const TOTAL = 85; // scored cases: 75 in content/rounds.json, and 10 at the end of the games
const LATEST = 10;
const ENOUGH = 5; // of each kind, before saying which way someone leans
const LEAN = 0.25;

const HURRIED = 0.75; // misses this much quicker than right answers are worth mentioning

// The middle time, so one long pause doesn't change it much.
const middle = (list) => list.map((c) => c.secs).sort((a, b) => a - b)[Math.floor(list.length / 2)];

function pace(list) {
  const timed = list.filter((c) => c.secs);
  if (timed.length < ENOUGH) return null;
  const [right, wrong] = [timed.filter((c) => c.ok), timed.filter((c) => !c.ok)];
  return { each: middle(timed), hurried: right.length >= ENOUGH && wrong.length >= ENOUGH && middle(wrong) < middle(right) * HURRIED };
}

const TRUSTED = 0.8; // being right this often when certain is good enough to rely on

const count = (list) => ({ n: list.length, right: list.filter((c) => c.ok).length });

// How often they were right at each level of sureness, from guessing to certain.
function sureness(list) {
  const said = list.filter((c) => c.sure !== undefined);
  if (!said.length) return null;
  const levels = [0, 1, 2].map((s) => count(said.filter((c) => c.sure === s)));
  const certain = levels[2];
  return { levels, verdict: certain.n < ENOUGH ? "early" : certain.right / certain.n >= TRUSTED ? "good" : "over" };
}

// `list` holds the first try at each case, oldest first: { id, trap, ok, secs, sure }.
// `secs` and `sure` are missing for the cases that end a game.
export function tally(list) {
  const traps = count(list.filter((c) => c.trap));
  const honest = count(list.filter((c) => !c.trap));
  const enough = traps.n >= ENOUGH && honest.n >= ENOUGH;
  const gap = enough ? traps.right / traps.n - honest.right / honest.n : 0;
  const lean = !enough ? "early" : gap >= LEAN ? "doubting" : gap <= -LEAN ? "believing" : "even";
  // The first and latest ten must not share a case, or the comparison would mean nothing.
  const change = list.length >= LATEST * 2 ? { first: count(list.slice(0, LATEST)).right, latest: count(list.slice(-LATEST)).right } : null;
  return { traps, honest, lean, change, pace: pace(list), sureness: sureness(list) };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// What a friend receives. It says what went wrong too, because that's what makes it worth believing.
export function shareText({ traps, honest }) {
  const doubted = honest.n - honest.right;
  const caught = traps.n ? `I caught ${traps.right} of ${plural(traps.n, "trap")}` : "";
  const trusted = !honest.n ? "" : doubted ? `I doubted ${plural(doubted, "honest claim")}` : `I trusted ${honest.n === 1 ? "the honest claim" : `all ${honest.n} honest claims`}`;
  const join = doubted ? ", but " : " and ";
  return `In this critical thinking game, ${[caught, trusted].filter(Boolean).join(join)}. Can you beat that?`;
}
