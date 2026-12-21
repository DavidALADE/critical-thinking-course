import { ask, frame, next, see, rounds, results, endCard, $ } from "../ui.js";
import { report, started, finish } from "../store.js";

/* ---------- 2. what exactly is being said? ---------- */
const PIC = [
  '<path d="M46 8h28l16 14 6 34-12 2-4-18v28H40V40l-4 18-12-2 6-34z" fill="#8c1f3c"/><path d="M46 8l14 16L74 8z" fill="#ff9dc0"/><path d="M60 24v44" stroke="#ff9dc0" stroke-width="2"/>',
  '<path d="M44 8h32l14 30H30z" fill="#ffc400"/><path d="M57 38h6v24h-6zM42 61h36v7H42z" fill="#3a0a1e"/>',
  '<path d="M36 6h20v32c0 6 14 8 14 18s-10 12-18 10-16-8-16-18z" fill="#e3203a"/><path d="M36 6h20v9H36z" fill="#fff"/><path d="M62 6h20v32c0 6 12 8 12 18s-8 11-16 10c4-14-16-14-16-26z" fill="#b01229"/><path d="M62 6h20v9H62z" fill="#fff"/>',
];
const ITEMS = [
  ["Coat", 180, PIC[0]],
  ["Lamp", 60, PIC[1]],
  ["Socks", 5, PIC[2]],
];
const sv = (p) => `<svg viewBox="0 0 120 70" aria-hidden="true">${p}</svg>`,
  SIGN = '<div class="sign"><h1 class="big">Up to 70% off everything</h1></div>';
export default function shop() {
  let [b, m, f] = frame("shop", "You’re the shopper");
  b.innerHTML =
    SIGN +
    `<p class="job">You’ve wanted this coat for weeks. Today the shop has this sign in the window.</p><div class="good one">${sv(PIC[0])}<div>Usual price<div class="big">$180</div></div></div>`;
  ask(f, "What do you expect to pay?", [{ t: "$54" }, { t: "About $120" }, { t: "Could be almost $180" }], (a) => {
    started("shop");
    b.querySelector(".job").textContent = a.t.startsWith("Could")
      ? "Good instinct. At the checkout, the coat is 1% off."
      : `You were hoping for ${a.t.replace("About", "about")}. At the checkout, the coat is 1% off.`;
    b.querySelector(".good>div").innerHTML = 'You pay<div class="big">$178.20</div>';
    ask(f, "Did the sign lie?", [{ t: "Yes" }, { t: "No" }], (r) => keeper(r.t), 1);
  });
}
function keeper(r) {
  const [b, m, f] = frame("shop", "You’re the shopkeeper");
  const D = [30, 30, 30];
  let done = false;
  b.innerHTML =
    SIGN +
    `<p class="job">${r === "Yes" ? "It feels like a lie. Try being the shopkeeper and see." : "You’re right, it didn’t. See how the shop does it."} <strong>Pick a discount for each thing. Keep the sign true, but give away less than $10.</strong></p><p id="why" role="status" style="font-weight:800;margin-top:12px"></p><div class="lose" style="margin-top:0"><span>You give away</span><span class="big" id="lost"></span></div><div class="good">${ITEMS.map(([n, p, s], i) => `<div class="it">${sv(s)}<div><b>${n}</b>, $${p}</div><div class="pct" role="group" aria-label="Discount on ${n}">${[0, 1, 30, 70].map((d) => `<button type="button" data-i="${i}" data-v="${d}">${d}%</button>`).join("")}</div></div>`).join("")}</div>`;
  f.parentNode.hidden = true;
  const up = () => {
    const lost = ITEMS.reduce((s, t, i) => s + (t[1] * D[i]) / 100, 0),
      none = !D.includes(70),
      zero = D.includes(0),
      ok = !none && !zero;
    b.querySelectorAll(".pct button").forEach((x) => x.setAttribute("aria-pressed", D[x.dataset.i] === +x.dataset.v));
    b.querySelector(".sign").classList.toggle("off", !ok);
    $("lost").textContent = "$" + lost.toFixed(2);
    $("why").textContent = none
      ? "Sign is false: nothing is 70% off."
      : zero
        ? "Sign is false: not everything is reduced."
        : "Sign is true" + (lost < 10 ? "." : ", but you give away too much.");
    if (ok && lost < 10 && !done) {
      done = true;
      f.parentNode.hidden = false;
      b.querySelector(".job").hidden = true;
      b.querySelector(".good").className = "good sum";
      b.querySelector(".good").innerHTML = ITEMS.map(([n, , g], i) => `<div>${sv(g)}<b>${n}</b><br>${D[i]}% off</div>`).join("");
      ask(
        f,
        "You did it: a true sign, and almost no discount. Which words let you get away with it?",
        [
          { t: "“70% off”", no: "You had to give 70% off something, so those words did cost you. Which words let you choose the socks?" },
          { t: "“everything”", no: "That word made you take 1% off the coat and the lamp. Something else let you stop at 1%." },
          { t: "“Up to”" },
        ],
        () =>
          next(
            f,
            "<p>Yes. “Up to 70%” is true if one pair of socks is 70% off. It only tells you the best case.</p><p>Now three new signs. No hints.</p>",
            "Try them on my own",
            signs,
          ),
      );
      $("shop").scrollIntoView();
    }
  };
  b.onclick = (e) => {
    const x = e.target.closest(".pct button");
    if (x && !done) {
      D[x.dataset.i] = +x.dataset.v;
      up();
    }
  };
  up();
}
const S = [
  [
    "Our AI assistant saves you up to 5 hours a week",
    "What’s the least it could save you, and still be true?",
    ["Almost nothing", "About 2 hours", "5 hours"],
    0,
    "“Up to 5 hours” is the best case. One busy user saving 5 hours makes it true.",
  ],
  [
    "Every pizza $8 today, any size",
    "You order the biggest one. What’s the most the pizza could cost?",
    ["More than $8, there’s always a catch", "You can’t tell", "$8"],
    2,
    "“Every” and “any size” leave no room. This one means what it says.",
  ],
  [
    "Rooms from $19 a night",
    "You want Saturday night. What do you know?",
    ["It’ll cost $19", "It’ll cost $19 or more, maybe a lot more", "It’ll cost about $25"],
    1,
    "“From” is “up to” turned round. It gives you the cheapest room on the cheapest night.",
  ],
];
function signs() {
  rounds(
    "shop",
    S,
    0,
    [],
    (q, b, m) => {
      m.innerHTML = `<div class="sign"><h1 class="big">${q[0]}</h1></div>`;
    },
    (said) =>
      results(
        "shop",
        S,
        said,
        "What’s the least this could mean, and still be true?",
        "“Up to 70% off” can mean 1% off the coat you want. Ask this before you get excited by an advert or a promise.",
        "dive",
        "Next: help a friend check a post",
        signs,
      ),
    "Sign",
  );
}
