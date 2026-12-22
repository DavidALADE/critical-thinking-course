// One anonymous row per visit, so the results page can show where people stop. The visit's number is random,
// lives only in this page's memory and is gone when the page closes, so two visits can't be linked. The server
// turns the row into daily totals and deletes it (functions/api/record.js). Nothing typed is ever included.
const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");
// A short ending we put on a link we post, such as /x (or ?from=x, the older way), or a sign or challenge a friend sent.
// The site serves this page for any ending, so a new one needs no setup.
const ending = (text) => /^[a-z0-9-]{1,20}$/.exec((text ?? "").toLowerCase())?.[0];
const from =
  ending(new URLSearchParams(location.search).get("from")) ??
  ending(location.pathname.replace(/^\/|\/$/g, "")) ??
  (/^#[tc]=/.test(location.hash) ? "friend" : null);
// Then the plain address, so a link copied from the address bar isn't counted as one of ours.
if (location.pathname !== "/" || location.search) history.replaceState(null, "", "/" + location.hash);
const visit = { first: null, screen: null, step: null, games: [], answers: 0 };
const now = () => performance.now() / 1000;
let seconds = 0;
let since = document.hidden ? null : now();

// Someone can ask not to be counted. Kept apart from progress, so clearing progress doesn't undo it.
const KEY = "tit.uncounted";
let counting = true;
try {
  counting = localStorage.getItem(KEY) === null;
} catch {
  // Storage is blocked: the choice still holds until the page closes.
}
export const isCounting = () => counting;
export function setCounting(on) {
  counting = on;
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "yes");
  } catch {
    // As above.
  }
}

// Every count leaves through here. Failures are ignored: the course works the same without them.
export function post(body) {
  if (!counting) return;
  fetch("/api/record", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
}

export function opened(screen) {
  visit.first ??= screen;
  visit.screen = screen;
  visit.step = null;
}

// A part of a screen or a question on it, always in our own words. Only the last sentence counts, because the ones
// before it can change from one person to the next: "The averages are now 5 and 6. What now?" is sent as "what-now".
export function reached(step) {
  const words = step
    .split(/[.?!] /)
    .at(-1)
    .toLowerCase()
    .replace(/[’']/g, "");
  visit.step =
    words
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40)
      .replace(/^-|-$/g, "") || null;
}

export const answered = () => visit.answers++;

export function finished(game) {
  if (!visit.games.includes(game)) visit.games.push(game);
  send();
}

function send() {
  if (since !== null) seconds += now() - since;
  since = document.hidden ? null : now();
  post({ type: "visit", id, from, ...visit, seconds: Math.round(seconds) });
}

// Phones often close a page without warning, so save whenever it goes out of sight.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) send();
  else since = now();
});
