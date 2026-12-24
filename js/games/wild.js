// Turn a real claim into a card to share. The words never leave the device unless the person shares
// the picture themselves. The card asks a question about the claim, and never names who made it.
import { ask, esc, frame, next, see, textButton } from "../ui.js";
import { report, save, state } from "../store.js";
import { GAMES, questionButtons, SKILLS } from "../questions.js";
import { drawCard } from "../card-image.js";

const WH = ["An advert", "A post", "An AI", "A person"];
const WX = [
  "Nine out of ten people sleep better on this mattress.",
  "My friend’s boss says this job won’t exist in two years.",
  "People who get up at 5 are more successful.",
];
// In the same order as GAMES.
const FIND = [
  "Ask for the typical result, not the best one.",
  "Compare people who are alike in every other way.",
  "Follow it back to whoever measured it or decided it.",
  "Find the step nobody mentioned, and check that first.",
  "Ask again without hinting at an answer.",
];
const STATUS = [
  "I haven’t checked it yet. Does anyone know?",
  "I checked, and I found a gap.",
  "I checked, and it holds up.",
  "I looked at who said it and how they know.",
];
const HOLDS_UP = 5; // the sixth button, after the five questions

export default function wild() {
  catchIt({ t: "", w: 0, k: -1, s: 0 });
}

function catchIt(v) {
  const [b, m, f] = frame("wild", "Caught in the wild");
  let x = 0;
  b.innerHTML = `<label for="cl">What claim did you see or hear?</label><textarea id="cl" maxlength="120" placeholder="Write it in your own words">${esc(v.t)}</textarea><p class="hint">Leave out names, so your card is about the claim and not the person.</p><button type="button" class="txt inline">I can’t think of one. Show me an example</button><div class="pk last"><small>Where did it come from?</small><div class="pick-line pairs" role="group" aria-label="Where did it come from?">${WH.map((w, i) => `<button type="button" data-w="${i}" aria-pressed="${i === v.w}">${w}</button>`).join("")}</div></div>`;
  const ta = b.querySelector("textarea");
  ta.oninput = () => {
    v.t = ta.value;
  };
  b.querySelector(".txt").onclick = () => {
    ta.value = v.t = WX[x++ % WX.length];
  };
  b.querySelectorAll("[data-w]").forEach(
    (n) =>
      (n.onclick = () => {
        v.w = +n.dataset.w;
        b.querySelectorAll("[data-w]").forEach((o) => o.setAttribute("aria-pressed", o === n));
      }),
  );
  const foot = (h) => {
    next(f, h ? `<p class="say" role="status">${h}</p>` : "", "Pick the question", () => {
      const t = v.t.trim();
      if (t.length < 8) return foot("Write the claim first, or tap to see an example.");
      if (/@\w|https?:|www\.|\S+\.(com|org|net|io)\b/i.test(t))
        return foot("Take out the link or @name. The card should be about the claim, not the person who said it.");
      v.t = t.replace(/^["“]+|["”]+$/g, "");
      askIt(v);
    });
  };
  foot("");
}
function askIt(v) {
  const [b, m, f] = frame("wild", "Pick the question");
  b.innerHTML = `<h1 class="claim">“${esc(v.t)}”</h1>`;
  f.innerHTML = `<h2>Which question matters most here?</h2><div class="six">${questionButtons()}<button type="button" class="none" data-k="${HOLDS_UP}">None. It holds up</button></div>`;
  see(f);
  f.querySelectorAll("button").forEach(
    (n) =>
      (n.onclick = () => {
        v.k = +n.dataset.k;
        const no = v.k === HOLDS_UP;
        ask(
          f,
          no ? "How sure are you that it holds up?" : "Have you found out the answer?",
          no
            ? [
                { t: "It sounds right, but I haven’t checked", no: "Then you don’t know yet. Pick a question to ask, or check it and come back." },
                { t: "I checked who said it, and how they know", s: 3 },
                { t: "Let me pick a question instead", back: 1 },
              ]
            : [
                { t: "Not yet", s: 0 },
                { t: "Yes, and I found a gap", s: 1 },
                { t: "Yes, and it holds up", s: 2 },
              ],
          (a) => {
            if (a.back) return askIt(v);
            v.s = a.s;
            card(v);
          },
        );
      }),
  );
}

function card(v) {
  const holds = v.k === HOLDS_UP;
  const c = {
    from: `Caught in the wild: ${WH[v.w][0].toLowerCase()}${WH[v.w].slice(1)}`,
    claim: `“${v.t}”`,
    question: holds ? "This one holds up" : SKILLS[GAMES[v.k]].question,
    find: holds ? "" : FIND[v.k],
    status: STATUS[v.s],
  };
  const [body, , foot] = frame("wild", "Your card");
  body.innerHTML = `<div class="card on-ink ${holds ? "holds" : `c-${GAMES[v.k]}`}"><p class="kick">${c.from}</p><blockquote>${esc(c.claim)}</blockquote><h2>${c.question}</h2><hr>${c.find ? `<p><strong>To find out:</strong> ${c.find}</p>` : ""}<p>${c.status}</p><p class="name">Think It Through</p></div>`;
  // Drawn now, because phones only allow sharing straight after a tap.
  const { backgroundColor: colour, color: ink } = getComputedStyle(body.querySelector(".card"));
  const picture = drawCard({ ...c, colour, ink }).catch(() => null);
  const footer = (note) => {
    next(foot, note, "Share this card", async () => {
      const blob = await picture;
      if (!blob) return footer('<p class="say" role="status">The picture didn’t work on this browser. A screenshot of the card will do the same job.</p>');
      const file = new File([blob], "caught-in-the-wild.png", { type: "image/png" });
      const shared = () => {
        state.shared = true;
        save();
        report({ source: "share", item: "wild" });
      };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          shared();
          return footer('<p class="say" role="status">Nice catch. What else did you hear today?</p>');
        } catch (e) {
          if (e.name === "AbortError") return;
        }
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      shared();
      footer('<p class="say" role="status">Saved as a picture. You can post it or send it to anyone.</p>');
    });
    foot.querySelector(".go").classList.add("send");
    foot.append(textButton("Change this card", () => catchIt(v)));
  };
  footer('<p class="hint">Nothing leaves your device until you share it.</p>');
}
