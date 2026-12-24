# Think It Through (working title)

Critical thinking you can play. Five short games each teach one question to ask, by putting
you in a situation where not asking it costs you something. Then a mixed level with no labels,
practice rounds, and two things to share with a friend.

Live at https://playthinkitthrough.app. Cloudflare Pages publishes `main` there. Two redirect rules in the
Cloudflare account ("Bulk Redirects") send the first address, `critical-thinking-course-8c7.pages.dev`, and `www.` to it.

## Run it

No build step and no dependencies. Serve the folder and open it:

```bash
python3 -m http.server 8080   # then open http://localhost:8080
```

## Check it

```bash
npm run check   # quality rules for the practice rounds, and the design standard
npm test        # practice picker, share links, score counter
npm run e2e     # plays every game on a phone-sized screen (needs Playwright)
```

GitHub runs all three on every pull request (`.github/workflows/test.yml`). Merge only when they pass.

`node tests/e2e.mjs some-folder` also saves a picture of each screen.

## Layout

- `js/main.js` shows one screen at a time, chosen by the address after `#`
- `js/ui.js` pieces every game shares; `js/games/` one file per game
- `js/practice-picker.js`, `js/trap-code.js` and `js/score.js` logic with no page access, tested in Node
- `js/store.js` progress in the browser, and the anonymous score counter
- `js/timer.js` how long someone spends deciding; `js/challenge.js` the link that gives a friend the same cases
- `content/rounds.json` cases for practice and level 2, grouped by the game whose question they need (level 2 is played five at a time, in order)
- `js/send.js` the phone's share menu; `js/social.js` the homepage's row of share buttons (plain links, no network code)
- `js/games/tools.js` the five tools those cases are played with
- `functions/` the score counter and the private results page (Cloudflare Pages Functions)
- `css/style.css` every style, built on the named values at the top
- `docs/design.md` the design standard. Read it before changing how anything looks or reads.
- `docs/formats.md` what makes each game work, ideas for new ones, and the template. Read it before adding a game or a round.
- `scripts/check-design.mjs` fails when the styles leave the standard; `tests/e2e.mjs` measures contrast and tap sizes on every screen
- `scripts/make-images.mjs` redraws the link picture and icon

## Rules the games follow

- The player decides before anything is revealed, and there's no single button that solves it.
- A wrong pick explains itself and leaves the question open.
- Each game ends with new cases and no hints. The idea is named only after it has been used.
- Practice uses the hands, not a list of answers: ask people, stretch a sign, dive, pull blocks, fix a message.
- Some claims hold up, so doubting everything loses.
- Results show what was right and wrong, with the answer.
- The score is two numbers, traps caught and honest ones trusted, never one. Only the first try at a case
  counts. The last case in the "How would they know?" game isn't scored, because it marks how far you checked.
- Time is shown after a set, never during it, and it never changes the score. It stops while the page is hidden.
- "How sure are you?" comes after someone commits and before the answer. It never changes the score.
- Nothing needs knowledge of a particular country.

## Privacy

Progress stays in the learner's browser. The score counter stores the date, which question,
which option and whether it was right. Each visit also gets one row saying how far it got, how long
it lasted and which link it came from (`/linkedin`, or `?from=linkedin`), under a random number that is never stored
on the device. After a day or two the rows become daily totals and are deleted (`db/fold.js`), so
nothing about a single visit is kept. "Don't count me" on the About page stops all of it. That
follows the UK regulator's rules for [statistics without a consent
banner](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/).
The tables are in `db/schema.sql`. The course never sends typed text: a "Caught in the wild"
card is drawn on the device, and a sign sent to a friend is three choices packed into the link.
A challenge link holds which cases were played, how many were right, and the time taken.

## The first version

The lesson-based course this replaced is in the history up to commit `a4c67bf`. Its saved
progress (`ctc.v1` in the browser) is read once and never changed.
