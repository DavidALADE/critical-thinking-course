import { ask, frame, next, see, rounds, results, endCard, stand, LEO, later, cancelLater } from "../ui.js";
import { report, started, finish } from "../store.js";

/* ---------- 4. what has to be true? ---------- */
const PLAN = "“My own shop will pay my bills. I’m quitting my job.”",
  BASE = "Nina’s online shop sold $5,000 of candles last month.";
// text, needed?, what if it isn't true, what happens
const BL = [
  ["Nina enjoys running her shop", 0, "Suppose Nina finds it boring.", "Right. Bored or not, the money is the same. Out it goes."],
  [
    "Nina keeps most of that $5,000",
    1,
    "Suppose Nina keeps only $400 after paying for wax, postage and adverts.",
    "It fell. $400 a month won’t pay Leo’s bills, so his plan needs this block.",
  ],
  ["Nina told Leo about it herself", 0, "Suppose Leo heard it from Nina’s sister.", "Right. It doesn’t matter who told him. Out it goes."],
  [
    "Leo’s shop would sell as much as Nina’s",
    1,
    "Suppose Leo’s shop sells two candles a week.",
    "It fell. Nina’s sales can’t pay Leo’s bills. His plan needs this block.",
  ],
];
export default function gap() {
  cancelLater();
  const [b, m, f] = frame("gap", "A big decision");
  b.innerHTML = `<h1>${PLAN}</h1><p class="job">Your friend Leo has a friend, Nina. ${BASE.replace("Nina’s", "Her")}</p>`;
  m.innerHTML = stand(LEO(), "I could do that too!");
  ask(f, "What do you tell Leo?", [{ t: "Go for it" }, { t: "Don’t do it" }, { t: "Let’s test the plan first" }], (a) => {
    started("gap");
    tower(a.t);
  });
}
function tower(said) {
  const [b, m, f] = frame("gap", "Testing Leo’s plan"),
    st = [0, 0, 0, 0];
  let pick = -1,
    busy = false;
  b.innerHTML = `<p class="job" style="margin-top:0">${said.startsWith("Let") ? "Good idea." : "Maybe. Test it first."} Leo knows the green block. He’s <strong>assuming</strong> the brown ones. <strong>Knock out every brown block his plan doesn’t need.</strong></p>`;
  const draw = (fall) => {
    m.innerHTML = `<div class="tow ${fall === undefined ? "" : "fall"}">${LEO("fig" + (fall === undefined ? "" : " above"))}<div class="bk plan ${fall === undefined ? "" : "above"}" style="display:grid;place-items:center">${PLAN}</div>${BL.map((k, i) => (st[i] === 2 ? "" : `<button type="button" class="bk ${st[i] === 1 ? "keep" : ""} ${pick === i ? "pick" : ""} ${fall !== undefined && i < fall ? "above" : ""} ${fall === i ? "gone" : ""}" data-b="${i}">${st[i] === 1 ? "✓ " : ""}${k[0]}</button>`)).join("")}<div class="bk base" style="display:grid;place-items:center">${BASE}</div></div>`;
  };
  const idle = (t) => {
    f.innerHTML = `<p class="say" role="status" style="margin:0!important">${t}</p>`;
    see(f);
  };
  const check = (t) => {
    pick = -1;
    draw();
    if (st.includes(0)) return idle(t + " Tap another block.");
    if (st[0] === 1 || st[2] === 1) return idle(t + " One block is still there that the plan doesn’t need. Tap it and test it again.");
    fix();
  };
  const fix = () => {
    busy = true;
    b.querySelector(".job").innerHTML = "Two blocks hold up the whole plan. <strong>Leo hasn’t checked either of them.</strong>";
    ask(
      f,
      "What should Leo do first?",
      [
        { t: "Pick a better name for his shop", no: "A good name doesn’t tell him whether either block is true." },
        { t: "Ask Nina what she keeps, and try selling a few candles" },
        { t: "Forget it. Online shops never work", no: "You don’t know that. Both blocks might turn out to be true." },
      ],
      () =>
        next(
          f,
          "<p>Yes. That checks both blocks while he still has a job.</p><p>Now three new ones, with no tower to help you.</p>",
          "Try them on my own",
          links,
        ),
    );
  };
  m.onclick = (e) => {
    const x = e.target.closest("[data-b]");
    if (!x || busy) return;
    pick = +x.dataset.b;
    const k = BL[pick];
    draw();
    f.innerHTML = `<h2>${k[2]} Could the plan still work?</h2><div class="ops row"><button type="button" class="op">Yes, knock it out</button><button type="button" class="op">No, it’s needed</button></div>`;
    see(f);
    const [y, n] = f.querySelectorAll(".op");
    n.onclick = () => {
      st[pick] = 1;
      check(k[1] ? "Kept." : "Kept for now.");
    };
    y.onclick = () => {
      if (!k[1]) {
        const i = pick;
        busy = true;
        m.querySelector(`[data-b="${i}"]`).classList.add("gone");
        later(() => {
          busy = false;
          st[i] = 2;
          check(k[3]);
        }, 450);
        return;
      }
      busy = true;
      const i = pick;
      pick = -1;
      st[i] = 0;
      draw(i);
      idle(k[3]);
      later(() => {
        busy = false;
        draw();
        idle(k[3] + " I’ve put it back.");
      }, 2300);
    };
  };
  draw();
  idle("Tap a brown block to test it.");
}
const G = [
  [
    ["The AI sounded very sure.", "So its answer must be right."],
    "What has to be true for this to work?",
    ["Lots of people use this AI", "It only sounds sure when it’s right", "It answered quickly"],
    1,
    "Suppose it sounds just as sure when it’s wrong. Then sounding sure tells you nothing.",
    "The AI sounded sure, so it’s right",
  ],
  [
    ["Every pizza here has cheese on it. Mia can’t eat cheese.", "So Mia can’t eat any of these pizzas."],
    "What has to be true for this to work?",
    ["Mia doesn’t like pizza", "Cheese is bad for you", "Nothing else. It already works"],
    2,
    "If both facts are true, the ending has to be true too. Some arguments have no gap.",
    "Mia can’t eat these pizzas",
  ],
  [
    ["We changed our logo in May. Sales went up in June.", "So the new logo worked."],
    "What has to be true for this to work?",
    ["Nothing else pushed sales up in June", "The old logo was ugly", "The new logo cost a lot"],
    0,
    "Suppose there was a big sale in June. Then the logo may have done nothing.",
    "The new logo worked",
  ],
];
function links() {
  rounds(
    "gap",
    G,
    0,
    [],
    (q, b, m) => {
      m.classList.add("c");
      m.innerHTML = `<div class="arg"><p>${q[0][0]}</p><p>${q[0][1]}</p></div>`;
    },
    (said) =>
      results(
        "gap",
        G,
        said,
        "What has to be true?",
        "Leo had one fact and two guesses. When someone says “so”, look for the guess in between. Then ask: if that’s wrong, does the plan still work?",
        "ask",
        "Next: ask an AI",
        links,
      ),
    "Argument",
  );
}
