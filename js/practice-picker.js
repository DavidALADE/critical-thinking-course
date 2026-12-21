// Chooses the next set of practice rounds. No page access, so it can be tested in Node.
export const ROUND = 3;
const REST = 8 * 60 * 60 * 1000; // a missed one can come back after a night's break
const MAX_RETRIES = 1;
const MAX_SOUND = 1;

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

// One missed round returns, then new ones closest to the learner's level, then the ones
// seen longest ago. One claim in every three holds up, so neither doubting
// everything nor believing everything wins.
export function pickRound(pool, seen, now = Date.now(), rng = Math.random) {
  const at = level(seen, pool);
  const mixed = shuffle(pool, rng);
  const retries = mixed.filter((q) => seen[q.id] && !seen[q.id].ok && now - seen[q.id].at >= REST).slice(0, MAX_RETRIES);
  const fresh = mixed.filter((q) => !seen[q.id]).sort((a, b) => Math.abs(a.difficulty - at) - Math.abs(b.difficulty - at));
  const old = mixed.filter((q) => seen[q.id] && !retries.includes(q)).sort((a, b) => seen[a.id].at - seen[b.id].at);
  const order = [...retries, ...fresh, ...old];
  const round = [];
  const sound = () => round.filter((q) => q.sound).length;
  const fits = (q) => !round.includes(q);
  while (round.length < ROUND) {
    const needsSound = round.length === ROUND - 1 && sound() === 0;
    const pick = order.find((q) => fits(q) && (q.sound ? sound() < MAX_SOUND : !needsSound)) || order.find((q) => !round.includes(q)); // a small pool can't always meet every rule
    if (!pick) break;
    round.push(pick);
  }
  return shuffle(round, rng).sort((a, b) => a.difficulty - b.difficulty);
}
