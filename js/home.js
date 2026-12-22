// The homepage, in three versions to choose from. The unused ones go once one is picked.
import { $, LEO, MAYA, PRIYA, SAM, YOU } from "./ui.js";
import { played, state } from "./store.js";

// Each game as a person with something to decide. Its question is only shown after playing,
// because finding the question is the game.
const GAMES = [
  {
    id: "crowd",
    who: "Maya",
    face: MAYA,
    line: "This app says it’ll raise my score. Worth $40?",
    job: "Help Maya decide",
    claim: "Students who use our app score 20% higher.",
    time: "8 am",
    asks: "What else is different?",
    colour: "#ff7350",
  },
  {
    id: "shop",
    who: "You",
    face: YOU,
    line: "70% off everything! Finally, that coat.",
    job: "See what you’ll really pay",
    claim: "Up to 70% off everything",
    time: "1 pm",
    asks: "What’s the least this could mean?",
    colour: "#5cc6c4",
  },
  {
    id: "dive",
    who: "Sam",
    face: SAM,
    line: "Cold showers boost your immune system! Shall I share it?",
    job: "Check it for Sam",
    claim: "Cold showers boost your immune system. Scientists have proved it!",
    time: "5 pm",
    asks: "How would they know?",
    colour: "#2ea9d6",
  },
  {
    id: "gap",
    who: "Leo",
    face: LEO(),
    line: "Nina’s shop made $5,000. I’m quitting my job.",
    job: "Test Leo’s plan",
    claim: "My own shop will pay my bills.",
    time: "8 pm",
    asks: "What has to be true?",
    colour: "#ffd23f",
  },
  {
    id: "ask",
    who: "Priya",
    face: PRIYA,
    line: "The AI says I should get a dog. It sounded so sure!",
    job: "See what Priya typed",
    claim: "The AI says yes!",
    time: "11 pm",
    asks: "Did my question pick the answer?",
    colour: "#ff9dc0",
  },
];
const NAME = '<p class="nm"><strong>Think It Through</strong> Critical thinking you can play</p>';
const FACTS = "Five games, about three minutes each. Free, no sign-up.";

const nextGame = () => GAMES.find((g) => !played(g.id));
const doneCount = () => GAMES.filter((g) => played(g.id)).length;
const asked = (g) => `<span class="learned">✓ ${g.asks}</span>`;

// The yellow button always leads to the one thing to do next.
function start() {
  const g = nextGame();
  if (!g) return played("mix") ? { to: "practice", label: "Play three quick rounds" } : { to: "mix", label: "Try level 2" };
  return { to: g.id, label: doneCount() ? `Next: ${g.job[0].toLowerCase()}${g.job.slice(1)}` : "Play the first game" };
}
const startButton = () => `<a class="go" href="#${start().to}">${start().label}</a>`;

function after() {
  const rows = [
    doneCount() && ["practice", "Practise", "Three quick rounds from the games you’ve played"],
    ["mix", "Level 2", "Five new claims, and nobody tells you what to ask"],
    ["share", "Share", "Trap a friend, or show them a claim you caught"],
  ].filter(Boolean);
  return `<div class="after">${rows.map(([to, title, text]) => `<a href="#${to}"><b>${title}</b><span>${text}</span></a>`).join("")}</div>
    <footer>${state.returning ? '<p class="hint">This course has been rebuilt since your last visit. Your old progress is still saved, and the games start fresh.</p>' : ""}<a href="#about">About and privacy</a></footer>`;
}

/* ---------- 1. real size: a claim that shrinks each time you question it ---------- */
const DOUBTS = [
  ["Which people?", "Ten people, in our own shop."],
  ["Did they pay for it?", "No. We’d just given them a free one."],
  ["What did you ask them?", "“Do you like your free pillow?”"],
];

function realSize(home) {
  const back = doneCount() > 0;
  home.innerHTML = `<div class="hero">${NAME}${
    back
      ? `<h1 class="welcome">${doneCount() === 5 ? (played("mix") ? "All played. Three quick ones?" : "All five played. Ready for level 2?") : `${doneCount()} of 5 played. Who’s next?`}</h1>${startButton()}`
      : `<div class="claim" data-size="0"><h1>“9 out of 10 people love this pillow.”</h1></div><div class="found" role="status"></div><div class="doubt"></div>`
  }</div>
  <section class="people"><h2>${back ? "Your five people" : "Then try it on these"}</h2>${GAMES.map((g) => `<a class="person ${played(g.id) ? "done" : ""}" href="#${g.id}"><i style="background:${g.colour}">${g.face}</i><span><b>${g.who}</b>${played(g.id) ? asked(g) : `“${g.line}”`}</span></a>`).join("")}</section>${after()}`;
  if (back) return;
  const claim = home.querySelector(".claim");
  const found = home.querySelector(".found");
  const box = home.querySelector(".doubt");
  const left = [...DOUBTS];
  const draw = () => {
    if (!left.length) {
      claim.querySelector("h1").textContent = "“9 people were polite about a free pillow.”";
      box.innerHTML = `<p><strong>That’s its real size.</strong> Critical thinking is asking until you see how big a claim really is. Some don’t shrink at all, and those are the ones to trust.</p>${startButton()}<p class="facts">${FACTS}</p>`;
      return;
    }
    box.innerHTML = `<p><strong>${left.length === DOUBTS.length ? "Sounds great. Ask it something." : "Smaller already. Keep asking."}</strong></p><div class="chips">${left.map(([q]) => `<button type="button" data-q="${DOUBTS.findIndex((d) => d[0] === q)}">${q}</button>`).join("")}</div>${left.length === DOUBTS.length ? '<a class="skip" href="#crowd">Skip to the first game</a>' : ""}`;
  };
  box.onclick = (e) => {
    const b = e.target.closest("[data-q]");
    if (!b) return;
    const d = DOUBTS[b.dataset.q];
    left.splice(left.indexOf(d), 1);
    claim.dataset.size = DOUBTS.length - left.length;
    found.insertAdjacentHTML("beforeend", `<p><small>${d[0]}</small>${d[1]}</p>`);
    draw();
    box.querySelector("button, a").focus({ preventScroll: true });
  };
  draw();
}

/* ---------- 2. one day: five people, morning to night ---------- */
const SCENERY = {
  crowd:
    '<circle cx="312" cy="176" r="46" fill="#fff0b3"/><path d="M0 236q90-46 200-18t190-20v102H0z" fill="#e8895a"/><path d="M0 262q120-30 390 4v34H0z" fill="#a8452f"/>',
  shop: '<circle cx="118" cy="40" r="24" fill="#fff6c9"/><g fill="#fff" opacity=".8"><rect x="250" y="40" width="90" height="22" rx="11"/><rect x="274" y="26" width="46" height="24" rx="12"/></g><path d="M214 176h176v124H214z" fill="#0d6b75"/><path d="M204 162h186v34H204z" fill="#e3203a"/><text x="297" y="187" text-anchor="middle" font-family="Sofia Sans Extra Condensed,Arial Narrow,sans-serif" font-weight="900" font-size="25" fill="#fff">UP TO 70% OFF</text><path d="M230 210h70v50h-70z" fill="#c9f1ff"/><path d="M320 210h50v90h-50z" fill="#07434a"/><path d="M0 278h390v22H0z" fill="#3f8f8a"/>',
  dive: '<circle cx="306" cy="196" r="52" fill="#ffd9a0"/><path d="M0 206h390v94H0z" fill="#1b6f9c"/><g stroke="#ffd9a0" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M264 224h86M280 242h56M292 260h30"/></g><path d="M0 268q130-22 390 6v26H0z" fill="#0e3f63"/>',
  gap: '<g fill="#2b1d55"><path d="M196 122h62v178h-62zM266 84h56v216h-56zM330 146h60v154h-60z"/></g><g fill="#ffd23f"><path d="M208 140h12v14h-12zM234 140h12v14h-12zM208 172h12v14h-12zM280 104h12v14h-12zM300 104h12v14h-12zM300 136h12v14h-12zM280 200h12v14h-12zM346 164h12v14h-12zM368 196h12v14h-12z"/></g><path d="M0 274h390v26H0z" fill="#1a1238"/>',
  ask: '<g fill="#fff"><circle cx="40" cy="42" r="2"/><circle cx="120" cy="24" r="1.6"/><circle cx="196" cy="60" r="2.2"/><circle cx="352" cy="34" r="1.8"/><circle cx="250" cy="26" r="1.6"/><circle cx="84" cy="88" r="1.6"/></g><path transform="translate(190 -8) scale(.5)" d="M330 74a34 34 0 1 1-34-34 27 27 0 0 0 34 34z" fill="#fff6c9"/><path d="M0 270h390v30H0z" fill="#070b24"/>',
};

function oneDay(home) {
  const n = doneCount();
  home.innerHTML = `<div class="hero">${NAME}<h1>${n === 5 ? "Nobody got fooled today" : n ? `${5 - n} ${n === 4 ? "claim" : "claims"} still to go today` : "Who’s being fooled today?"}</h1><p class="lead">${n === 5 ? "Level 2 won’t tell you what to ask." : n ? "Pick up where you left off." : "Here’s one day, with five claims in it. Step in before they work."}</p>${startButton()}${n ? "" : `<p class="facts">${FACTS}</p>`}</div>
  <div class="day">${GAMES.map((g, i) => `<a class="scene s${i + 1} ${played(g.id) ? "done" : ""}" href="#${g.id}"><svg class="view" viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENERY[g.id]}</svg><span class="in"><span class="when">${g.time}</span><span class="bubble"><b>${g.who}</b>${played(g.id) ? asked(g) : g.line}</span>${g.face}</span></a>`).join("")}</div>
  <div class="night"><h2>Tomorrow it starts again</h2>${after()}</div>`;
}

/* ---------- 3. the wall: posters you peel ---------- */
function theWall(home) {
  const n = doneCount();
  home.innerHTML = `<div class="hero">${NAME}<button type="button" class="poster first" aria-expanded="false"><span class="under"><b>Good. You looked.</b>Critical thinking is looking behind a claim before you believe it. Every poster below is hiding something. Find out what.</span><span class="paper"><span class="big">Don’t believe this poster</span><small>Tap to look behind it</small></span></button>${startButton()}${n ? "" : `<p class="facts">${FACTS}</p>`}</div>
  <section class="wall"><h2>${n ? `${n} of 5 posters checked` : "Five posters, five games"}</h2>${GAMES.map((g, i) => `<a class="poster p${i + 1} ${played(g.id) ? "open" : ""}" href="#${g.id}"><span class="under"><b>${g.asks}</b>You checked this one.</span><span class="paper"><span class="big">${g.claim}</span><small>${g.job}</small></span></a>`).join("")}</section>${after()}`;
  const first = home.querySelector(".first");
  const open = () => {
    first.classList.add("open");
    first.setAttribute("aria-expanded", "true");
  };
  if (n) open();
  first.onclick = open;
}

const VERSIONS = { 1: realSize, 2: oneDay, 3: theWall };
const LIVE = "critical-thinking-course-8c7.pages.dev";

export default function home(pick) {
  const screen = $("home");
  let version = 1;
  if (location.hostname !== LIVE) {
    // Preview only: remember which version is being looked at.
    if (VERSIONS[pick]) sessionStorage.home = pick;
    version = VERSIONS[sessionStorage.home] ? sessionStorage.home : 1;
  }
  screen.className = `scr on home${version}`;
  VERSIONS[version](screen);
  if (location.hostname !== LIVE)
    screen.insertAdjacentHTML(
      "afterbegin",
      `<nav class="versions" aria-label="Homepage versions, preview only"><span>Homepage</span>${Object.keys(VERSIONS)
        .map((v) => `<a href="#home-${v}" ${v == version ? 'aria-current="page"' : ""}>${v}</a>`)
        .join("")}</nav>`,
    );
}
