// Times how long someone spends deciding. It stops while the page is hidden, so a phone call or a locked
// screen isn't counted, and nothing on screen counts down, because hurrying isn't the point.
let total = 0;
let since = null;
let running = false;

const now = () => performance.now();
const pause = () => {
  if (since !== null) total += now() - since;
  since = null;
};

export function startClock() {
  total = 0;
  running = true;
  since = document.hidden ? null : now();
}

export function stopClock() {
  pause();
  running = false;
  return Math.max(1, Math.round(total / 1000));
}

if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (!running) return;
    if (document.hidden) pause();
    else since ??= now();
  });

export function duration(secs) {
  if (secs < 60) return `${secs} second${secs === 1 ? "" : "s"}`;
  const s = secs % 60;
  return `${Math.floor(secs / 60)} min${s ? ` ${s} s` : ""}`;
}
