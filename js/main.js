// Shows one screen at a time, chosen by the part of the address after "#".
import { $, cancelLater, go, stage } from "./ui.js";
import { isCounting, opened, setCounting } from "./visit.js";
import { GAMES, SKILLS } from "./questions.js";
import { clearProgress } from "./store.js";
import crowd from "./games/crowd.js";
import shop from "./games/shop.js";
import dive from "./games/dive.js";
import gap from "./games/gap.js";
import askAi from "./games/ask-ai.js";
import day from "./games/day.js";
import mix from "./games/mix.js";
import practice, { fromChallenge } from "./games/practice.js";
import questions from "./games/questions.js";
import trap, { fromFriend } from "./games/trap.js";
import home from "./home.js";
import share from "./games/share.js";
import wild from "./games/wild.js";
import score from "./games/score.js";

// Each screen: its title and what builds it.
const SCREENS = {
  crowd: [SKILLS.crowd.question, crowd],
  shop: [SKILLS.shop.question, shop],
  dive: [SKILLS.dive.question, dive],
  gap: [SKILLS.gap.question, gap],
  ask: [SKILLS.ask.question, askAi],
  day: ["A day out", day], // a preview: nothing links to it yet
  mix: ["Level 2", mix],
  practice: ["Practice", practice],
  questions: ["Your questions", questions],
  trap: ["Trap or honest?", trap],
  share: ["Share with a friend", share],
  wild: ["Caught in the wild", wild],
  score: ["Your score", score],
  home: ["Critical thinking you can play", home],
  about: ["About", about],
};
const NAME = "Think It Through";

function about() {
  const count = $("count");
  const label = () => (count.textContent = isCounting() ? "Don’t count me" : "You’re not counted. Count me again");
  label();
  count.onclick = () => {
    setCounting(!isCounting());
    label();
  };
  const button = $("clear");
  button.textContent = "Clear my progress";
  button.onclick = () => {
    button.textContent = "Tap again to clear everything";
    button.onclick = () => {
      clearProgress();
      button.textContent = "Cleared";
      button.onclick = null;
    };
  };
}

function route() {
  cancelLater();
  const hash = location.hash.slice(1);
  const friend = hash.startsWith("t=") ? hash.slice(2) : null;
  const challenge = hash.startsWith("c=") ? hash.slice(2) : null;
  const [name, game] = hash.split("-");
  const known = Object.hasOwn(SCREENS, name);
  // Anything else, including the plain address, is the homepage.
  const id = friend !== null ? "trap" : challenge !== null ? "practice" : known ? name : "home";
  const [title, build] = SCREENS[id];
  stage(id);
  opened(challenge !== null ? "challenge" : id);
  document.title = `${title} · ${NAME}`;
  if (friend !== null) fromFriend(friend);
  else if (challenge !== null) fromChallenge(challenge);
  else if (id === "practice") build(GAMES.includes(game) ? game : undefined);
  else build();
  scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const to = e.target.closest("[data-to]");
  if (to) go(to.dataset.to);
});
addEventListener("hashchange", route);
route();
