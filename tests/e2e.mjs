// Walks a learner through every available move on a phone-sized screen and fails on any page error.
// Run: node tests/e2e.mjs  (needs Playwright with Chromium available)
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const PORT = 8137;
const server = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: new URL("..", import.meta.url).pathname, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const errors = [];
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  const page = await ctx.newPage();
  // Capture the anonymous results the app sends, and check they hold nothing personal.
  const sent = [];
  await page.route("**/api/record", async (route) => { sent.push(JSON.parse(route.request().postData())); await route.fulfill({ status: 204 }); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  async function walk(move) {
    await page.goto(`http://localhost:${PORT}/`);
    await page.getByRole("link", { name: new RegExp(move.title) }).last().click();

    // Cold case: unscored, no confidence asked.
    await page.getByRole("heading", { name: "Try this first" }).waitFor();
    assert.equal(await page.getByText("How sure are you?").count(), 0);
    await page.locator(".option").first().click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    // Worked example, then half-worked.
    await page.getByRole("heading", { name: move.question }).waitFor();
    await page.getByRole("button", { name: "Try one with me" }).click();
    await page.getByRole("heading", { name: /Half done/ }).waitFor();
    assert.ok(await page.locator(".steps li").count() >= 2);
    await page.locator(".option").nth(2).click();
    const check = page.getByRole("button", { name: "Check my answer" });
    assert.equal(await check.isDisabled(), true, "needs a confidence rating first");
    await page.getByRole("button", { name: "Fairly sure" }).click();
    await check.click();
    await page.locator(".feedback .verdict").waitFor();
    await page.getByRole("button", { name: "Continue" }).click();

    // Practice: answer correctly until mastered; handle reasons and text drills.
    let practised = 0;
    while (practised < 15) {
      if (await page.getByText("Skill unlocked", { exact: true }).count() || await page.getByRole("heading", { name: /Come back tomorrow/ }).count()) break;
      await page.locator(".drill").waitFor();
      if (await page.locator("textarea#answer").count()) {
        await page.fill("textarea#answer", "A specific number, when it was measured and by whom.");
      } else {
        // Pick the option the content marks correct.
        const stem = await page.locator(".stem").innerText();
        const correct = await page.evaluate(async ([s, f]) => {
          const m = await (await fetch(f)).json();
          const d = m.drills.find((x) => x.stem === s);
          return d.options.find((o) => o.correct).id;
        }, [stem, `content/${move.file}`]);
        await page.locator(`.option[data-id="${correct}"]`).click();
      }
      if (await page.locator("textarea#reason").count()) {
        assert.equal(await page.getByRole("button", { name: "Check my answer" }).isDisabled(), true);
        await page.fill("textarea#reason", "Because it is the only statement the others support.");
      }
      await page.getByRole("button", { name: "Certain" }).click();
      await page.getByRole("button", { name: "Check my answer" }).click();
      if (await page.getByRole("button", { name: "Mark my answer" }).count()) {
        await page.locator(".checklist input").nth(0).check();
        await page.locator(".checklist input").nth(1).check();
        await page.getByRole("button", { name: "Mark my answer" }).click();
      }
      await page.locator(".feedback .verdict").waitFor();
      assert.equal(await page.locator(".feedback .verdict").innerText(), "Right");
      await page.getByRole("button", { name: "Continue" }).click();
      practised++;
    }
    await page.getByText("Skill unlocked", { exact: true }).waitFor();
    if (move.id === "m1") { await page.waitForTimeout(600); await page.screenshot({ path: "/tmp/ctc-unlock.png" }); }
    assert.ok(practised >= 5 && practised <= 6, `${move.id} mastered after ${practised}`);
    results.push(`${move.id}: ${practised}`);
    // Unlocked without pressing Save, and extra practice still works afterwards.
    await page.goto(`http://localhost:${PORT}/#home`);
    await page.getByRole("link", { name: `Skill ${move.number}: ${move.title}, Unlocked` }).click();
    await page.getByRole("button", { name: "Practise more" }).click();
    await page.getByText("Extra practice 1 of 5").waitFor();
    await page.evaluate((id) => { const k = "ctc.v1", s = JSON.parse(localStorage[k]); s.moves[id].stage = "mission"; localStorage[k] = JSON.stringify(s); }, move.id);
    await page.reload();
    await page.getByText("Skill unlocked", { exact: true }).waitFor();
    await page.locator("#mission").check();
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("link", { name: `Skill ${move.number}: ${move.title}, Unlocked` }).waitFor();
  }

  async function takeCheck(hash, heading) {
    await page.goto(`http://localhost:${PORT}/#${hash}`);
    for (let i = 0; i < 12; i++) {
      // A refresh part-way through keeps the answers so far.
      if (i === 5) { await page.reload(); await page.getByText("· 6 of 12").waitFor(); }
      await page.locator(".option").first().click();
      await page.getByRole("button", { name: "Unsure", exact: true }).click();
      await page.getByRole("button", { name: i < 11 ? "Next" : "Finish", exact: true }).click();
    }
    await page.getByRole("heading", { name: heading }).waitFor();
    await page.getByLabel(/You got \d+ of 12/).waitFor();
    await page.getByRole("link", { name: "Review your 12 answers" }).click();
    await page.getByRole("heading", { name: "Your 12 answers" }).waitFor();
    assert.equal(await page.locator(".answer-card").count(), 12);
    await page.locator(".answer-strip a").nth(8).click();
    await page.getByRole("heading", { name: "Your 12 answers" }).waitFor();
    assert.ok(await page.locator("#q-9").evaluate((n) => Math.abs(n.getBoundingClientRect().top) < 200), "question number scrolls to its answer");
    await page.getByRole("link", { name: "Back to your results" }).last().click();
    await page.getByRole("heading", { name: heading }).waitFor();
  }

  const index = await (await fetch(`http://localhost:${PORT}/content/index.json`)).json();
  const results = [];
  await page.goto(`http://localhost:${PORT}/`);
  await page.getByRole("heading", { name: /skill, not a talent/ }).waitFor();
  await page.screenshot({ path: "/tmp/ctc-welcome.png" });
  await page.getByRole("button", { name: /more motivated students/ }).click();
  await page.getByText("Nice.").waitFor();
  await page.screenshot({ path: "/tmp/ctc-welcome-answered.png", fullPage: true });
  await page.getByRole("button", { name: "Keep going: start the course" }).click();
  await page.getByText("Starting check · 1 of 12").waitFor();
  // The full explanation stays one tap away.
  await page.goto(`http://localhost:${PORT}/#how`);
  await page.getByRole("heading", { name: "Critical thinking for everyday life, and for using AI." }).waitFor();
  await takeCheck("check-start", "Your starting point");
  for (const move of index.moves.filter((m) => m.available)) await walk(move);
  await page.goto(`http://localhost:${PORT}/`);
  await page.getByRole("link", { name: "Take the final check" }).waitFor();
  await takeCheck("check-end", "Then and now");
  assert.ok(await page.locator(".meter-pair", { hasText: "End" }).count() >= 4);
  await page.screenshot({ path: "/tmp/ctc-checks.png", fullPage: true });

  // Thinking with AI: eight cases, answered correctly, then the finish screen.
  await page.goto(`http://localhost:${PORT}/`);
  await page.getByRole("link", { name: /Thinking with AI/ }).click();
  const ai = await (await fetch(`http://localhost:${PORT}/content/ai-cases.json`)).json();
  for (const d of ai.drills) {
    await page.getByText(d.stem).waitFor();
    await page.locator(`.option[data-id="${d.options.find((o) => o.correct).id}"]`).click();
    if (await page.locator("textarea#reason").count()) await page.fill("textarea#reason", "Because it keeps my own judgement in charge.");
    await page.getByRole("button", { name: "Certain", exact: true }).click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    assert.equal(await page.locator(".feedback .verdict").innerText(), "Right");
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("heading", { name: "You've finished the AI cases" }).waitFor();

  // Progress page shows calibration and survives a reload.
  await page.goto(`http://localhost:${PORT}/#progress`);
  await page.getByRole("heading", { name: "Your progress" }).waitFor();
  await page.reload();
  await page.getByText(/cases answered, \d+ right/).waitFor();
  await page.screenshot({ path: "/tmp/ctc-progress.png" });

  assert.deepEqual(errors, []);
  const checkSent = sent.filter((d) => d.type === "check");
  assert.deepEqual(checkSent.map((d) => d.kind), ["start", "end"], "both check scores sent");
  assert.ok(checkSent.every((d) => d.total === 12 && d.answers.length === 12));
  assert.equal(typeof checkSent[1].startScore, "number", "final check carries the starting score");
  const answerSent = sent.filter((d) => d.type === "answer");
  assert.ok(answerSent.length > 20, "lesson answers sent");
  for (const d of answerSent) assert.deepEqual(Object.keys(d).sort(), ["chosen", "correct", "item", "source", "type"], "no extra fields such as typed reasons");
  console.log(`E2E passed. Practice drills to mastery: ${results.join(", ")}.`);
} finally {
  await browser.close();
  server.kill();
}
