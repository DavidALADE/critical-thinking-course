// Chooses the next practice round. No page access, so it can be tested in Node.
export const ROUND = 5;
const REST = 8 * 60 * 60 * 1000; // a missed question can come back after a night's break
const MAX_RETRIES = 2;
const MAX_SOUND = 2;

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

// Questions so alike that seeing both in one round would give the second away.
const ALIKE = [
  ["m2-d13", "m2-d15", "m2-d24"],
  ["m3-d05", "m3-d11"],
  ["g-m3-d13", "g-m3-d21", "m3-d08"],
  ["m5-d17", "g-m5-d13"],
];
const alike = (a, b) => ALIKE.some((set) => set.includes(a.id) && set.includes(b.id));

// Up to two missed questions return, then new ones closest to the learner's level, then the ones
// seen longest ago. One or two claims in every round hold up, so neither doubting everything
// nor believing everything wins.
export function pickRound(pool, seen, now = Date.now(), rng = Math.random) {
  const at = level(seen, pool);
  const mixed = shuffle(pool, rng);
  const retries = mixed.filter((q) => seen[q.id] && !seen[q.id].ok && now - seen[q.id].at >= REST).slice(0, MAX_RETRIES);
  const fresh = mixed.filter((q) => !seen[q.id]).sort((a, b) => Math.abs(a.difficulty - at) - Math.abs(b.difficulty - at));
  const old = mixed.filter((q) => seen[q.id] && !retries.includes(q)).sort((a, b) => seen[a.id].at - seen[b.id].at);
  const order = [...retries, ...fresh, ...old];
  const round = [];
  const sound = () => round.filter((q) => q.sound).length;
  const fits = (q) => !round.includes(q) && !round.some((r) => alike(r, q));
  while (round.length < ROUND) {
    const needsSound = round.length === ROUND - 1 && sound() === 0;
    const pick = order.find((q) => fits(q) && (q.sound ? sound() < MAX_SOUND : !needsSound)) || order.find((q) => !round.includes(q)); // a small pool can't always meet every rule
    if (!pick) break;
    round.push(pick);
  }
  return shuffle(round, rng).sort((a, b) => a.difficulty - b.difficulty);
}
