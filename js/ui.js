// Shared pieces every game is built from: the question box, the screen frame, no-hint rounds and end pages.
import { state, finish, report } from "./store.js";

export const $ = (id) => document.getElementById(id);
export const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// The colour behind each screen, seen when a phone scrolls past the end.
const BEHIND = {
  crowd: "#3a0a1e",
  shop: "#07434a",
  dive: "#04162c",
  gap: "#3a0a1e",
  ask: "#560f33",
  mix: "#3a0a1e",
  practice: "#3a0a1e",
  trap: "#15174f",
  share: "#15174f",
  wild: "#2f1250",
  home: "#3a0a1e",
  about: "#fff1dc",
};

// Puts one screen in front. Practice borrows the games' screens, so this isn't always the address.
export function stage(id) {
  for (const s of document.querySelectorAll(".scr")) s.classList.toggle("on", s.id === id);
  document.body.style.background = BEHIND[id];
}

export const say = (text, hidden = false) => `<p class="say" role="status" ${hidden ? "hidden" : ""}>${text}</p>`;

const BACK = '<button class="back" type="button" data-to="home">← Home</button>';
const CALM = matchMedia("(prefers-reduced-motion: reduce)");

export function go(screen) {
  if (location.hash === "#" + screen) dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = screen;
}

// One pending animation step at a time. Leaving a screen cancels it.
let timer;
export function later(fn, ms) {
  timer = setTimeout(fn, ms);
}
export function cancelLater() {
  clearTimeout(timer);
}

export function textButton(label, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "txt";
  b.textContent = label;
  b.onclick = fn;
  return b;
}

// A question waits for a real choice. A wrong pick explains itself and leaves the question open.
export function ask(box, q, ops, done, row) {
  box.innerHTML = `<p class="say" role="status" hidden></p><h2></h2><div class="ops ${row ? "row" : ""}"></div>`;
  box.querySelector("h2").textContent = q;
  const say = box.querySelector(".say"),
    o = box.querySelector(".ops");
  for (const a of ops) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "op";
    b.textContent = a.t;
    b.onclick = () => {
      if (a.no) {
        say.textContent = a.no;
        say.hidden = false;
        b.classList.add("no");
        b.disabled = true;
        see(box);
      } else done(a);
    };
    o.append(b);
  }
  see(box);
}
export function see(box) {
  requestAnimationFrame(() => {
    const f = box.closest(".foot");
    if (f) f.scrollIntoView({ block: "end", behavior: CALM.matches ? "auto" : "smooth" });
  });
}
export function next(box, html, label, f, cls = "") {
  box.innerHTML = `<div class="${cls}">${html}</div>`;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "go";
  b.textContent = label;
  b.onclick = f;
  box.append(b);
  see(box);
}
export const frame = (id, where) => {
  $(id).innerHTML =
    `<div class="top"><div class="bar">${BACK}<span>${where}</span></div><div class="body"></div></div><div class="mid"></div><div class="foot"><div></div></div>`;
  $(id).focus({ preventScroll: true });
  scrollTo(0, 0);
  return [$(id).querySelector(".body"), $(id).querySelector(".mid"), $(id).querySelector(".foot>div")];
};
export function endCard(box, q, how, to, label) {
  next(box, `<h2>${q}</h2><p style="margin-top:10px">${how}</p>`, "What did I just learn?", () => learned(to, label), "end");
  box.append(textButton("Back to the homepage", () => go("home")));
}

// Three new cases with no hints, then a list of what you got right and wrong.
export function rounds(id, list, i, said, draw, fin, word) {
  const [b, m, f] = frame(id, `${word} ${i + 1} of ${list.length}`),
    q = list[i];
  draw(q, b, m);
  ask(
    f,
    q[1],
    q[2].map((t, o) => ({ t, o })),
    (a) => {
      const ok = a.o === q[3];
      report({ source: "game", item: `${id}-${i + 1}`, chosen: "ABCDEF"[a.o], correct: ok });
      const all = [...said, a.o],
        last = i === list.length - 1;
      next(
        f,
        `<p><strong>${ok ? "✓ Right." : `✗ Not quite. It’s “${q[2][q[3]]}”.`}</strong> ${q[4]}</p>`,
        last ? "See how I did" : `Next ${word.toLowerCase()}`,
        () => (last ? fin(all) : rounds(id, list, i + 1, all, draw, fin, word)),
      );
    },
    q[2].length === 2,
  );
}
export function results(id, list, said, q, how, to, label, again) {
  const n = said.filter((o, i) => o === list[i][3]).length,
    [b, m, f] = frame(id, "How you did");
  finish(
    id,
    said.map((o, i) => o === list[i][3]),
  );
  b.innerHTML = `<h1 class="got">You got ${n} of ${list.length} right</h1><ul class="res">${list
    .map((r, i) => {
      const ok = said[i] === r[3];
      return `<li class="${ok ? "" : "x"}"><i aria-label="${ok ? "Right" : "Wrong"}">${ok ? "✓" : "✗"}</i><b>${r[5] || r[0]}</b><span>${ok ? `You said: ${r[2][said[i]]}` : `You said: ${r[2][said[i]]}<br><b>Answer: ${r[2][r[3]]}</b>`}</span></li>`;
    })
    .join("")}</ul><div style="height:16px"></div>`;
  endCard(f, q, how, to, label);
  if (n < 2) {
    const g = f.querySelector(".go"),
      t = f.querySelector(".txt");
    g.textContent = "Try these three again";
    g.onclick = again;
    t.textContent = "What did I just learn?";
    t.onclick = () => learned(to, label);
  }
}
export function fig(skin, hair, shirt, cls = "") {
  return `<svg class="${cls}" viewBox="0 0 170 200" aria-hidden="true">${hair[0]}<path d="M22 200q0-78 64-78t64 78z" fill="${shirt}"/><path d="M74 100h24v24q-12 12-24 0z" fill="${skin[1]}"/><circle cx="86" cy="74" r="32" fill="${skin[0]}"/>${hair[1]}<circle cx="76" cy="80" r="3.4" fill="#2a0715"/><circle cx="99" cy="80" r="3.4" fill="#2a0715"/><path d="M80 93q8 5 15 0" fill="none" stroke="#2a0715" stroke-width="3" stroke-linecap="round"/></svg>`;
}
export const SAM = fig(["#e9b98f", "#d39c70"], ["", '<path d="M52 70q-4-36 36-36 36 2 32 36-8-14-22-16-26 0-34-2-8 6-12 18z" fill="#6b3414"/>'], "#e3203a"),
  LEO = (c) => fig(["#7c4527", "#653519"], ["", '<path d="M53 66q-2-30 33-32 35 2 33 32-6-12-16-14H70q-12 2-17 14z" fill="#1d0a08"/>'], "#2f7fd6", c),
  PRIYA = fig(
    ["#b87446", "#a05f35"],
    ['<circle cx="86" cy="28" r="17" fill="#2a0715"/>', '<path d="M53 72q0-38 33-38t33 38q-14-6-20-22-16 16-46 22z" fill="#2a0715"/>'],
    "#0d8f8a",
  );
export const MAYA = fig(
  ["#b87446", "#a86038"],
  ['<path d="M46 74q-10-62 40-62t42 62l6 44H40z" fill="#3a0a1e"/>', '<path d="M53 72q2-36 40-34 26 2 26 34-22-2-32-18-10 16-34 18z" fill="#3a0a1e"/>'],
  "#ffc400",
);
export const YOU = fig(
  ["#f0c8a0", "#d9a97e"],
  ['<path d="M48 80q-6-54 38-54t38 54l-6 18H54z" fill="#a8452f"/>', '<path d="M54 68q0-30 32-30t32 30q-20 2-40-12-8 10-24 12z" fill="#a8452f"/>'],
  "#7a3fa0",
);
// The idea behind each game, shown only after playing it. "You showed" comes from the no-hint cases alone.
const LEARN = {
  crowd: [
    "Spotting a hidden difference",
    "When two groups get different results, something else about them may be the real cause. Researchers call that a <strong>confounder</strong>.",
    "“People who do this do better”",
    "You judged the tea claim correctly with no hints.",
    ["Claims that hold up. When the comparison is fair, it’s right to give a claim some trust."],
  ],
  shop: [
    "Reading the exact words",
    "A sentence can be true and still give you the wrong idea. Words that only promise the best case are often called <strong>weasel words</strong>.",
    "“up to”, “from”, “can”, “as little as”",
    "",
    ["Words that only set a best case.", "Trusting a sign when it means what it says.", "“From”, which is “up to” turned round."],
  ],
  dive: [
    "Tracing a claim to its source",
    "A claim can grow each time it’s retold. The people who measured it or decided it are the <strong>primary source</strong>.",
    "“Scientists say”, “studies show”, “I heard that”",
    "You went all the way to the people who decided.",
    ["Taking the last step, from the news story to whoever decided."],
  ],
  gap: [
    "Spotting assumptions",
    "An <strong>assumption</strong> is something an argument needs but doesn’t say. People often don’t notice they’re making one.",
    "“so”, “that means”, “obviously”",
    "",
    ["A sure voice being treated as proof.", "Arguments that already work. Not everything has a gap.", "Two things that only happened one after the other."],
  ],
  ask: [
    "Asking without leading",
    "A <strong>leading question</strong> hints at the answer it wants. People lean towards it, and AIs can too.",
    "“Tell me why…”, “Explain why…”",
    "",
    ["Questions with an assumption hidden inside.", "Recognising a fair question.", "Questions that only leave room for good news."],
  ],
};
function learned(to, label) {
  const id = document.querySelector(".scr.on").id,
    L = LEARN[id],
    s = state.games[id].solo,
    n = s.filter(Boolean).length,
    [b, m, f] = frame(id, "What you learned"),
    w = L[4].filter((t, i) => !s[i]);
  b.innerHTML = `<p class="kick">The skill you just practised</p><h1>${L[0]}</h1><div class="lrn"><div><small>The idea</small>${L[1]}</div><div><small>Think of it when you hear</small>${L[2]}</div>${n ? `<div class="hit"><small>✓ You showed it</small>${L[3] || `${n} of ${s.length} right with no hints.`}</div>` : ""}<div class="todo"><small>Work on next</small>${w.length ? w.join(" ") : "Using it when nobody tells you which question to ask. That’s level 2."}</div></div>`;
  next(f, "", label, () => go(to));
  f.append(textButton("Practise this: three quick rounds", () => go("practice-" + id)));
}
export const stand = (f, t) => `<div class="maya">${f}<p>${t}</p></div>`;
export const talkTo = (f, t) => `<div class="who">${f}<p>${t}</p></div>`;
