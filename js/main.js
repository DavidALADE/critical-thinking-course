// Shows one screen at a time, chosen by the part of the address after "#".
import { $, cancelLater, go } from "./ui.js";
import { clearProgress, played, state } from "./store.js";
import crowd from "./games/crowd.js";
import shop from "./games/shop.js";
import dive from "./games/dive.js";
import gap from "./games/gap.js";
import askAi from "./games/ask-ai.js";
import mix from "./games/mix.js";
import practice, { GAMES } from "./games/practice.js";
import trap, { fromFriend } from "./games/trap.js";
import share from "./games/share.js";
import wild from "./games/wild.js";

// Each screen: the colour behind it (seen when a phone over-scrolls), its title and what builds it.
const SCREENS = {
  crowd: ["#3a0a1e", "What else is different?", crowd],
  shop: ["#07434a", "What’s the least this could mean?", shop],
  dive: ["#04162c", "How would they know?", dive],
  gap: ["#3a0a1e", "What has to be true?", gap],
  ask: ["#560f33", "Did my question pick the answer?", askAi],
  mix: ["#3a0a1e", "No labels", mix],
  practice: ["#3a0a1e", "Practice", practice],
  trap: ["#15174f", "Trap or straight?", trap],
  share: ["#15174f", "Share with a friend", share],
  wild: ["#2f1250", "Caught in the wild", wild],
  home: ["#3a0a1e", "All five questions", home],
  about: ["#fff1dc", "About", about],
};
const NAME = "Think It Through";

function home() {
  for (const link of document.querySelectorAll("#bands .band, #more .band")) {
    const id = link.hash.slice(1);
    const done = id === "share" ? state.shared : played(id);
    link.querySelector(".was")?.remove();
    if (done) link.querySelector("p").insertAdjacentHTML("beforeend", `<strong class="was">✓ ${id === "share" ? "Shared" : "Played"}</strong>`);
  }
  $("keep").hidden = !GAMES.some(played);
  $("was").hidden = !state.returning;
}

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
  // First visit: straight into the first game. After that: the list of games.
  const id = friend !== null ? "trap" : known ? name : GAMES.some(played) || state.returning ? "home" : "crowd";
  const [colour, title, build] = SCREENS[id];
  for (const s of document.querySelectorAll(".scr")) s.classList.toggle("on", s.id === id);
  document.body.style.background = colour;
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
