// Progress lives in this browser only. Anonymous answer counts go to /api/record.
const KEY = "tit.v2";
const OLD_KEY = "ctc.v1"; // the first version of the course; read once, never changed or deleted

export function emptyState() {
  return { version: 2, games: {}, practice: { seen: {}, rounds: 0 }, score: [], shared: false };
}

// Someone who used the first version keeps credit for the practice questions they've already met.
export function fromOldVersion(old) {
  const state = emptyState();
  for (const a of (old && Array.isArray(old.attempts) && old.attempts) || []) {
    if (a && typeof a.drillId === "string" && Number.isFinite(a.at)) state.practice.seen[a.drillId] = { ok: !!a.correct, at: a.at };
  }
  if (Object.keys(state.practice.seen).length) state.returning = true;
  return state;
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function load() {
  const saved = read(KEY);
  if (saved && saved.version === 2 && saved.games && saved.practice && saved.practice.seen) return { ...saved, score: saved.score || [] };
  return fromOldVersion(read(OLD_KEY));
}

export let state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing or a full disk: the course still works, it just won't remember.
  }
}

export function clearProgress() {
  state = emptyState();
  save();
}

// A game is finished. `solo` says which of its no-hint cases were right.
export function finish(id, solo) {
  state.games[id] = { solo, at: Date.now() };
  save();
}

// Counts the first try at a case towards the score. `sound` means there was nothing wrong with it.
// Call it before the case is marked as played: one met before the score existed is no longer a first try.
export function scoreFirstTry(id, sound, ok, { secs, sure } = {}) {
  if (state.score.some((c) => c.id === id)) return;
  state.score.push({ id, trap: !sound, ok, secs, sure });
  save();
}

export const played = (id) => !!state.games[id];

// Sends which option was picked and whether it was right. Never sends anything typed,
// and nothing that identifies a person or device. Failures are ignored.
export function report({ source, item, chosen = null, correct = false }) {
  try {
    fetch("/api/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "answer", source, item, chosen, correct }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

// The first real decision in a game, so the results page can show how many people finish it.
export const started = (id) => report({ source: "start", item: id });
