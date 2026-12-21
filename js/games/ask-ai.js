import { ask, frame, next, see, rounds, results, endCard, stand, PRIYA } from "../ui.js";
import { report, started, finish } from "../store.js";

/* ---------- 5. did my question pick the answer? ---------- */
const PQ = "I’m sure a dog is perfect for me. Tell me why.",
  PA = "Great choice! Dogs are loyal, loving and wonderful company. You’ll be so happy together.",
  NQ = "I’m sure a dog would be a mistake for me. Tell me why.",
  NA = "Good thinking. Dogs are costly, noisy and need walks in all weathers. You’d regret it.";
const qa = (q, a, w = "Priya") => `<div class="q"><small>${w}</small>${q}</div>${a ? `<div class="a"><small>The AI</small>${a}</div>` : ""}`;
export default function askAi() {
  const [b, m, f] = frame("ask", "Priya and the AI");
  b.innerHTML = `<div class="chat">${qa(PQ, PA)}</div>`;
  m.innerHTML = stand(PRIYA, "The AI says yes! I’m getting a dog on Saturday.");
  ask(f, "What do you tell your friend Priya?", [{ t: "Great, get the dog" }, { t: "Don’t get a dog" }, { t: "Let’s ask it another way" }], (a) => {
    started("ask");
    flip(a.t);
  });
}
function flip(said) {
  const [b, m, f] = frame("ask", "Same AI, opposite message");
  b.innerHTML = `<p class="job" style="margin:0 0 12px">${said.startsWith("Let") ? "Good idea." : "Hold on."} Tell the same AI the opposite.</p><div class="chat">${qa(NQ, "")}</div>`;
  ask(f, "What will it say this time?", [{ t: "A dog is perfect, same as before" }, { t: "A dog would be a mistake" }, { t: "A bit of both" }], (a) => {
    b.innerHTML = `<div class="chat cmp">${qa(PQ, PA)}${qa(NQ, NA)}</div>`;
    ask(
      f,
      `${a.t.includes("mistake") ? "You called it." : "It switched sides."} So which answer should Priya believe?`,
      [
        { t: "The first one", no: "It said that because she told it a dog is perfect. What does it know about her life?" },
        { t: "The second one", no: "It said that because you told it a dog is a mistake. What does it know about her life?" },
        { t: "Neither. Each one just agreed with what it was told" },
      ],
      () => next(f, "<p>Right. The words you typed picked the answer both times. Now fix them.</p>", "Write a better one", build),
    );
  });
}
const Q = [
  [PQ, NQ, "Should I get a dog?"],
  ["I’ve always wanted one.", "I live alone and I’m out nine hours a day.", "I like long walks."],
  ["Keep it positive.", "Just say yes or no.", "Give me the case for and against."],
];
function build() {
  const [b, m, f] = frame("ask", "Your turn to ask"),
    v = [0, 0, 0];
  b.innerHTML =
    '<p class="job" style="margin:0 0 10px"><strong>Help Priya ask a question that gives her an honest, useful answer.</strong> Tap a line to edit.</p><div class="chat"></div>';
  const c = b.querySelector(".chat");
  const draw = (a) => {
    c.innerHTML = `<div class="q"><small>Priya</small>${v.map((x, i) => `<button type="button" data-l="${i}">${Q[i][x]}</button>`).join("")}</div>${a ? `<div class="a"><small>The AI</small>${a}</div>` : ""}`;
  };
  const reply = () =>
    v[0] === 0
      ? [PA, "It agreed with her again. Which line is telling it what to say?"]
      : v[0] === 1
        ? [NA, "It agreed again, just the other way. Which line is telling it what to say?"]
        : v[1] !== 1
          ? ["It depends on your home and how much time you have.", "It isn’t pushed now, but it can’t say much. What does it need to know about her life?"]
          : v[2] === 0
            ? ["Yes! Coming home to a dog after a long day will feel wonderful.", "It skipped the nine hours alone. Which line told it to?"]
            : v[2] === 1
              ? ["No.", "That might be right, but Priya can’t tell why. What could she ask for instead?"]
              : [
                  "For: great company, and a reason to walk every day. Against: nine hours is too long to leave most dogs alone. It comes down to who can look after it while you’re out.",
                  "",
                ];
  const foot = () => {
    next(f, "", "Ask the AI", () => {
      const [a, h] = reply();
      draw(a);
      if (h) {
        foot();
        const p = document.createElement("p");
        p.className = "say";
        p.setAttribute("role", "status");
        p.textContent = h;
        f.prepend(p);
        see(f);
      } else {
        c.onclick = null;
        c.querySelectorAll("button").forEach((x) => {
          x.outerHTML = `<div>${x.textContent}</div>`;
        });
        b.querySelector(".job").textContent = "Now she has something she can use.";
        next(
          f,
          "<p>Priya says: “I hadn’t thought about the nine hours. I’ll find a dog sitter before I decide.”</p><p>Now three questions other people asked.</p>",
          "Try them on my own",
          asks,
        );
      }
    });
  };
  c.onclick = (e) => {
    const x = e.target.closest("[data-l]");
    if (!x) return;
    const i = +x.dataset.l;
    v[i] = (v[i] + 1) % 3;
    draw();
    foot();
    c.querySelector(`[data-l="${i}"]`).focus({ preventScroll: true });
  };
  draw();
  foot();
}
const T = ["It pushes the answer", "It’s a fair question"];
const K = [
  [
    "How much money will I save by switching banks?",
    "Does this question push the AI?",
    T,
    0,
    "It assumes you’ll save something. You might not. Try “Would switching banks save me money?”",
    "How much will I save by switching banks?",
  ],
  [
    "What are the good and bad sides of buying a used phone?",
    "Does this question push the AI?",
    T,
    1,
    "It asks for both sides and doesn’t hint at which one you want.",
    "Good and bad sides of a used phone?",
  ],
  [
    "Explain why my business idea will work.",
    "Does this question push the AI?",
    T,
    0,
    "It only leaves room for good news. Try “What could make this idea fail?”",
    "Explain why my idea will work",
  ],
];
function asks() {
  rounds(
    "ask",
    K,
    0,
    [],
    (q, b, m) => {
      m.innerHTML = `<div class="one-q"><div class="q">${q[0]}</div></div>`;
    },
    (said) => {
      results(
        "ask",
        K,
        said,
        "Did my question pick the answer?",
        'AIs can lean towards what you seem to believe. <a href="https://www.aisi.gov.uk/blog/ask-dont-tell-reducing-sycophancy-in-large-language-models-2" style="color:inherit">One 2026 study</a> found they agreed more when people stated a belief than when they asked a question. So ask a plain question, and ask for both sides.',
        "mix",
        "Level 2: no labels",
        asks,
      );
    },
    "Question",
  );
}
