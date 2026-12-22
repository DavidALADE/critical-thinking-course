// The homepage: what this is, one thing to do first, the five games in order, then what comes after.
import { $ } from "./ui.js";
import { SKILLS } from "./questions.js";
import { played, state } from "./store.js";
import { tally } from "./score.js";
import { sendText } from "./send.js";
import { ABOUT, socialRow, socialTaps } from "./social.js";

// A game's question is only shown after playing, because finding the question is the game.
const GAMES = [
  {
    id: "crowd",
    claim: "Students who use our app score 20% higher",
    title: "Should Maya buy this app?",
  },
  {
    id: "shop",
    claim: "Up to 70% off everything",
    title: "What will the coat cost you?",
  },
  {
    id: "dive",
    claim: "Cold showers work. Scientists have proved it!",
    title: "Should Sam share this post?",
  },
  {
    id: "gap",
    claim: "My own shop will pay my bills",
    title: "Should Leo quit his job?",
  },
  {
    id: "ask",
    claim: "The AI says get a dog",
    title: "Should Priya get a dog?",
  },
];

const doneCount = () => GAMES.filter((g) => played(g.id)).length;

// One of these opens the page for a new visitor: the claim on the front, then what's behind it.
// They cover doubt, pressure, a true claim that says nothing, borrowed authority, and one that holds up.
const OPENERS = [
  ["Don’t believe this poster", "Good. You looked.", "That’s critical thinking: looking behind a claim before you believe it."],
  ["Everyone else tapped this", "We made that up.", "We never counted. We wanted to hurry you. Critical thinking is noticing the push, then checking."],
  ["This poster is paper free", "So is every web page.", "It’s true, and it tells you nothing. Critical thinking is seeing past words that only sound good."],
  ["Experts love this poster", "There were no experts.", "We just wrote that. Critical thinking is checking who’s really behind a claim."],
  ["This poster has a fold", "Yes, it does.", "You checked, and it’s true. Critical thinking isn’t doubting everything. It’s finding out what you can trust."],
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

// The big button always leads to the one thing to do next.
function next() {
  const i = GAMES.findIndex((g) => !played(g.id));
  if (i === 0) return ["crowd", "Play the first game"];
  if (i > 0) return [GAMES[i].id, `Play game ${i + 1}`];
  return played("mix") ? ["practice", "Play quick rounds"] : ["mix", "Try level 2"];
}
const startButton = () => `<a class="go" href="#${next()[0]}"><span>${next()[1]}</span></a>`;

const scoreLine = () => {
  if (!state.score.length) return "";
  const { traps, honest } = tally(state.score);
  return `<p class="facts"><a class="scored" href="#score">Your score: ${traps.right} of ${traps.n} traps caught, ${honest.right} of ${honest.n} honest ones trusted</a></p>`;
};

function hero() {
  const n = doneCount();
  if (!n) {
    const [front, title, text] = OPENERS[opener];
    return `<h1>Critical thinking is a skill. Practise it here.</h1>
      <p class="lead">Adverts, posts and AI answers all want you to believe them. Five short games teach you what to ask before you do.</p>
      <button type="button" class="poster first" aria-expanded="false"><span class="under"><b class="big">${title}</b>${text} Now try the five below.</span><span class="paper"><span class="big">${front}</span><small>Tap to look behind it</small></span></button>${startButton()}
      <p class="facts">For beginners. Free, no sign‑up, about three minutes a game.</p>`;
  }
  const lead =
    n < 5
      ? `Next: ${GAMES.find((g) => !played(g.id)).title}`
      : played("mix")
        ? "Keep the habit going with a few quick rounds."
        : "You have five questions now. In level 2, you choose which one to ask.";
  return `<h1>${n === 5 ? "You’ve played all five" : `Welcome back. ${n} of 5 played.`}</h1><p class="lead">${lead}</p>${startButton()}${scoreLine()}`;
}

// Every game is a poster. Once played, it stays peeled and shows its question.
const wall = () =>
  `<ol class="wall">${GAMES.map((g, i) => {
    const name = `${i + 1}. ${g.title}`;
    return `<li><a class="poster p${i + 1} ${played(g.id) ? "open" : ""}" href="#${g.id}"><span class="under"><span>✓ ${name}</span><b class="big">${SKILLS[g.id].question}</b></span><span class="paper"><span>${name}</span><span class="big">${g.claim}</span></span></a></li>`;
  }).join("")}</ol>`;

const after = () => `<section><h2>After the games</h2><div class="after">${[
  doneCount() && ["questions", "Your questions", "Why each one works, with an example. Come back whenever you need them."],
  doneCount() && ["practice", "Practise", "Quick rounds from the games you’ve played."],
  ["mix", "Level 2", "New claims. You choose which of the five questions to ask."],
  ["share", "Fool a friend", "Set a trap for a friend, or show them a claim you caught."],
]
  .filter(Boolean)
  .map(([to, title, text]) => `<a href="#${to}"><b>${title}</b>${text}</a>`)
  .join("")}</div></section>
  ${socialRow()}
  <footer>${state.returning ? '<p class="hint">This course has been rebuilt since your last visit. Your old progress is still saved, and the games start fresh.</p>' : ""}<a href="#about">About and privacy</a></footer>`;

export default function home() {
  const screen = $("home");
  const n = doneCount();
  screen.innerHTML = `<header><div class="mast"><p class="nm"><strong>Think It Through</strong></p><button type="button" class="send">Share</button></div><div class="sent"></div>${hero()}</header>
    <section><h2>${n ? "Your wall" : "Five posters, five games"}</h2><p class="sub">${n ? "Each poster you’ve checked shows the question that got behind it." : "Each game gives you one question to keep. Play them in order, or start with any one."}</p>${wall()}</section>${after()}`;
  // The course itself, for someone who has never seen it. Its own ending keeps these visits apart from friends' challenges.
  screen.querySelector(".send").onclick = () =>
    sendText({
      text: ABOUT,
      url: `${location.origin}/shared`,
      item: "course",
      note: (html) => (screen.querySelector(".sent").innerHTML = html),
    });
  socialTaps(screen.querySelector(".social"));
  const first = screen.querySelector(".first");
  if (first) first.onclick = () => first.setAttribute("aria-expanded", first.classList.toggle("open"));
  document.body.style.background = getComputedStyle(screen).backgroundColor; // shows when a phone scrolls past the edge
}
