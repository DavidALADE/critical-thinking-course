// The pictures on the homepage posters. Each one shows what you handle in that game, never the question it teaches.
// `big` fills the poster you play next; `small` sits in the corner of the others.
import { HAIR, LEO } from "../ui.js";
import { DIVER } from "./dive.js";
import { COAT, LAMP, SOCKS } from "./shop.js";

const INK = "var(--ink)";
const draw = (w, h, fit, parts) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}" aria-hidden="true">${parts}</svg>`;
const at = (x, y, size, parts, turn = 0) => `<g transform="translate(${x} ${y}) scale(${size}) rotate(${turn})">${parts}</g>`;
// A drawing that is already a whole picture, set inside another one.
const inside = (svg, x, y, w, h) => svg.replace("<svg", `<svg x="${x}" y="${y}" width="${w}" height="${h}"`);
const line = (x, y, w) => `<path d="M${x} ${y}h${w}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;

const tag = (x, y) =>
  `<path d="M${x} ${y - 16}v8" stroke="#fff" stroke-width="2"/><rect x="${x - 25}" y="${y - 8}" width="50" height="24" rx="4" fill="var(--go)"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-family="Sofia Sans" font-weight="800" font-size="16" fill="${INK}">? %</text>`;
const SHIRTS = ["#fff", "var(--go)", "var(--shop)"];
const row = (x, y, n, gap, size, from) =>
  Array.from({ length: n }, (_, i) =>
    at(
      x + i * gap,
      y,
      size,
      `<rect x="10" y="22" width="28" height="120" rx="12" fill="${SHIRTS[(i * 2 + from) % 3]}"/><circle cx="24" cy="14" r="11" fill="${HAIR[(i + from) % 4]}"/>`,
    ),
  ).join("");
// Drawn far wider than the picture, so the water always reaches both edges of its poster.
const wave = (y, height, colour) => `<path d="M-600 ${y}${`q7.5-${height} 15 0t15 0`.repeat(50)}V500H-600z" fill="${colour}"/>`;
const water = (y) => wave(y, 9, "var(--water-3)") + wave(y + 56, 7, "var(--water-4)");
const bubbles = (list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".75"/>`).join("");
const diver = (x, y, size, turn) => at(x, y, size, inside(DIVER, 0, 0, 62, 88), turn);
const tower = (x, w) => {
  const block = (y, colour, shift = 0, turn = 0) =>
    `<rect x="${x + shift}" y="${y}" width="${w}" height="22" rx="6" fill="${colour}" transform="rotate(${turn} ${x + shift + w / 2} ${y + 11})"/>`;
  return (
    inside(LEO(), x + w / 2 - 36, 6, 71.4, 84) +
    block(88, "#fff") +
    block(113, "#ffe0bd") +
    block(138, "#ffe0bd", -w * 0.3, -5) +
    block(163, "#ffe0bd") +
    block(188, "var(--ask)")
  );
};
const DOG =
  '<path d="M8 14Q-4 18 0 40q4 8 12 2zM52 14q12 4 8 26-4 8-12 2z" fill="#7c4527"/><rect x="8" y="6" width="44" height="50" rx="21" fill="#e9b98f"/><ellipse cx="30" cy="42" rx="14" ry="11" fill="#fff"/><circle cx="21" cy="26" r="3.4" fill="#2a0b18"/><circle cx="39" cy="26" r="3.4" fill="#2a0b18"/><rect x="24" y="33" width="12" height="8" rx="4" fill="#2a0b18"/><path d="M24 46q6 6 12 0" fill="none" stroke="#2a0b18" stroke-width="2.6" stroke-linecap="round"/>';

const big = (h, parts) => draw(350, h, "xMidYMin meet", parts);
export const BIG = {
  shop: big(
    232,
    `<path d="M0 26h350" stroke="#fff" stroke-width="5"/><path d="M88 26v14M206 26v14M296 26v14" stroke="#fff" stroke-width="3"/>${at(2, 34, 1.45, COAT)}${at(142, 38, 1.08, LAMP)}${at(236, 38, 1, SOCKS)}${tag(88, 108)}${tag(206, 128)}${tag(296, 128)}`,
  ),
  crowd: big(176, row(6, 20, 7, 46, 1.25, 0) + row(0, 52, 8, 46, 1.25, 1)),
  dive: big(
    216,
    `${water(36)}<g transform="rotate(-6 90 36)"><rect x="40" y="6" width="100" height="50" rx="6" fill="#fff"/>${line(54, 22, 70)}${line(54, 38, 44)}</g>${diver(250, 58, 1.35, 20)}${bubbles([
      [226, 92, 6],
      [212, 70, 4],
      [232, 58, 3],
    ])}`,
  ),
  gap: big(216, tower(214, 120)),
  ask: big(
    228,
    `<rect x="176" y="6" width="160" height="46" rx="14" fill="var(--ask-pale)"/>${line(194, 22, 122)}${line(194, 36, 70)}<rect x="226" y="60" width="110" height="88" rx="14" fill="#fff"/>${at(248, 68, 1.1, DOG)}`,
  ),
};
const small = (parts) => draw(180, 200, "xMinYMax meet", parts);
export const SMALL = {
  shop: small(`<path d="M-600 24H900" stroke="#fff" stroke-width="5"/><path d="M90 24v18" stroke="#fff" stroke-width="3"/>${at(-3, 30, 1.55, COAT)}${tag(90, 112)}`),
  crowd: small(row(2, 60, 4, 36, 1, 0) + row(20, 92, 4, 36, 1, 2) + row(0, 128, 5, 36, 1, 1)),
  dive: small(
    `${water(62)}<g transform="rotate(-8 60 48)"><rect x="22" y="26" width="76" height="44" rx="6" fill="#fff"/>${line(34, 40, 50)}${line(34, 54, 34)}</g>${diver(84, 92, 1.1, 24)}${bubbles([
      [72, 120, 5],
      [60, 102, 3.5],
      [78, 88, 3],
    ])}`,
  ),
  gap: small(tower(52, 104)),
  ask: small(
    `<rect x="66" y="30" width="106" height="46" rx="14" fill="var(--ask-pale)"/>${line(82, 46, 72)}${line(82, 60, 44)}<rect x="8" y="88" width="124" height="96" rx="14" fill="#fff"/>${at(33, 100, 1.22, DOG)}`,
  ),
};
