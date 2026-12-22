// Sends a message and a link with the phone's share sheet, or copies it where there isn't one.
import { report } from "./store.js";
import { esc } from "./ui.js";

// Where a shared result leads. The tag lets the results page count people who came from a friend.
export const gameUrl = (hash = "") => `${location.origin}${location.pathname}?from=friend${hash}`;

// The share button shown with a result: pink, with the share sign, and a line saying what gets sent.
export function shareButton({ label = "Challenge a friend", hint, ...message }) {
  const box = document.createElement("div");
  box.className = "sendbox";
  box.innerHTML = `<button type="button" class="go send">${label}</button><div class="sent"><p>${hint}</p></div>`;
  const note = (html) => (box.querySelector(".sent").innerHTML = html);
  box.querySelector("button").onclick = () => sendText({ ...message, note });
  return box;
}

// `note(html)` shows what happened, next to the button. `item` is what the results page counts.
async function sendText({ text, url, item, note }) {
  const sent = () => report({ source: "share", item });
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return sent();
    } catch (e) {
      if (e.name === "AbortError") return; // they closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    sent();
    note('<p class="say" role="status">Copied. Paste it into a message to your friend.</p>');
  } catch {
    note(`<label class="copy">Copy this and send it to your friend<input readonly value="${esc(`${text} ${url}`)}"></label>`);
  }
}
