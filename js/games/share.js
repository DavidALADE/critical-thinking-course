// Choose what to send: a trap you made, or a real claim you caught.
import { frame } from "../ui.js";

export default function share() {
  const [body, , foot] = frame("share", "Share with a friend");
  foot.parentNode.remove();
  body.innerHTML = `<h1 class="got">What do you want to send?</h1>
    <button type="button" class="offer c-send" data-to="trap"><h2>A trap I made</h2>Make a sign from ready-made pieces. Your friend has to say if it’s a trap or completely honest.</button>
    <button type="button" class="offer" data-to="wild"><h2>A real one I caught</h2>Turn a claim you saw or heard into a card, with the question everyone should ask about it.</button>`;
}
