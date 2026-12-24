// Make a sign from ready-made pieces and send it to a friend. The whole sign lives in the link,
// so there is nothing to host, and nobody can use the course to publish their own words.
import { $, ask, frame, go, next, textButton } from "../ui.js";
import { report, save, state } from "../store.js";
import { decode, encode } from "../trap-code.js";
import { FIRST, SKILLS } from "../questions.js";

const THINGS = ["headphones", "running shoes", "notebooks"];
const CLAIMS = [
  {
    about: "The price",
    trap: (x) => `Up to 60% off ${x}`,
    straight: (x) => `All ${x} $30 today, every size and colour`,
    question: "shop",
    whyTrap: "“Up to” means one item could be 60% off and the rest 1%.",
    whyStraight: "“All” and “every” leave no room to wriggle.",
  },
  {
    about: "The results",
    trap: (x) => `People who own our ${x} get more done`,
    straight: (x) => `A coin toss decided who got our ${x}. That group got more done`,
    question: "crowd",
    whyTrap: "People who buy them may already be the busy, organised ones.",
    whyStraight: "A coin toss makes the two groups alike, so it’s a fair test.",
  },
  {
    about: "The experts",
    trap: (x) => `Experts agree: ours are the best ${x}`,
    straight: (x) => `A lab tested 40 brands of ${x} and published every score. Ours came third`,
    question: "dive",
    whyTrap: "Which experts? Nobody can check.",
    whyStraight: "You could look up the lab and read every score. And “third” isn’t much of a boast.",
  },
];
const LABELS = ["What are you selling?", "What does it talk about?", "Your secret"];
const CHOICES = [THINGS.map((t) => t[0].toUpperCase() + t.slice(1)), CLAIMS.map((c) => c.about), ["It’s a trap", "It’s honest"]];
const signText = ([thing, claim, straight]) => CLAIMS[claim][straight ? "straight" : "trap"](THINGS[thing]);
const signHtml = (sign) => `<div class="sign"><h1 class="big">${signText(sign)}</h1></div>`;

export default function make(sign = [0, 0, 0]) {
  const [body, , foot] = frame("trap", "Fool a friend");
  const draw = () => {
    body.innerHTML = `<p class="job tight"><strong>Make a sign.</strong> It can be a trap or completely honest. Your friend has to tell which.</p>${signHtml(sign)}${CHOICES.map(
      (options, r) =>
        `<div class="pk"><small>${LABELS[r]}</small><div class="pick-line" role="group" aria-label="${LABELS[r]}">${options
          .map((t, k) => `<button type="button" data-r="${r}" data-k="${k}" aria-pressed="${sign[r] === k}">${t}</button>`)
          .join("")}</div></div>`,
    ).join("")}`;
  };
  body.onclick = (e) => {
    const b = e.target.closest("[data-r]");
    if (!b) return;
    const { r, k } = b.dataset;
    sign[r] = +k;
    draw();
    body.querySelector(`[data-r="${r}"][data-k="${k}"]`).focus({ preventScroll: true });
    footer();
  };
  const footer = (note = "") => {
    next(foot, note, "Send it to a friend", () => send(sign, footer));
    foot.querySelector(".go").classList.add("send");
    foot.append(textButton("See what they’ll get", () => play(sign, true)));
  };
  draw();
  footer();
}

async function send(sign, footer) {
  const url = `${location.origin}/#t=${encode(sign)}`;
  const text = "I made this sign. Is it a trap, or is it honest?";
  const sent = () => {
    state.shared = true;
    save();
    report({ source: "share", item: "trap", chosen: sign[2] ? "B" : "A" });
  };
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      sent();
      return footer('<p class="say" role="status">Now see if they fall for it.</p>');
    } catch (e) {
      if (e.name === "AbortError") return; // they closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    sent();
    footer('<p class="say" role="status">Link copied. Paste it into a message to your friend.</p>');
  } catch {
    footer('<label class="copy">Copy this link and send it to your friend<input readonly></label>');
    const input = $("trap").querySelector(".copy input");
    input.value = url;
    input.onfocus = () => input.select();
  }
}

// What the friend sees when they open the link.
export function fromFriend(code) {
  const sign = decode(code);
  if (!sign) return go("home");
  play(sign, false);
}

function play(sign, preview) {
  const claim = CLAIMS[sign[1]];
  const [body, , foot] = frame("trap", preview ? "What your friend gets" : "Think It Through");
  body.innerHTML = `<p class="job tight">${preview ? "“I made this sign. Is it a trap, or is it honest?”" : "A friend made this sign for you. <strong>Is it a trap, or is it honest?</strong>"}</p>${signHtml(sign)}`;
  ask(
    foot,
    preview ? "This is how it will look. What would you say?" : "What do you say?",
    [
      { t: "It’s a trap", v: 0 },
      { t: "It’s honest", v: 1 },
    ],
    ({ v }) => {
      const ok = v === sign[2];
      if (!preview) report({ source: "friend", item: `trap-${sign[1] + 1}-${sign[2] ? "straight" : "trap"}`, chosen: "AB"[v], correct: ok });
      body.insertAdjacentHTML(
        "beforeend",
        `<div class="lrn"><div><small>${sign[2] ? "It’s honest" : "It’s a trap"}</small>${sign[2] ? claim.whyStraight : claim.whyTrap}</div>${sign[2] ? "" : `<div><small>The question that catches it</small>${SKILLS[claim.question].question}</div>`}</div>`,
      );
      if (preview) return next(foot, "<p>They’ll see this after they answer.</p>", "Go back and send it", () => make(sign));
      next(
        foot,
        `<p><strong>${ok ? "You got it." : sign[2] ? "It was honest." : "You were fooled."}</strong> ${ok ? "Tell your friend, then see if you can catch them." : sign[2] ? "Doubting everything catches you out too. Your turn." : "It happens to everyone. Now get your own back."}</p>`,
        "Make one for them",
        () => go("trap"),
      );
      foot.append(textButton("Get harder to fool: play the first game", () => go(FIRST)));
    },
    true,
  );
}
