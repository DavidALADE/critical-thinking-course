// Draws img/share-card.png (the picture social posts show for a link) and img/icon.png.
// Run: node scripts/make-images.mjs   (needs Playwright with Chromium available)
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const font = (f) => `url(data:font/woff2;base64,${readFileSync(new URL(`../fonts/${f}-latin.woff2`, import.meta.url)).toString("base64")})`;
const css = `@font-face{font-family:B;src:${font("sofia-sans-extra-condensed")};font-weight:800 900}@font-face{font-family:T;src:${font("sofia-sans")};font-weight:400 800}
*{box-sizing:border-box;margin:0}body{font:800 34px/1.25 T;color:#3a0a1e}h1{font:900 122px/.92 B}`;
const stripes = ["#ff7350", "#5cc6c4", "#2ea9d6", "#ffd23f", "#ff9dc0"].map((c) => `<i style="flex:1;background:${c}"></i>`).join("");
const card = `<style>${css}</style><body style="width:1200px;height:630px;background:#3a0a1e;color:#fff;display:flex;flex-direction:column">
<div style="flex:1;display:grid;grid-template-columns:590px minmax(0, 1fr);align-items:center;gap:36px;padding:0 60px">
<div><p style="margin-bottom:22px">Think It Through</p><h1>Five questions that stop you being fooled</h1></div>
<div style="background:#e3203a;border:12px dotted #ffe9a8;border-radius:26px;padding:34px 16px;text-align:center;transform:rotate(3deg)"><h1 style="font-size:112px">Up to 70% off everything</h1></div></div>
<div style="display:flex;height:44px">${stripes}</div></body>`;
const icon = `<style>${css}</style><body style="width:180px;height:180px;background:#ffd23f;display:grid;place-items:center"><h1 style="font-size:176px;line-height:1">?</h1></body>`;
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
