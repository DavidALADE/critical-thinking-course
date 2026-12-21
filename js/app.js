import * as E from "./engine.js";

const STORE_KEY = "ctc.v1";
const app = document.getElementById("app");
let index = null;
let checks = null;
let aiCases = null;
const moves = {};

// ---------- small DOM helper: text is always set as text, never as HTML ----------
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function show(...nodes) {
  app.replaceChildren(...nodes.flat().filter((n) => n !== null && n !== undefined && n !== false));
  app.focus();
  window.scrollTo(0, 0);
}

// ---------- storage ----------
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) { /* fall through to a fresh state */ }
  return E.emptyState();
}
let state = load();
// Progress saved before skills unlocked on mastery: unlock anything already earned.
for (const ms of Object.values(state.moves)) E.unlockIfMastered(ms);
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

// ---------- content ----------
async function loadContent() {
  index = await (await fetch("content/index.json")).json();
  for (const m of index.moves.filter((m) => m.available)) {
    moves[m.id] = await (await fetch(`content/${m.file}`)).json();
  }
  checks = await (await fetch("content/checks.json")).json();
  aiCases = await (await fetch("content/ai-cases.json")).json();
}

function findDrill(drillId) {
  for (const m of Object.values(moves)) {
    const d = m.drills.find((x) => x.id === drillId);
    if (d) return { move: m, drill: d };
  }
  return null;
}

// ---------- drill renderer ----------
// Renders one drill and calls onDone({ correct, confidence, reason }) when the learner continues.
function renderDrill(drill, { phase, stageLabel, requireReason = false, onDone }) {
  const scored = phase !== "cold";
  let chosen = null;
  let confidence = null;
  const wrap = el("section", { class: "drill", "aria-labelledby": "drill-prompt" });

  if (stageLabel) wrap.append(el("p", { class: "stage", text: stageLabel }));
  if (drill.steps) {
    wrap.append(el("ol", { class: "steps" }, drill.steps.map((s) => el("li", {}, el("span", { class: "step-label", text: s.label }), s.text))));
  }
  wrap.append(el("p", { class: "stem", text: drill.stem }));
  wrap.append(el("p", { class: "prompt", id: "drill-prompt", text: drill.prompt }));

  const submit = el("button", { class: "btn", type: "button", disabled: true, text: "Check my answer" });
  const reasonBox = requireReason ? el("textarea", { id: "reason", "aria-describedby": "reason-hint" }) : null;
  const ready = () => {
    const answered = drill.type === "choice" ? chosen !== null : (answerInput.value.trim().length >= 10);
    const reasonOk = !reasonBox || reasonBox.value.trim().length >= 15;
    submit.disabled = !(answered && (!scored || confidence !== null) && reasonOk);
  };

  let optionButtons = [];
  let answerInput = null;
  if (drill.type === "choice") {
    const group = el("div", { class: "options", role: "group", "aria-label": "Answer options" });
    optionButtons = drill.options.map((o) => {
      const b = el("button", { class: "option", type: "button", "aria-pressed": "false", "data-id": o.id }, el("span", { class: "key", text: o.id }), el("span", { text: o.text }));
      b.addEventListener("click", () => {
        chosen = o.id;
        optionButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        ready();
      });
      return b;
    });
    group.append(...optionButtons);
    wrap.append(group);
  } else if (drill.type === "text") {
    answerInput = el("textarea", { id: "answer" });
    answerInput.addEventListener("input", ready);
    wrap.append(el("label", { for: "answer", text: "Your answer" }), answerInput);
  } else if (drill.type === "number") {
    answerInput = el("input", { id: "answer", type: "number", inputmode: "decimal" });
    answerInput.addEventListener("input", ready);
    wrap.append(el("label", { for: "answer", text: "Your estimate" }), answerInput);
  }

  if (reasonBox) {
    reasonBox.addEventListener("input", ready);
    wrap.append(
      el("label", { for: "reason" }, "Why? ", el("span", { class: "hint", id: "reason-hint", text: "Explain your choice in a sentence before you check it." })),
      reasonBox,
    );
  }

  if (scored) {
    const chips = E.CONFIDENCE_LEVELS.map((c) => {
      const b = el("button", { class: "chip", type: "button", "aria-pressed": "false", text: c.label });
      b.addEventListener("click", () => {
        confidence = c.value;
        chips.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        ready();
      });
      return b;
    });
    wrap.append(el("div", { class: "confidence", role: "group", "aria-labelledby": "conf-label" }, el("span", { id: "conf-label", class: "prompt", text: "How sure are you?" }), el("div", { class: "row" }, chips)));
  }

  const result = el("div", { "aria-live": "polite" });
  const actions = el("div", { class: "actions" }, submit);
  wrap.append(actions, result);

  submit.addEventListener("click", () => {
    submit.remove();
    optionButtons.forEach((b) => (b.disabled = true));
    if (answerInput) answerInput.readOnly = true;
    if (reasonBox) reasonBox.readOnly = true;
    wrap.querySelectorAll(".chip").forEach((b) => (b.disabled = true));
    const reason = reasonBox ? reasonBox.value.trim() : null;

    if (drill.type === "choice") {
      const pick = drill.options.find((o) => o.id === chosen);
      const best = drill.options.find((o) => o.correct);
      optionButtons.forEach((b) => {
        const id = b.dataset.id;
        if (id === best.id) b.classList.add("is-right");
        else if (id === chosen) b.classList.add("is-wrong");
      });
      showFeedback(result, drill, pick.correct, [
        el("p", {}, el("strong", { text: `You chose ${pick.id}. ` }), pick.feedback),
        pick.correct ? null : el("p", {}, el("strong", { text: `Best answer: ${best.id}. ` }), best.feedback.replace(/^Right\.\s*/, "")),
        allOptions(drill),
      ], { correct: pick.correct, confidence, reason, chosen: pick.id, chosenText: `${pick.id}. ${pick.text}` }, onDone);
    } else if (drill.type === "text") {
      const ticks = drill.checklist.map((c, i) => el("input", { type: "checkbox", id: `ck${i}` }));
      const mark = el("button", { class: "btn", type: "button", text: "Mark my answer" });
      result.append(
        el("div", { class: "card" },
          el("p", { class: "prompt", text: "A model answer" }),
          el("p", { text: drill.model }),
          el("p", { class: "prompt", text: "Tick what your answer included:" }),
          el("div", { class: "checklist" }, drill.checklist.map((c, i) => el("label", { for: `ck${i}` }, ticks[i], c))),
          el("div", { class: "actions" }, mark)));
      mark.addEventListener("click", () => {
        mark.remove();
        ticks.forEach((t) => (t.disabled = true));
        const got = ticks.filter((t) => t.checked).length;
        const ok = E.scoreText(drill, ticks.filter((t) => t.checked));
        showFeedback(result, drill, ok, [el("p", { text: `${got} of ${drill.checklist.length}. ${drill.passMark} or more is a pass, and all ${drill.checklist.length} is the habit.` })], { correct: ok, confidence, reason, chosenText: answerInput.value.trim() }, onDone);
      });
    } else if (drill.type === "number") {
      const ok = E.scoreNumber(drill, answerInput.value);
      showFeedback(result, drill, ok, [el("p", { text: drill.feedback })], { correct: ok, confidence, reason, chosenText: answerInput.value }, onDone);
    }
  });

  return wrap;
}

function allOptions(drill) {
  return el("details", {}, el("summary", { text: "Why each option is right or wrong" }),
    drill.options.map((o) => el("p", {}, el("strong", { text: `${o.id}. ` }), o.feedback)));
}

function showFeedback(target, drill, correct, body, outcome, onDone) {
  const sources = (drill.sources || []).length
    ? el("p", { class: "small" }, "Sources: ", drill.sources.flatMap((s, i) => [i ? ", " : "", el("a", { href: s.url, target: "_blank", rel: "noopener", text: s.label })]))
    : null;
  const talk = drill.type === "choice" ? talkButton(drill, outcome) : null;
  const next = el("button", { class: "btn", type: "button", text: "Continue" });
  next.addEventListener("click", () => onDone(outcome));
  target.append(
    el("div", { class: `feedback ${correct ? "right" : "wrong"}` },
      el("p", { class: "verdict", text: correct ? "Right" : "Not quite" }),
      body,
      drill.takeaway ? el("p", { class: "takeaway", text: drill.takeaway }) : null,
      sources,
      el("div", { class: "actions" }, next, talk)));
  next.focus();
}

function talkButton(drill, outcome) {
  const b = el("button", { class: "btn secondary", type: "button", text: "Talk it through with your AI" });
  b.addEventListener("click", async () => {
    const text = E.talkItThroughPrompt(drill, outcome.chosenText, outcome.reason);
    try {
      await navigator.clipboard.writeText(text);
      b.textContent = "Prompt copied: paste it into your AI";
    } catch (_) {
      b.replaceWith(el("textarea", { readonly: true, "aria-label": "Prompt to copy" }, text));
    }
  });
  return b;
}

// ---------- screens ----------
function home() {
  const due = E.dueReviews(state).length;
  const days = E.streak(state.sessionDays);
  const launch = index.moves.filter((m) => m.available);
  const doneCount = launch.filter((m) => state.moves[m.id] && state.moves[m.id].completedAt).length;
  const next = launch.find((m) => !(state.moves[m.id] && state.moves[m.id].completedAt));
  show(
    el("header", { class: "home-head" },
      el("h1", { text: "Your skills" }),
      el("p", { class: "muted", text: `${doneCount} of ${launch.length} unlocked${days > 1 ? ` · ${days} days in a row` : ""}` }),
      el("div", { class: "home-bar", "aria-hidden": "true" }, launch.map((_, i) => el("i", { class: i < doneCount ? "on" : "" })))),
    nextStep(next, due),
    el("h2", { class: "list-head", text: "All skills" }),
    el("ul", { class: "skill-list" },
      index.moves.map((m) => {
        const ms = state.moves[m.id];
        const done = !!(ms && ms.completedAt);
        const status = !m.available ? "Coming soon" : done ? "Unlocked" : ms ? "In progress" : "";
        const inner = [
          el("span", { class: `skill-num${done ? " done" : ""}`, "aria-hidden": "true", text: done ? "✓" : String(m.number) }),
          el("span", { class: "skill-name" }, el("b", { text: m.title }), status ? el("small", { text: status }) : null),
        ];
        return el("li", { class: m.available ? "" : "soon" },
          m.available ? el("a", { href: `#move-${m.id}`, "aria-label": `Skill ${m.number}: ${m.title}${status ? `, ${status}` : ""}` }, ...inner) : el("div", {}, ...inner));
      }),
      aiRow()),
  );
}

// One clear next step: the only filled button on the page.
function nextStep(next, due) {
  const c = state.checks || {};
  const card = (label, title, text, href, cta, extra) => el("section", { class: "next-step" },
    el("small", { text: label }), el("p", { class: "prompt", text: title }), text ? el("p", { class: "muted", text }) : null,
    el("a", { class: "btn", href, text: cta }), extra || null);
  if (!c.start && !c.skipped) {
    const skip = el("button", { class: "link-btn", type: "button", text: "Skip it and go straight to skill 1" });
    skip.addEventListener("click", () => { E.checkForms(state); state.checks.skipped = true; save(); home(); });
    return card("Next step", "A quick starting check", "12 questions, about 8 minutes, not marked as you go. It shows where you're starting from.", "#check-start", "Take the starting check", skip);
  }
  if (due) return card("Next step", `${due} review case${due === 1 ? "" : "s"} due`, "A short look back keeps earlier skills fresh.", "#review", "Do your review");
  if (next) return card("Next step", `Skill ${next.number}: ${next.title}`, state.moves[next.id] ? "Pick up where you left off." : "About 15 minutes.", `#move-${next.id}`, state.moves[next.id] ? "Continue" : "Start");
  if (!c.end && E.launchMovesDone(state, launchIds())) return card("Next step", "Take the final check", "12 new questions, matched to the starting check, to see what changed.", "#check-end", "Take the final check");
  if (aiUnlocked() && aiDone().length < aiCases.drills.length) return card("Next step", aiCases.title, aiCases.question, "#ai-cases", "Open");
  return el("section", { class: "next-step" }, el("p", { class: "muted", text: "Every skill so far is unlocked. New skills are on the way." }));
}

// ---------- thinking with AI: eight cases that bring the moves together ----------
function aiUnlocked() { const ms = state.moves[aiCases.unlockAfter]; return !!(ms && ms.completedAt); }
function aiDone() { return (state.ai && state.ai.done) || []; }

function aiRow() {
  const unlocked = aiUnlocked();
  const n = aiDone().length;
  const unlockMove = index.moves.find((m) => m.id === aiCases.unlockAfter);
  const status = !unlocked ? `Opens after skill ${unlockMove ? unlockMove.number : ""}` : n >= aiCases.drills.length ? "Done" : n ? `${n} of ${aiCases.drills.length} done` : "Ready";
  const inner = [el("span", { class: `skill-num ai${n >= aiCases.drills.length ? " done" : ""}`, "aria-hidden": "true", text: "✦" }),
    el("span", { class: "skill-name" }, el("b", { text: aiCases.title }), el("small", { text: status }))];
  return el("li", { class: unlocked ? "" : "soon" }, unlocked ? el("a", { href: "#ai-cases" }, ...inner) : el("div", {}, ...inner));
}

function aiCasesScreen() {
  if (!aiUnlocked()) return home();
  state.ai ||= { done: [] };
  const next = aiCases.drills.find((d) => !state.ai.done.includes(d.id));
  if (!next) {
    const again = el("button", { class: "btn secondary", type: "button", text: "Go through them again" });
    again.addEventListener("click", () => { state.ai.done = []; save(); aiCasesScreen(); });
    return show(el("h1", { text: "You've finished the AI cases" }),
      el("p", { text: "Three habits to keep: ask neutral questions, check in proportion to the stakes, and do the weighing yourself." }),
      el("div", { class: "actions" }, el("a", { class: "btn", href: "#home", text: "Back to your skills" }), again));
  }
  const i = aiCases.drills.indexOf(next);
  show(el("p", { class: "stage", text: `${aiCases.title} · case ${i + 1} of ${aiCases.drills.length}` }),
    i === 0 && !state.ai.done.length ? el("p", { class: "muted", text: aiCases.intro }) : null,
    renderDrill(next, { phase: "capstone", requireReason: i % 3 === 2, onDone: (o) => {
      logAttempt({ move: { id: "ai" }, drill: next, correct: o.correct, confidence: o.confidence, phase: "capstone", reason: o.reason }, o);
      state.ai.done.push(next.id);
      if (state.ai.done.length >= aiCases.drills.length) state.ai.completedAt = Date.now();
      save(); aiCasesScreen();
    } }));
}

// ---------- welcome: the landing page a first-time visitor sees ----------
// Headline variants for a later A/B test. Off until there is enough traffic
// for the result to mean anything (roughly 400 visitors per variant).
const HEADLINE_TEST = false;
const HEADLINES = {
  skill: { lead: "It's a skill, not a talent. ", mark: "Practise it here." },
  learn: { lead: "You can learn critical thinking. ", mark: "By doing it, not reading about it." },
  start: { lead: "Stop wondering how to think critically. ", mark: "Start practising." },
};
function headlineId() {
  if (!HEADLINE_TEST) return "skill";
  if (!state.headline || !HEADLINES[state.headline]) {
    const ids = Object.keys(HEADLINES);
    state.headline = ids[Math.floor(Math.random() * ids.length)];
    save();
  }
  return state.headline;
}

// A sample case on the page itself, so people try one before reading anything.
const SAMPLE = {
  claim: ["“Students who use our study app score ", "20% higher", ".”"],
  prompt: "What's the biggest catch?",
  options: [
    { text: "The app has thousands of downloads.", correct: false, feedback: "Popularity doesn't tell you whether the app caused the higher scores." },
    { text: "Maybe more motivated students chose the app.", correct: true, feedback: "Students who download a study app were probably more motivated to start with. The app might have done nothing. Asking \"what else could cause this?\" is one of the skills you'll practise." },
    { text: "20% sounds like a lot.", correct: false, feedback: "Big or small, the number can't tell you what caused it. The catch is who chose to use the app." },
  ],
};

const MOVE_ICONS = { m1: ["?", "i1"], m2: ["→", "i2"], m3: ["⇄", "i3"], m5: ["◎", "i4"] };

function welcome() {
  const started = Object.keys(state.moves).length > 0;
  const go = (hash) => { state.welcomedAt ||= Date.now(); save(); location.hash = hash; if (hash === "#home") route(); };
  const ctaText = started ? "Back to your skills" : "Start the course";
  const ctaHash = started ? "#home" : (state.checks && state.checks.start ? "#home" : "#check-start");
  const cta = (text) => { const b = el("button", { class: "btn hero-btn", type: "button", text }); b.addEventListener("click", () => go(ctaHash)); return b; };

  const h = HEADLINES[headlineId()];
  const result = el("div", { class: "sample-result", "aria-live": "polite" },
    el("p", { class: "small sample-hint", text: "Tap an answer to see why it's right or wrong." }));
  const opts = SAMPLE.options.map((o, i) => {
    const b = el("button", { class: "option", type: "button" },
      el("span", { class: "key", text: "ABC"[i] }), el("span", { text: o.text }));
    b.addEventListener("click", () => {
      buttons.forEach((x, j) => {
        x.disabled = true;
        x.classList.add(SAMPLE.options[j].correct ? "is-right" : (x === b ? "is-wrong" : "is-dim"));
      });
      result.replaceChildren(
        el("div", { class: o.correct ? "sample-fb right" : "sample-fb wrong" },
          el("strong", { text: o.correct ? "Nice. " : "Not quite. " }), o.feedback,
          o.correct ? null : el("span", {}, " ", el("strong", { text: "The catch: " }), "more motivated students may have chosen the app.")),
        cta(started ? "Back to your skills" : "Keep going: start the course"));
    });
    return b;
  });
  const buttons = opts;

  const hero = el("section", { class: "hero" },
    el("p", { class: "hero-eyebrow", text: "Want to think more critically?" }),
    el("h1", {}, h.lead, el("span", { class: "hero-mark", text: h.mark })),
    el("p", { class: "hero-sub", text: "Realistic cases from ads, headlines, group chats and AI, with feedback on every answer. 15 minutes a day." }),
    el("div", { class: "sample" },
      el("div", { class: "sample-top" }, el("span", { class: "sample-label", text: "Try one now" }), el("span", { class: "small muted", text: "About 20 seconds" })),
      el("p", { class: "sample-claim" }, SAMPLE.claim[0], el("mark", { text: SAMPLE.claim[1] }), SAMPLE.claim[2]),
      el("p", { class: "prompt", text: SAMPLE.prompt }),
      el("div", { class: "options" }, opts),
      result),
    el("p", { class: "hero-note", text: "Free · no sign-up · your progress stays on your phone" }),
    started ? null : el("p", { class: "hero-skip" }, el("a", { href: "#how", text: "Or read how the course works first" })));

  const tiles = el("div", { class: "move-tiles" }, index.moves.filter((m) => m.available).map((m) => {
    const [glyph, cls] = MOVE_ICONS[m.id] || ["•", "i1"];
    return el("div", { class: "move-tile" },
      el("span", { class: `move-icon ${cls}`, "aria-hidden": "true", text: glyph }),
      el("strong", { text: m.title }),
      el("span", { class: "small muted", text: m.question }));
  }));

  const steps = el("div", { class: "mini-steps" }, [["Try", "A realistic case, cold."], ["See why", "Every answer explained."], ["Repeat", "Until it's a habit."]].map(([t, d], i) =>
    el("div", { class: "mini-step" }, el("span", { class: "mini-num", text: String(i + 1) }), el("strong", { text: t }), el("span", { class: "small muted", text: d }))));

  const sticky = el("div", { class: "sticky-cta" }, cta(ctaText));

  show(
    hero,
    el("h2", { text: "Learn four skills" }),
    el("p", { class: "muted", text: "Each skill is one question you learn to ask, practised until you ask it without thinking." }),
    tiles,
    el("h2", { text: "How every lesson works" }),
    steps,
    el("div", { class: "why-now" },
      el("p", { class: "why-label", text: "Why now" }),
      el("p", { class: "why-claim", text: "The more people trusted AI, the less critical thinking they reported doing." }),
      el("p", { class: "small why-src", text: "Survey of 319 knowledge workers. Lee et al., CHI 2025." })),
    el("p", {}, el("a", { href: "#how", text: "Read the full explanation of how the course works" })),
    sticky);
  document.body.classList.add("landing");
  // The floating Start button only appears once the hero (with its own buttons) has scrolled away.
  sticky.hidden = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { sticky.hidden = e.isIntersecting; }, { threshold: 0.05 }).observe(hero);
  } else sticky.hidden = false;
}

// ---------- how it works: the full explanation ----------
function howItWorks() {
  const done = (hash) => { state.welcomedAt ||= Date.now(); save(); location.hash = hash; if (hash === "#home") route(); };
  const start = el("button", { class: "btn", type: "button", text: "Start with the quick check" });
  start.addEventListener("click", () => done("#check-start"));
  const skip = el("button", { class: "btn secondary", type: "button", text: "Go straight to the skills" });
  skip.addEventListener("click", () => { E.checkForms(state); state.checks.skipped = true; done("#home"); });
  const step = (n, title, text) => el("li", {}, el("span", { class: "step-label", text: `${n}. ${title}` }), text);
  show(
    el("p", { class: "stage", text: "How it works" }),
    el("h1", { text: "Critical thinking for everyday life, and for using AI." }),
    el("p", { text: "Critical thinking means deciding what to believe or do by checking the reasons and evidence behind a claim, considering what else could be true, and holding your conclusion only as firmly as the evidence allows." }),
    el("p", { text: "Every day you meet claims: in adverts, headlines, group chats, at work, and more and more in answers from AI. This course turns critical thinking into a few practical habits you can use on any of them, with no theory to memorise." }),
    el("div", { class: "card" },
      el("p", { class: "prompt", text: "Why now" }),
      el("p", { class: "muted", text: "AI answers always sound confident, whether they're right or not. The habit that protects you is the same one that works on people: ask how they'd know, what's missing, and what else could explain it." })),
    el("h2", { text: "How it works" }),
    el("p", { text: "You learn by doing, the way people prepare for hard exams: try a case, see why each answer is right or wrong, and try again." }),
    el("ol", { class: "steps" },
      step(1, "Try one cold", "A realistic case before any teaching. It isn't scored; it shows you what the skill is for."),
      step(2, "Watch one solved", "A worked example, step by step, then a half-solved one that you finish."),
      step(3, "Practise with feedback", "Short cases. After each answer you see why every option is right or wrong. You're done when you get 4 of your last 5 right."),
      step(4, "Use it for real", "A small mission for your day, and review cases that come back over the next week so it sticks.")),
    el("h2", { text: "The skills" }),
    el("p", { text: "The course is built around skills. Each skill is one question you learn to ask, practised until you ask it without thinking. Each one is a short lesson of its own." }),
    el("div", {}, index.moves.filter((m) => m.available).map((m) =>
      el("p", {}, el("strong", { text: `${m.title}. ` }), m.question))),
    el("p", { class: "muted", text: "Then you bring them together in eight cases about using AI well." }),
    el("h2", { text: "Before you start" }),
    el("p", { text: "There's a quick check first: 12 questions, about 8 minutes. It shows where you're starting from, and you'll take a matched one at the end to see what changed." }),
    el("p", { class: "muted small", text: "About 15 minutes a day. No sign-up: your progress stays on this device." }),
    el("div", { class: "actions" }, start, skip));
}

// ---------- starting and final checks ----------
function launchIds() { return index.moves.filter((m) => m.available).map((m) => m.id); }
function moveName(id) { const m = index.moves.find((x) => x.id === id); return m ? `Skill ${m.number}: ${m.title}` : id; }

// ---------- anonymous results: no names, emails, typed text or device ids ----------
// Sends only which option was picked and whether it was right, plus check scores.
// Failures are ignored: the course works the same offline.
function report(data) {
  try {
    fetch("/api/record", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), keepalive: true }).catch(() => {});
  } catch (e) { /* ignore */ }
}

function logAttempt(args, o) {
  E.recordAttempt(state, args);
  report({ type: "answer", source: args.phase, item: args.drill.id, chosen: o.chosen || null, correct: !!o.correct });
}

function reportCheck(kind, form, answers, items) {
  const score = E.checkScore(answers, items).right;
  const start = state.checks && state.checks.start;
  const startScore = kind === "end" && start ? E.checkScore(start.answers, checks.forms[start.form]).right : null;
  report({ type: "check", kind, form, score, total: items.length, startScore,
    answers: answers.map((a) => ({ item: a.id, chosen: a.chosen, correct: !!a.correct })) });
}

function runCheck(kind) {
  const forms = E.checkForms(state); save();
  const form = forms[kind];
  const items = checks.forms[form];
  const answers = E.checkDraft(state, kind, form, items);
  const title = kind === "start" ? "Starting check" : "Final check";

  const step = (i) => {
    if (i >= items.length) {
      E.recordCheck(state, kind, form, answers); save();
      reportCheck(kind, form, answers, items);
      return checkResult(kind);
    }
    const item = items[i];
    let chosen = null;
    let confidence = null;
    const next = el("button", { class: "btn", type: "button", disabled: true, text: i + 1 < items.length ? "Next" : "Finish" });
    const ready = () => { next.disabled = !(chosen && confidence !== null); };
    const opts = item.options.map((o) => {
      const b = el("button", { class: "option", type: "button", "aria-pressed": "false", "data-id": o.id }, el("span", { class: "key", text: o.id }), el("span", { text: o.text }));
      b.addEventListener("click", () => { chosen = o; opts.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); ready(); });
      return b;
    });
    const chips = E.CONFIDENCE_LEVELS.map((c) => {
      const b = el("button", { class: "chip", type: "button", "aria-pressed": "false", text: c.label });
      b.addEventListener("click", () => { confidence = c.value; chips.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); ready(); });
      return b;
    });
    next.addEventListener("click", () => {
      answers.push({ id: item.id, chosen: chosen.id, correct: chosen.correct === true, confidence });
      E.saveCheckDraft(state, kind, form, answers); save();
      step(i + 1);
    });
    show(el("p", { class: "stage", text: `${title} · ${i + 1} of ${items.length}` }),
      el("section", { class: "drill" },
        el("p", { class: "stem", text: item.stem }),
        el("p", { class: "prompt", text: item.prompt }),
        el("div", { class: "options", role: "group", "aria-label": "Answer options" }, opts),
        el("div", { class: "confidence", role: "group", "aria-labelledby": "conf-label" }, el("span", { id: "conf-label", class: "prompt", text: "How sure are you?" }), el("div", { class: "row" }, chips)),
        el("div", { class: "actions" }, next)));
  };
  step(answers.length);
}

function scoreTable(kinds) {
  const ids = launchIds();
  const scores = kinds.map((k) => E.checkScore(state.checks[k].answers, checks.forms[state.checks[k].form]));
  return el("table", {},
    el("thead", {}, el("tr", {}, el("th", { text: "Skill" }), kinds.map((k) => el("th", { text: k === "start" ? "Start" : "End" })))),
    el("tbody", {},
      ids.map((id) => el("tr", {}, el("td", { text: moveName(id) }), scores.map((sc) => el("td", { class: "num", text: sc.byMove[id] ? `${sc.byMove[id].right} of ${sc.byMove[id].of}` : "–" })))),
      el("tr", {}, el("td", { text: "Total" }), scores.map((sc) => el("td", { class: "num", text: `${sc.right} of ${sc.of}` })))));
}

function meter(n, of, cls = "") {
  return el("span", { class: `meter ${cls}`, role: "img", "aria-label": `${n} of ${of}` },
    Array.from({ length: of }, (_, i) => el("span", { class: i < n ? "on" : "" })));
}

function checkResult(kind) {
  const both = state.checks.start && state.checks.end;
  const sc = E.checkScore(state.checks[kind].answers, checks.forms[state.checks[kind].form]);
  const startSc = both ? E.checkScore(state.checks.start.answers, checks.forms[state.checks.start.form]) : null;
  const ids = launchIds();
  const banner = el("section", { class: "score-banner" },
    el("h1", { class: "hero-eyebrow", text: kind === "start" ? "Your starting point" : both ? "Then and now" : "Your final check" }),
    el("p", { class: "score-big", "aria-label": `You got ${sc.right} of ${sc.of}` }, String(sc.right), el("span", { text: ` / ${sc.of}` })),
    el("p", { class: "score-note", text: kind === "start"
      ? "That's your baseline, not a grade. When you've unlocked the skills, you'll take a similar check with new questions, so you can compare."
      : `${startSc ? `You started at ${startSc.right} of ${startSc.of}. ` : ""}A score on 12 questions can move a few points by luck, and some of these are similar to cases you practised. Treat it as a hint, not proof. The real test is what you do with the next claim you meet.` }));
  const rows = el("div", { class: "skill-rows" }, ids.map((id) => {
    const m = index.moves.find((x) => x.id === id);
    const [glyph, cls] = MOVE_ICONS[id] || ["•", "i1"];
    const now = sc.byMove[id] || { right: 0, of: 0 };
    const was = startSc && startSc.byMove[id];
    return el("div", { class: "skill-row" },
      el("span", { class: `move-icon ${cls}`, "aria-hidden": "true", text: glyph }),
      el("div", { class: "skill-row-name" }, el("span", { class: "label", text: `Skill ${m.number}` }), el("strong", { text: m.title })),
      el("div", { class: "skill-row-meters" },
        was ? el("span", { class: "meter-pair" }, el("span", { class: "small muted", text: "Start" }), meter(was.right, was.of, "faint")) : null,
        el("span", { class: "meter-pair" }, was ? el("span", { class: "small muted", text: "End" }) : null, meter(now.right, now.of))));
  }));
  const next = ids.find((id) => !(state.moves[id] && state.moves[id].completedAt));
  const nextMove = next && index.moves.find((x) => x.id === next);
  show(banner,
    el("h2", { text: kind === "start" ? "Where you're starting" : "Skill by skill" }),
    rows,
    both ? el("p", { class: "muted small", text: "With three questions per skill, treat each row as a rough guide; the total says more." }) : null,
    kind === "start" && nextMove ? el("div", { class: "up-next" },
      el("p", { class: "label", text: "Up next" }),
      el("strong", { text: `Skill ${nextMove.number}: ${nextMove.title}` }),
      el("span", { class: "small muted", text: "About 15 minutes" })) : null,
    el("a", { class: "btn hero-btn", href: kind === "start" && nextMove ? `#move-${nextMove.id}` : "#home", text: kind === "start" && nextMove ? `Start skill ${nextMove.number}` : "Back to your skills" }),
    el("p", { class: "center" }, el("a", { href: `#answers-${kind}`, text: `Review your ${sc.of} answers` })));
}

function answersScreen(kind) {
  const c = state.checks && state.checks[kind];
  if (!c) return home();
  const items = checks.forms[c.form];
  const strip = el("div", { class: "answer-strip" }, items.map((item, i) => {
    const a = c.answers.find((x) => x.id === item.id);
    // Scroll rather than follow the link: a new #address would open another screen.
    const jump = (e) => { e.preventDefault(); document.getElementById(`q-${i + 1}`).scrollIntoView(); };
    return el("a", { href: `#q-${i + 1}`, onclick: jump, class: a && a.correct ? "ok" : "miss", text: String(i + 1), "aria-label": `Question ${i + 1}: ${a && a.correct ? "right" : "not this time"}` });
  }));
  const cards = items.map((item, i) => {
    const a = c.answers.find((x) => x.id === item.id);
    const ok = a && a.correct;
    const right = item.options.find((o) => o.correct);
    const mine = a ? item.options.find((o) => o.id === a.chosen) : null;
    const m = index.moves.find((x) => x.id === item.move);
    return el("div", { class: `answer-card ${ok ? "ok" : "miss"}`, id: `q-${i + 1}` },
      el("div", { class: "answer-top" }, el("span", { text: `Question ${i + 1}` }), el("span", { class: "answer-verdict", text: ok ? "Right" : "Not this time" })),
      el("p", { class: "stem", text: item.stem }),
      item.prompt ? el("p", { class: "prompt", text: item.prompt }) : null,
      !ok && mine ? el("p", { class: "small" }, el("span", { class: "muted", text: "You chose: " }), mine.text) : null,
      el("p", { class: "answer-key" }, el("strong", { text: "Answer: " }), right.text),
      el("p", { class: "small muted", text: right.feedback }),
      !ok && m ? el("p", { class: "small", text: `You'll practise this in skill ${m.number}: ${m.title}.` }) : null);
  });
  show(el("p", {}, el("a", { href: `#check-${kind}`, text: "← Back to your results" })),
    el("h1", { text: `Your ${items.length} answers` }), strip, cards,
    el("a", { class: "btn hero-btn", href: `#check-${kind}`, text: "Back to your results" }));
}

function lesson(moveId) {
  const move = moves[moveId];
  if (!move) return home();
  const ms = E.moveState(state, moveId);
  if (E.readyToResume(state, moveId)) { E.startMorePractice(ms); save(); }
  const STEPS = ["cold", "worked", "half", "practice", "mission"];
  const at = Math.max(0, STEPS.indexOf(ms.stage === "done" ? "mission" : ms.stage));
  const [glyph, cls] = MOVE_ICONS[moveId] || ["•", "i1"];
  const header = el("div", { class: "lesson-band" },
    el("span", { class: `move-icon ${cls}`, "aria-hidden": "true", text: glyph }),
    el("span", { class: "lesson-band-text" }, el("small", { text: `Skill ${move.number}` }), el("b", { text: move.title })),
    el("span", { class: "lesson-dots", role: "img", "aria-label": `Step ${at + 1} of ${STEPS.length}` }, STEPS.map((_, i) => el("i", { class: i <= at ? "on" : "" }))));

  if (ms.stage === "cold") {
    return show(header,
      el("h1", { text: "Try this first" }),
      el("p", { class: "muted", text: "This one isn't scored. It shows you what the skill is for." }),
      renderDrill(move.cold, { phase: "cold", onDone: (o) => {
        logAttempt({ move, drill: move.cold, correct: o.correct, confidence: null, phase: "cold" }, o);
        ms.stage = "worked"; save(); lesson(moveId);
      } }));
  }

  if (ms.stage === "worked") {
    const go = el("button", { class: "btn", type: "button", text: "Try one with me" });
    go.addEventListener("click", () => { ms.stage = "half"; save(); lesson(moveId); });
    return show(header,
      el("h1", { text: move.question }),
      el("p", { text: move.why }),
      el("div", { class: "card" }, el("p", { class: "prompt", text: "The quick check" }), el("p", { text: move.check })),
      el("h2", { text: "Worked example" }),
      el("p", { class: "stem", text: move.worked.stem }),
      el("ol", { class: "steps" }, move.worked.steps.map((s) => el("li", {}, el("span", { class: "step-label", text: s.label }), s.text))),
      el("div", { class: "actions" }, go));
  }

  if (ms.stage === "half") {
    return show(header,
      el("h1", { text: "Half done: you finish it" }),
      renderDrill(move.halfWorked, { phase: "guided", onDone: (o) => {
        logAttempt({ move, drill: move.halfWorked, correct: o.correct, confidence: o.confidence, phase: "guided" }, o);
        ms.stage = "practice"; save(); lesson(moveId);
      } }));
  }

  if (ms.stage === "practice") {
    if (E.practiceFinished(ms)) { ms.stage = "mission"; save(); return lesson(moveId); }
    const drill = E.pickPracticeDrill(move, state);
    if (!drill) { ms.stage = "mission"; save(); return lesson(moveId); }
    const meter = el("div", { class: "meter", "aria-label": `Last ${E.MASTERY_WINDOW}: ${ms.recent.slice(-E.MASTERY_WINDOW).filter(Boolean).length} right` },
      Array.from({ length: E.MASTERY_WINDOW }, (_, i) => {
        const r = ms.recent.slice(-E.MASTERY_WINDOW)[i];
        return el("span", { class: r === true ? "r" : r === false ? "w" : "" });
      }));
    return show(header,
      el("p", { class: "small muted", text: ms.extra ? `Extra practice ${ms.practiceCount + 1} of ${E.EXTRA_PRACTICE}` : `Practice ${ms.practiceCount + 1} · aim for ${E.MASTERY_NEEDED} right of your last ${E.MASTERY_WINDOW}` }),
      meter,
      renderDrill(drill, { phase: "practice", requireReason: E.needsReason(ms.practiceCount), onDone: (o) => {
        logAttempt({ move, drill, correct: o.correct, confidence: o.confidence, phase: "practice", reason: o.reason }, o);
        save(); lesson(moveId);
      } }));
  }

  if (ms.stage === "mission" || ms.stage === "done") {
    const mastered = !!ms.completedAt;
    const canPractise = !!E.pickPracticeDrill(move, state);
    const tick = el("input", { type: "checkbox", id: "mission", checked: ms.missionDone || null });
    const note = el("textarea", { id: "mission-note", "aria-label": "What happened" }, ms.missionNote || "");
    const saveMission = el("button", { class: "btn", type: "button", text: "Save" });
    saveMission.addEventListener("click", () => {
      ms.missionDone = tick.checked; ms.missionNote = note.value.trim();
      ms.stage = "done"; save(); location.hash = "#home";
    });
    const more = el("button", { class: "btn secondary", type: "button", text: "Practise more" });
    more.addEventListener("click", () => { E.startMorePractice(ms); save(); lesson(moveId); });
    const launch = launchIds();
    const unlockedCount = launch.filter((id) => id === moveId ? mastered : state.moves[id] && state.moves[id].completedAt).length;
    const [glyph, cls] = MOVE_ICONS[moveId] || ["•", "i1"];
    const badge = el("section", { class: "unlock" },
      el("p", { class: "unlock-eyebrow", text: "Skill unlocked" }),
      el("span", { class: `unlock-icon move-icon ${cls}`, "aria-hidden": "true", text: glyph }),
      el("h1", { text: move.title }),
      el("p", { class: "unlock-q", text: move.question }),
      el("div", { class: "unlock-stats" },
        E.isMastered(ms.recent, ms.levels) ? el("span", { text: `${E.MASTERY_NEEDED} of your last ${E.MASTERY_WINDOW} right` }) : null,
        el("span", { text: `${unlockedCount} of ${launch.length} skills unlocked` })),
      el("div", { class: "unlock-dots", "aria-hidden": "true" }, launch.map((id, i) => el("span", { class: i < unlockedCount ? "on" : "" }))),
      el("p", { class: "unlock-note", text: "Review cases come back over the next week so it sticks." }));
    return show(header,
      mastered ? badge : el("h1", { text: "Good work. Come back tomorrow" }),
      mastered ? null : el("p", { text: "That's plenty of practice for one day. Come back tomorrow and you'll go straight into more cases. Some may be ones you've seen, which is a good test of whether they've stuck." }),
      el("h2", { text: "Your real-life mission" }),
      el("p", { text: move.mission }),
      el("div", { class: "checklist" }, el("label", { for: "mission" }, tick, "I did it")),
      el("label", { for: "mission-note" }, "What happened? ", el("span", { class: "hint", text: "One line is enough." })),
      note,
      el("div", { class: "actions" }, saveMission, canPractise ? more : null));
  }
}

function review() {
  const due = E.dueReviews(state);
  if (!due.length) return show(el("h1", { text: "No reviews due" }), el("p", { text: "Nothing to review right now. Reviews come back 1, 3 and 7 days after you practise." }), el("a", { class: "btn", href: "#home", text: "Back to your skills" }));
  const item = findDrill(due[0].drillId);
  if (!item) { state.review = state.review.filter((r) => r !== due[0]); save(); return review(); }
  show(el("p", { class: "stage", text: `Review · ${due.length} due` }),
    renderDrill(item.drill, { phase: "review", onDone: (o) => {
      logAttempt({ move: item.move, drill: item.drill, correct: o.correct, confidence: o.confidence, phase: "review" }, o);
      save(); review();
    } }));
}

function pct(x) { return x === null ? "–" : `${Math.round(x * 100)}%`; }

function progress() {
  const cal = E.calibration(state.attempts);
  const gap = E.confidenceGap(state.attempts);
  const scored = state.attempts.filter((a) => a.phase !== "cold");
  const code = el("textarea", { readonly: true, "aria-label": "Your progress code" }, E.exportCode(state));
  const importBox = el("textarea", { "aria-label": "Paste a progress code" });
  const importBtn = el("button", { class: "btn secondary", type: "button", text: "Load this progress" });
  const msg = el("p", { "aria-live": "polite" });
  importBtn.addEventListener("click", () => {
    try { state = E.importCode(importBox.value); Object.values(state.moves).forEach((ms) => E.unlockIfMastered(ms)); save(); msg.textContent = "Progress loaded."; }
    catch (e) { msg.textContent = "That code didn't work. Check you copied all of it."; }
  });
  const reset = el("button", { class: "btn secondary", type: "button", text: "Start again from scratch" });
  reset.addEventListener("click", () => {
    if (reset.dataset.armed) { state = E.emptyState(); save(); location.hash = "#home"; return; }
    reset.dataset.armed = "1"; reset.textContent = "Tap again to erase all progress";
  });

  show(el("h1", { text: "Your progress" }),
    el("p", { text: `${scored.length} cases answered, ${scored.filter((a) => a.correct).length} right.` }),
    el("h2", { text: "How well your confidence matches your accuracy" }),
    el("p", { class: "muted", text: "When you say you're certain, you should be right nearly every time. When you're guessing, you'll often be wrong. Big gaps show where to slow down." }),
    el("table", {},
      el("thead", {}, el("tr", {}, el("th", { text: "When you said" }), el("th", { text: "Cases" }), el("th", { text: "You were right" }))),
      el("tbody", {}, cal.map((c) => el("tr", {}, el("td", { text: `${c.label} (${pct(c.value)})` }), el("td", { text: String(c.count) }), el("td", { text: pct(c.accuracy) }))))),
    gap === null ? el("p", { class: "muted", text: `After ${E.MIN_FOR_GAP} answers you'll see whether you tend to be over- or under-confident.` }) : el("p", { text: gap > 0.05 ? `Overall you were ${pct(gap)} more confident than accurate.` : gap < -0.05 ? `Overall you were ${pct(-gap)} less confident than your accuracy deserves.` : "Overall your confidence matches your accuracy well." }),
    state.checks && state.checks.start ? [el("h2", { text: "Starting and final checks" }), scoreTable(state.checks.end ? ["start", "end"] : ["start"])] : null,
    el("h2", { text: "Switch to another device" }),
    el("p", { class: "muted small", text: "Your progress is stored only on this device. Copy this code and paste it on another device to carry it over." }),
    code,
    importBox, el("div", { class: "actions" }, importBtn, reset), msg);
}

function about() {
  show(el("h1", { text: "About this course" }),
    el("p", {}, el("a", { href: "#how", text: "How the course works" })),
    el("p", { text: "Critical thinking, here, means deciding what to believe or do by checking the reasons and evidence behind a claim, considering what else could be true, and holding your conclusion only as firmly as the evidence allows, plus the habit of doing this when it matters." }),
    el("p", { text: "You learn it by doing: a solved example, a half-solved one, then practice with feedback on every answer. Every case in these drills is made up for practice unless it names a source." }),
    el("h2", { text: "Privacy" }),
    el("p", { text: "No sign-up, no names, no emails. Your progress is saved in this browser. To improve the questions, the course also sends anonymous answer counts: which option you picked, whether it was right, and your check scores. Nothing you type is sent, and nothing identifies you or your device." }));
}

function route() {
  const hash = location.hash.replace(/^#/, "");
  if (hash.startsWith("move-")) return lesson(hash.slice(5));
  const page = hash;
  document.body.classList.remove("landing");
  if (page === "welcome") return welcome();
  if (page === "how") return howItWorks();
  if ((page === "" || page === "home") && !state.welcomedAt && !Object.keys(state.moves).length) return welcome();
  if (page === "check-start") return state.checks && state.checks.start ? checkResult("start") : runCheck("start");
  if (page === "check-end") return state.checks && state.checks.end ? checkResult("end") : runCheck("end");
  if (page === "answers-start" || page === "answers-end") return answersScreen(page.slice(8));
  if (page === "ai-cases") return aiCasesScreen();
  if (page === "review") return review();
  if (page === "progress") return progress();
  if (page === "about") return about();
  return home();
}

loadContent().then(() => {
  window.addEventListener("hashchange", route);
  route();
}).catch(() => show(el("h1", { text: "Something went wrong loading the course" }), el("p", { text: "Please refresh the page." })));
