// Level 2: a claim and no label. Pick the tool that fits, then use it.
import { esc, frame, fromTop, go, next, say, see, stage, textButton } from "../ui.js";
import { finish, played, report, scoreFirstTry, started, state } from "../store.js";
import { loadRounds } from "../content.js";
import { TOOLS } from "./tools.js";
import { scoreStrip } from "./score.js";

// The question behind each game, its colour, and what it looks like as a tool.
export const ASK = [
  ["What else is different?", "#ff8a68", "Ask the people"],
  ["What’s the least this could mean?", "#5cc6c4", "Stretch the words"],
  ["How would they know?", "#5fbfe4", "Dive to the source"],
  ["What has to be true?", "#ffd23f", "Pull out the blocks"],
  ["Did the question pick the answer?", "#ff9dc0", "Fix the message"],
  ["None. It holds up", "#ffffff"], // offered on a "Caught in the wild" card, where there may be nothing to catch
];
const SET = 5; // cases played in one go
const IDS = ["crowd", "shop", "dive", "gap", "ask"];
const HINT = {
  crowd: "This compares two groups of people. Which tool lets you check who’s in them?",
  shop: "This is a promise, and the exact words matter. Which tool tests the words?",
  dive: "Someone out there would know for certain. Which tool gets you to them?",
  gap: "It goes from one fact to a big “so”. Which tool tests what’s in between?",
  ask: "Look at what was typed to the AI. Which tool changes that?",
};

export default async function mix() {
  const content = await loadRounds("mix", mix);
  if (!content) return;
  const from = (setsPlayed() * SET) % content.mix.length;
  choose({ list: content.mix.slice(from, from + SET), from, total: content.mix.length }, 0, []);
}

// Anyone who finished level 2 when it had only one set has played the first.
const setsPlayed = () => state.mixSets ?? (played("mix") ? 1 : 0);

function choose(set, i, said) {
  const { list, from } = set;
  stage("mix");
  const c = list[i];
  const want = IDS.indexOf(c.game);
  const [, mid, foot] = frame("mix", `Case ${i + 1} of ${list.length}`);
  let first = null;
  mid.innerHTML = `<h1 class="case ${c.claim.length > 95 ? "smaller" : ""}">${esc(c.claim)}</h1>`;
  foot.innerHTML = `${say("", true)}<h2>Which tool do you pick up?</h2><div class="six">${ASK.slice(0, IDS.length)
    .map((a, k) => `<button type="button" data-k="${k}" style="background:${a[1]}">${a[2]}</button>`)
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

function use(set, i, said, tool) {
  const { list, from, total } = set;
  const c = list[i];
  TOOLS[c.game](c, `Case ${i + 1} of ${list.length}`, (ok, message, foot) => {
    report({ source: "mixed", item: `mix-${from + i + 1}`, chosen: ok ? "A" : "B", correct: ok });
    if (setsPlayed() * SET < total) scoreFirstTry(c.id, c.sound, ok); // after that, the sets come round again
    const all = [...said, { tool, ok }];
    const last = i === list.length - 1;
    next(foot, message, last ? "See how I did" : "Next case", () => (last ? profile(set, all) : choose(set, i + 1, all)));
  });
}

function profile({ list, total }, said) {
  state.mixSets = setsPlayed() + 1;
  finish(
    "mix",
    said.map((s) => s.tool && s.ok),
  );
  stage("mix");
  const [body, , foot] = frame("mix", "How you did");
  const mark = (ok, word) => `<b class="${ok ? "yes" : "no"}">${ok ? "✓" : "✗"} ${word}</b>`;
  body.innerHTML = `<h1 class="got">You picked the right tool ${said.filter((s) => s.tool).length} of ${list.length} times</h1><div class="prof">${list
    .map(
      (c, i) =>
        `<div><i style="background:${ASK[IDS.indexOf(c.game)][1]}"></i><span>${ASK[IDS.indexOf(c.game)][2]}</span><span class="marks">${mark(said[i].tool, "Picked")}${mark(said[i].ok, "Used")}</span></div>`,
    )
    .join(
      "",
    )}</div>${scoreStrip()}<p class="hint gap">“Picked” means you chose it first time. “Used” means you got the case right first time. It’s only five cases, so treat it as a hint and not a verdict.</p>`;
  if (state.mixSets * SET < total) {
    next(foot, "", "Play five more", mix);
    foot.append(textButton("Share something with a friend", () => go("share")));
  } else next(foot, "", "Share something with a friend", () => go("share"));
  foot.append(textButton("Keep practising: three quick rounds", () => go("practice")));
  fromTop();
}
