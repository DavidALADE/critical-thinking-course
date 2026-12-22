// Draws img/share-card.png (the picture social posts show for a link) and img/icon.png.
// Run: node scripts/make-images.mjs   (needs Playwright with Chromium available)
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const font = (f) => `url(data:font/woff2;base64,${readFileSync(new URL(`../fonts/${f}-latin.woff2`, import.meta.url)).toString("base64")})`;
const css = `@font-face{font-family:B;src:${font("sofia-sans-extra-condensed")};font-weight:800 900}@font-face{font-family:T;src:${font("sofia-sans")};font-weight:400 800}
*{box-sizing:border-box;margin:0}body{font:800 34px/1.25 T;color:#2a0b18}h1{font:900 122px/.92 B}
.p{position:absolute;left:0;top:0;width:470px;height:440px;border-radius:26px;box-shadow:0 10px 30px rgba(42,11,24,.14)}`;
// The homepage's look: a pale page, and a stack of its posters with one corner ready to peel.
const card = `<style>${css}</style><body style="width:1200px;height:630px;background:#eaeee5;display:grid;grid-template-columns:560px 1fr;align-items:center;gap:56px;padding:0 60px">
<div><p style="margin-bottom:22px">Think It Through</p><h1>Critical thinking is a skill. Practise it here.</h1></div>
<div style="position:relative;height:440px">
<div class="p" style="background:#2340b8;transform:rotate(9deg)"></div><div class="p" style="background:#c9b5f5;transform:rotate(3.5deg)"></div>
<div class="p" style="background:#ff7a98;transform:rotate(-2.5deg);box-shadow:none;padding:32px 40px;clip-path:polygon(0 0,100% 0,100% 340px,370px 100%,0 100%)"><h1 style="font-size:106px">Don’t believe this poster</h1></div>
<div style="position:absolute;left:0;top:0;width:470px;height:440px;transform:rotate(-2.5deg)"><i style="position:absolute;right:0;bottom:0;width:100px;height:100px;background:#fff;clip-path:polygon(0 0,100% 0,0 100%);filter:drop-shadow(0 0 6px rgba(42,11,24,.3))"></i></div>
</div></body>`;
const icon = `<style>${css}</style><body style="width:180px;height:180px;background:#ffc61a;display:grid;place-items:center"><h1 style="font-size:176px;line-height:1">?</h1></body>`;
const browser = await chromium.launch();
for (const [html, width, height, name] of [
  [card, 1200, 630, "share-card"],
  [icon, 180, 180, "icon"],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(`../img/${name}.png`, import.meta.url).pathname });
}
await browser.close();
