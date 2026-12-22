// The score page, and the short version shown after a practice set.
import { cancelLater, frame, fromTop, go, next, stage, textButton } from "../ui.js";
import { played, state } from "../store.js";
import { shareText, tally, TOTAL } from "../score.js";
import { duration } from "../timer.js";
import { sendText } from "../send.js";
import { SURE } from "./tools.js";

const KINDS = [
  { key: "traps", trap: true, name: "Traps caught", missed: "missed", none: "No traps met yet." },
  { key: "honest", trap: false, name: "Honest ones trusted", missed: "doubted", none: "No honest ones met yet." },
];
const LEANS = {
  early: ["Which way do you lean?", "A few more cases will show whether you tend to doubt too much or believe too much."],
  doubting: ["You lean towards doubting", "You’re better at catching traps than trusting what’s honest. Before you call something a trap, find the exact words that are wrong."],
  believing: ["You lean towards believing", "You’re better at trusting what’s honest than catching traps. Before you say yes, ask what the claim leaves out."],
  even: ["You don’t lean either way", "You do about as well with traps as with honest claims, so you’re judging each one and not just doubting or believing."],
};

const SURENESS = {
  early: ["Right when you’re sure?", "A few more cases will show whether you can rely on feeling certain."],
  good: ["You can rely on feeling certain", "When you say you’re certain, you’re usually right."],
  over: ["You’re sometimes sure and wrong", "That’s when people get fooled. Before you say you’re certain, ask what would show you’re wrong."],
};

const big = (t) => `<b class="big">${t.right}<small> of ${t.n}</small></b>`;

// One tile for each case, in the order they were played.
const tiles = (kind) =>
  `<div class="tiles" aria-hidden="true">${state.score
    .filter((c) => c.trap === kind.trap)
    .map((c) => `<i class="${c.ok ? "" : "x"}">${c.ok ? "✓" : "✗"}</i>`)
    .join("")}</div>`;

// Both numbers in one line of boxes, for the end of a practice set.
export function scoreStrip() {
  if (!state.score.length) return "";
  const t = tally(state.score);
  return `<button type="button" class="strip" data-to="score"><b>Your score so far</b>${KINDS.map((k) => `<span class="${k.key}">${big(t[k.key])}${k.name}</span>`).join("")}</button>`;
}

export default function score() {
  cancelLater();
  stage("score");
  const [body, , foot] = frame("score", "Your score");
  const list = state.score;
  const playOn = () => go(played("crowd") ? "practice" : "crowd");
  if (!list.length) {
    body.innerHTML = `<h1 class="got">Your score starts with your next new case</h1><p class="job">You’ll get two numbers: the traps you catch, and the honest claims you trust.</p>`;
    return next(foot, "", played("crowd") ? "Play quick rounds" : "Play the first game", playOn);
  }
  const t = tally(list);
  const [title, text] = LEANS[t.lean];
  body.innerHTML = `<h1 class="got">Can you tell a trap from the truth?</h1>
    ${KINDS.map((k) => {
      const { n, right } = t[k.key];
      return `<section class="kind ${k.key}"><h2>${k.name}</h2>${n ? `<p>${big(t[k.key])}<span>${n - right} ${k.missed}</span></p>${tiles(k)}` : `<p>${k.none}</p>`}</section>`;
    }).join("")}
    <section class="lean"><h2>${title}</h2><p>${text}</p></section>
    ${
      t.sureness
        ? `<section class="lean"><h2>${SURENESS[t.sureness.verdict][0]}</h2><p>${SURENESS[t.sureness.verdict][1]}</p><ul class="sure">${t.sureness.levels
            .map((l, i) => `<li><span>${SURE[i]}</span><b>${l.n ? `${l.right} of ${l.n} right` : "Not yet"}</b></li>`)
            .reverse()
            .join("")}</ul></section>`
        : ""
    }
    ${
      t.change
        ? `<section class="lean"><h2>Then and now</h2><p class="then"><span>First ten cases <b>${t.change.first} right</b></span><span>Latest ten <b>${t.change.latest} right</b></span></p><p>Practice gets harder as you get more right, so holding steady is progress too.</p></section>`
        : ""
    }
    ${
      t.pace
        ? `<section class="lean"><h2>About ${duration(t.pace.each)} a case</h2><p>${t.pace.hurried ? "You’re usually quicker on the ones you get wrong. Slowing down may help." : "There’s no prize for being fast. Take as long as you need."}</p></section>`
        : ""
    }
    <details><summary>How the score works</summary><p>Only your first try at each case counts, so replaying one won’t change your score. A trap is caught when you find what’s wrong with it. An honest one is trusted when you leave it as it is.</p><p>A few cases have only two answers, so luck plays a part. The more you play, the more the numbers mean. You’ve met ${list.length} of ${TOTAL} cases.</p><p>Your time is how long you spend deciding in practice and level 2. It stops when you leave the page, and it never changes your score.</p><p>How sure you were doesn’t change your score either. If you knock down a tower by pulling a block it needed, you’ve already found out, so you aren’t asked.</p></details>`;
  const footer = (note = "") => {
    next(foot, note, "Play more", playOn);
    foot.append(textButton("Challenge a friend with my score", () => sendText({ text: shareText(t), url: location.origin + location.pathname, item: "score", footer })));
  };
  footer();
  fromTop();
}
