# Think It Through (working title)

A hands-on critical thinking course for everyday life and AI use. Learners practise
one "move" at a time: a cold case, a solved example, a half-solved example, then drills
with feedback on every option until they get four of their last five right.

The course design, research basis and launch plan live in the project's plan document.

## Run it

No build step and no dependencies. Serve the folder and open it:

```bash
python3 -m http.server 8080   # then open http://localhost:8080
```

## Check it

```bash
node scripts/check-content.mjs   # content quality rules (fails on any breach)
node --test tests/engine.test.mjs   # lesson logic
node tests/e2e.mjs               # walks move 1 on a phone-sized screen (needs Playwright)
```

## Layout

- `content/` one data file per move, plus `index.json` listing the moves
- `js/engine.js` lesson logic with no DOM, so it can be tested in Node
- `js/app.js` screens; all course text is set as text, never as HTML
- `scripts/check-content.mjs` the machine-checkable quality rules
- `tests/` engine tests and the browser walkthrough

## Content rules the checker enforces

One right answer; feedback of a real sentence on every option; 3 to 5 options;
case text under 80 words; 15% to 30% of cases sound (nothing wrong); every
difficulty level present; right answers spread across positions; the right answer
the longest option in no more than 40% of drills; a source on any real-world case.

Whether an answer is truly the best one is checked by people and a blind solve,
not by this script.

Progress is stored only in the learner's browser.
