import { $, ask, frame, next, see, endCard, later, cancelLater } from "../ui.js";
import { finish, played, report, scoreFirstTry, started } from "../store.js";

/* ---------- 1. what else is different? ---------- */
const HEAD = ["#4b1c14", "#7c4527", "#b87446", "#e9b98f"];
const C1 = {
  claim: "“Students who use our app score 20% higher.”",
  a: "Use the app",
  b: "Don’t use it",
  unit: "",
  lo: 42,
  hi: 90,
  y: "Study every day",
  n: "Hardly study",
  yl: "study every day",
  nl: "hardly study",
  sy: ["I study every day.", "I study every evening."],
  sn: ["I hardly study.", "I never open a book."],
  x: ["I play football.", "I don’t play sport."],
  g: [
    [1, 1, 84],
    [1, 0, 84],
    [0, 1, 48],
    [1, 0, 84],
    [0, 0, 48],
    [1, 1, 84],
  ],
  h: [
    [0, 0, 48],
    [1, 1, 84],
    [0, 1, 48],
    [0, 0, 48],
    [1, 0, 84],
    [0, 1, 48],
  ],
};
const C2 = {
  claim: "“People who drink our bedtime tea sleep an hour longer.”",
  a: "Drink the tea",
  b: "Don’t drink it",
  unit: "h",
  lo: 5.4,
  hi: 9.6,
  y: "No phone in bed",
  n: "Phone in bed",
  yl: "keep phones out of bed",
  nl: "use a phone in bed",
  sy: ["My phone stays in the kitchen.", "No phone in my bedroom."],
  sn: ["I scroll in bed until late.", "I watch videos in bed."],
  x: ["I have a cat.", "No pets here."],
  g: [
    [0, 1, 7],
    [1, 0, 9],
    [1, 1, 9],
    [0, 0, 7],
    [1, 0, 9],
    [0, 1, 7],
  ],
  h: [
    [1, 1, 8],
    [0, 0, 6],
    [0, 1, 6],
    [1, 0, 8],
    [0, 0, 6],
    [1, 1, 8],
  ],
};
let c,
  P,
  foot1,
  onTap,
  missed = 0;
const av = (k) => {
  const q = P.filter((p) => p.k === k && !p.out);
  return q.length ? q.reduce((s, p) => s + p.v, 0) / q.length : null;
};
const cnt = (k, y) => P.filter((p) => p.k === k && !p.out && p.y === y).length;
const fair = () => {
  const a = cnt(0, 1),
    b = cnt(0, 0),
    d = cnt(1, 1),
    e = cnt(1, 0);
  return a + b > 0 && d + e > 0 && a * e === b * d;
};
function person(p) {
  const s = !p.seen ? "#fff7ea" : p.y ? "#ffc400" : "#3f93e4";
  return `<svg viewBox="0 0 48 62" aria-hidden="true"><ellipse cx="28" cy="58" rx="18" ry="3.6" fill="rgba(120,30,40,.26)"/><rect x="10" y="22" width="28" height="36" rx="12" fill="${s}"/><circle cx="24" cy="14" r="11" fill="${p.h}"/>${p.seen ? `<text x="24" y="46" text-anchor="middle" font-family="Sofia Sans,Arial,sans-serif" font-weight="800" font-size="16" fill="${p.y ? "#3a0a1e" : "#fff"}">${p.v}</text>` : '<text x="24" y="47" text-anchor="middle" font-family="Sofia Sans,Arial,sans-serif" font-weight="800" font-size="17" fill="#c48f78">?</text>'}</svg>`;
}
function field() {
  const m = $("crowd").querySelector(".mid");
  if (!m.firstChild) {
    m.innerHTML =
      '<div class="mix"></div><div id="field">' +
      [0, 1]
        .map(
          (k) =>
            `<div class="side"><div class="ppl">${P.map((p, i) => (p.k === k ? `<button type="button" class="pp" data-p="${i}"></button>` : "")).join("")}</div><div class="blk"></div></div>`,
        )
        .join("") +
      "</div>";
  }
  m.querySelectorAll(".pp").forEach((b) => {
    const p = P[b.dataset.p];
    b.innerHTML = person(p);
    b.classList.toggle("out", p.out);
    b.setAttribute("aria-label", (p.seen ? `${p.y ? c.y : c.n}, ${p.v}${c.unit}` : "Someone you haven’t asked") + (p.out ? ", sent home" : ""));
  });
  m.querySelectorAll(".blk").forEach((b, k) => {
    const a = av(k),
      all = P.every((p) => p.seen);
    b.style.height = 84 + (((a ?? c.lo) - c.lo) / (c.hi - c.lo)) * 34 + "px";
    b.innerHTML = `<div class="big">${a === null ? "–" : +a.toFixed(1) + c.unit}</div><span>${k ? c.b : c.a}</span>${all ? `<span style="margin-top:3px;font-weight:400">${cnt(k, 1)} yellow, ${cnt(k, 0)} blue</span>` : ""}`;
  });
  m.querySelector(".mix").innerHTML = P.some((p) => p.seen)
    ? `<span><i style="background:#ffc400"></i>${c.y}</span><span><i style="background:#3f93e4"></i>${c.n}</span>`
    : "";
}
const talk = (t) => {
  const b = $("bub");
  if (b) b.textContent = t;
};
document.getElementById("crowd").addEventListener("click", (e) => {
  const b = e.target.closest("button.pp");
  if (!b) return;
  const p = P[b.dataset.p];
  if (!onTap) return;
  if (!p.seen) {
    p.seen = true;
    talk("“" + (p.y ? c.sy : c.sn)[p.s] + " " + c.x[p.x ? 0 : 1] + "”");
    const w = $("dq") && $("dq").querySelector(".say");
    if (w) w.hidden = true;
  } else if (onTap === "send") {
    p.out = !p.out;
    talk(av(p.k) === null ? "That side is empty now. Tap someone to bring them back." : p.out ? "Sent home. Watch the averages." : "Back in.");
  } else talk("“" + (p.y ? c.sy : c.sn)[p.s] + " " + c.x[p.x ? 0 : 1] + "”");
  field();
  after();
});
let after = () => {};
const MAYA =
  '<div class="maya"><svg viewBox="0 0 170 200" aria-hidden="true"><path d="M46 74q-10-62 40-62t42 62l6 44H40z" fill="#3a0a1e"/><path d="M22 200q0-78 64-78t64 78z" fill="#ffc400"/><path d="M74 100h24v24q-12 12-24 0z" fill="#a86038"/><circle cx="86" cy="74" r="32" fill="#b87446"/><path d="M53 72q2-36 40-34 26 2 26 34-22-2-32-18-10 16-34 18z" fill="#3a0a1e"/><circle cx="76" cy="80" r="3.4" fill="#3a0a1e"/><circle cx="99" cy="80" r="3.4" fill="#3a0a1e"/><path d="M80 93q8 5 15 0" fill="none" stroke="#3a0a1e" stroke-width="3" stroke-linecap="round"/><rect x="112" y="128" width="30" height="50" rx="6" fill="#3a0a1e"/><rect x="116" y="134" width="22" height="36" rx="2" fill="#9cd0ff"/><circle cx="114" cy="164" r="10" fill="#b87446"/></svg><p>Is it worth it?</p></div>';
function start(C, where, job) {
  c = C;
  P = [C.g, C.h].flatMap((l, k) => l.map(([y, x, v], i) => ({ k, y, x, v, s: i % 2, h: HEAD[(i * 3 + k) % 4], seen: false, out: false })));
  const [b, , f] = frame("crowd", where);
  b.innerHTML = `<h1>${C.claim}</h1><p class="job">${job}</p>`;
  foot1 = f;
  field();
}
const job = (t) => {
  $("crowd").querySelector(".job").innerHTML = t;
};
export default function crowd() {
  cancelLater();
  onTap = null;
  after = () => {};
  start(C1, "Helping Maya", "Your friend Maya has an exam soon. She’s seen this advert, and the app costs $40.");
  $("crowd").querySelector(".mid").innerHTML = MAYA;
  ask(foot1, "What would you tell her right now?", [{ t: "Buy it" }, { t: "Don’t buy it" }, { t: "I’d need to know more" }], (a) => {
    started("crowd");
    $("crowd").querySelector(".mid").innerHTML = "";
    field();
    job(
      `${a.t === "I’d need to know more" ? "Good. So find out more." : "Hold that thought and check it."} Here are 12 students. The big number is each side’s average score. <strong>Tap each student to ask about them.</strong>`,
    );
    onTap = "ask";
    foot1.innerHTML = '<div id="bub" style="color:#3a0a1e;margin-top:0" role="status">Tap anyone above.</div><p id="left" style="margin:4px 0 0"></p>';
    after = () => {
      const n = P.filter((p) => !p.seen).length,
        l = $("left");
      if (n && l) {
        l.innerHTML = `${n} left to ask.` + (n <= 7 ? ' <button class="txt" type="button" style="width:auto">Ask the rest for me</button>' : "");
        const t = l.querySelector("button");
        if (t)
          t.onclick = () => {
            P.forEach((p) => (p.seen = true));
            field();
            spot();
          };
      }
      if (!n) {
        after = () => {};
        if (l) l.textContent = "That’s everyone.";
        later(spot, 1100);
      }
    };
    after();
  });
}
function spot() {
  onTap = "ask";
  after = () => {};
  job("You’ve asked everyone. The number on each shirt is that student’s score.");
  ask(
    foot1,
    "How are the app students different from the others?",
    [
      { t: "More of them play football", no: "Three on each side play football, so that’s not it. Look at the shirt colours." },
      { t: "More of them already study every day" },
      { t: "They aren’t different", no: "Count the yellow shirts on each side." },
    ],
    fairTest,
  );
}
function fairTest() {
  onTap = "send";
  let taps = 0;
  const todo =
    "Right: 4 daily studiers against 2. That isn’t a fair comparison. <strong>Tap students to send them home until both sides have the same mix of yellow and blue.</strong> Watch the averages.";
  job(todo);
  const base = () => {
    foot1.innerHTML =
      '<div id="bub" style="color:#3a0a1e;margin-top:0" role="status">Who should go home to make it fair?</div><p id="left" style="margin:4px 0 0"></p>';
  };
  base();
  after = () => {
    taps++;
    const l = $("left");
    if (fair()) {
      job("Now both sides have the same mix. That makes it a fair comparison.");
      after = () => {
        taps = 0;
        if (!fair()) {
          job(todo);
          base();
          after = chk;
        }
      };
      ask(
        foot1,
        `The averages are now ${+av(0).toFixed(1)} and ${+av(1).toFixed(1)}. What do you tell Maya?`,
        [
          { t: "Buy it, the app side scored higher", no: "It did before. Look at the two averages now that the sides match." },
          { t: "Skip it. The studying made the difference, not the app" },
          { t: "The app makes scores worse", no: "The averages are the same, so it isn’t hurting anyone either." },
        ],
        () => {
          onTap = null;
          after = () => {};
          next(
            foot1,
            "<p>That’s it. The advert’s numbers were true, but it was comparing people who study with people who don’t.</p><p>Now a new claim, with no hints from me.</p>",
            "Try it on my own",
            alone,
          );
        },
      );
    } else if (l && taps >= 8) l.innerHTML = "Stuck? Try sending every blue student home.";
  };
  const chk = after;
}
function alone() {
  missed = 0;
  start(C2, "On your own", "Tap someone to ask them. Tap again to send them home. Decide when you’re ready.");
  onTap = "send";
  foot1.innerHTML =
    '<div id="bub" style="color:#3a0a1e;margin:0" role="status">The big numbers are average hours of sleep.</div><p id="left" style="margin:4px 0 0"></p><div id="dq"></div>';
  const left = () => P.filter((p) => !p.seen).length,
    guess = () => {
      const n = 12 - left();
      if (n === 12) return false;
      const w = $("dq").querySelector(".say");
      w.textContent = n
        ? `You’ve asked ${n} of 12. The ones you haven’t asked could change the mix.`
        : "You haven’t asked anyone yet, so that’s a guess. What if the tea drinkers are different in some other way?";
      w.hidden = false;
      see($("dq"));
      return true;
    };
  const no = "Count yellow and blue on each side. If the mix is the same, can phones explain the extra hour?";
  const q = () =>
    ask(
      $("dq"),
      "Do you believe the claim?",
      [
        { t: "No", v: 0 },
        { t: "Yes", v: 1 },
      ],
      (a) => {
        if (guess()) return;
        if (!a.v) {
          const w = $("dq").querySelector(".say"),
            b = $("dq").querySelector(".op");
          missed = 1;
          w.textContent = no;
          w.hidden = false;
          b.classList.add("no");
          b.disabled = true;
          see($("dq"));
          return;
        }
        onTap = null;
        if (!played("crowd")) scoreFirstTry("crowd-tea", true, !missed);
        finish("crowd", [!missed]);
        report({ source: "game", item: "crowd-tea", chosen: missed ? "A" : "B", correct: !missed });
        $("crowd").querySelector(".job").hidden = true;
        endCard(
          foot1,
          "What else is different about these people?",
          "<strong>The app:</strong> most of its users already studied every day. That’s why they scored higher.</p><p><strong>The tea:</strong> both sides had the same mix of people, so the tea might really help.</p><p>When you hear “people who do this do better”, ask what else is different about them.",
          "shop",
          "Next: the sale sign",
        );
      },
      1,
    );
  q();
  after = () => {
    const n = left(),
      l = $("left");
    if (!l) return;
    l.textContent = n ? `${n} left to ask.` : "";
    l.style.minHeight = n ? "" : "12px";
    if (n && n <= 7) {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "txt";
      t.style.width = "auto";
      t.textContent = "Ask the rest for me";
      t.onclick = () => {
        P.forEach((p) => (p.seen = true));
        field();
        talk("Everyone has answered. Compare the two sides.");
        after();
      };
      l.append(t);
    }
  };
  after();
}
