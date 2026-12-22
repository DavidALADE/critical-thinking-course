// The five hands-on tools: one short round of what each game teaches. A tool draws one case on its
// game's screen, under the question it answers, and calls end(ok, message, foot, sure) once. `ok` means the first full attempt was right,
// and `sure` is how sure they said they were of it.
import { SKILLS } from "../questions.js";
import { cancelLater, esc, fig, frame, later, LEO, next, PRIYA, say, see, stage } from "../ui.js";

// From least to most sure. The score page needs them in this order.
export const SURE = ["I’m guessing", "Fairly sure", "Certain"];
export const CERTAIN = 2;

const RIGHT = "✓ Right.";

function open(game, where) {
  cancelLater();
  stage(game);
  const parts = frame(game, where);
  parts[0].insertAdjacentHTML("beforebegin", `<p class="asking">${SKILLS[game].question}<small>${SKILLS[game].name}</small></p>`);
  return parts;
}

function buttons(box, title, list) {
  box.innerHTML = `${title ? `<h2>${title}</h2>` : ""}<div class="ops ${list.length === 2 ? "row" : ""}"></div>`;
  for (const [label, fn] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "op";
    b.textContent = label;
    b.onclick = fn;
    box.querySelector(".ops").append(b);
  }
  see(box);
}

// Asked after they commit and before anything is revealed. Changing something on screen takes the question away.
const howSure = (foot, then) => buttons(foot, "How sure are you?", SURE.map((label, i) => [label, () => then(i)]));

/* ---------- ask the crowd: two questions, then decide ---------- */
const HAIR = ["#4b1c14", "#7c4527", "#b87446", "#e9b98f"];
const COLOURS = { none: "#fff7ea", yes: "#ffc400", no: "#3f93e4" };

function personSvg(value, answer, i) {
  return `<svg viewBox="0 0 48 62" aria-hidden="true"><ellipse cx="28" cy="58" rx="18" ry="3.6" fill="rgba(120,30,40,.26)"/><rect class="shirt" x="10" y="22" width="28" height="36" rx="12" fill="${COLOURS[answer]}"/><circle cx="24" cy="14" r="11" fill="${HAIR[(i * 3) % 4]}"/><text x="24" y="46" text-anchor="middle" font-family="Sofia Sans,Arial,sans-serif" font-weight="800" font-size="16" fill="${answer === "no" ? "#fff" : "#3a0a1e"}">${value}</text></svg>`;
}

function askCrowd(c, where, end) {
  const [body, mid, foot] = open("crowd", where);
  const asked = [];
  const average = (side) => +(c.values[side].reduce((a, b) => a + b, 0) / 6).toFixed(1);
  const low = Math.min(average(0), average(1));
  const high = Math.max(average(0), average(1));
  body.innerHTML = `<h1>${esc(c.claim)}</h1><p class="job">Is something else different about these people? <strong>You get two questions.</strong></p>`;

  const draw = (ask) => {
    const yes = (side) => [...ask.who[side]].filter((x) => x === "1").length;
    mid.innerHTML = `<p class="asked" role="status">${ask ? `“${ask.q}”` : `Shirt numbers: ${c.means}`}</p>
      <div class="mix">${ask ? '<span><i style="background:#ffc400"></i>Yes</span><span><i style="background:#3f93e4"></i>No</span>' : ""}</div>
      <div id="field">${[0, 1]
        .map(
          (side) =>
            `<div class="side"><div class="ppl">${c.values[side].map((v, i) => `<span class="pp">${personSvg(v, ask ? (ask.who[side][i] === "1" ? "yes" : "no") : "none", i + side)}</span>`).join("")}</div><div class="blk" style="height:${84 + ((average(side) - low) / (high - low)) * 34}px"><div class="big">${average(side)}${c.unit}</div><span>${c.sides[side]}</span>${ask ? `<span>${yes(side)} yes, ${6 - yes(side)} no</span>` : ""}</div></div>`,
        )
        .join("")}</div>`;
  };
  const choose = () => {
    if (asked.length === 2) return decide();
    const list = c.asks
      .filter((a) => !asked.includes(a))
      .map((a) => [
        a.q,
        () => {
          asked.push(a);
          draw(a);
          choose();
        },
      ]);
    if (asked.length) list.push(["I’ve seen enough", decide]);
    buttons(foot, asked.length ? "One question left" : "What do you want to ask everyone?", list);
  };
  const decide = () =>
    buttons(foot, "So what’s behind the difference?", [
      [c.sound ? "It looks like a fair claim" : "The claim looks fair", () => howSure(foot, (sure) => settle(true, sure))],
      ["Something else about them", () => howSure(foot, (sure) => settle(false, sure))],
    ]);
  const settle = (fair, sure) => {
    const key = c.asks.find((a) => a.key);
    const ok = fair === c.sound;
    draw(key);
    end(ok, `<p><strong>${ok ? RIGHT : "✗ Not this time."}</strong> ${asked.includes(key) ? "" : `The question to ask was “${key.q}” `}${c.why}</p>`, foot, sure);
  };
  draw();
  choose();
}

/* ---------- choices on several lines, used by the sign and the message ---------- */
// Every line starts with nothing picked, so doing nothing is never the answer.
const unpicked = (list) => list.map(() => -1);
const lines = (list, at, { locked, note = () => "" } = {}) =>
  `<div class="good">${list
    .map(
      ({ name, set }, i) =>
        `<div class="dial"><b>${name}</b><div role="group" aria-label="${name.replace(/<[^>]+>/g, "")}">${set.map((s, k) => `<button type="button" data-i="${i}" data-k="${k}" aria-pressed="${at[i] === k}" ${locked ? "disabled" : ""}>${s}</button>`).join("")}</div>${note(i)}</div>`,
    )
    .join("")}</div>`;

// Redraws after each pick, and shows the button once every line has one.
function pickLines(body, foot, at, draw, footer) {
  const update = () => {
    draw();
    const left = at.filter((k) => k < 0).length;
    if (!left) return footer();
    foot.innerHTML = `<p class="say" role="status" style="margin:0!important">${left === at.length ? "Pick one on every line." : `${left} more line${left === 1 ? "" : "s"} to go.`}</p>`;
    see(foot);
  };
  body.onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const { i, k } = b.dataset;
    at[i] = +k;
    update();
    body.querySelector(`[data-i="${i}"][data-k="${k}"]`).focus({ preventScroll: true });
  };
  update();
}

/* ---------- stretch the sign: get away with as much as the words allow ---------- */
function stretchSign(c, where, end) {
  const [body, , foot] = open("shop", where);
  const at = unpicked(c.dials);
  const breaks = (i, k) => c.dials[i].breaks?.[k];
  // The worst setting that still keeps the sign true.
  const worst = c.dials.map((d, i) => d.set.findLastIndex((_, k) => !breaks(i, k)));
  const sign = `<div class="sign"><h1 class="big">${esc(c.claim)}</h1></div>`;
  const draw = () => {
    body.innerHTML = `${sign}<p class="job tight">You run this place, and you’re sneaky. <strong>On each line, pick the worst you can get away with before the sign becomes a lie.</strong></p>${lines(c.dials, at)}`;
  };
  const check = (honest, sure) => {
    body.onclick = null;
    const wrong = at.filter((k, i) => k !== worst[i]).length;
    const note = (i) => {
      if (at[i] === worst[i]) return '<p class="mark">✓ Right</p>';
      const said = c.dials[i].set[at[i]];
      const best = c.dials[i].set[worst[i]];
      return `<p class="mark x">✗ You picked “${said}”. ${breaks(i, at[i]) || `The sign is still true with “${best}”.`}</p>`;
    };
    body.innerHTML = sign + lines(c.dials, worst, { locked: true, note });
    const judged = honest === c.sound;
    const verdict = `This sign ${c.sound ? "means what it says" : "leaves room for a trick"}.`;
    const result = judged ? (wrong ? `✗ Right about the sign, but ${wrong} of ${at.length} lines ${wrong === 1 ? "was" : "were"} wrong.` : RIGHT) : `✗ ${verdict}`;
    end(judged && !wrong, `<p><strong>${result}</strong> ${c.why}</p>`, foot, sure);
  };
  // Saying whether it's a trick is what sends the answer in, so trusting an honest sign is a choice too.
  const judge = (honest) => () => howSure(foot, (sure) => check(honest, sure));
  const verdicts = [
    ["It leaves room for a trick", judge(false)],
    ["It means what it says", judge(true)],
  ];
  pickLines(body, foot, at, draw, () => buttons(foot, "So what do you make of this sign?", verdicts));
}

/* ---------- dive: air for two sources, then cross out what they don't back up ---------- */
function diveForIt(c, where, end) {
  const [body, , foot] = open("dive", where);
  const screen = document.getElementById("dive");
  screen.classList.remove("up");
  screen.style.setProperty("--d", "42%");
  const seen = [];
  const cut = new Set();
  const draw = (locked) => {
    body.innerHTML = `<div class="post"><small>${locked ? "The post" : seen.length ? "Tap any words that aren’t backed up" : "A post you’re about to share"}</small><h1 class="big">${c.post
      .map((t, i) =>
        seen.length && !locked
          ? `<button type="button" class="w ${cut.has(i) ? "cut" : ""}" data-w="${i}" aria-pressed="${cut.has(i)}">${t}</button>`
          : `<span class="w ${cut.has(i) ? "cut" : ""}">${t}</span>`,
      )
      .join(" ")}</h1></div>
      <p class="job" ${locked ? "hidden" : ""}>${seen.length < 2 ? `Air for <strong>${seen.length ? "one more dive" : "two dives"}</strong>. Who would really know?` : "You’re out of air. Decide with what you’ve found."}</p>
      <div class="wrecks">${c.sources
        .map((s, i) =>
          seen.includes(i)
            ? `<div class="wreck open"><small>${s.who}</small>“${s.says}”</div>`
            : `<button type="button" class="wreck" data-s="${i}" ${seen.length > 1 || locked ? "disabled" : ""}>${s.who}</button>`,
        )
        .join("")}</div>`;
  };
  const footer = () => {
    if (!seen.length) {
      foot.innerHTML = '<p class="say" role="status" style="margin:0!important">Tap a source to dive to it.</p>';
      return see(foot);
    }
    next(foot, "", cut.size === c.post.length ? "Don’t share any of it" : cut.size ? "Share what’s left" : "Share all of it", () => howSure(foot, check));
  };
  const check = (sure) => {
    body.onclick = null;
    const ok = c.wrong.length === cut.size && c.wrong.every((w) => cut.has(w));
    const key = c.sources.findIndex((s) => s.key);
    const missed = !seen.includes(key);
    if (missed) seen.push(key);
    cut.clear();
    c.wrong.forEach((w) => cut.add(w));
    draw(true);
    end(ok, `<p><strong>${ok ? RIGHT : "✗ Not this time."}</strong> ${missed ? `The one who’d know was “${c.sources[key].who}”. ` : ""}${c.why}</p>`, foot, sure);
  };
  body.onclick = (e) => {
    const s = e.target.closest("[data-s]");
    const w = e.target.closest("[data-w]");
    if (s && seen.length < 2) seen.push(+s.dataset.s);
    else if (w) {
      const i = +w.dataset.w;
      if (!cut.delete(i)) cut.add(i);
    } else return;
    draw();
    footer();
    if (w) body.querySelector(`[data-w="${w.dataset.w}"]`).focus({ preventScroll: true });
  };
  draw();
  footer();
}

/* ---------- pull the blocks: take out what isn't holding the idea up ---------- */
function pullBlocks(c, where, end) {
  const [body, mid, foot] = open("gap", where);
  const out = new Set();
  let pick = -1;
  let busy = false;
  body.innerHTML = '<p class="job tight"><strong>Pull out every block this idea can stand without.</strong> Don’t let it fall.</p>';
  const draw = (fall = -1) => {
    const falling = fall >= 0;
    mid.innerHTML = `<div class="tow ${falling ? "fall" : ""}">${LEO("fig" + (falling ? " above" : ""))}<div class="bk plan ${falling ? "above" : ""}">${c.plan}</div>${c.blocks
      .map((b, i) =>
        out.has(i)
          ? ""
          : `<button type="button" class="bk ${pick === i ? "pick" : ""} ${falling && i < fall ? "above" : ""} ${fall === i ? "gone" : ""}" data-b="${i}">${b.t}</button>`,
      )
      .join("")}<div class="bk base">${c.base}</div></div>`;
  };
  const rest = (note) => {
    pick = -1;
    draw();
    if (!note) {
      foot.innerHTML = '<p class="say" role="status" style="margin:0!important">Tap a block to test it.</p>';
      return see(foot);
    }
    next(foot, say(note), out.size === c.blocks.length ? "It stands on the facts alone" : "It needs what’s left", () => howSure(foot, check));
  };
  const check = (sure) => {
    const extra = c.blocks.findIndex((b, i) => !b.needed && !out.has(i));
    mid.onclick = null;
    if (extra < 0) return end(true, `<p><strong>${RIGHT}</strong> ${c.why}</p>`, foot, sure);
    c.blocks.forEach((b, i) => !b.needed && out.add(i));
    const spare = c.blocks[extra];
    draw();
    end(false, `<p><strong>✗ It didn’t need “${spare.t}”.</strong> ${spare.s} ${spare.after.replace("Still standing. ", "")}</p><p>${c.why}</p>`, foot, sure);
  };
  mid.onclick = (e) => {
    const b = e.target.closest("[data-b]");
    if (!b || busy) return;
    pick = +b.dataset.b;
    draw();
    buttons(foot, c.blocks[pick].s, [
      ["Pull it out", pull],
      ["Leave it in", () => rest("Left in for now.")],
    ]);
  };
  const pull = () => {
    const i = pick;
    const block = c.blocks[i];
    pick = -1;
    busy = true;
    foot.innerHTML = '<p class="say" role="status" style="margin:0!important">Pulling…</p>';
    if (!block.needed) {
      mid.querySelector(`[data-b="${i}"]`).classList.add("gone");
      later(() => {
        busy = false;
        out.add(i);
        rest(block.after);
      }, 450);
      return;
    }
    draw(i);
    mid.onclick = null;
    later(() => {
      c.blocks.forEach((b, n) => !b.needed && out.add(n));
      draw();
      end(false, `<p><strong>✗ ${block.after.replace("Down it came. ", "Down it came. </strong>")}</p><p>${c.why}</p>`, foot);
    }, 1700);
  };
  rest();
}

/* ---------- fix the message: take out the words that push ---------- */
const FACES = {
  Omar: fig(
    ["#8a4b2d", "#74391f"],
    ["", '<path d="M53 68q-4-36 33-36t33 36q-6-14-14-18H67q-10 4-14 18z" fill="#2a0715"/><path d="M58 88q28 34 56 0-2 22-28 22T58 88z" fill="#2a0715"/>'],
    "#2f7fd6",
  ),
  Mei: fig(
    ["#f0c8a0", "#d9a97e"],
    ['<path d="M50 70q-6-44 36-44t36 44l4 40H46z" fill="#1d0a08"/>', '<path d="M54 66q2-30 32-30t32 30H54z" fill="#1d0a08"/>'],
    "#0b7a4b",
  ),
  Lena: PRIYA,
  Kofi: LEO(),
};

function fixMessage(c, where, end) {
  const [body, , foot] = open("ask", where);
  const CUT = 1;
  const at = unpicked(c.lines);
  let tries = 0;
  let sure;
  const draw = (reply, locked) => {
    const list = c.lines.map((l, i) => ({ name: at[i] === CUT ? `<s>${l.t}</s>` : l.t, set: ["Keep", "Cut"] }));
    body.innerHTML = `<p class="job tight"><strong>Get ${c.who} an honest, useful answer.</strong> Keep or cut each line of the message. Some messages are fine as they are.</p>
      <div class="who small">${FACES[c.who]}<b>${c.who}’s message to an AI</b></div>${lines(list, at, { locked })}
      ${reply ? `<div class="a" role="status"><small>The AI</small>${reply}</div>` : ""}`;
  };
  const footer = (note = "") => next(foot, note, "Ask the AI", () => (tries ? send() : howSure(foot, send)));
  const send = (said = sure) => {
    sure = said;
    tries++;
    const pushing = c.lines.some((l, i) => l.push && at[i] !== CUT);
    const thin = c.lines.some((l, i) => l.need && at[i] === CUT);
    if (pushing || thin) {
      draw(pushing ? c.pushed : c.thin);
      return footer(say(pushing ? "It’s just agreeing. Which line is telling it what to say?" : "It has less to go on now. What did it need to know?"));
    }
    body.onclick = null;
    draw(c.good, true);
    const ok = tries === 1;
    end(ok, `<p><strong>${ok ? "✓ Got it first time." : "Got there."}</strong> ${c.why}</p>`, foot, sure);
  };
  pickLines(body, foot, at, () => draw(), () => footer());
}

export const TOOLS = { crowd: askCrowd, shop: stretchSign, dive: diveForIt, gap: pullBlocks, ask: fixMessage };
