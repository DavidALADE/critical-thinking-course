# The game formats

A **format** is the part of a game that stays the same when the story changes: one question, and one thing you do with your hands to answer it. The shop with the sale sign is a game. "Push a promise as far as its words allow" is the format, and it works just as well on hotel rooms or phone plans.

Players never see the word. To them it's a game, a round and a question. We use "format" between ourselves, so new games and rounds stay true to what makes each one work.

This page has the five formats that are live, five new ones to choose from, and the test any other idea has to pass. How everything looks and reads is in the design standard (`docs/design.md`).

## What every format shares

1. **One question.** If two formats could end with the same question, one of them goes.
2. **The action is the thinking.** Doing the move with your hands has to be the same as asking the question. If the action could be swapped for a list of answers, it isn't a format yet.
3. **Something runs out.** Two questions, two dives, two checks. A limit makes people choose, and choosing is the skill.
4. **They commit, then they see.** In rounds they also say how sure they are, before anything is revealed.
5. **It has an honest version.** About a third of rounds hold up, and they have to look just like the traps.
6. **Guessing fails.** Always doubting, always trusting or tapping the first thing must not do well.
7. **It works on an AI answer** as well as on an advert, a post or a friend.
8. **It explains itself in one sentence** under the claim.

## The five live formats

"Keep" is what makes the format work. "Change freely" is everything a new round can alter. The rules marked ✓ are checked by `npm run check` for every round.

### 1. The shop: What's the least this could mean?

- **Skill:** reading the exact words.
- **Use it for:** promises, offers and signs.
- **What you do:** play the sneaky owner. On each line, pick the worst deal that still keeps the sign true.
- **What stops you:** go one step too far and the sign becomes a lie.
- **You win a round by:** getting every line right, and saying whether the sign leaves room for a trick.
- **In the first game:** you're the shopper who feels cheated first, then the shopkeeper who does the cheating.
- **Keep:** ✓ two or three lines with two or three settings each. ✓ The best deal never breaks the sign. ✓ On at least one line the worst deal does break it, so "always pick the worst" fails.
- **Change freely:** what's being sold or promised, the settings, the prices.
- **It has strayed if:** the trick depends on small print the player can't see.

### 2. The crowd: What else is different?

- **Skill:** spotting hidden differences.
- **Use it for:** two groups that got different results.
- **What you do:** pick a question, have everyone in both groups answer it at once, and find what else sets the groups apart.
- **What runs out:** in rounds you get two questions from a choice of three. In the first game you can ask all three.
- **You win a round by:** saying correctly whether the claim looks fair or something else explains it.
- **In the first game:** you also send people home until both groups match, and watch the gap close.
- **Keep:** two groups of six. ✓ Exactly one question that matters. ✓ In a trap, that question fully explains the numbers. ✓ In an honest round, all three answers match across the groups.
- **Change freely:** who the people are, what was measured, the three questions.
- **It has strayed if:** the hidden difference is something the player couldn't find by asking.

### 3. The dive: How would they know?

- **Skill:** tracing a claim to its source.
- **Use it for:** posts, news and "studies show".
- **What you do:** dive to the people who would really know, then cross out the words they don't back up.
- **What runs out:** air for two of the three sources.
- **You win a round by:** crossing out exactly the right words, or none if it all holds up.
- **In the first game:** you go down three levels, from a post to a real study, and the post loses words on the way.
- **Keep:** ✓ three sources, and one of them measured it or decided it. ✓ Only words in the post can be wrong. ✓ Nothing is wrong in an honest round.
- **Change freely:** the post, who the sources are, how many words fall.
- **It has strayed if:** you have to know the subject already to tell which source to trust.

### 4. The tower: What has to be true?

- **Skill:** spotting assumptions.
- **Use it for:** plans, advice, and anything with a "so" in it.
- **What you do:** pull out every block the idea can stand without.
- **What stops you:** pull one it needs, and it falls.
- **You win a round by:** leaving only what's needed, without a fall.
- **In the first game:** you test Leo's plan, then find the cheapest way to check the two blocks holding it up.
- **Keep:** ✓ three blocks, each with a "Suppose…" that tests it. ✓ In an honest round nothing is needed, and the idea stands on its facts. A needed block is truly needed: "enough customers stay", never "no customers leave".
- **Change freely:** the plan, the fact underneath, the blocks.
- **It has strayed if:** a block is about whether the idea is nice, and not whether it follows.

### 5. The AI: Did the question pick the answer?

- **Skill:** asking without leading.
- **Use it for:** messages to an AI, surveys, and questions to friends.
- **What you do:** keep or cut each line of a message, send it, and watch the answer change.
- **What stops you:** cut too little and the AI just agrees. Cut too much and it has nothing to go on.
- **You win a round by:** getting an honest, useful answer the first time you send it.
- **In the first game:** you send the opposite message to the same AI and watch it switch sides.
- **Keep:** ✓ three or four lines, and each one either pushes or is needed. ✓ An honest message has nothing to cut. The AI replies are made up, and the site says so.
- **Change freely:** who's asking, what about, how hard they push.
- **It has strayed if:** the lesson becomes "how to write prompts". It's about not fooling yourself.

## Where we've already strayed

Writing this down showed four places where the live games don't meet our own rules. None is broken, and none has been changed yet.

| Where | What's off | The fix I'd make |
| --- | --- | --- |
| The end of games 1, 4 and 5 | The last three claims are answered from a list. Our rule says never a page of answers. | End on three rounds in the game's own format. They already exist for practice. |
| Crowd rounds | The verdict is one of two answers, so a guess is right half the time. Always saying "something else" gets 8 of the 12 right. | After the verdict, make the player tap the question that showed it. |
| AI in the rounds | Outside game 5, none of the 48 practice rounds is about an AI. Level 2 has three in 15. | Write AI rounds for the other four formats. |
| Tower rounds | When the tower falls, the round ends before "How sure are you?", so those misses are missing from the sureness results. | Ask before the first pull. |

## Five new formats

These are ideas. The first has a preview at `#day` that nothing links to, and the rest aren't built. Each one teaches a question the first five don't. The research behind each says why the skill is worth teaching. It doesn't prove that our game teaches it.

They're in the order I'd build them.

### 6. The day out: What if this bit's wrong?

- **Skill:** choosing what to check.
- **Why we need it:** game 5 teaches people to ask an AI well. Nothing yet teaches them what to do with the answer. Checking every line isn't realistic, and checking nothing is how people get caught.
- **What you do:** an AI has planned Mei's day. For each line, choose "Check it" or "Go with it". Then the day plays out.
- **What runs out:** time for two checks.
- **You win a round by:** checking exactly the lines that would cost money, spoil the day or can't be undone. Whether the AI happened to be right doesn't count, because that's luck.
- **A trap:** "The last train home is at 11:40." "The café does great cake." "The boat tickets can be refunded." "The park is pretty in the evening." The train and the refund need checking.
- **An honest one:** "Ideas for a rainy afternoon: bake bread, build a den, learn a card trick." If one is a dud, nothing is lost, so use it as it is.
- **Also works on:** a friend's directions, a recipe, a form you're about to sign.
- **Checks to build in:** three or four lines, each with what happens if it's wrong. No more than two that hurt. None in an honest round.
- **Biggest risk:** what counts as "hurts" can feel like opinion. Two people should sort each round's lines without seeing the answers, and any they disagree on gets rewritten.
- **Research:** in a randomised study of 400 people, warnings and similar nudges cut how much people relied on an AI, but mostly by making them use good advice less too ([Bo and others](https://arxiv.org/html/2412.15584v2)). That's a reason to teach choosing, not general distrust.

### 7. The door: What would prove me wrong?

- **Skill:** testing your own idea.
- **Why we need it:** the first five test what other people say. This one tests what you already believe.
- **What you do:** Kofi is sure the automatic door only opens for people in red coats. He's seen it three times. Dress the next visitor, send them up to the door, and see.
- **What runs out:** two visitors. You're told that either one thing opens it, or it opens for everyone.
- **You win a round by:** saying what really opens it, after sending visitors who could tell you.
- **A trap:** everyone Kofi saw had a red coat, and the door opens for anyone. Send more red coats and he looks right every time. You only find out by sending someone without one.
- **An honest one:** it's the staff door, and it really does only open for red coats.
- **Also works on:** "the chatbot only helps if you say please", a lucky mug, "the dog only barks at the postman".
- **Checks to build in:** a script tries every pair of visitors. At least one pair must settle the answer, and a pair that only repeats what Kofi saw must not. For the example above, 12 of the 28 possible pairs settle it.
- **Biggest risk:** someone can guess after one lucky visitor. Winning should need the right answer and two visitors that prove it.
- **Research:** this is a playable version of a well-known experiment. In one study with 120 people, 78% of those trained to think in opposites found the hidden rule, against 37% of the rest ([Branchini and others, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10219317)).

### 8. The seats: Out of how many?

- **Skill:** seeing the real size of a number.
- **Why we need it:** it was in the first course plan and never made it into a game. "Doubles", "halves" and "50% more" are everywhere, and none of the five catches them.
- **What you do:** a headline says "Twice as many parcels arrive late with this courier." There are 100 seats, one for each parcel. Fill in how many you think are late, for each courier.
- **What runs out:** you can ask for one real number.
- **You win a round by:** asking for the number that settles it, filling the seats correctly, and making the right choice for Omar, who can pay $50 more for the other courier. Each late parcel costs him $10.
- **A trap:** it goes from 1 late parcel to 2. One extra costs him $10, so paying $50 is a waste.
- **An honest one:** the same headline, but it goes from 20 to 40. Twenty extra cost him $200, so it's worth paying.
- **Also works on:** a percentage an AI gives you with no total, "9 out of 10 customers", a pay rise in percent.
- **Checks to build in:** the headline is true in both versions, and the sums make one choice clearly better.
- **Biggest risk:** it can feel like a maths test. Whole seats only, and never a sum the player has to do alone.
- **Research:** a review of 35 studies found that risks put as "cut by half" seem larger and persuade more than the same facts as plain numbers ([Cochrane](https://www.cochrane.org/evidence/CD006776_using-different-statistical-formats-presenting-health-information)).

### 9. The stage: Who's missing?

- **Skill:** noticing who you aren't shown.
- **Why we need it:** in the crowd, both groups are in front of you. Here one group isn't there, and nobody mentions it.
- **What you do:** a course puts eight smiling people on stage: "All 8 of our graduates got a job!" Choose who to call out from behind the curtain, and watch the number change.
- **What runs out:** one call, from three groups.
- **You win a round by:** calling the group that was left out, then setting the sign to the true number.
- **A trap:** 32 more people started the course and dropped out, and 4 of them found a job. The true sign is "12 of the 40 who started".
- **An honest one:** "18 of the 20 people who started got a job." Call the two who didn't, and the sign is already right.
- **Also works on:** reviews, success stories, "everyone I know", the examples an AI chooses to give you.
- **Checks to build in:** the numbers add up, and only one of the three groups changes or confirms the sign.
- **Biggest risk:** it sits close to the crowd. If players mix the two up in testing, this becomes a harder kind of crowd round instead.
- **Research:** in experiments, many people judged only by what they were shown, and never thought about what was missing. A simple hint to think about it cut the mistake by about 40% on average ([Enke](https://benjamin-enke.com/pdf/What_you_see.pdf)).

### 10. The scales: Would I see this anyway?

- **Skill:** weighing clues.
- **Why we need it:** people collect clues that fit and stop there. A clue that would be there either way tells you nothing.
- **What you do:** a teacher says an AI wrote Lena's essay. Take each clue and put it on the scales, or drop it in the bin if you'd see it anyway. Then see which way they tip.
- **What runs out:** nothing. The hard part is binning clues that feel convincing.
- **You win a round by:** putting every clue in the right place.
- **A trap:** no spelling mistakes, long words, handed in early. A careful student does all three, so the scales stay level and you can't tell.
- **An honest one:** the first line of the essay says "Here's a more formal version of your essay." You'd hardly ever see that otherwise.
- **Also works on:** "my flatmate ate my cake", a personality quiz that "really gets me", a scam message that looks official.
- **Checks to build in:** three or four clues. In a trap none counts, and in an honest round at least one does. Clues that count are sorted the same way by two people.
- **Biggest risk:** it's the hardest idea of the ten, so it belongs last.
- **Research:** when people look for more evidence, they tend to look for more about their first idea, and not how the same clue would look under the other one ([Anderson and Doherty, 2023](https://link.springer.com/10.3758/s13421-023-01502-7)).

## How new formats join

- **Not before launch.** The five are a complete set, and we don't know yet where players stop. Wait until about 50 people have visited, then decide.
- **One at a time.** Build one, let people play it, and keep it only if they can use its question on a new claim without a hint.
- **As a second set.** The homepage, "Your questions" and level 2 all say five. Ten questions to choose from is too many on a phone, so new formats get their own wall and their own mixed level.
- **Each needs its own colour**, chosen when it's built and added to the design standard. Until then ideas are drawn on plain `paper`.

## The template

Copy this for any new format. If a line can't be filled in, it isn't ready.

| Line | What to write |
| --- | --- |
| Name | The place or thing, in two words |
| Question | What the player keeps, in seven words or fewer |
| Skill | What it trains, in plain words |
| Gap | What none of the other formats catches |
| Use it for | The kind of claim it fits |
| What you do | One sentence, with the action in bold |
| What runs out, or stops you | The limit that makes people choose |
| You win a round by | Something a computer can mark, with one right answer |
| A trap | A full example |
| An honest one | A full example that looks the same at first |
| An AI one | The same action on an AI answer |
| Guess rate | What always doubting, always trusting and tapping first would each score |
| Checks to build in | What makes a round unfair, written as rules |
| Biggest risk | How it could fail, and how we'd know |
| Research | What supports teaching this skill, and what it doesn't prove |

## Ideas we turned down

- **The mirror: Would I say the same if it were my side?** You judge a foul by your team, and later the same foul by the other team. It's powerful once, but people see it coming the second time, so it can't carry a dozen rounds. It could make a good one-off or something to share.
- **The third door: What else could I do?** Good for "now or never" offers. There's rarely one right answer, so we couldn't mark it fairly.
- **Name that trick.** Matching claims to names like "straw man" is the list of fallacies this course was made to avoid.
