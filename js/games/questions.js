// The player's five questions, to come back to: why each one works, an example, and when to ask it.
import { frame, go, next } from "../ui.js";
import { played } from "../store.js";
import { GAMES, SKILLS } from "../questions.js";

export default function questions() {
  const [body, , foot] = frame("questions", "Your questions");
  const missing = GAMES.filter((g) => !played(g));
  // A question is only shown once its game has been played, because finding it is the game.
  body.innerHTML = `<h1 class="got">${missing.length ? `You have ${GAMES.length - missing.length} of the 5 questions` : "Your five questions"}</h1><p class="lead">Ask one of these before you believe, buy or share. Tap a question to see why it works.</p>
    <div class="mine">${GAMES.map((g, i) => {
      const s = SKILLS[g];
      if (!played(g)) return `<a class="todo" href="#${g}">Play game ${i + 1} to get this one</a>`;
      return `<details><summary><b>${s.question}</b><span>${s.name}</span></summary><p>${s.why}</p><p><strong>For example:</strong> ${s.example}</p><p><strong>Ask it when you hear:</strong> ${s.hear}</p><p><strong>When it holds up:</strong> ${s.holds}</p><a href="#practice-${g}">Practise this one</a></details>`;
    }).join("")}</div>`;
  if (missing.length) next(foot, "", `Play game ${GAMES.indexOf(missing[0]) + 1}`, () => go(missing[0]));
  else next(foot, "", played("mix") ? "Play three quick rounds" : "Try level 2", () => go(played("mix") ? "practice" : "mix"));
}
