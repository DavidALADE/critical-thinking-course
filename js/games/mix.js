import { ask, frame, next, see, go, textButton } from "../ui.js";
import { report, started, finish } from "../store.js";

/* ---------- level 2: no labels ---------- */
export const ASK = [
  ["What else is different?", "#ff8a68", "Hidden differences"],
  ["What’s the least this could mean?", "#5cc6c4", "Exact words"],
  ["How would they know?", "#5fbfe4", "Sources"],
  ["What has to be true?", "#ffd23f", "Assumptions"],
  ["Did the question pick the answer?", "#ff9dc0", "Leading questions"],
  ["None. It holds up", "#ffffff", "Trusting what holds up"],
];
const M = [
  [
    "“Children with a piano at home do better at school.”",
    0,
    "Families with a piano may also have more money, time and books. The piano may not be the cause.",
  ],
  ["“The pool is closed today. It says so on the pool’s own website.”", 5, "The people who run the pool would know. You can stop checking here."],
  [
    "You type: “Tell me why my team needs longer meetings.” The AI says: “Longer meetings build trust.”",
    4,
    "You told it what to say. Try “How long should our meetings be?”",
  ],
  [
    "“We tossed a coin for each of 2,000 patients. Those who got a reminder text missed far fewer appointments.”",
    5,
    "The coin decided who got a text, so the two groups should be alike in every other way. That’s what makes this a fair test.",
  ],
  ["“Our new battery lasts up to three days.”", 1, "It could last one day for you. “Up to” only gives you the best case."],
  ["“My cousin’s neighbour says every bank is closing on Friday.”", 2, "Ask how a neighbour would know. Then check with your own bank."],
  [
    "“Ana learned Spanish in a year by living in Mexico. I’ll use an app for a year, so I’ll speak it as well as she does.”",
    3,
    "It only works if an app teaches you as much as living there did.",
  ],
];
export default function mix() {
  mixed(0, []);
}
function mixed(i, said) {
  const [b, m, f] = frame("mix", `Case ${i + 1} of ${M.length}`),
    q = M[i];
  m.innerHTML = `<h1 class="case">${q[0]}</h1>`;
  f.innerHTML = `<h2>Which question matters most here?</h2><div class="six">${ASK.map((a, k) => `<button type="button" class="op" data-k="${k}" style="background:${a[1]}">${a[0]}</button>`).join("")}</div>`;
  f.querySelectorAll("button").forEach(
    (x) =>
      (x.onclick = () => {
        const k = +x.dataset.k,
          ok = k === q[1],
          all = [...said, k];
        if (!i) started("mix");
        report({ source: "mixed", item: `mix-${i + 1}`, chosen: "ABCDEF"[k], correct: ok });
        next(
          f,
          `<p><strong>${ok ? "✓ Right." : `✗ The best fit is “${ASK[q[1]][0]}”.`}</strong> ${q[2]}</p>`,
          i < M.length - 1 ? "Next case" : "See how I did",
          () => (i < M.length - 1 ? mixed(i + 1, all) : profile(all)),
        );
      }),
  );
  see(f);
}
function profile(said) {
  finish(
    "mix",
    said.map((k, i) => k === M[i][1]),
  );
  const n = said.filter((k, i) => k === M[i][1]).length,
    [b, m, f] = frame("mix", "How you did");
  b.innerHTML = `<h1 class="got">${n} of ${M.length}, with no labels</h1><div class="sq">${M.map((q, i) => {
    const ok = said[i] === q[1];
    return `<i role="img" aria-label="Case ${i + 1}: ${ok ? "right" : "missed"}" style="${ok ? `background:${q[1] === 5 ? "#0b6b45;color:#fff" : ASK[q[1]][1]}` : "border:3px dashed #a98f86"}">${ok ? "✓" : ""}</i>`;
  }).join("")}</div><div class="prof">${ASK.map((a, k) => {
    const at = M.map((q, i) => (q[1] === k ? i : -1)).filter((i) => i >= 0),
      g = at.filter((i) => said[i] === k).length;
    return `<div><i style="background:${k === 5 ? "#0b6b45" : a[1]}"></i>${a[2]}<b>${g === at.length ? "Showed it" : g ? `${g} of ${at.length}` : "Practise more"}</b></div>`;
  }).join("")}</div><p style="font-size:16px;margin-bottom:16px">This is one or two cases for each skill, so treat it as a hint and not a verdict.</p>`;
  next(f, "", "Share something with a friend", () => go("share"));
  f.append(textButton("Keep practising: five quick cases", () => go("practice")));
}
