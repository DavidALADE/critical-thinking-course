# Think It Through (working title)

Critical thinking you can play. Five short games each teach one question to ask, by putting
you in a situation where not asking it costs you something. Then a mixed level with no labels,
practice rounds, and two things to share with a friend.

## Run it

No build step and no dependencies. Serve the folder and open it:

```bash
python3 -m http.server 8080   # then open http://localhost:8080
```

## Check it

```bash
npm run check   # quality rules for the practice rounds
npm test        # practice picker, share links, score counter
npm run e2e     # plays every game on a phone-sized screen (needs Playwright)
```

GitHub runs all three on every pull request (`.github/workflows/test.yml`). Merge only when they pass.

`node tests/e2e.mjs some-folder` also saves a picture of each screen.

## Layout

- `js/main.js` shows one screen at a time, chosen by the address after `#`
- `js/ui.js` pieces every game shares; `js/games/` one file per game
- `js/practice-picker.js` and `js/trap-code.js` logic with no page access, tested in Node
- `js/store.js` progress in the browser, and the anonymous score counter
- `content/rounds.json` cases for practice and level 2, grouped by the game whose question they need (level 2 is played five at a time, in order)
- `js/games/tools.js` the five tools those cases are played with
- `functions/` the score counter and the private results page (Cloudflare Pages Functions)
- `scripts/make-images.mjs` redraws the link picture and icon

## Rules the games follow

- The player decides before anything is revealed, and there's no single button that solves it.
- A wrong pick explains itself and leaves the question open.
- Each game ends with new cases and no hints. The idea is named only after it has been used.
- Practice uses the hands, not a list of answers: ask people, stretch a sign, dive, pull blocks, fix a message.
- Some claims hold up, so doubting everything loses.
- Results show what was right and wrong, with the answer.
- Nothing needs knowledge of a particular country.

## Privacy

Progress stays in the learner's browser. The score counter stores the date, which question,
which option and whether it was right. Each visit also gets one row saying how far it got, how long
it lasted and which link it came from (`?from=linkedin`), under a random number that is never stored
on the device. After a day or two the rows become daily totals and are deleted (`db/fold.js`), so
nothing about a single visit is kept. "Don't count me" on the About page stops all of it. That
follows the UK regulator's rules for [statistics without a consent
banner](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/).
The tables are in `db/schema.sql`. The course never sends typed text: a "Caught in the wild"
card is drawn on the device, and a sign sent to a friend is three choices packed into the link.

## The first version

The lesson-based course this replaced is in the history up to commit `a4c67bf`. Its saved
progress (`ctc.v1` in the browser) is read once and never changed.
