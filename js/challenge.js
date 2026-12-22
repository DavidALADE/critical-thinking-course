// A challenge is a link to the same cases, with how the sender did, so the two results can be compared.
// No page access, so it can be tested in Node.
import { duration } from "./timer.js";

const MOST = 10; // cases in one link
const CASE = /^[a-z]{3,5}-\d{1,3}$/;

export const encodeSet = (ids, right, secs) => `${ids.map((id) => id.replace(/^r-/, "")).join(".")}~${right}~${secs}`;

// Links can be edited or cut short, so anything that doesn't add up is refused.
export function decodeSet(code) {
  const [list, right, secs, ...rest] = code.split("~");
  const ids = (list || "").split(".");
  if (rest.length || ids.length > MOST || new Set(ids).size !== ids.length || !ids.every((id) => CASE.test(id))) return null;
  if (!/^\d{1,2}$/.test(right || "") || !/^\d{1,5}$/.test(secs || "") || +right > ids.length || +secs < 1) return null;
  return { ids: ids.map((id) => "r-" + id), right: +right, secs: +secs };
}

export const setText = ({ n, right, secs, fresh, surprises = 0 }) =>
  `I got ${right} of ${n} rounds right in this critical thinking game, in ${duration(secs)}${fresh ? "" : ", but I’d seen some of them before"}.${surprises ? ` I was certain about ${surprises === 1 ? "one" : surprises} that I got wrong!` : ""} Same ${n} rounds, your turn. How will you do?`;
