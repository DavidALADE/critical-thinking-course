// Pure lesson logic. No DOM, no storage: everything here is testable in Node.

export const MASTERY_WINDOW = 5;
export const MASTERY_NEEDED = 4;
export const MAX_PRACTICE = 15;
export const REASON_EVERY = 3;
export const REVIEW_DAYS = [1, 3, 7];
export const RESEEN_AFTER_DAYS = 7;
export const REST_HOURS = 8; // "come back tomorrow": long enough for an overnight break
export const EXTRA_PRACTICE = 5; // length of a "Practise more" round once a skill is unlocked
const DAY = 24 * 60 * 60 * 1000;
const REST = REST_HOURS * 60 * 60 * 1000;

export const CONFIDENCE_LEVELS = [
  { value: 0.25, label: "Guessing" },
  { value: 0.5, label: "Unsure" },
  { value: 0.75, label: "Fairly sure" },
  { value: 0.95, label: "Certain" },
];

export function emptyState(now = Date.now()) {
  return { version: 1, createdAt: now, attempts: [], moves: {}, review: [], sessionDays: [] };
}

export function emptyMoveState() {
  return { stage: "cold", recent: [], levels: [], practiceCount: 0, lastMissedSub: null, difficulty: 1, missionDone: false, completedAt: null };
}

export function moveState(state, moveId) {
  if (!state.moves[moveId]) state.moves[moveId] = emptyMoveState();
  return state.moves[moveId];
}

// Mastery: 4 of the last 5 right, and at least 2 of those right answers on harder cases
// (difficulty 2 or 3), so nobody "masters" a move on the easiest cases alone.
// `recent` holds booleans; `levels`, when given, holds the matching difficulty of each.
export const MASTERY_HARD_NEEDED = 2;
export function isMastered(recent, levels = null) {
  const last = recent.slice(-MASTERY_WINDOW);
  if (last.length < MASTERY_WINDOW || last.filter(Boolean).length < MASTERY_NEEDED) return false;
  if (!levels) return true;
  const lastLevels = levels.slice(-MASTERY_WINDOW);
  return last.filter((ok, i) => ok && lastLevels[i] >= 2).length >= MASTERY_HARD_NEEDED;
}

export function practiceFinished(ms) {
  if (ms.extra) return ms.practiceCount >= EXTRA_PRACTICE;
  return isMastered(ms.recent, ms.levels) || ms.practiceCount >= MAX_PRACTICE;
}

// "Practise more": a fresh round. Once a skill is unlocked it is a short extra round,
// because the mastery test has already been passed and would end it at once.
export function startMorePractice(ms) {
  ms.practiceCount = 0;
  ms.extra = !!ms.completedAt;
  ms.stage = "practice";
}

// A skill is unlocked the moment it is mastered, whatever the learner does next.
export function unlockIfMastered(ms, now = Date.now()) {
  if (!ms.completedAt && isMastered(ms.recent, ms.levels)) ms.completedAt = now;
}

// Someone who hasn't mastered a skill goes straight back to practice after a break.
export function readyToResume(state, moveId, now = Date.now()) {
  const ms = state.moves[moveId];
  if (!ms || ms.completedAt || !["mission", "done"].includes(ms.stage)) return false;
  const last = Math.max(...state.attempts.filter((a) => a.move === moveId && a.phase === "practice").map((a) => a.at));
  return Number.isFinite(last) && now - last >= REST;
}

// The learner explains their reasoning first on every third practice drill.
export function needsReason(practiceCount) {
  return (practiceCount + 1) % REASON_EVERY === 0;
}

// Difficulty rises after two right in a row and falls after a miss.
export function nextDifficulty(current, recent) {
  const last = recent[recent.length - 1];
  if (last === false) return Math.max(1, current - 1);
  if (recent.length >= 2 && recent.slice(-2).every(Boolean)) return Math.min(3, current + 1);
  return current;
}

function lastSeen(state, drillId) {
  let t = null;
  for (const a of state.attempts) if (a.drillId === drillId && (t === null || a.at > t)) t = a.at;
  return t;
}

// Choose the next practice drill: unseen first; after a miss, the same sub-skill;
// otherwise the closest difficulty. Falls back to drills not seen for a week, then to any
// not seen since the last session, so nobody runs out of cases for days.
export function pickPracticeDrill(move, state, now = Date.now(), rng = Math.random) {
  const ms = moveState(state, move.id);
  const pool = move.drills.filter((d) => d.role !== "review");
  const unseen = pool.filter((d) => lastSeen(state, d.id) === null);
  const stale = pool.filter((d) => {
    const t = lastSeen(state, d.id);
    return t !== null && now - t >= RESEEN_AFTER_DAYS * DAY;
  });
  const rested = pool.filter((d) => {
    const t = lastSeen(state, d.id);
    return t !== null && now - t >= REST;
  });
  let candidates = unseen.length ? unseen : stale.length ? stale : rested;
  if (!candidates.length) return null;

  if (ms.lastMissedSub) {
    const same = candidates.filter((d) => d.sub === ms.lastMissedSub);
    if (same.length) candidates = same;
  }
  const best = Math.min(...candidates.map((d) => Math.abs(d.difficulty - ms.difficulty)));
  const closest = candidates.filter((d) => Math.abs(d.difficulty - ms.difficulty) === best);
  return closest[Math.floor(rng() * closest.length)];
}

export function recordAttempt(state, { move, drill, correct, confidence, phase, reason = null }, now = Date.now()) {
  state.attempts.push({ drillId: drill.id, move: move.id, sub: drill.sub, correct, confidence, phase, reason, at: now });
  const day = new Date(now).toISOString().slice(0, 10);
  if (!state.sessionDays.includes(day)) state.sessionDays.push(day);

  if (phase === "practice") {
    const ms = moveState(state, move.id);
    ms.recent.push(correct);
    (ms.levels ||= []).push(drill.difficulty);
    ms.practiceCount += 1;
    ms.lastMissedSub = correct ? null : drill.sub;
    ms.difficulty = nextDifficulty(ms.difficulty, ms.recent);
    unlockIfMastered(ms, now);
    scheduleReview(state, drill, move, now);
  }
  if (phase === "review") {
    const item = state.review.find((r) => r.drillId === drill.id);
    if (item) {
      item.step = correct ? item.step + 1 : 0;
      if (item.step >= REVIEW_DAYS.length) state.review = state.review.filter((r) => r !== item);
      else item.due = now + REVIEW_DAYS[item.step] * DAY;
    }
  }
}

// Each practised sub-skill gets one review drill, drawn from the move's reserved review set.
export function scheduleReview(state, drill, move, now = Date.now()) {
  const reserved = move.drills.filter((d) => d.role === "review" && d.sub === drill.sub);
  for (const r of reserved) {
    if (state.review.some((x) => x.drillId === r.id)) continue;
    if (state.attempts.some((a) => a.drillId === r.id && a.phase === "review")) continue;
    state.review.push({ drillId: r.id, move: move.id, step: 0, due: now + REVIEW_DAYS[0] * DAY });
  }
}

export function dueReviews(state, now = Date.now()) {
  return state.review.filter((r) => r.due <= now).sort((a, b) => a.due - b.due);
}

// Calibration: for each confidence level, how often the learner was actually right.
export function calibration(attempts) {
  return CONFIDENCE_LEVELS.map(({ value, label }) => {
    const at = attempts.filter((a) => a.confidence === value && a.phase !== "cold");
    const right = at.filter((a) => a.correct).length;
    return { value, label, count: at.length, accuracy: at.length ? right / at.length : null };
  });
}

// Positive gap = more confident than accurate. Needs enough answers to mean anything.
export const MIN_FOR_GAP = 10;
export function confidenceGap(attempts) {
  const scored = attempts.filter((a) => typeof a.confidence === "number" && a.phase !== "cold");
  if (scored.length < MIN_FOR_GAP) return null;
  const meanConf = scored.reduce((s, a) => s + a.confidence, 0) / scored.length;
  const acc = scored.filter((a) => a.correct).length / scored.length;
  return meanConf - acc;
}

export function streak(sessionDays, now = Date.now()) {
  const days = new Set(sessionDays);
  let n = 0;
  let d = new Date(now);
  if (!days.has(d.toISOString().slice(0, 10))) d = new Date(now - DAY);
  while (days.has(d.toISOString().slice(0, 10))) {
    n += 1;
    d = new Date(d.getTime() - DAY);
  }
  return n;
}

export function scoreText(drill, ticked) {
  return ticked.length >= (drill.passMark ?? drill.checklist.length);
}

export function scoreNumber(drill, value) {
  const tol = drill.tolerance ?? 0;
  return Math.abs(Number(value) - drill.answer) <= tol;
}

export function exportCode(state) {
  const json = JSON.stringify(state);
  return typeof btoa === "function" ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, "utf8").toString("base64");
}

export function importCode(code) {
  const json = typeof atob === "function" ? decodeURIComponent(escape(atob(code.trim()))) : Buffer.from(code.trim(), "base64").toString("utf8");
  const s = JSON.parse(json);
  if (s.version !== 1 || !Array.isArray(s.attempts) || typeof s.moves !== "object") throw new Error("Not a valid progress code");
  return s;
}

export function talkItThroughPrompt(drill, chosenText, reason) {
  const opts = (drill.options || []).map((o) => `${o.id}. ${o.text}`).join("\n");
  return [
    "I'm practising critical thinking. Here is a practice question I just answered.",
    "",
    drill.stem,
    drill.prompt,
    opts,
    "",
    `I chose: ${chosenText}`,
    reason ? `My reasoning: ${reason}` : "",
    "",
    "Please don't tell me whether I'm right or give me the answer.",
    "Ask me up to three questions, one at a time, that help me test my own reasoning.",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

// ---------- starting and final checks ----------
// Two matched forms. Which one a learner takes first is random, so a harder form can't
// masquerade as learning (or hide it). The other form is the final check.
export function checkForms(state, random = Math.random) {
  if (!state.checks) state.checks = {};
  if (!state.checks.first) state.checks.first = random() < 0.5 ? "A" : "B";
  return { start: state.checks.first, end: state.checks.first === "A" ? "B" : "A" };
}

export function recordCheck(state, kind, form, answers, now = Date.now()) {
  checkForms(state);
  state.checks[kind] = { form, answers, at: now };
  delete state.checks.draft;
}

// Answers so far in an unfinished check, kept so a refresh doesn't lose them.
export function checkDraft(state, kind, form, items) {
  const d = state.checks && state.checks.draft;
  if (!d || d.kind !== kind || d.form !== form || !Array.isArray(d.answers)) return [];
  const inOrder = d.answers.length <= items.length && d.answers.every((a, i) => a.id === items[i].id);
  return inOrder ? d.answers : [];
}

export function saveCheckDraft(state, kind, form, answers) {
  checkForms(state);
  state.checks.draft = { kind, form, answers };
}

export function checkScore(answers, items) {
  const byMove = {};
  let right = 0;
  for (const item of items) {
    const a = answers.find((x) => x.id === item.id);
    const ok = !!(a && a.correct);
    byMove[item.move] = byMove[item.move] || { right: 0, of: 0 };
    byMove[item.move].of++;
    if (ok) { byMove[item.move].right++; right++; }
  }
  return { right, of: items.length, byMove };
}

export function launchMovesDone(state, moveIds) {
  return moveIds.length > 0 && moveIds.every((id) => state.moves[id] && state.moves[id].completedAt);
}
