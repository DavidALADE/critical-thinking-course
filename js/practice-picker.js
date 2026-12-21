// Chooses the next practice round. No page access, so it can be tested in Node.
export const ROUND = 5;
const REST = 8 * 60 * 60 * 1000; // a missed question can come back after a night's break
const MAX_RETRIES = 2;

// More right answers bring harder questions.
export function level(seen, pool) {
  const right = pool.filter((q) => seen[q.id] && seen[q.id].ok).length;
  return right >= 10 ? 3 : right >= 4 ? 2 : 1;
}

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Up to two missed questions return, then new ones closest to the learner's level, then the ones
// seen longest ago. Every round has at least one claim that holds up, so doubting everything loses.
export function pickRound(pool, seen, now = Date.now(), rng = Math.random) {
  const at = level(seen, pool);
  const mixed = shuffle(pool, rng);
  const retries = mixed.filter((q) => seen[q.id] && !seen[q.id].ok && now - seen[q.id].at >= REST).slice(0, MAX_RETRIES);
  const fresh = mixed.filter((q) => !seen[q.id]).sort((a, b) => Math.abs(a.difficulty - at) - Math.abs(b.difficulty - at));
  const old = mixed.filter((q) => seen[q.id] && !retries.includes(q)).sort((a, b) => seen[a.id].at - seen[b.id].at);
  const order = [...retries, ...fresh, ...old];
  const round = order.slice(0, ROUND);
  if (round.length && !round.some((q) => q.sound)) {
    const sound = order.find((q) => q.sound);
    if (sound) round[round.length - 1] = sound;
  }
  return shuffle(round, rng).sort((a, b) => a.difficulty - b.difficulty);
}
