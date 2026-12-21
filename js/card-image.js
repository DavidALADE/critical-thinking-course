// Draws a "Caught in the wild" card as a picture, on the device, so it can be shared anywhere.
const W = 1080;
const PAD = 84;
const INK = "#2a0715";
const BODY = '"Sofia Sans", Arial, sans-serif';
const BIG = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';

function wrap(ctx, text, width) {
  const lines = [""];
  for (let word of text.split(/\s+/)) {
    // A very long word is cut to fit rather than running off the card.
    while (ctx.measureText(word).width > width) {
      let n = word.length;
      while (ctx.measureText(word.slice(0, n)).width > width) n--;
      if (lines.at(-1)) lines.push("");
      lines[lines.length - 1] = word.slice(0, n);
      lines.push("");
      word = word.slice(n);
    }
    const line = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(line).width > width) lines.push(word);
    else lines[lines.length - 1] = line;
  }
  return lines;
}

export async function drawCard({ colour, from, claim, question, find, status }) {
  await Promise.all([`900 100px ${BIG}`, `600 40px ${BODY}`, `800 40px ${BODY}`, `400 40px ${BODY}`].map((f) => document.fonts.load(f)));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const blocks = [
    { text: from, font: `800 40px ${BODY}`, line: 50, after: 40 },
    { text: claim, font: `600 58px ${BODY}`, line: 74, after: 60 },
    { text: question, font: `900 170px ${BIG}`, line: 156, after: 50 },
    { rule: true, after: 44 },
    find && { text: `To find out: ${find}`, font: `600 42px ${BODY}`, line: 56, after: 16 },
    { text: status, font: `400 42px ${BODY}`, line: 56, after: 60 },
    { text: "Think It Through", font: `800 42px ${BODY}`, line: 50, after: 0 },
  ].filter(Boolean);
  let height = PAD * 2;
  for (const b of blocks) {
    if (!b.rule) {
      ctx.font = b.font;
      b.lines = wrap(ctx, b.text, W - PAD * 2);
    }
    height += (b.rule ? 6 : b.lines.length * b.line) + b.after;
  }
  canvas.width = W;
  canvas.height = Math.max(W, height); // resizing resets the drawing settings, so set them below
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, W, canvas.height);
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  let y = PAD + (canvas.height - height) / 2;
  for (const b of blocks) {
    if (b.rule) {
      ctx.fillRect(PAD, y, W - PAD * 2, 6);
      y += 6 + b.after;
      continue;
    }
    ctx.font = b.font;
    for (const line of b.lines) {
      ctx.fillText(line, PAD, y + b.line * 0.8);
      y += b.line;
    }
    y += b.after;
  }
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("no picture"))), "image/png"));
}
