// Shared pieces every game is built from: the question box, the screen frame, no-hint rounds and end pages.
import { state, finish, played, report, scoreFirstTry } from "./store.js";
import { reached } from "./visit.js";
import { GAMES, SKILLS } from "./questions.js";
import { gameUrl, shareButton } from "./send.js";

export const $ = (id) => document.getElementById(id);
export const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Screens with no white sheet at the bottom. The colour behind a screen shows when a phone scrolls past its end.
const BARE = ["home", "share", "about"];

// Puts one screen in front. Practice borrows the games' screens, so this isn't always the address.
export function stage(id) {
  for (const s of document.querySelectorAll(".scr")) s.classList.toggle("on", s.id === id);
  document.body.style.background = BARE.includes(id) ? "var(--wall)" : "var(--paper)";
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
  reached(q);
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
// For pages that are read from the top: undoes the scroll to the buttons that next() asks for.
export const fromTop = () => requestAnimationFrame(() => scrollTo({ top: 0, behavior: "instant" }));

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
  reached(where);
  $(id).focus({ preventScroll: true });
  scrollTo(0, 0);
  return [$(id).querySelector(".body"), $(id).querySelector(".mid"), $(id).querySelector(".foot>div")];
};
// The end of a game hands over its question. `did` opens the message to a friend.
export function endCard(box, how, to, label, did = "I just played this critical thinking game. It takes about three minutes.") {
  const id = document.querySelector(".scr.on").id;
  next(
    box,
    `<p class="kick">Question ${GAMES.indexOf(id) + 1} of ${GAMES.length}. It’s yours to keep.</p><h2>${SKILLS[id].question}</h2><p>${how}</p>`,
    "What did I just learn?",
    () => learned(to, label),
    "end",
  );
  box.append(shareButton({ hint: "Send them this game. See if they do better.", text: `${did} How will you do?`, url: gameUrl("#" + id), item: "game" }));
  box.append(textButton("Back to the homepage", () => go("home")));
}

// Which of a game's no-hint cases has nothing wrong with it.
const HONEST = { shop: 1, gap: 1, ask: 1 };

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
      if (!played(id)) scoreFirstTry(`${id}-${i + 1}`, i === HONEST[id], ok);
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
export function results(id, list, said, how, to, label, again) {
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
    .join("")}</ul>`;
  endCard(f, how, to, label, `I got ${n} of ${list.length} rounds right in this critical thinking game.`);
  if (n < 2) {
    const g = f.querySelector(".go"),
      t = f.querySelector(".txt");
    g.textContent = "Try these three again";
    g.onclick = again;
    t.textContent = "What did I just learn?";
    t.onclick = () => learned(to, label);
  }
}
// Someone in the crowd. Their shirt shows their answer, once they've been asked.
export const HAIR = ["#4b1c14", "#7c4527", "#b87446", "#e9b98f"];
export const person = (label, answer, i) =>
  `<svg viewBox="0 0 48 62" aria-hidden="true"><ellipse cx="28" cy="58" rx="18" ry="3.6"/><rect class="shirt ${answer}" x="10" y="22" width="28" height="36" rx="12"/><circle cx="24" cy="14" r="11" fill="${HAIR[i % 4]}"/><text x="24" y="46">${label}</text></svg>`;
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
// What the no-hint cases at the end of a game showed: a line for getting them right, if "3 of 3" won't do,
// and what to work on for each one missed.
const SHOWED = {
  crowd: "You judged the tea claim correctly with no hints.",
  dive: "You went all the way to the people who decided.",
};
const MISSED = {
  crowd: ["Claims that hold up. When the comparison is fair, it’s right to give a claim some trust."],
  shop: ["Words that only set a best case.", "Trusting a sign when it means what it says.", "“From”, which is “up to” turned round."],
  dive: ["Taking the last step, from the news story to whoever decided."],
  gap: ["A sure voice being treated as proof.", "Arguments that already work. Not everything has a gap.", "Two things that only happened one after the other."],
  ask: ["Questions with an assumption hidden inside.", "Recognising a fair question.", "Questions that only leave room for good news."],
};
function learned(to, label) {
  const id = document.querySelector(".scr.on").id,
    skill = SKILLS[id],
    s = state.games[id].solo,
    n = s.filter(Boolean).length,
    [b, m, f] = frame(id, "What you learned"),
    w = MISSED[id].filter((t, i) => !s[i]);
  b.innerHTML = `<p class="kick">The skill you just practised</p><h1>${skill.name}</h1><div class="lrn"><div><small>Your question</small><b class="big">${skill.question}</b></div><div><small>Why it works</small>${skill.why}</div><div><small>For example</small>${skill.example}</div><div><small>Ask it when you hear</small>${skill.hear}</div>${n ? `<div class="hit"><small>✓ You showed it</small>${SHOWED[id] || `${n} of ${s.length} right with no hints.`}</div>` : ""}<div class="todo"><small>Work on next</small>${w.length ? w.join(" ") : "Using it when nobody tells you which question to ask. That’s level 2."}</div></div>`;
  next(f, "", label, () => go(to));
  f.append(textButton("Practise this: quick rounds", () => go("practice-" + id)));
}
export const stand = (f, t) => `<div class="maya">${f}<p>${t}</p></div>`;
export const talkTo = (f, t) => `<div class="who">${f}<p>${t}</p></div>`;
