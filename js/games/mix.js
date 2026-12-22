// Level 2: a new claim. Choose which of the five questions to ask, then find the answer.
import { esc, frame, fromTop, go, next, say, see, stage, textButton } from "../ui.js";
import { GAMES, SKILLS, reminder } from "../questions.js";
import { finish, played, report, scoreFirstTry, started, state } from "../store.js";
import { loadRounds } from "../content.js";
import { duration, startClock, stopClock } from "../timer.js";
import { gameUrl, shareButton } from "../send.js";
import { TOOLS } from "./tools.js";
import { scoreStrip } from "./score.js";

// Each question and its colour, which is its poster’s on the homepage (lighter for the blue one, so dark text reads on it).
export const ASK = [
  [SKILLS.crowd.question, "#c9b5f5"],
  [SKILLS.shop.question, "#8fc0f0"],
  [SKILLS.dive.question, "#f7bcd3"],
  [SKILLS.gap.question, "#ff8648"],
  [SKILLS.ask.question, "#a5c97b"],
  ["None. It holds up", "#ffffff"], // offered on a "Caught in the wild" card, where there may be nothing to catch
];
const SET = 5; // cases played in one go
const HINT = {
  crowd: "This compares two groups of people. Which question checks who’s in them?",
  shop: "This is a promise, and the exact words matter. Which question tests the words?",
  dive: "Someone out there would know for certain. Which question leads you to them?",
  gap: "It goes from one fact to a big “so”. Which question tests what’s in between?",
  ask: "Look at what was typed to the AI. Which question checks that?",
};

export default async function mix() {
  const content = await loadRounds("mix", mix);
  if (!content) return;
  if (played("mix")) return start(content);
  intro(() => start(content));
}

function start(content) {
  const from = (setsPlayed() * SET) % content.mix.length;
  choose({ list: content.mix.slice(from, from + SET), from, total: content.mix.length }, 0, []);
}

// The first time, say what level 2 is. A question is only shown once its game has been played,
// because finding it is the game, so anyone who still has games to play is sent to the next one.
function intro(begin) {
  stage("mix");
  const [body, , foot] = frame("mix", "Level 2");
  const missing = GAMES.filter((g) => !played(g));
  const have = GAMES.length - missing.length;
  body.innerHTML = `<h1 class="got">${missing.length ? `You have ${have} of the 5 questions` : "You have five questions now"}</h1><p class="lead">In level 2 you get a new claim, and <strong>you choose which question to ask.</strong>${missing.length ? " It works best once you have all five." : " Then you find the answer."}</p><div class="prof">${GAMES.map(
    (g, i) =>
      `<div><i style="background:${played(g) ? ASK[i][1] : "#cbbfae"}"></i><span>${played(g) ? SKILLS[g].question : `Play game ${i + 1} to get this one`}</span></div>`,
  ).join("")}</div>`;
  if (!missing.length) return next(foot, "", "Show me a claim", begin);
  next(foot, "", `Play game ${GAMES.indexOf(missing[0]) + 1}`, () => go(missing[0]));
  foot.append(textButton("Start level 2 anyway", begin));
}

// Anyone who finished level 2 when it had only one set has played the first.
const setsPlayed = () => state.mixSets ?? (played("mix") ? 1 : 0);

function choose(set, i, said) {
  const { list, from } = set;
  stage("mix");
  const c = list[i];
  const want = GAMES.indexOf(c.game);
  const [, mid, foot] = frame("mix", `Case ${i + 1} of ${list.length}`);
  let first = null;
  startClock(); // choosing the question is part of the thinking
  mid.innerHTML = `<h1 class="case ${c.claim.length > 95 ? "smaller" : ""}">${esc(c.claim)}</h1>`;
  foot.innerHTML = `${say("", true)}<h2>Which question would you ask first?</h2><div class="six">${ASK.slice(0, GAMES.length)
    .map((a, k) => `<button type="button" data-k="${k}" style="background:${a[1]}">${a[0]}</button>`)
    .join("")}</div>`;
  see(foot);
  foot.onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const k = +b.dataset.k;
    if (first === null) {
      first = k === want;
      if (!i && !from) started("mix"); // the results page counts finishes on the first set
      report({ source: "mixed", item: `tool-${from + i + 1}`, chosen: "ABCDE"[k], correct: first });
    }
    if (k !== want) {
      const p = foot.querySelector(".say");
      p.textContent = HINT[c.game];
      p.hidden = false;
      b.disabled = true;
      return see(foot);
    }
    use(set, i, said, first);
  };
}

function use(set, i, said, asked) {
  const { list, from, total } = set;
  const c = list[i];
  TOOLS[c.game](c, `Case ${i + 1} of ${list.length}`, (ok, message, foot, sure) => {
    const secs = stopClock();
    report({ source: "mixed", item: `mix-${from + i + 1}`, chosen: ok ? "A" : "B", correct: ok });
    if (setsPlayed() * SET < total) scoreFirstTry(c.id, c.sound, ok, { secs, sure }); // after that, the sets come round again
    const all = [...said, { asked, ok, secs }];
    const last = i === list.length - 1;
    next(foot, message + (ok ? "" : reminder(c.game, c.sound)), last ? "See how I did" : "Next case", () =>
      last ? profile(set, all) : choose(set, i + 1, all),
    );
  });
}

function profile({ list, total }, said) {
  state.mixSets = setsPlayed() + 1;
  finish(
    "mix",
    said.map((s) => s.asked && s.ok),
  );
  stage("mix");
  const [body, , foot] = frame("mix", "How you did");
  const time = duration(said.reduce((t, s) => t + s.secs, 0));
  const mark = (ok, word) => `<b class="${ok ? "yes" : "no"}">${ok ? "✓" : "✗"} ${word}</b>`;
  body.innerHTML = `<h1 class="got">You asked the right question ${said.filter((s) => s.asked).length} of ${list.length} times</h1><p class="took">You took ${time}.</p><div class="prof">${list
    .map(
      (c, i) =>
        `<div><i style="background:${ASK[GAMES.indexOf(c.game)][1]}"></i><span>${SKILLS[c.game].question}<small>${SKILLS[c.game].name}</small></span><span class="marks">${mark(said[i].asked, "Asked")}${mark(said[i].ok, "Solved")}</span></div>`,
    )
    .join(
      "",
    )}</div>${scoreStrip()}<p class="hint gap">“Asked” means you chose this question first time. “Solved” means you got the case right first time. It’s only five cases, so treat it as a hint and not a verdict.</p>`;
  body.querySelector(".took").after(
    shareButton({
      hint: "Send them your result. See if they do better.",
      text: `I got ${said.filter((s) => s.ok).length} of ${list.length} rounds right in level 2 of this critical thinking game, in ${time}. How will you do?`,
      url: gameUrl(),
      item: "game",
    }),
  );
  if (state.mixSets * SET < total) next(foot, "", "Play five more", mix);
  else next(foot, "", "Play quick rounds", () => go("practice"));
  foot.append(textButton("Share something else with a friend", () => go("share")));
  fromTop();
  // One thing to work on: the first question they missed, or the first case that went wrong.
  const miss = [said.findIndex((s) => !s.asked), said.findIndex((s) => !s.ok)].find((i) => i >= 0);
  if (miss === undefined) return foot.append(textButton("Keep practising: quick rounds", () => go("practice")));
  const { game, sound } = list[miss];
  body.querySelector(".prof").insertAdjacentHTML("afterend", `<div class="work"><b>Work on next</b>${reminder(game, sound)}</div>`);
  foot.append(textButton(`Practise “${SKILLS[game].question}”`, () => go("practice-" + game)));
}
