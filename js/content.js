// Loads the practice rounds once. Shows a retry page on `screen` if they don't arrive.
import { $, frame, next, stage } from "./ui.js";

let content;

export async function loadRounds(screen, again) {
  if (content) return content;
  stage(screen);
  const [body, , foot] = frame(screen, "Practice");
  const at = location.hash;
  try {
    const reply = await fetch("/content/rounds.json");
    if (!reply.ok) throw new Error(reply.status);
    content = await reply.json();
  } catch {
    if (location.hash !== at) return null;
    body.innerHTML = '<h1>The next round didn’t load</h1><p class="job">Check your connection, then try again.</p>';
    next(foot, "", "Try again", again);
    return null;
  }
  return location.hash === at && $(screen) ? content : null; // null if they've gone somewhere else
}
