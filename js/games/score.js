// The score page, and the short version shown after a practice set.
import { cancelLater, frame, fromTop, go, next, stage, textButton } from "../ui.js";
import { played, report, state } from "../store.js";
import { shareText, tally, TOTAL } from "../score.js";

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
    body.innerHTML = `<h1>Your score starts with your next new case</h1><p class="job">You’ll get two numbers: the traps you catch, and the honest claims you trust.</p>`;
    return next(foot, "", played("crowd") ? "Play three quick rounds" : "Play the first game", playOn);
  }
  const t = tally(list);
  const [title, text] = LEANS[t.lean];
  body.innerHTML = `<h1>Can you tell a trap from the truth?</h1>
    ${KINDS.map((k) => {
      const { n, right } = t[k.key];
      return `<section class="kind ${k.key}"><h2>${k.name}</h2>${n ? `<p>${big(t[k.key])}<span>${n - right} ${k.missed}</span></p>${tiles(k)}` : `<p>${k.none}</p>`}</section>`;
    }).join("")}
    <section class="lean"><h2>${title}</h2><p>${text}</p></section>
    ${
      t.change
        ? `<section class="lean"><h2>Then and now</h2><p class="then"><span>First ten cases <b>${t.change.first} right</b></span><span>Latest ten <b>${t.change.latest} right</b></span></p><p>Practice gets harder as you get more right, so holding steady is progress too.</p></section>`
        : ""
    }
    <details><summary>How the score works</summary><p>Only your first try at each case counts, so replaying one won’t change your score. A trap is caught when you find what’s wrong with it. An honest one is trusted when you leave it as it is.</p><p>A few cases have only two answers, so luck plays a part. The more you play, the more the numbers mean. You’ve met ${list.length} of ${TOTAL} cases.</p></details>`;
  const footer = (note = "") => {
    next(foot, note, "Play three more", playOn);
    foot.append(textButton("Challenge a friend with my score", () => send(t, footer)));
  };
  footer();
  fromTop();
}

async function send(t, footer) {
  const url = location.origin + location.pathname;
  const text = shareText(t);
  const sent = () => report({ source: "share", item: "score" });
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return sent();
    } catch (e) {
      if (e.name === "AbortError") return; // they closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    sent();
    footer('<p class="say" role="status">Copied. Paste it into a message to your friend.</p>');
  } catch {
    footer('<label class="copy">Copy this and send it to your friend<input readonly></label>');
    const input = document.querySelector("#score .copy input");
    input.value = `${text} ${url}`;
    input.onfocus = () => input.select();
  }
}
