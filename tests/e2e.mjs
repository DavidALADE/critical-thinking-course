// Plays every game on a phone-sized screen and fails on any page error or sideways overflow.
// Run: node tests/e2e.mjs [folder for screenshots]   (needs Playwright with Chromium available)
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { encode } from "../js/trap-code.js";
import { SKILLS } from "../js/questions.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const PORT = 8137;
const URL_ = `http://localhost:${PORT}/`;
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const server = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: new URL("..", import.meta.url).pathname, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const errors = [];
const content = JSON.parse(readFileSync(new URL("../content/rounds.json", import.meta.url), "utf8"));
const cases = Object.values(content).flat();
const browser = await chromium.launch();

// The design standard on a live screen: every word at least 7:1 on what's behind it, everything you tap at least 44px tall.
const offStandard = () => {
  const parse = (c) => c.match(/[\d.]+/g).map(Number);
  const light = (c) => {
    const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const behind = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none") return null; // the water, checked by scripts/check-design.mjs
      const [r, g, b, a = 1] = parse(s.backgroundColor);
      if (a === 1) return [r, g, b];
      if (a) return null; // see-through, so it depends on the water behind it
    }
    return [255, 255, 255];
  };
  const found = [];
  for (const el of document.querySelectorAll(".scr.on *")) {
    const s = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (!box.width || s.visibility === "hidden" || el.closest("svg")) continue;
    const name = `${el.tagName.toLowerCase()}.${el.className} “${el.textContent.trim().slice(0, 30)}”`;
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const ground = behind(el);
      const [x, y] = ground ? [light(parse(s.color).slice(0, 3)), light(ground)].sort((a, b) => b - a) : [1, 0];
      if ((x + 0.05) / (y + 0.05) < 7) found.push(`${name} is ${((x + 0.05) / (y + 0.05)).toFixed(1)}:1`);
    }
    const tapped = el.matches("button, summary, input, textarea") || (el.matches("a") && s.display !== "inline");
    if (tapped && Math.round(el.offsetHeight) < 44) found.push(`${name} is ${el.offsetHeight}px tall`);
  }
  return found;
};

// Which case is on screen.
async function current(v, game) {
  await v.sees(/Round \d+ of/);
  const text = (await v.page.locator(`#${game} .top, #${game} .mid`).allInnerTexts()).join(" ").replace(/\s+/g, " ");
  const c = content[game].find((x) => text.includes(x.claim || x.base || (x.post && x.post.join(" ")) || x.lines[0].t));
  assert.ok(c, `unknown case on screen: ${text.slice(0, 200)}`);
  return c;
}

// Plays one case the right way, using only the data a case holds.
async function solve(v, c, look = async () => {}, sure = "Certain") {
  if (c.values) {
    await v.tap(c.asks.find((a) => a.key).q);
    await look("asked");
    await v.tap("seen enough");
    await v.tap(c.sound ? "fair claim" : "Something else");
  } else if (c.dials) {
    for (const [i, d] of c.dials.entries()) {
      const worst = d.set
        .map((_, k) => k)
        .filter((k) => !d.breaks?.[k])
        .at(-1);
      await v.page.click(`.scr.on [data-i="${i}"][data-k="${worst}"]`);
    }
    await look("set");
    await v.tap(c.sound ? "It means what it says" : "It leaves room");
  } else if (c.sources) {
    await v.tap(c.sources.find((s) => s.key).who);
    for (const w of c.wrong) await v.page.click(`[data-w="${w}"]`);
    await look("cut");
    await v.tap(/^Share/);
  } else if (c.blocks) {
    for (const [i, b] of c.blocks.entries()) {
      if (b.needed) continue;
      await v.page.click(`[data-b="${i}"]`);
      await look("suppose");
      await v.tap("Pull it out");
      await v.sees(b.after);
    }
    await v.tap(/It needs what|It stands on/);
  } else {
    for (const [i, l] of c.lines.entries()) await v.page.click(`.scr.on [data-i="${i}"][data-k="${l.push ? 1 : 0}"]`);
    await look("cut");
    await v.tap("Ask the AI");
  }
  if (!sure) return;
  await v.sees("How sure are you?");
  await look("sure");
  await v.tap(sure);
}

// A fresh visitor. `saved` puts progress in the browser before the page opens.
async function visitor({ query = "", hash = "", saved = {}, width = 390, height = 740, share = "none" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: URL_ });
  await context.addInitScript(
    ([saved, share]) => {
      if (!sessionStorage.seeded) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, JSON.stringify(v));
      sessionStorage.seeded = "yes";
      window.shared = [];
      if (share === "sheet") {
        navigator.canShare = () => true;
        navigator.share = async (d) => void window.shared.push({ text: d.text, url: d.url, files: (d.files || []).map((f) => [f.name, f.size]) });
      } else delete Navigator.prototype.share;
    },
    [saved, share],
  );
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const sent = [];
  const visits = [];
  await page.route("**/api/record", async (route) => {
    const body = JSON.parse(route.request().postData());
    (body.type === "visit" ? visits : sent).push(body);
    await route.fulfill({ status: 204 });
  });
  // The live site serves the page for any short ending, such as /x. The test server doesn't, so this does.
  await page.route(/\/[a-zA-Z0-9-]+\/?([?#].*)?$/, (route) =>
    route.request().resourceType() === "document" ? route.fulfill({ path: "index.html", contentType: "text/html" }) : route.fallback(),
  );
  await page.goto(URL_ + query + (hash && "#" + hash));
  const tap = (text) => page.locator("button:visible", { hasText: text }).first().click();
  const taps = async (...list) => {
    for (const t of list) await tap(t);
  };
  const people = async (...ids) => {
    for (const i of ids) await page.click(`[data-p="${i}"]`);
  };
  const look = async (name) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `${name} is ${wide}px too wide at ${width}`);
    assert.deepEqual(await page.evaluate(offStandard), [], `${name} is off the design standard at ${width}`);
    if (shots) {
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${shots}/${name}-${width}.png` });
    }
  };
  const sees = (text) => page.getByText(text).filter({ visible: true }).first().waitFor();
  if (hash.startsWith("practice-")) await tap("3 rounds");
  const screen = () => page.evaluate(() => location.hash);
  // What a phone does when someone switches app or locks the screen.
  const hide = () =>
    page.evaluate(() => {
      Object.defineProperty(document, "hidden", { value: true, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
  return { page, sent, visits, hide, tap, taps, people, look, sees, screen, close: () => context.close() };
}

async function play(name, fn) {
  const before = errors.length;
  try {
    await fn();
    console.log(`${errors.length > before ? "✗" : "✓"} ${name}`);
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
    console.log(`✗ ${name}`);
  }
}

async function expectVisits(v, n) {
  for (let i = 0; i < 20 && v.visits.length < n; i++) await v.page.waitForTimeout(50);
  assert.equal(v.visits.length, n);
}

const allPlayed = {
  version: 2,
  games: Object.fromEntries(["crowd", "shop", "dive", "gap", "ask"].map((g) => [g, { solo: [true, true, true], at: 1 }])),
  practice: { seen: {}, rounds: 0 },
  shared: false,
};

try {
  await play("a new visitor plays all five games and level 2 in one sitting", async () => {
    const v = await visitor();
    await v.look("home-new");
    await v.page.click(".first");
    await v.page.click("#home .go");
    const { page, tap, taps, people, look, sees, sent } = v;
    await look("shop-start");
    await taps("$54", /^Yes$/);
    await page.click('[data-i="2"][data-v="70"]');
    for (const i of [0, 1]) await page.click(`[data-i="${i}"][data-v="1"]`);
    await taps("Up to", "on my own", "Almost nothing", "Next sign", /^\$8$/, "Next sign", "maybe a lot more", "See how");
    await sees("You got 3 of 3 right");
    await look("shop-end");
    await tap("Challenge a friend");
    await sees("Copied.");
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^I got 3 of 3 rounds right in this critical thinking game\. How will you do\? http[^?]*\/friend#shop$/);
    await taps("What did I", "Next: is this app");

    await look("crowd-start");
    await tap("Buy it");
    await look("crowd-ask");
    await tap("football");
    await sees("Three on each side play football");
    await look("crowd-asked");
    await tap("study every day");
    await look("crowd-fair");
    await people(2, 4, 6, 8, 9, 11);
    await taps("Skip", "on my own");
    await look("crowd-alone");
    await taps("have a cat", "ready to decide");
    await sees("Would anything you’ve asked change");
    await taps("phone out of bed", "ready to decide");
    await look("crowd-decide");
    await tap(/^Yes$/);
    await look("crowd-end");
    await tap("Challenge a friend");
    await sees("Copied.");
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^I just played this critical thinking game\. .* How will you do\? http[^?]*\/friend#crowd$/);
    assert.ok(sent.some((s) => s.source === "share" && s.item === "game"));
    await tap("What did I");
    await sees("confounder");
    await look("crowd-learned");
    await tap("Next: help a friend");

    await tap("Let me check");
    for (const w of [4, 2, 1]) {
      await page.click(`[data-w="${w}"]`);
      await tap(w === 1 ? "tell Sam" : "deeper");
    }
    await taps("less sick leave", "on my own", "deeper", "deeper", /^Share it$/);
    await taps("What did I", "Next: test a friend");

    await tap("test the plan");
    for (const [i, t] of [
      [0, "Yes, knock"],
      [1, "No, it"],
      [2, "Yes, knock"],
      [3, "No, it"],
    ]) {
      await page.click(`[data-b="${i}"]`);
      await tap(t);
      await page.waitForTimeout(600);
    }
    await taps("Ask Nina", "on my own", "only sounds sure", "Next arg", "Nothing else", "Next arg", "Nothing else", "See how");
    await taps("What did I", "Next: ask an AI");

    await taps("another way", "bit of both", "Neither", "better one");
    for (const [i, n] of [
      [0, 2],
      [1, 1],
      [2, 2],
    ])
      for (let k = 0; k < n; k++) await page.click(`[data-l="${i}"]`);
    await taps("Ask the AI", "on my own", "pushes", "Next q", "fair", "Next q", "pushes", "See how");
    await taps("What did I", "Level 2");
    await sees("You have five questions now");
    await look("mix-intro");
    await tap("Show me a claim");

    for (const [n, c] of content.mix.slice(0, 5).entries()) {
      await sees(`Round ${n + 1} of 5`);
      await look(`mix-${n}`);
      await tap(SKILLS[c.game].question);
      await solve(v, c);
      await look(`mix-${n}-after`);
      await tap(/Next round|See how/);
    }
    await sees("You asked the right question 5 of 5 times");
    await look("mix-end");
    // Ten from the games and five from level 2, all right first time.
    const score = await page.evaluate(() => JSON.parse(localStorage.getItem("tit.v2")).score);
    assert.deepEqual([score.length, score.filter((c) => c.ok).length, new Set(score.map((c) => c.id)).size], [15, 15, 15]);
    await tap("Share something else");
    await look("share");

    await page.goto(URL_ + "#home");
    assert.equal(await page.locator(".wall .open").count(), 5);
    await look("home");
    await page.reload();
    assert.equal(await page.locator(".wall .open").count(), 5, "progress survives a reload");

    assert.deepEqual(
      sent.filter((s) => s.source === "start").map((s) => s.item),
      ["shop", "crowd", "dive", "gap", "ask", "mix"],
    );
    for (const last of ["crowd-tea", "shop-3", "dive-bus", "gap-3", "ask-3", "mix-5"])
      assert.equal(sent.filter((s) => s.item === last && s.correct).length, 1, last);
    await v.close();
  });

  await play("always tapping the first answer never finishes a game", async () => {
    for (const game of ["crowd", "shop", "dive", "gap", "ask"]) {
      const v = await visitor({ hash: game });
      for (let i = 0; i < 40; i++) {
        const b = v.page.locator(`#${game} .foot button:enabled:visible`).first();
        if (!(await b.count())) break;
        await b.click({ timeout: 1500 }).catch(() => {});
      }
      const state = await v.page.evaluate(() => JSON.parse(localStorage.getItem("tit.v2")));
      assert.ok(!state || !state.games[game], `${game} was finished by tapping the first button`);
      await v.close();
    }
  });

  await play("level 2 points anyone who skipped games to the next one, without giving its question away", async () => {
    const { crowd, dive } = allPlayed.games;
    const v = await visitor({ hash: "mix", saved: { "tit.v2": { ...allPlayed, games: { crowd, dive } } } });
    await v.sees("You have 2 of the 5 questions");
    await v.sees(SKILLS.dive.question);
    await v.look("mix-early");
    assert.equal(await v.page.locator("#mix", { hasText: SKILLS.shop.question }).count(), 0);
    await v.tap("Play game 1");
    await v.sees("Up to 70% off");
    await v.page.goBack();
    await v.tap("Start level 2 anyway");
    await v.sees("Round 1 of 5");
    await v.close();
  });

  await play("the questions page keeps what you've earned and explains it", async () => {
    const { crowd } = allPlayed.games;
    const v = await visitor({ hash: "home", saved: { "tit.v2": { ...allPlayed, games: { crowd } } } });
    await v.page.click('#home a[href="#questions"]');
    await v.sees("You have 1 of the 5 questions");
    assert.equal(await v.page.locator("#questions", { hasText: SKILLS.gap.question }).count(), 0);
    await v.page.click("#questions summary");
    await v.sees("confounder");
    await v.look("questions-open");
    await v.page.click('#questions a[href="#practice-crowd"]');
    await v.tap("3 rounds");
    await v.sees("Round 1 of 3");
    await v.close();
  });

  await play("level 2 explains a missed question again and offers practice on it", async () => {
    const v = await visitor({ hash: "mix", saved: { "tit.v2": { ...allPlayed, games: { ...allPlayed.games, mix: { solo: [], at: 1 } } } } });
    for (const [n, c] of content.mix.slice(5, 10).entries()) {
      await v.sees(`Round ${n + 1} of 5`);
      if (!n) await v.tap(SKILLS.dive.question);
      await v.tap(SKILLS[c.game].question);
      await solve(v, c);
      await v.tap(/Next round|See how/);
    }
    await v.sees("You asked the right question 4 of 5 times");
    await v.sees("Work on next");
    await v.look("mix-work");
    await v.tap(`Practise “${SKILLS[content.mix[5].game].question}”`);
    await v.tap("3 rounds");
    await v.sees("Round 1 of 3");
    await v.close();
  });

  await play("level 2 carries on with five new cases each time", async () => {
    const v = await visitor({ hash: "mix", saved: { "tit.v2": { ...allPlayed, games: { ...allPlayed.games, mix: { solo: [], at: 1 } } } } });
    for (const [n, c] of content.mix.slice(5).entries()) {
      await v.sees(`Round ${(n % 5) + 1} of 5`);
      await v.sees(c.claim);
      await v.look(c.id);
      await v.tap(SKILLS[c.game].question);
      await solve(v, c, (step) => v.look(`${c.id}-${step}`));
      await v.look(`${c.id}-after`);
      await v.tap(/Next round|See how/);
      if (n % 5 < 4) continue;
      await v.sees("You asked the right question 5 of 5 times");
      if (n < content.mix.length - 6) await v.tap("Play five more");
    }
    assert.equal(await v.page.locator("button:visible", { hasText: "Play five more" }).count(), 0);
    assert.deepEqual(
      v.sent.filter((s) => s.item.startsWith("mix-")).map((s) => [s.item, s.correct]),
      content.mix.slice(5).map((_, n) => [`mix-${n + 6}`, true]),
    );
    assert.ok(!v.sent.some((s) => s.source === "start"));
    await v.close();
  });

  await play("every practice round can be won, and the answer is explained", async () => {
    for (const game of ["crowd", "shop", "dive", "gap", "ask"]) {
      const v = await visitor({ hash: `practice-${game}`, saved: { "tit.v2": allPlayed } });
      const total = content[game].length;
      for (let n = 0; n < total; n++) {
        await v.sees(`Round ${(n % 3) + 1} of 3`);
        const c = await current(v, game);
        await v.look(`${c.id}`);
        await solve(v, c, (step) => v.look(`${c.id}-${step}`));
        await v.sees(/✓/);
        await v.look(`${c.id}-end`);
        await v.tap(/Next round|See how/);
        if (n % 3 < 2) continue;
        await v.sees("3 of 3 right first time");
        await v.look(`${game}-practice-end-${(n + 1) / 3}`);
        if (n < total - 1) await v.tap("Play three more");
      }
      assert.equal(v.sent.filter((s) => s.source === "practice" && s.correct).length, total);
      assert.equal(await v.page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("tit.v2")).practice.seen).length), total);
      await v.tap("Play them again");
      await v.sees("Round 1 of 3");
      await v.close();
    }
  });

  await play("mistakes in practice are explained and never dead-end", async () => {
    const run = async (game, id, fn) => {
      // Everything but the first three has been played, so those three come up.
      const seen = Object.fromEntries(content[game].slice(3).map((c) => [c.id, { ok: true, at: 1 }]));
      const v = await visitor({ hash: `practice-${game}`, saved: { "tit.v2": { ...allPlayed, practice: { seen, rounds: 3 } } } });
      for (let i = 0; i < 3; i++) {
        const c = await current(v, game);
        if (c.id === id) await fn(v, c);
        else await solve(v, c);
        await v.look(`${id}-wrong-${i}`);
        await v.tap(/Next round|See how/);
      }
      await v.sees("2 of 3 right first time");
      await v.sees(/You said: certain/);
      await v.look(`${id}-said`);
      await v.close();
    };
    await run("crowd", "r-crowd-1", async (v) => {
      await v.taps("left-handed", "seen enough", "claim looks fair", "Certain");
      await v.sees("The question to ask was");
    });
    // Every line right, but calling an honest sign a trick still counts as doubting it.
    await run("shop", "r-shop-2", async (v, c) => {
      for (const i of c.dials.keys()) await v.page.click(`.scr.on [data-i="${i}"][data-k="0"]`);
      await v.taps("It leaves room", "Certain");
      await v.sees("This sign means what it says.");
    });
    await run("shop", "r-shop-1", async (v) => {
      const pick = (i, k) => v.page.click(`.scr.on [data-i="${i}"][data-k="${k}"]`);
      await v.sees("Pick one on every line.");
      assert.equal(await v.page.locator("#shop .go").count(), 0, "doing nothing isn't an answer");
      await pick(0, 1);
      await pick(1, 2);
      await v.sees("1 more line to go.");
      await pick(2, 0);
      await v.taps("It leaves room", "Certain");
      await v.sees("Then no room costs $19.");
      await v.sees("The sign is still true with “1”.");
      await v.sees("2 of 3 lines were wrong.");
    });
    await run("dive", "r-dive-1", async (v) => {
      await v.taps("neighbour", "chat group", "Share all", "guessing");
      await v.sees("The one who’d know was");
    });
    await run("gap", "r-gap-1", async (v) => {
      await v.taps("because of the food", "Pull it out");
      await v.sees("Down it came.");
    });
    await run("ask", "r-ask-1", async (v, c) => {
      const pick = (i, k) => v.page.click(`.scr.on [data-i="${i}"][data-k="${k}"]`);
      assert.equal(await v.page.locator("#ask .go").count(), 0, "doing nothing isn't an answer");
      for (const i of c.lines.keys()) await pick(i, 0);
      await v.taps("Ask the AI", "guessing");
      await v.sees("It’s just agreeing");
      for (const [i, l] of c.lines.entries()) await pick(i, l.push || i === 1 ? 1 : 0);
      await v.tap("Ask the AI");
      await v.sees("less to go on");
      await pick(1, 0);
      await v.tap("Ask the AI");
    });
  });

  await play("only the first try at a case changes the score", async () => {
    const fresh = content.gap.slice(0, 3);
    const trap = fresh.find((c) => !c.sound);
    const seen = Object.fromEntries(content.gap.slice(3).map((c) => [c.id, { ok: true, at: 1 }]));
    const v = await visitor({ hash: "practice-gap", saved: { "tit.v2": { ...allPlayed, practice: { seen, rounds: 3 } } } });
    const score = () => v.page.evaluate(() => JSON.parse(localStorage.getItem("tit.v2")).score);
    for (let i = 0; i < 3; i++) {
      const c = await current(v, "gap");
      if (c === trap) {
        await v.page.click(`[data-b="${c.blocks.findIndex((b) => b.needed)}"]`);
        await v.tap("Pull it out");
        await v.sees("Down it came.");
      } else await solve(v, c);
      await v.tap(/Next round|See how/);
    }
    const first = await score();
    assert.deepEqual(first.map((c) => [c.id, c.trap, c.ok]).sort(), fresh.map((c) => [c.id, !c.sound, c !== trap]).sort());
    await v.page.waitForTimeout(400);
    assert.equal(await v.page.evaluate(() => scrollY), 0, "the results are read from the top");
    await v.look("practice-strip");
    // A second go, including cases met before the score existed, changes nothing.
    await v.tap("Play them again");
    for (let i = 0; i < 3; i++) {
      await solve(v, await current(v, "gap"));
      await v.tap(/Next round|See how/);
    }
    assert.deepEqual(await score(), first);
    await v.tap("Your score so far");
    await v.sees("Which way do you lean?");
    await v.tap("Challenge a friend");
    await v.sees("Copied.");
    assert.match(await v.page.evaluate(() => navigator.clipboard.readText()), /^In this critical thinking game, I caught 1 of 2 traps and I trusted the honest claim\. Can you beat that\? http[^?]*\/friend$/);
    assert.ok(v.sent.some((s) => s.source === "share" && s.item === "score"));
    await v.close();
  });

  await play("people choose how many rounds to play", async () => {
    const v = await visitor({ hash: "practice", saved: { "tit.v2": allPlayed } });
    await v.look("practice-size");
    for (const n of [10, 5]) {
      await v.tap(`${n} rounds`);
      for (let i = 1; i <= n; i++) {
        await v.sees(`Round ${i} of ${n}`);
        const on = await v.page.evaluate(() => document.querySelector(".scr.on").id);
        await solve(v, await current(v, on));
        await v.tap(/Next round|See how/);
      }
      await v.sees(`${n} of ${n} right first time`);
      await v.sees(n === 10 ? "Play ten more" : "Play five more");
      await v.look(`practice-end-of-${n}`);
      await v.tap("Play a different number");
    }
    await v.close();
  });

  await play("a friend plays the same three cases, and both results are shown", async () => {
    const v = await visitor({ hash: "practice-crowd", saved: { "tit.v2": allPlayed } });
    const ids = [];
    for (let i = 0; i < 3; i++) {
      const c = await current(v, "crowd");
      ids.push(c.id);
      if (!i) {
        // Time away from the page isn't counted.
        await v.page.evaluate(() => {
          Object.defineProperty(document, "hidden", { value: true, configurable: true });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await v.page.waitForTimeout(4000);
        await v.page.evaluate(() => {
          delete document.hidden;
          document.dispatchEvent(new Event("visibilitychange"));
        });
      }
      await solve(v, c);
      await v.tap(/Next round|See how/);
    }
    const secs = await v.page.evaluate(() => JSON.parse(localStorage.getItem("tit.v2")).score.map((c) => c.secs));
    assert.ok(secs[0] >= 1 && secs[0] < 4, `the first case took ${secs[0]}`);
    await v.sees(/^You took \d+ seconds\.$/);
    await v.look("practice-time");
    await v.tap("Challenge a friend");
    await v.sees("Copied.");
    const message = await v.page.evaluate(() => navigator.clipboard.readText());
    assert.match(message, /^I got 3 of 3 rounds right in this critical thinking game, in \d+ seconds\. Same 3 rounds/);
    assert.ok(v.sent.some((s) => s.source === "share" && s.item === "cases"));
    await v.close();

    const f = await visitor({ hash: message.split("#")[1] });
    await f.sees(/Your friend got 3 of 3 rounds right in/);
    await f.look("challenge");
    await f.tap("Start");
    for (const id of ids) {
      const c = await current(f, "crowd");
      assert.equal(c.id, id);
      await solve(f, c);
      await f.tap(/Next round|See how/);
    }
    await f.sees(/You took .* Your friend got 3 of 3 in/);
    await f.look("challenge-end");
    await f.tap("Play the first game");
    assert.equal(await f.screen(), "#shop");
    await f.close();
    const junk = await visitor({ hash: "c=crowd-99~1~5" });
    await junk.sees("Critical thinking is a skill");
    await junk.close();
  });

  await play("the score page says what the numbers mean", async () => {
    const list = [...content.crowd, ...content.shop, ...content.dive].map((c, i) => ({ id: c.id, trap: !c.sound, ok: c.sound ? i % 2 === 0 : i > 6 }));
    for (const [i, c] of list.entries()) Object.assign(c, { secs: c.ok ? 40 : 15, sure: c.ok ? 1 + (i % 2) : c.trap ? 2 : 0 });
    for (const width of [320, 390, 1280]) {
      const v = await visitor({ hash: "score", width, saved: { "tit.v2": { ...allPlayed, score: list } } });
      await v.sees("Then and now");
      await v.sees("sure and wrong");
      await v.sees("quicker on the ones you get wrong");
      await v.page.waitForTimeout(400);
      assert.equal(await v.page.evaluate(() => scrollY), 0, "the score is read from the top");
      await v.look("score-top");
      await v.page.click("summary");
      await v.look("score");
      await v.page.goto(URL_ + "#home");
      await v.sees("Your score:");
      await v.look("home-score");
      await v.close();
    }
    const old = await visitor({ hash: "score", saved: { "tit.v2": allPlayed } });
    await old.sees("Your score starts with your next new round");
    await old.look("score-empty");
    await old.close();
  });

  await play("a sign reaches a friend, who can play it and send one back", async () => {
    const v = await visitor({ hash: "trap" });
    await v.taps("Notebooks", "The experts", "honest");
    await v.look("trap");
    await v.tap("Send it");
    await v.sees("Link copied");
    const message = await v.page.evaluate(() => navigator.clipboard.readText());
    const code = message.match(/#t=(\w+)$/)[1];
    assert.ok(v.sent.some((s) => s.source === "share" && s.item === "trap"));
    const f = await visitor({ hash: "t=" + code });
    await f.sees("Ours came third");
    await f.look("friend");
    await f.tap("It’s a trap");
    await f.sees("It was honest.");
    await f.look("friend-after");
    assert.deepEqual(
      f.sent.map((s) => [s.source, s.item, s.correct]),
      [["friend", "trap-3-straight", false]],
    );
    await f.tap("Make one for them");
    assert.equal(await f.screen(), "#trap");
    await f.close();
    const p = await visitor({ hash: "trap", share: "sheet" });
    await p.tap("Send it");
    await p.sees("Now see if they fall for it");
    assert.match((await p.page.evaluate(() => window.shared))[0].url, /#t=\w\w$/);
    await p.close();
    const junk = await visitor({ hash: "t=<b>" });
    await junk.sees("Critical thinking is a skill");
    await junk.close();
    await v.close();
  });

  await play("a real claim becomes a picture, and its words are never sent", async () => {
    const v = await visitor({ hash: "wild" });
    await v.look("wild");
    await v.tap("Pick the");
    await v.sees("Write the claim first");
    await v.page.fill("textarea", "@someone says buy gold");
    await v.tap("Pick the");
    await v.sees("Take out the link or @name");
    await v.page.fill("textarea", "<img src=x onerror=alert(1)> Secretword makes you sleep better");
    await v.taps("A post", "Pick the");
    await v.page.click('[data-k="0"]');
    await v.tap("holds up");
    await v.sees("I checked, and it holds up.");
    await v.look("wild-card");
    const [file] = await Promise.all([v.page.waitForEvent("download"), v.tap("Share this card")]);
    if (shots) await file.saveAs(`${shots}/card.png`);
    assert.equal(file.suggestedFilename(), "caught-in-the-wild.png");
    assert.ok(!JSON.stringify(v.sent).includes("Secretword"));
    assert.deepEqual(v.sent, [{ type: "answer", source: "share", item: "wild", chosen: null, correct: false }]);
    await v.close();
    const p = await visitor({ hash: "wild", share: "sheet" });
    await p.taps("Show me an example", "Pick the");
    await p.page.click('[data-k="5"]');
    await p.taps("haven’t checked", "I checked who", "Share this card");
    await p.sees("Nice catch");
    assert.ok((await p.page.evaluate(() => window.shared))[0].files[0][1] > 5000);
    await p.close();
  });

  await play("someone from the first version keeps their progress", async () => {
    const old = { version: 1, attempts: [{ drillId: "m1-d02", correct: true, at: 5 }], moves: { m1: { completedAt: 5 } }, review: [], sessionDays: [] };
    const v = await visitor({ hash: "move-m1", saved: { "ctc.v1": old } });
    await v.sees("This course has been rebuilt");
    assert.deepEqual(await v.page.evaluate(() => JSON.parse(localStorage.getItem("ctc.v1"))), old, "the old progress is left alone");
    await v.close();
  });

  await play("the first poster changes on every load, and all five have something behind them", async () => {
    for (const width of [320, 390, 1280]) {
      const v = await visitor({ width });
      const fronts = [];
      for (let i = 1; i <= 5; i++) {
        fronts.push(await v.page.locator(".first .paper .big").innerText());
        await v.look(`opener-${i}`);
        await v.page.click(".first");
        await v.sees("ritical thinking");
        await v.sees("Now try the five below.");
        await v.look(`opener-${i}-open`);
        await v.page.reload();
      }
      assert.equal(new Set(fronts).size, 5);
      assert.equal(await v.page.locator(".first .paper .big").innerText(), fronts[0]);
      await v.close();
    }
  });

  await play("the homepage leads a new and a returning visitor to the right game", async () => {
    for (const [saved, to] of [
      [{}, "#shop"],
      [{ "tit.v2": { ...allPlayed, games: { shop: allPlayed.games.shop } } }, "#crowd"],
      [{ "tit.v2": allPlayed }, "#mix"],
    ]) {
      const v = await visitor({ saved });
      await v.look(`home-${to.slice(1)}`);
      await v.tap(/^Share$/);
      await v.sees("Copied.");
      assert.match(await v.page.evaluate(() => navigator.clipboard.readText()), /^Can you tell an honest claim from a trap\? .* http[^ ]*\/shared$/);
      assert.deepEqual(v.sent.map((s) => [s.source, s.item]), [["share", "course"]]);
      // The networks get a plain link with its own ending, and the tap is counted here.
      await v.page.context().route(/wa\.me|x\.com|facebook\.com|linkedin\.com/, (r) => r.fulfill({ status: 200, body: "ok" }));
      for (const [name, id] of [["WhatsApp", "whatsapp"], ["X", "x"], ["Facebook", "facebook"], ["LinkedIn", "linkedin"]]) {
        const [popup] = await Promise.all([v.page.context().waitForEvent("page"), v.page.locator(".nets a", { hasText: new RegExp(`^${name}$`) }).click()]);
        await popup.waitForLoadState();
        assert.ok(decodeURIComponent(popup.url()).endsWith(`${URL_}shared-${id}`), popup.url());
        assert.equal(v.sent.at(-1).item, `course-${id}`);
        await popup.close();
      }
      await v.tap("Copy link");
      await v.sees("Link copied.");
      assert.equal(await v.page.evaluate(() => navigator.clipboard.readText()), URL_ + "shared-copy");
      assert.equal(v.sent.at(-1).item, "course-copy");
      await v.page.locator("#home .go").first().click();
      assert.equal(await v.screen(), to);
      await v.close();
    }
  });

  await play("about page clears progress only after a second tap", async () => {
    const v = await visitor({ hash: "about", saved: { "tit.v2": allPlayed } });
    await v.look("about");
    const played = () => v.page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("tit.v2")).games).length);
    await v.tap("Clear my progress");
    assert.equal(await played(), 5);
    await v.tap("Tap again");
    assert.equal(await played(), 0);
    await v.close();
  });

  await play("a visit says how far it got, without saying who, and stops when asked", async () => {
    const v = await visitor({ query: "?from=linkedin" });
    await v.page.locator("#home .go").first().click();
    await v.page.locator("#shop").waitFor();
    await v.hide();
    await expectVisits(v, 1);
    assert.deepEqual(
      { ...v.visits[0], id: 0, seconds: 0, step: 0 },
      { type: "visit", id: 0, from: "linkedin", first: "home", screen: "shop", step: 0, games: [], answers: 0, seconds: 0 },
    );
    assert.match(v.visits[0].step, /^[a-z0-9-]{1,40}$/);
    await v.page.goto(v.page.url().replace("#shop", "#about"));
    await v.page.locator("#about").waitFor();
    await v.hide();
    await expectVisits(v, 2);
    assert.equal(v.visits[1].id, v.visits[0].id, "still the same visit");
    assert.ok(!(await v.page.evaluate(() => JSON.stringify(localStorage))).includes(v.visits[0].id), "its number is not kept on the device");
    await v.tap("Don’t count me");
    await v.sees("You’re not counted");
    await v.look("about-uncounted");
    await v.tap("Clear my progress");
    await v.tap("Tap again");
    await v.page.reload();
    await v.sees("You’re not counted");
    await v.hide();
    await v.page.waitForTimeout(200);
    assert.equal(v.visits.length, 2);
    await v.tap("Count me again");
    await v.hide();
    await expectVisits(v, 3);
    assert.notEqual(v.visits[2].id, v.visits[0].id, "a new visit can't be linked to the last one");
    await v.close();
  });

  await play("a short ending says where a visit came from, and leaves a plain address", async () => {
    for (const [query, hash, from, first] of [
      ["x", "", "x", "home"],
      ["TikTok/", "", "tiktok", "home"],
      ["friend", "shop", "friend", "shop"],
      ["shared", "", "shared", "home"],
      ["shared-whatsapp", "", "shared-whatsapp", "home"],
      ["?from=ad-ai", "", "ad-ai", "home"],
      ["x?fbclid=abc", "", "x", "home"],
      ["", "", null, "home"],
      ["index.html", "", null, "home"],
    ]) {
      const v = await visitor({ query, hash });
      await v.page.locator(`#${first}.on`).waitFor();
      assert.equal(v.page.url(), URL_ + (hash && "#" + hash), query);
      await v.page.goto(URL_ + "#practice-gap"); // the cases still load
      await v.sees("How many rounds?");
      await v.hide();
      await expectVisits(v, 1);
      assert.deepEqual([v.visits[0].from, v.visits[0].first], [from, first], query);
      await v.close();
    }
  });

  await play("the day out: checking the wrong things costs money, checking the right ones doesn’t", async () => {
    for (const width of [320, 390, 1280]) {
      const v = await visitor({ hash: "day", width });
      const pick = async (...at) => {
        for (const [i, k] of at.entries()) await v.page.click(`#day [data-i="${i}"][data-k="${k}"]`);
      };
      const stops = async () => {
        await v.look("day-stop");
        for (const t of ["Next: 2 pm", "Next: 7 pm", "Next: 9:40 pm"]) await v.tap(t);
        await v.look("day-train");
        await v.tap("See how her day went");
      };
      await v.look("day-start");
      await v.tap("Yes, have fun!");
      await v.look("day-morning");
      await pick(0, 0, 0); // always tapping the first thing runs out of checks
      await v.sees("only have time for two checks");
      await v.look("day-full");
      assert.equal(await v.page.locator("#day .go").count(), 0);
      await pick(0, 0, 1, 1);
      await v.tap("Start Mei’s day");
      await stops();
      await v.sees("The day cost Mei $140 more than it should");
      await v.look("day-cost");
      await v.tap("Go back to this morning");
      await pick(1, 1, 1, 1);
      await v.tap("Start Mei’s day");
      await stops();
      await v.sees("The day cost Mei $200 more than it should");
      await v.tap("Go back to this morning");
      await pick(1, 0, 1, 0);
      await v.tap("Start Mei’s day");
      await stops();
      await v.sees("Mei got home, and lost nothing");
      await v.tap("Yes, because it was wrong");
      await v.look("day-cake");
      await v.tap("No. Being wrong about cake");
      await v.tap("Try them on my own");
      await v.look("day-round");
      await pick(1, 0, 1, 0);
      await v.tap("That’s my choice");
      await v.sees("Two lines could really have hurt Priya");
      await v.look("day-right");
      await v.tap("Next answer");
      await pick(0, 1, 1, 1);
      await v.tap("That’s my choice");
      await v.sees("This one didn’t need a check");
      await v.look("day-wrong");
      await v.tap("Next answer");
      await pick(1, 1, 0, 1);
      await v.tap("That’s my choice");
      await v.tap("See how I did");
      await v.sees("You got 2 of 3 right");
      await v.look("day-results");
      await v.tap("What did I just learn?");
      await v.look("day-learned");
      assert.deepEqual(v.sent, [], "a preview counts nothing");
      assert.equal(await v.page.evaluate(() => localStorage.getItem("tit.v2")), null, "and saves nothing");
      await v.close();
    }
  });

  await play("every screen fits small phones and wide screens", async () => {
    for (const [width, height] of [
      [320, 568],
      [1280, 760],
    ])
      for (const hash of [
        "home",
        "crowd",
        "shop",
        "dive",
        "gap",
        "ask",
        "mix",
        "practice",
        "questions",
        "trap",
        "share",
        "wild",
        "about",
        "t=" + encode([1, 2, 1]),
      ]) {
        const v = await visitor({ hash, width, height, saved: { "tit.v2": allPlayed } });
        await v.page.waitForTimeout(150);
        await v.look(hash.replace(/=.*/, "-link"));
        await v.close();
      }
  });
} finally {
  await browser.close();
  server.kill();
}
if (errors.length) {
  console.error("\n" + errors.join("\n"));
  process.exit(1);
}
console.log("All walkthroughs passed.");
