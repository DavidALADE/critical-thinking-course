import { $, ask, frame, next, person, see, endCard, cancelLater } from "../ui.js";
import { finish, played, report, scoreFirstTry, started } from "../store.js";
import { reached } from "../visit.js";

/* ---------- 2. what else is different? ---------- */
// The player picks one question and everyone answers it at once. `asks` holds the answers side by side, 1 for yes.
// The key question is the one that could explain the gap. `values` are the numbers on the shirts.
const APP = {
  claim: "“Students who use our app score 20% higher.”",
  sides: ["Use the app", "Don’t use it"],
  unit: "",
  lo: 42,
  hi: 90,
  values: [
    [84, 84, 48, 84, 48, 84],
    [48, 84, 48, 48, 84, 48],
  ],
  asks: [
    { q: "Do you play football?", who: ["101001", "011001"], no: "Three on each side play football, so that can’t explain the gap. Ask something else." },
    { q: "Do you study every day?", who: ["110101", "010010"], key: true },
    { q: "Do you wear glasses?", who: ["010010", "100001"], no: "Two on each side wear glasses, so that can’t explain the gap. Ask something else." },
  ],
};
const TEA = {
  claim: "“People who drink our bedtime tea sleep an hour longer.”",
  sides: ["Drink the tea", "Don’t drink it"],
  unit: "h",
  lo: 5.4,
  hi: 9.6,
  values: [
    [7, 9, 9, 7, 9, 7],
    [8, 6, 6, 8, 6, 8],
  ],
  asks: [
    { q: "Do you have a cat?", who: ["101001", "101001"] },
    { q: "Do you keep your phone out of bed?", who: ["011010", "100101"], key: true },
    { q: "Do you have a garden?", who: ["100010", "010100"] },
  ],
};
let c, // the claim being checked
  P, // the twelve people
  asked, // the question whose answers colour the shirts
  foot,
  onSend = null; // set while people can be sent home

const average = (side) => {
  const here = P.filter((p) => p.side === side && !p.out);
  return here.length ? here.reduce((sum, p) => sum + p.v, 0) / here.length : null;
};
const says = (p) => asked.who[p.side][p.i] === "1";
const count = (side, yes) => P.filter((p) => p.side === side && !p.out && says(p) === yes).length;
// The same mix on both sides, with someone left on each.
const fair = () => {
  const [a, b, d, e] = [count(0, true), count(0, false), count(1, true), count(1, false)];
  return a + b > 0 && d + e > 0 && a * e === b * d;
};

function field() {
  const mid = $("crowd").querySelector(".mid");
  if (!mid.querySelector("#field"))
    mid.innerHTML = `<p class="asked" role="status"></p><div class="mix"></div><div id="field">${[0, 1]
      .map(
        (side) =>
          `<div class="side"><div class="ppl">${P.map((p, n) => (p.side === side ? `<button type="button" class="pp" data-p="${n}"></button>` : "")).join("")}</div><div class="blk"></div></div>`,
      )
      .join("")}</div>`;
  mid.querySelector(".asked").textContent = asked ? `“${asked.q}”` : "";
  mid.querySelector(".mix").innerHTML = asked ? "<span><i></i>Yes</span><span><i></i>No</span>" : "";
  mid.querySelectorAll(".pp").forEach((b) => {
    const p = P[b.dataset.p];
    b.innerHTML = person(p.v, asked ? (says(p) ? "yes" : "no") : "", p.i * 3 + p.side);
    b.classList.toggle("out", p.out);
    b.disabled = !onSend;
    b.setAttribute("aria-label", `${p.v}${c.unit}${asked ? `, said ${says(p) ? "yes" : "no"}` : ""}${p.out ? ", sent home" : ""}`);
  });
  mid.querySelectorAll(".blk").forEach((b, side) => {
    const a = average(side);
    b.style.height = 84 + (((a ?? c.lo) - c.lo) / (c.hi - c.lo)) * 34 + "px";
    b.innerHTML = `<div class="big">${a === null ? "–" : +a.toFixed(1) + c.unit}</div><span>${c.sides[side]}</span>${asked ? `<span>${count(side, true)} yes, ${count(side, false)} no</span>` : ""}`;
  });
}
document.getElementById("crowd").addEventListener("click", (e) => {
  const b = e.target.closest("button.pp");
  if (!b || !onSend) return;
  const p = P[b.dataset.p];
  p.out = !p.out;
  field();
  onSend(p);
});

const MAYA =
  '<div class="maya"><svg viewBox="0 0 170 200" aria-hidden="true"><path d="M46 74q-10-62 40-62t42 62l6 44H40z" fill="#3a0a1e"/><path d="M22 200q0-78 64-78t64 78z" fill="#ffc400"/><path d="M74 100h24v24q-12 12-24 0z" fill="#a86038"/><circle cx="86" cy="74" r="32" fill="#b87446"/><path d="M53 72q2-36 40-34 26 2 26 34-22-2-32-18-10 16-34 18z" fill="#3a0a1e"/><circle cx="76" cy="80" r="3.4" fill="#3a0a1e"/><circle cx="99" cy="80" r="3.4" fill="#3a0a1e"/><path d="M80 93q8 5 15 0" fill="none" stroke="#3a0a1e" stroke-width="3" stroke-linecap="round"/><rect x="112" y="128" width="30" height="50" rx="6" fill="#3a0a1e"/><rect x="116" y="134" width="22" height="36" rx="2" fill="#9cd0ff"/><circle cx="114" cy="164" r="10" fill="#b87446"/></svg><p>Is it worth it?</p></div>';
function start(claim, where, text) {
  c = claim;
  asked = null;
  onSend = null;
  P = c.values.flatMap((list, side) => list.map((v, i) => ({ side, i, v, out: false })));
  const [body, , f] = frame("crowd", where);
  body.innerHTML = `<h1 class="claim">${c.claim}</h1><p class="job">${text}</p>`;
  foot = f;
}
const job = (text) => {
  $("crowd").querySelector(".job").innerHTML = text;
};

export default function crowd() {
  cancelLater();
  start(APP, "Helping Maya", "Your friend Maya has an exam soon. She’s seen this advert, and the app costs $40.");
  $("crowd").querySelector(".mid").innerHTML = MAYA;
  ask(foot, "What would you tell her right now?", [{ t: "Buy it" }, { t: "Don’t buy it" }, { t: "I’d need to know more" }], (a) => {
    started("crowd");
    field();
    job(
      `${a.t === "I’d need to know more" ? "Good. So find out more." : "Hold that thought and check it."} Here are 12 students and their scores. <strong>Is it the app, or something else about them?</strong>`,
    );
    ask(
      foot,
      "What will you ask all of them?",
      c.asks.map((q) => ({ t: q.q, no: q.no, q })),
      fairTest,
    );
    // Every question gets its answers, including the ones that turn out not to matter.
    foot.querySelectorAll(".op").forEach((b, i) =>
      b.addEventListener("click", () => {
        if (c.asks[i].key) return;
        asked = c.asks[i];
        field();
      }),
    );
  });
}

function fairTest({ q }) {
  asked = q;
  let taps = 0;
  const todo =
    "Four app students study every day, against two of the others. That isn’t fair. <strong>Tap students to send them home until both sides have the same mix of yellow and blue.</strong>";
  const wait = () => {
    foot.innerHTML = '<div id="bub" role="status">Who should go home to make it fair?</div><p id="left"></p>';
    reached("Who should go home to make it fair?");
  };
  const sent = (p) => {
    taps++;
    if (fair()) return tellMaya();
    $("bub").textContent =
      average(p.side) === null ? "That side is empty now. Tap someone to bring them back." : p.out ? "Sent home. Watch the averages." : "Back in.";
    if (taps >= 8) $("left").textContent = "Stuck? Try sending every blue student home.";
  };
  const tellMaya = () => {
    job("Now both sides have the same mix. That makes it a fair comparison.");
    onSend = (p) => {
      if (fair()) return tellMaya();
      taps = 0;
      job(todo);
      wait();
      onSend = sent;
      sent(p);
    };
    ask(
      foot,
      `The averages are now ${+average(0).toFixed(1)} and ${+average(1).toFixed(1)}. What do you tell Maya?`,
      [
        { t: "Buy it, the app side scored higher", no: "It did before. Look at the two averages now that the sides match." },
        { t: "Skip it. The studying made the difference, not the app" },
        { t: "The app makes scores worse", no: "The averages are the same, so it isn’t hurting anyone either." },
      ],
      () => {
        onSend = null;
        field();
        next(
          foot,
          "<p>That’s it. The advert’s numbers were true, but it was comparing people who study with people who don’t.</p><p>Now a new claim, with no hints from me.</p>",
          "Try it on my own",
          alone,
        );
      },
    );
  };
  onSend = sent;
  job(todo);
  field();
  wait();
  see(foot);
}

function alone() {
  start(TEA, "On your own", "Here are 12 people and how many hours they sleep. Ask what you like, then decide.");
  field();
  const used = [];
  const choose = (note) => {
    const list = c.asks.filter((q) => !used.includes(q)).map((q) => ({ t: q.q, q }));
    if (used.length) list.push({ t: "I’m ready to decide" });
    ask(foot, used.length ? "Anything else to ask?" : "What will you ask all of them?", list, ({ q }) => {
      if (!q) return used.some((u) => u.key) ? decide() : choose("Would anything you’ve asked change how long someone sleeps? Ask about something that would.");
      asked = q;
      used.push(q);
      field();
      if (used.length === c.asks.length) decide();
      else choose();
    });
    if (note) hint(note);
  };
  const hint = (text) => {
    const say = foot.querySelector(".say");
    say.textContent = text;
    say.hidden = false;
    see(foot);
  };
  const decide = () => {
    let missed = false;
    asked = c.asks.find((q) => q.key);
    field();
    ask(
      foot,
      "Do you believe the claim?",
      [{ t: "No" }, { t: "Yes" }],
      (a) => {
        if (a.t === "No") {
          missed = true;
          const b = foot.querySelector(".op");
          b.classList.add("no");
          b.disabled = true;
          return hint("Count yellow and blue on each side. If the mix is the same, can phones explain the extra hour?");
        }
        if (!played("crowd")) scoreFirstTry("crowd-tea", true, !missed);
        finish("crowd", [!missed]);
        report({ source: "game", item: "crowd-tea", chosen: missed ? "A" : "B", correct: !missed });
        $("crowd").querySelector(".job").hidden = true;
        endCard(
          foot,
          "<strong>The app:</strong> most of its users already studied every day. That’s why they scored higher.</p><p><strong>The tea:</strong> both sides had the same mix of people, so the tea might really help.</p><p>When you hear “people who do this do better”, ask what else is different about them.",
          "dive",
          "Next: help a friend check a post",
        );
      },
      true,
    );
  };
  choose();
}
