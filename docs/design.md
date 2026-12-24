Think It Through is a wall of posters. Every claim in the game is a poster someone wants you to believe, and playing means peeling it back to see what's behind it. The wall is quiet so the posters can be loud.

This is the standard for everything a player sees: the site, shared pictures, links and videos. The values live at the top of `css/style.css`, and that file wins if this page and the code ever disagree.

## The five rules

1. **Calm wall, bold posters.** Strong colour belongs to posters and to the one thing to tap next. Everything else is `wall`, `paper` and `ink`.
2. **Colour means something.** Each game owns one colour. Yellow carries on. Pink sends something to someone. A colour is never there for decoration.
3. **One next step.** A screen has at most one yellow button. Anything else is an answer, a pink button or an underlined link.
4. **The player decides first.** Nothing is explained, coloured in or marked before they commit.
5. **Anyone can read it.** Words are at least 7:1 against what's behind them, and anything you tap is at least 44px tall.

## Colour

| Use                                        | Value                              |
| ------------------------------------------ | ---------------------------------- |
| The page                                   | `wall`                             |
| Cards, speech, the sheet at the bottom     | `paper`                            |
| Words, borders, a chosen option            | `ink`                              |
| Placeholders and ruled-out answers only    | `ink-soft`                         |
| The button that carries on                 | `go`, on its base `go-base`        |
| Anything that leaves the game for a friend | `send`, on its base `send-base`    |
| Something right, something wrong           | `right` with a ✓, `wrong` with a ✗ |
| A claim that turned out honest             | `holds`                            |

Each game has a poster colour and a pale partner. The pale one is for things to tap or read near the poster.

| Game         | Question                          | Poster  | Pale         |
| ------------ | --------------------------------- | ------- | ------------ |
| 1. The shop  | What's the least this could mean? | `shop`  | `shop-pale`  |
| 2. The crowd | What else is different?           | `crowd` | `crowd-pale` |
| 3. The dive  | How would they know?              | `dive`  | `dive-pale`  |
| 4. The tower | What has to be true?              | `gap`   | `gap-pale`   |
| 5. The AI    | Did the question pick the answer? | `ask`   | `ask-pale`   |

- `shop` is the only colour dark enough to need white words. In lists and on buttons it swaps to `shop-pale`, so all five carry `ink`.
- In level 2 the claim sits on plain `paper`, because nobody has said which question it needs.
- Never tell people something with colour alone. Right and wrong always carry a mark, and a chosen option turns solid.
- In the crowd game a shirt is `go` for yes and `shop` for no. They differ in lightness as well as hue, so colour-blind players can tell them apart.
- Two borrowed colours are allowed: "Traps caught" on the score page uses `crowd`, and the facts under the tower use `ask`.
- The look is light only. There is no dark version.

## Type

Two typefaces, both free to use and served from our own site.

- **Sofia Sans Extra Condensed, 900**, is the poster voice: claims, questions, titles, big numbers and the main button. Never for a sentence people need to read slowly.
- **Sofia Sans** is for reading: 400 for text, 600 for answers and supporting numbers, 800 for emphasis and labels. No other weights.

| Reading size    | Where                                        |
| --------------- | -------------------------------------------- |
| 14px `small`    | Labels above text, the names of skills       |
| 16px `support`  | Hints, results, short choices                |
| 17px `body`     | Text and answers                             |
| 18px `lead`     | The instruction under a claim, introductions |
| 20px `question` | The question at the top of the sheet         |

| Poster size | Small phone to desktop | Where                                           |
| ----------- | ---------------------- | ----------------------------------------------- |
| `d-hero`    | 53 to 84px             | The first poster on the homepage                |
| `d-title`   | 38 to 72px             | The homepage title, sale signs, the shared card |
| `d-screen`  | 35 to 60px             | The title of any other screen                   |
| `d-claim`   | 33 to 54px             | Claims, homepage headings                       |
| `d-long`    | 28 to 42px             | Claims over 95 letters, what a source says      |
| `d-score`   | 68px                   | The two score numbers                           |
| `d-poster`  | 38px                   | Small posters, averages, prices                 |
| `d-card`    | 28px                   | Card headings, the main button                  |
| `d-unit`    | 24px                   | "of 12" after a number                          |

Sentence case everywhere, and never all capitals.

## Space and shape

- **Spacing** is 4, 8, 12, 16, 20, 24 or 40px. 8 between things to tap, 12 to 16 inside a card, 20 at the edge of the screen, 40 between sections.
- **Corners** are `r-mark` (4px) for small marks, `r-control` (10px) for controls inside a card, `r-card` (14px) for cards, posters and answers, `r-sheet` (22px) for the bottom sheet, and `r-pill` for the main button.
- **Tilt** is 0.6 degrees, on posters only. Alternate left and right in a list. Nothing you read for longer than a line is tilted.
- **Lift** is one soft shadow under posters. The bottom sheet has its own. Plain cards have none.
- **Width**: content is at most 680px wide, and a main button at most 480px.

## How a screen is built

1. A bar with "← Home" on the left and where you are on the right ("Round 2 of 3").
2. The claim, as a poster in the game's colour.
3. One short instruction, with what to do in bold.
4. The thing to play with.
5. A white sheet at the bottom with the question, the answers or the yellow button.

The sheet is always where the next step is, so a thumb never has to look for it. It keeps 40px clear at the bottom for Safari's floating bar.

## The games on the homepage

- The next game to play is one big poster. The others are small, two to a row, and any of them can be opened.
- A folded corner means "peel this". Only the first poster on the page has one.
- A play triangle means "this opens a game". The big poster adds what you do there, in two to four words ("Run the shop"). It is `ink`, or `paper` on `shop`, never yellow, so the page still has one yellow button.
- A played game turns to `paper`, moves to the end, keeps a corner of its colour and shows its question.

## Movement

| Speed | Use                                        |
| ----- | ------------------------------------------ |
| 0.09s | A button sinking onto its base             |
| 0.25s | Something fading or being sent home        |
| 0.45s | A bar growing, a block sliding out         |
| 0.7s  | A poster peeling, the water getting deeper |

Movement shows cause and effect: you pull a block, the tower falls. Nothing moves just to get attention, except the play button's one hop after the first poster is peeled. When someone's phone asks for less motion, nothing animates.

## Words

Write the way you'd explain it to a friend who has never studied this.

- Short, everyday words. Give the proper name for an idea only after someone has used it, once, in bold ("Researchers call that a **confounder**").
- Say what was right and why. "✗ Not quite" is fine. Never tease and never scold.
- Buttons say what happens: "Ask the AI", "Pull it out", "Next: ask an AI". Not "Submit" or "OK".
- Nothing that needs knowledge of one country. Prices are in dollars.
- Use curly quotes, contractions and ✓ or ✗. No emoji and no exclamation marks, except when a character is talking.
- Never claim more than we know. No invented player numbers, reviews or badges.

One word for each idea:

| Say                                     | Not                        |
| --------------------------------------- | -------------------------- |
| game (the first five)                   | lesson, module, exercise   |
| round (one turn in practice or level 2) | case, drill, test          |
| quick rounds                            | practice session           |
| question (the five you keep)            | tool, framework, technique |
| trap                                    | trick question, fallacy    |
| honest, or holds up                     | straight, legit, valid     |
| your score                              | grade, IQ, level           |

## Rules for a game

- The player acts with their hands: ask, stretch, dive, pull, cut. Never a page of answers to pick from.
- They decide before anything is revealed, and no single button solves it.
- Always tapping the first thing must not finish a game.
- A wrong pick explains itself and leaves the question open.
- About a third of claims hold up, so doubting everything loses.
- The game's question is named at the end, after it has been used, and is never shown earlier on another screen.
- It ends with new claims and no hints, then shows what was right and what was wrong, with the answer.
- Time is shown afterwards and never changes a score.

## People and pictures

- People are flat paper cut-outs: one skin colour and a shade of it, one hair colour, one plain top, dot eyes, a small smile. No outlines and no gradients.
- Use the friends we have before drawing someone new: Maya, Sam, Leo and Priya in the games, and Omar, Mei, Lena and Kofi in the rounds. Lena and Kofi share Priya's and Leo's drawings.
- Skin and hair vary across the group, and nobody's look is tied to being right or wrong.
- Icons are simple shapes in `ink`, 2.4 to 3px thick with round ends. The share sign always goes with the pink button.
- A poster on the homepage shows what you handle in that game: the things on sale, the crowd, the diver, the tower, the chat. It never gives away the question. The drawings are in `js/games/pictures.js`.
- There is no logo. The name is set in plain Sofia Sans 800. The icon is a "?" on `go`.
- Link pictures are 1200 by 630: the name and title on `wall`, a stack of posters beside them.

## Adding or changing something

1. Look for a piece that already does the job. If one is close, use it as it is.
2. If you need a new one, build it from the named values. A new value needs a reason written here.
3. Check it at 320px and 390px wide and on a desktop, with a keyboard, and with less motion turned on.
4. Run `npm run check` and `npm run e2e`.

The checks fail on a colour, type size, corner, space or speed that isn't on this page, on styles nothing uses, on words under 7:1 and on anything you tap that is under 44px tall. Links inside a sentence are the one exception to the 44px rule. They can't judge tone, tilt or whether a screen feels calm, so look at it too.
