import { $, ask, frame, next, see, endCard, stand, talkTo, SAM } from "../ui.js";
import { report, started, finish } from "../store.js";

/* ---------- 3. how would they know? ---------- */
const DV =
  '<svg viewBox="0 0 62 88" aria-hidden="true"><path d="M22 60l-8 22 12 4 6-20zM38 60l8 22-12 4-4-20z" fill="#ffd23f"/><rect x="40" y="30" width="14" height="32" rx="7" fill="#e3203a"/><rect x="15" y="28" width="30" height="38" rx="13" fill="#04223f"/><circle cx="30" cy="18" r="15" fill="#8a4b2d"/><rect x="17" y="10" width="26" height="14" rx="7" fill="#c9f1ff" stroke="#04223f" stroke-width="3"/><path d="M18 36Q4 42 8 54" fill="none" stroke="#04223f" stroke-width="8" stroke-linecap="round"/></svg>';
const W = ["Cold showers", "boost", "your immune system.", "Scientists have", "proved it!"];
const L = [
  [
    "The news story it links to",
    "Cold showers may help you fight off illness, study suggests",
    "",
    4,
    "Right. “May” and “suggests” aren’t proof.",
    {
      0: "The story is about cold showers too, so that part holds.",
      1: "The story does say they might help. Which part of the post sounds much more certain than “may”?",
      2: "The story talks about fighting illness, which is close. Something else is a bigger jump.",
      3: "There was a study, so scientists were involved. What did they not do?",
    },
  ],
  [
    "The summary the reporter read",
    "People who took cold showers took less sick leave from work",
    "",
    2,
    "Right. This is about days off work. Nobody has mentioned immune systems.",
    {
      0: "Still cold showers. That part holds.",
      1: "They did take less sick leave. Now look for something the summary never mentions.",
      3: "Yes, researchers wrote this. That part holds.",
    },
  ],
  [
    "The study itself, 3,018 people",
    "Sick leave: 29% less.<br>Days ill: about the same.",
    'People reported their own sick days. This is a real study: <a href="https://doi.org/10.1371/journal.pone.0161749">Buijze et al., 2016, PLOS ONE</a>. We made up the post, story and summary.',
    1,
    "Right. They were ill for about as many days. They just took less time off.",
    { 0: "The study did test cold showers. That part holds.", 3: "They did run a real study. That part holds." },
  ],
];
const depth = (n) => {
  $("dive").style.setProperty("--d", [0, 30, 62, 100][n] + "%");
  $("dive").classList.toggle("up", n === 0);
};
const post = (w, cut, tap) =>
  `<div class="post"><small>Sam is about to share this</small><h1 class="big">${w.map((t, i) => (cut.includes(i) ? `<span class="w cut">${t}</span>` : tap ? `<button type="button" class="w" data-w="${i}">${t}</button>` : `<span class="w">${t}</span>`)).join(" ")}</h1></div>`;
export default function dive() {
  const [b, m, f] = frame("dive", "A post arrives");
  depth(0);
  b.innerHTML = post(W, []);
  m.innerHTML = stand(SAM, "Is this right? Should I share it?");
  ask(f, "What do you tell your friend Sam?", [{ t: "Share it" }, { t: "Don’t share it" }, { t: "Let me check first" }], (a) => {
    started("dive");
    lvl(0, [], a.t);
  });
}
function lvl(i, cut, said) {
  const [b, m, f] = frame("dive", `Level ${i + 1} of 3`),
    l = L[i];
  depth(i + 1);
  b.innerHTML = post(W, cut, true) + `<div class="lvl">${DV}<div><small>${l[0]}</small><h2 class="big">${l[1]}</h2>${l[2] ? `<p>${l[2]}</p>` : ""}</div></div>`;
  f.innerHTML = `<h2 style="margin:0">${i === 0 ? (said === "Let me check first" ? "Good. The post links to this story. " : "Before he does anything, check. The post links to this story. ") : "One link deeper. "}Tap the part of the post that this doesn’t back up.</h2><p class="say" role="status" hidden style="margin:12px 0 0!important"></p>`;
  b.onclick = (e) => {
    const x = e.target.closest("[data-w]");
    if (!x) return;
    const w = +x.dataset.w,
      s = f.querySelector(".say");
    if (w !== l[3]) {
      s.textContent = l[5][w] || "That part holds up here.";
      s.hidden = false;
      return;
    }
    b.onclick = null;
    const nc = [...cut, w];
    b.querySelector(".post").outerHTML = post(W, nc);
    next(
      f,
      `<p>${l[4]}${i === 2 ? " That’s the bottom. Sam is still waiting for your answer." : ""}</p>`,
      i < 2 ? "Follow the link deeper" : "Go back up and tell Sam",
      () => (i < 2 ? lvl(i + 1, nc) : tell(nc)),
    );
  };
}
function tell(cut) {
  const [b, m, f] = frame("dive", "Back with Sam");
  depth(0);
  b.innerHTML =
    post(W, cut) +
    talkTo(SAM, "Oh. Not much of it is left! So what can I post instead?") +
    `<div class="lvl" style="grid-template-columns:1fr;margin:0 0 8px"><div><small>What you found: the study</small><h2 class="big">${L[2][1]}</h2></div></div>`;
  ask(
    f,
    "Which post would be true?",
    [
      { t: "“Cold showers stop you getting ill.”", no: "The study found people were ill for about as many days." },
      { t: "“People who took cold showers took less sick leave, but were ill for about as many days.”" },
      { t: "“Cold showers are useless.”", no: "That goes too far the other way. Sick leave did drop by 29%." },
    ],
    () => next(f, "<p>Sam posts that instead. Now a new post, and this time you choose how far down to go.</p>", "Try it on my own", () => bus(0)),
  );
}
const BP = "Buses are free for under-18s from 1 May.",
  B = [
    null,
    ["A local news site", "City buses to be free for under-18s from May", ""],
    ["The city’s own notice", "From 1 May, anyone under 18 travels free on all city buses", "Bring photo ID that shows your age."],
  ];
function bus(i, msg) {
  const [b, m, f] = frame("dive", i ? `${i} level${i > 1 ? "s" : ""} down` : "On your own");
  depth([0, 1, 3][i]);
  b.innerHTML =
    post([BP], []).replace("Sam is about to share this", "Another post") +
    (i ? `<div class="lvl">${DV}<div><small>${B[i][0]}</small><h2 class="big">${B[i][1]}</h2>${B[i][2] ? `<p>${B[i][2]}</p>` : ""}</div></div>` : "");
  const ops = [
    {
      t: "Don’t share it",
      hold: 1,
      no:
        i === 2
          ? "Check the post word by word against the notice. Every word matches."
          : i
            ? "That’s safe, but you’re one step from whoever decided this."
            : "",
    },
    { t: "Share it", go: 1 },
  ];
  if (i < 2) ops.push({ t: "Go one level deeper", deep: 1 });
  ask(f, "What do you do?", ops, (a) => {
    if (a.deep) return bus(i + 1);
    if (i === 0) {
      const s = f.querySelector(".say");
      see(f);
      s.textContent = a.hold
        ? "That’s safe, but it might be news your friends could use. Who would know for certain?"
        : "It might be true, but right now you’d be guessing. Who would know for certain?";
      s.hidden = false;
      return;
    }
    finish("dive", [i === 2]);
    report({ source: "game", item: "dive-bus", chosen: "AB"[i - 1], correct: i === 2 });
    endCard(
      f,
      "How would they know?",
      `${i === 2 ? "You went all the way down to the people who made the decision, and every word held up." : "It was true. One more level down was the city’s own notice, which would have settled it."} Sam’s post fell apart on the way down. This one didn’t. When a post surprises you, ask who would really know, and go and look.`,
      "gap",
      "Next: test a friend’s big plan",
    );
  });
}
