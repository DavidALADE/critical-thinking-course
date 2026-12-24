// A preview of the sixth game: which parts of an AI's answer are worth checking (docs/formats.md, "The day out").
// Nothing links to it, and it saves and counts nothing, so the score and the results page stay about the five games.
import { ask, esc, frame, fromTop, go, next, say, see, stand, textButton } from "../ui.js";
import { FACES, lines, unpicked } from "./tools.js";

const CHECK = 0;
const CHECKS = 2;
const MEI = FACES.Mei;
const SAD = MEI.replace("M80 93q8 5 15 0", "M80 97q8-6 15 0");

// What the AI told Mei, in the order the day happens. `hurts` is money lost if nobody checked.
const PLAN = [
  {
    t: "The café by the station does great cake.",
    when: "11 am, the café",
    checked: ["They only do sandwiches.", "You rang the café. It doesn’t do cake, so the AI was wrong. Mei has a sandwich."],
    not: ["They only do sandwiches!", "The AI was wrong. The café doesn’t do cake, so Mei has a sandwich."],
  },
  {
    t: "If you can’t use your boat tickets, you’ll get your money back.",
    hurts: 60,
    when: "2 pm, the harbour",
    checked: ["Good thing I waited!", "You looked at the boat company’s own page: no refunds. So Mei waited to buy a ticket. Now it’s too windy for her, and she’s lost nothing."],
    not: ["They won’t give me my $60 back.", "It’s too windy for her to go. The AI was wrong, and the tickets can’t be refunded."],
  },
  {
    t: "The park is lovely in the evening.",
    when: "7 pm, the park",
    checked: ["It is lovely!", "You looked at some photos. The AI was right about this one."],
    not: ["It is lovely!", "The AI was right about this one."],
  },
  {
    t: "The last train home is at 11:40 pm.",
    hurts: 140,
    when: "9:40 pm, the station",
    checked: ["Just in time!", "You looked at the train company’s own page. The last train goes at 9:40 pm, not 11:40, so Mei is on it."],
    not: ["Where is everyone?", "The last train goes now, and Mei is still in the park. She gets to the station at 11:30 pm. A hotel for the night costs $140."],
  },
];

// Three new answers, with no hints. `hurts` marks a line worth a check, whether or not the AI got it right.
const ROUNDS = [
  {
    who: "Priya",
    title: "How to sell my old phone",
    list: [
      { t: "Take the photos in daylight.", why: "If it’s wrong, the photos look a bit dull." },
      {
        t: "Wipe the phone. Your pictures are safe in your account.",
        hurts: true,
        why: "If it’s wrong, her pictures are gone for good. The AI was right this time, but she couldn’t know that without looking.",
      },
      { t: "Show the box. Buyers like that.", why: "If it’s wrong, there’s a box in the photo." },
      {
        t: "Post it first. The buyer pays when it arrives.",
        hurts: true,
        why: "If it’s wrong, she could lose the phone and the money. It was wrong: the selling site says to wait until you’ve been paid.",
      },
    ],
  },
  {
    who: "Leo",
    title: "Things to do with my nephew on a rainy day",
    list: [
      { t: "Build a den out of blankets.", why: "If it falls down, they build it again." },
      { t: "Learn a card trick.", why: "If it’s too hard, they play cards." },
      { t: "Write a quiz about the family.", why: "If it’s dull, they stop." },
      { t: "Draw each other without looking at the paper.", why: "If the drawings are bad, that’s the fun of it." },
    ],
  },
  {
    who: "Omar",
    title: "Write a short summary for my job application",
    list: [
      { t: "Omar is friendly and hard-working.", why: "If it’s a bit generous, nobody minds." },
      { t: "He enjoys solving problems.", why: "If it’s only partly true, no harm is done." },
      {
        t: "He has led a team of 12 people.",
        hurts: true,
        why: "If it’s wrong, he’s told an employer something untrue. It was wrong: he’s never led a team, and the AI made it up.",
      },
      { t: "He likes working with others.", why: "If it’s a bit generous, nobody minds." },
    ],
  },
];
const FACE = { Priya: FACES.Lena, Leo: FACES.Kofi, Omar: FACES.Omar };

export default function day() {
  const [body, mid, foot] = frame("day", "Helping Mei");
  body.innerHTML = `<h1 class="claim">“I’ve planned your whole day by the sea, Mei!”</h1><p class="job">Your friend Mei asked an AI to plan her day out. <strong>She’s off in ten minutes.</strong></p>`;
  mid.innerHTML = stand(MEI, "It’s thought of everything! Shall I just go?");
  ask(foot, "What do you tell her?", [{ t: "Yes, have fun!" }, { t: "Check all of it first" }, { t: "Never trust an AI" }], (a) =>
    morning(
      a.t.startsWith("Yes")
        ? "Hold on. You’ve got a few minutes."
        : a.t.startsWith("Check")
          ? "Good thought, but there isn’t time for all of it."
          : "Some of it might be useful, though.",
    ),
  );
}

// The part every round shares: check or go with each line, with only so many checks.
function choose(body, foot, list, above, below, label, done) {
  const at = unpicked(list);
  const set = ["Check it", "Go with it"];
  const draw = (full, first) => {
    const used = at.filter((k) => k === CHECK).length;
    body.innerHTML = `${above}${lines(
      list.map((l) => ({ name: l.t, set })),
      at,
    )}${below}`;
    const left = at.filter((k) => k < 0).length;
    const checks = `Checks left: ${CHECKS - used}.`;
    if (full) foot.innerHTML = say("You only have time for two checks. To check this one, go with one of the others.");
    else if (left) foot.innerHTML = `<p class="say alone" role="status">${left === at.length ? "Pick one for every line." : `${left} more to go.`} ${checks}</p>`;
    else next(foot, "", label, () => done(at));
    if (first) fromTop();
    else see(foot);
  };
  body.onclick = (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const { i, k } = b.dataset;
    const full = +k === CHECK && at[i] !== CHECK && at.filter((x) => x === CHECK).length === CHECKS;
    if (!full) at[i] = +k;
    draw(full);
    body.querySelector(`[data-i="${i}"][data-k="${k}"]`).focus({ preventScroll: true });
  };
  draw(false, true);
}

function morning(note) {
  const [body, , foot] = frame("day", "Before she goes");
  choose(
    body,
    foot,
    PLAN,
    `<p class="job tight">${note} <strong>You have time to check two things for Mei.</strong> She’ll go with the rest.</p>`,
    "",
    "Start Mei’s day",
    (at) => happens(at, 0, 0),
  );
}

// The day itself, one stop at a time. What was checked decides how each one goes.
function happens(at, i, lost) {
  const stop = PLAN[i];
  const checked = at[i] === CHECK;
  const cost = checked ? 0 : stop.hurts || 0;
  const total = lost + cost;
  const [speech, what] = checked ? stop.checked : stop.not;
  const [body, mid, foot] = frame("day", `Mei’s day, ${i + 1} of ${PLAN.length}`);
  body.innerHTML = `<h1 class="claim">${stop.when}</h1><p class="job">The AI said: “${stop.t}”</p><div class="good"><div class="lose"><span>${total ? "It’s cost her" : "Money lost"}</span><span class="big">$${total}</span></div></div>`;
  mid.innerHTML = stand(cost ? SAD : MEI, speech);
  const last = i === PLAN.length - 1;
  next(foot, `<p>${checked ? "<strong>You checked this.</strong> " : ""}${what}</p>`, last ? "See how her day went" : `Next: ${PLAN[i + 1].when}`, () =>
    last ? evening(at, total) : happens(at, i + 1, total),
  );
}

function evening(at, lost) {
  const [body, mid, foot] = frame("day", "The end of the day");
  const what = PLAN.filter((l, i) => l.hurts && at[i] !== CHECK).length;
  body.innerHTML = `<h1 class="got">${lost ? `The day cost Mei $${lost} more than it should` : "Mei got home, and lost nothing"}</h1>`;
  if (lost) {
    mid.innerHTML = stand(SAD, "I wish I’d known that this morning.");
    return next(
      foot,
      `<p>The AI got three things wrong. ${what === 2 ? "Two of them cost her money, and nobody had checked those two." : "One of them cost her money, and nobody had checked it."}</p>`,
      "Go back to this morning",
      () => morning("It’s this morning again."),
    );
  }
  mid.innerHTML = stand(MEI, "What a day! Thank you.");
  ask(
    foot,
    "The AI was wrong about the cake too. Should you have checked that?",
    [
      { t: "Yes, because it was wrong", no: "You couldn’t know that this morning. And all she missed was a slice of cake. What could she have lost on the boat and the train?" },
      { t: "No. Being wrong about cake couldn’t hurt her much" },
      { t: "Yes, always check everything", no: "You had time for two. Checking the cake would have meant skipping the boat or the train." },
    ],
    () =>
      next(
        foot,
        "<p>Right. You can’t tell which lines an AI got wrong just by reading them. You can tell which ones would hurt.</p><p>Now three new answers, with no hints.</p>",
        "Try them on my own",
        () => round(0, []),
      ),
  );
}

function round(i, said) {
  const r = ROUNDS[i];
  const [body, , foot] = frame("day", `Answer ${i + 1} of ${ROUNDS.length}`);
  const above = `<div class="who">${FACE[r.who]}<p>“${esc(r.title)}”</p></div><p class="job tight">The AI’s answer to ${r.who} is below. <strong>Check only what’s worth checking.</strong> You have time for two at most.</p>`;
  choose(body, foot, r.list, above, "", "That’s my choice", (at) => {
    body.onclick = null;
    const right = r.list.map((l, k) => (at[k] === CHECK) === !!l.hurts);
    const ok = !right.includes(false);
    const note = (k) => {
      const { hurts, why } = r.list[k];
      const mark = right[k] ? (hurts ? "✓ Worth checking." : "✓ Fine to go with.") : hurts ? "✗ This one was worth checking." : "✗ This one didn’t need a check.";
      return `<p class="mark ${right[k] ? "yes" : "no"}">${mark} ${why}</p>`;
    };
    body.innerHTML =
      above.replace(/<p class="job.*$/, "") +
      lines(
        r.list.map((l) => ({ name: l.t, set: ["Check it", "Go with it"] })),
        at,
        { locked: true, note },
      );
    const n = r.list.filter((l) => l.hurts).length;
    const sum = n ? `${n === 1 ? "One line" : "Two lines"} could really have hurt ${r.who}.` : "Nothing here could really hurt, so there was nothing to check.";
    const last = i === ROUNDS.length - 1;
    next(foot, `<p><strong>${ok ? "✓ Right." : "✗ Not quite."}</strong> ${sum}</p>`, last ? "See how I did" : "Next answer", () =>
      last ? results([...said, { ok, at }]) : round(i + 1, [...said, { ok, at }]),
    );
    fromTop();
  });
}

function results(said) {
  const [body, , foot] = frame("day", "How you did");
  const names = (list) => (list.length ? list.map((l) => `“${l.t}”`).join(" and ") : "nothing");
  body.innerHTML = `<h1 class="got">You got ${said.filter((s) => s.ok).length} of ${ROUNDS.length} right</h1><ul class="res">${ROUNDS.map((r, i) => {
    const { ok, at } = said[i];
    return `<li class="${ok ? "" : "x"}"><i aria-label="${ok ? "Right" : "Wrong"}">${ok ? "✓" : "✗"}</i><b>${r.who}: ${r.title}</b><span>You checked: ${names(r.list.filter((_, k) => at[k] === CHECK))}${ok ? "" : `<br><b>Worth checking: ${names(r.list.filter((l) => l.hurts))}</b>`}</span></li>`;
  }).join("")}</ul>`;
  next(
    foot,
    `<p class="kick">Your sixth question. It’s yours to keep.</p><h2>What if this bit’s wrong?</h2><p>An AI sounds just as sure when it’s wrong, and you can’t check everything. So ask this of each part, and check the ones that would really hurt.</p>`,
    "What did I just learn?",
    learned,
    "end",
  );
  fromTop();
}

function learned() {
  const [body, , foot] = frame("day", "What you learned");
  body.innerHTML = `<p class="kick">The skill you just practised</p><h1>Choosing what to check</h1><div class="lrn"><div><small>Your question</small><b class="big">What if this bit’s wrong?</b></div><div><small>Why it works</small>You can’t see which parts of an answer are wrong, but you can see which would cost you. Matching the check to what’s <strong>at stake</strong> puts your time where it counts.</div><div><small>For example</small>An AI writes your party invitation. If the joke falls flat, no harm done. If the date is wrong, everyone turns up on the wrong day. Check the date.</div><div><small>Ask it when you hear</small>Dates, prices, rules, refunds, names, or anything you can’t undo.</div><div><small>When nothing could hurt</small>Use the answer and enjoy it. Checking everything is a waste too.</div></div><p class="hint gap">We made up these AI answers.</p>`;
  next(foot, "", "Play it again", day);
  foot.append(textButton("Back to the homepage", () => go("home")));
  fromTop();
}
