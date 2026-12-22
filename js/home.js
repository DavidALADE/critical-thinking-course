// The homepage: what this is, one thing to do first, the five games in order, then what comes after.
// Three openings to choose from. The unused ones go once one is picked.
import { $, LEO, MAYA, PRIYA, SAM, YOU } from "./ui.js";
import { played, state } from "./store.js";

// A game's question is only shown after playing, because finding the question is the game.
const GAMES = [
  {
    id: "crowd",
    claim: "Students who use our app score 20% higher",
    face: MAYA,
    title: "Should Maya buy this app?",
    about: "It says students who use it score 20% higher.",
    asks: "What else is different?",
    colour: "#ff7350",
  },
  {
    id: "shop",
    claim: "Up to 70% off everything",
    face: YOU,
    title: "What will the coat cost you?",
    about: "The shop sign says “Up to 70% off everything”.",
    asks: "What’s the least this could mean?",
    colour: "#5cc6c4",
  },
  {
    id: "dive",
    claim: "Cold showers work. Scientists have proved it!",
    face: SAM,
    title: "Should Sam share this post?",
    about: "It says science has proved cold showers work.",
    asks: "How would they know?",
    colour: "#2ea9d6",
  },
  {
    id: "gap",
    claim: "My own shop will pay my bills",
    face: LEO(),
    title: "Should Leo quit his job?",
    about: "A friend’s online shop made $5,000 last month.",
    asks: "What has to be true?",
    colour: "#ffd23f",
  },
  {
    id: "ask",
    claim: "The AI says get a dog",
    face: PRIYA,
    title: "Should Priya get a dog?",
    about: "An AI said yes, and it sounded very sure.",
    asks: "Did my question pick the answer?",
    colour: "#ff9dc0",
  },
];

const doneCount = () => GAMES.filter((g) => played(g.id)).length;

// The big button always leads to the one thing to do next.
function next() {
  const i = GAMES.findIndex((g) => !played(g.id));
  if (i === 0) return ["crowd", "Play the first game"];
  if (i > 0) return [GAMES[i].id, `Play game ${i + 1}`];
  return played("mix") ? ["practice", "Play three quick rounds"] : ["mix", "Try level 2"];
}
const startButton = () => `<a class="go" href="#${next()[0]}"><span>${next()[1]}</span></a>`;

function hero(picture = "", taste = "") {
  const n = doneCount();
  const words = n
    ? `<h1>${n === 5 ? "You’ve played all five" : `Welcome back. ${n} of 5 played.`}</h1>
      <p class="lead">${n < 5 ? `Next: ${GAMES.find((g) => !played(g.id)).title}` : played("mix") ? "Keep the habit going with a few quick rounds." : "Level 2 mixes them up, and nobody tells you what to ask."}</p>${startButton()}`
    : `<h1>Critical thinking is a skill. Practise it here.</h1>
      <p class="lead">Adverts, posts and AI answers all want you to believe them. Five short games teach you what to ask first.</p>${taste}${startButton()}
      <p class="facts">For beginners. Free, no sign‑up, about three minutes a game.</p>`;
  return `<header class="hero"><div class="in"><p class="nm"><strong>Think It Through</strong></p>${words}</div>${n ? "" : picture}</header>`;
}

const games = () => `<section><h2>The five games</h2>${doneCount() ? "" : '<p class="sub">Play them in order, or start with any one.</p>'}
  <ol class="games">${GAMES.map((g, i) => `<li><a href="#${g.id}"><i style="background:${g.colour}">${g.face}</i><span><b>${i + 1}. ${g.title}</b>${played(g.id) ? `<span class="learned">✓ Your question: ${g.asks}</span>` : g.about}</span></a></li>`).join("")}</ol></section>`;

const after = () => `<section><h2>After the games</h2><div class="after">${[
  doneCount() && ["practice", "Practise", "Quick rounds from the games you’ve played."],
  ["mix", "Level 2", "New claims, and nobody tells you what to ask."],
  ["share", "Share", "Set a trap for a friend, or show them a claim you caught."],
]
  .filter(Boolean)
  .map(([to, title, text]) => `<a href="#${to}"><b>${title}</b>${text}</a>`)
  .join("")}</div></section>
  <footer>${state.returning ? '<p class="hint">This course has been rebuilt since your last visit. Your old progress is still saved, and the games start fresh.</p>' : ""}<a href="#about">About and privacy</a></footer>`;

/* ---------- opening 1: try one claim, which shrinks each time you question it ---------- */
const DOUBTS = [
  ["Which people?", "Ten people in the pillow shop."],
  ["Did they pay for it?", "No. They’d just been given one free."],
  ["What were they asked?", "“Do you like your free pillow?”"],
];

function tryOne(home) {
  home.innerHTML = `${hero()}${doneCount() ? "" : '<section class="try"><h2>Try it now</h2><p class="sub">Here’s an advert. Tap a question to test it.</p><div class="claim" data-size="0"><p class="big">“9 out of 10 people love this pillow”</p></div><div class="found" role="status"></div><div class="doubt"></div></section>'}${games()}${after()}`;
  if (doneCount()) return;
  const claim = home.querySelector(".claim");
  const box = home.querySelector(".doubt");
  const left = [...DOUBTS];
  const draw = () => {
    if (left.length) {
      box.innerHTML = left.map((d) => `<button type="button" data-q="${DOUBTS.indexOf(d)}">${d[0]}</button>`).join("");
      return;
    }
    claim.querySelector("p").textContent = "“9 people were polite about a free pillow”";
    box.innerHTML = `<p><strong>That’s critical thinking.</strong> You asked until you saw how big the claim really was. Some claims don’t shrink, and those are the ones to trust.</p>${startButton()}`;
  };
  box.onclick = (e) => {
    const b = e.target.closest("[data-q]");
    if (!b) return;
    const d = DOUBTS[b.dataset.q];
    left.splice(left.indexOf(d), 1);
    claim.dataset.size = DOUBTS.length - left.length;
    home.querySelector(".found").insertAdjacentHTML("beforeend", `<p><small>${d[0]}</small>${d[1]}</p>`);
    draw();
    box.querySelector("button, a").focus({ preventScroll: true });
  };
  draw();
}

/* ---------- opening 2: meet the people, then how a game works ---------- */
const STEPS = [
  ["Someone’s about to believe something", "An advert, a post, a plan or an AI answer."],
  ["You test it", "Ask people, follow the source, or pull the plan apart."],
  ["You keep the question", "Each game leaves you with one to use in real life."],
];

function meetThem(home) {
  const crowd = `<div class="crowd" aria-hidden="true">${GAMES.map((g) => g.face).join("")}</div>`;
  const how = `<section><h2>How a game works</h2><ol class="steps">${STEPS.map(([b, t]) => `<li><b>${b}</b>${t}</li>`).join("")}</ol></section>`;
  home.innerHTML = `${hero(crowd)}${doneCount() ? "" : how}${games()}${after()}`;
}

/* ---------- opening 3: the wall, where every claim is a poster you look behind ---------- */
// One of these opens the page for a new visitor: the claim on the front, then what's behind it.
// They cover doubt, pressure, a true claim that says nothing, borrowed authority, and one that holds up.
const OPENERS = [
  ["Don’t believe this poster", "Good. You looked.", "That’s critical thinking: looking behind a claim before you believe it."],
  ["Everyone else tapped this", "We made that up.", "We never counted. We wanted to hurry you. Critical thinking is noticing the push, then checking."],
  [
    "100% paper-free poster",
    "So is every web page.",
    "It’s true, and it tells you nothing. Critical thinking is seeing past words that only sound good.",
  ],
  ["Experts love this poster", "There were no experts.", "We just wrote that. Critical thinking is checking who’s really behind a claim."],
  [
    "This poster has a fold",
    "Yes, it does.",
    "You checked, and it’s true. Critical thinking isn’t doubting everything. It’s finding out what you can trust.",
  ],
];
// Starts anywhere, then takes turns, so nobody gets the same one twice in a row.
let opener = Math.floor(Math.random() * OPENERS.length);
try {
  const last = Number.parseInt(localStorage.getItem("tit.opener"), 10);
  if (last >= 0) opener = (last + 1) % OPENERS.length;
  localStorage.setItem("tit.opener", opener);
} catch {
  // Storage is blocked, so it stays a random pick.
}

function theWall(home) {
  const [front, title, text] = OPENERS[opener];
  const n = doneCount();
  const poster = `<button type="button" class="poster first" aria-expanded="false"><span class="under"><b class="big">${title}</b>${text} Now try the five below.</span><span class="paper"><span class="big">${front}</span><small>Tap to look behind it</small></span></button>`;
  home.innerHTML = `${hero("", n ? "" : poster)}
    <section><h2>${n ? "Your wall" : "Five posters, five games"}</h2><p class="sub">${n ? "Each poster you’ve checked shows the question that got behind it." : "Play them in order, or start with any one."}</p>
    <ol class="wall">${GAMES.map((g, i) => `<li><a class="poster p${i + 1} ${played(g.id) ? "open" : ""}" href="#${g.id}"><span class="under"><span>✓ ${i + 1}. ${g.title}</span><b class="big">${g.asks}</b></span><span class="paper"><span>${i + 1}. ${g.title}</span><span class="big">${g.claim}</span></span></a></li>`).join("")}</ol></section>${after()}`;
  const first = home.querySelector(".first");
  if (first) first.onclick = () => first.setAttribute("aria-expanded", first.classList.toggle("open"));
}

const VERSIONS = { 1: tryOne, 2: meetThem, 3: theWall };
const LIVE = "critical-thinking-course-8c7.pages.dev";

export default function home(pick) {
  const screen = $("home");
  const preview = location.hostname !== LIVE;
  if (preview && VERSIONS[pick]) sessionStorage.home = pick;
  const version = (preview && VERSIONS[sessionStorage.home] && sessionStorage.home) || "3";
  screen.className = `scr on home${version}`;
  VERSIONS[version](screen);
  document.body.style.background = getComputedStyle(screen).backgroundColor; // shows when a phone scrolls past the edge
  if (preview)
    screen.insertAdjacentHTML(
      "afterbegin",
      `<nav class="versions" aria-label="Homepage versions, preview only"><span>Homepage</span>${Object.keys(VERSIONS)
        .map((v) => `<a href="#home-${v}" ${v === version ? 'aria-current="page"' : ""}>${v}</a>`)
        .join("")}${version === "3" && !doneCount() ? `<button type="button">Next poster (${opener + 1} of ${OPENERS.length})</button>` : ""}</nav>`,
    );
  const flip = screen.querySelector(".versions button");
  if (flip)
    flip.onclick = () => {
      opener = (opener + 1) % OPENERS.length;
      home();
    };
}
