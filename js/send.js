// Sends a message and a link with the phone's share sheet, or copies it where there isn't one.
import { report } from "./store.js";
import { esc } from "./ui.js";

// `footer(note)` redraws the buttons with a note above them. `item` is what the results page counts.
export async function sendText({ text, url, item, footer }) {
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
    footer('<p class="say" role="status">Copied. Paste it into a message to your friend.</p>');
  } catch {
    footer(`<label class="copy">Copy this and send it to your friend<input readonly value="${esc(`${text} ${url}`)}"></label>`);
  }
}
