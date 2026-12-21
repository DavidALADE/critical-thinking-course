// A sign is three small choices, packed into two characters for the link. A random first character
// stops the same sign always having the same link, so friends can't learn which links are traps.
const BASE = 36;
const SIGNS = 18; // 3 things x 3 claims x trap or straight

export function encode([thing, claim, straight], rng = Math.random) {
  const n = thing + 3 * claim + 9 * straight;
  const salt = Math.floor(rng() * BASE);
  return salt.toString(BASE) + ((n * 5 + salt * 7) % BASE).toString(BASE);
}

export function decode(code) {
  if (!/^[0-9a-z]{2}$/.test(code)) return null;
  const salt = parseInt(code[0], BASE);
  // 29 undoes the multiplication by 5, because 5 * 29 leaves 1 when divided by 36.
  const n = ((((parseInt(code[1], BASE) - salt * 7) * 29) % BASE) + BASE) % BASE;
  return n < SIGNS ? [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)] : null;
}
