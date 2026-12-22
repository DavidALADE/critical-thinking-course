// Shows one screen at a time, chosen by the part of the address after "#".
import { $, cancelLater, go, stage } from "./ui.js";
import { GAMES, SKILLS } from "./questions.js";
import { clearProgress, save, state } from "./store.js";
import crowd from "./games/crowd.js";
import shop from "./games/shop.js";
import dive from "./games/dive.js";
import gap from "./games/gap.js";
import askAi from "./games/ask-ai.js";
import mix from "./games/mix.js";
import practice from "./games/practice.js";
import questions from "./games/questions.js";
import trap, { fromFriend } from "./games/trap.js";
import home from "./home.js";
import share from "./games/share.js";
import wild from "./games/wild.js";

// Each screen: its title and what builds it.
const SCREENS = {
  crowd: [SKILLS.crowd.question, crowd],
  shop: [SKILLS.shop.question, shop],
  dive: [SKILLS.dive.question, dive],
  gap: [SKILLS.gap.question, gap],
  ask: [SKILLS.ask.question, askAi],
  mix: ["Level 2", mix],
  practice: ["Practice", practice],
  questions: ["Your questions", questions],
  trap: ["Trap or straight?", trap],
  share: ["Share with a friend", share],
  wild: ["Caught in the wild", wild],
  home: ["Critical thinking you can play", home],
  about: ["About", about],
};
const NAME = "Think It Through";

function about() {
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
  const [name, game] = hash.split("-");
  const known = Object.hasOwn(SCREENS, name);
  // Anything else, including the plain address, is the homepage.
  const id = friend !== null ? "trap" : known ? name : "home";
  const [title, build] = SCREENS[id];
  stage(id);
  document.title = `${title} · ${NAME}`;
  if (friend !== null) fromFriend(friend);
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

// Mock-up only, for the preview address: switch game 1 between its colours now and the calmer ones. Delete before going live.
const calm = (on) => {
  document.documentElement.classList.toggle("calm", on);
  bar.innerHTML = `<span>Game 1</span>${["Now", "Calmer"].map((t, i) => `<button type="button" aria-pressed="${on === !!i}">${t}</button>`).join("")}`;
  bar.querySelectorAll("button").forEach((b, i) => (b.onclick = () => calm(!!i)));
  // So level 2 and the questions page can be tried without playing all five games first.
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Unlock all";
  skip.onclick = () => {
    for (const g of GAMES) state.games[g] ??= { solo: [true, true, true], at: Date.now() };
    save();
    route();
  };
  bar.append(skip);
};
const bar = document.createElement("div");
bar.className = "compare";
document.body.prepend(bar);
calm(true);
