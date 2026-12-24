// The five questions the course teaches, one per game, in the order they're played, and the idea behind
// each. Every screen takes its wording from here, so the question and skill someone is given after a
// game are the ones they meet again in practice and level 2.
export const SKILLS = {
  shop: {
    question: "What’s the least this could mean?",
    name: "Reading the exact words",
    why: "A sentence can be true and still give you the wrong idea. Words like “up to” only promise the best case, and you fill in the rest yourself. They’re often called <strong>weasel words</strong>.",
    example: "“Results in as little as 7 days.” If one person saw results in 7 days, that’s true. Yours could take a year.",
    hear: "“up to”, “from”, “can”, “as little as”",
    remind: "Find the worst deal the words still allow. That’s all they promise.",
    holds: "Some promises are exact, and there’s nothing left to stretch. You can take those at their word.",
  },
  crowd: {
    question: "What else is different?",
    name: "Spotting hidden differences",
    why: "When two groups get different results, something else about the people may be the real reason. Researchers call that a <strong>confounder</strong>.",
    example: "“Children who have music lessons get better grades.” Their families may also be paying for tutors. The lessons might not be the reason.",
    hear: "“People who do this do better”",
    remind: "Two groups got different results. Before you believe the reason you’re given, look for something else that’s different about them.",
    holds: "If the two groups are alike in the ways that matter, it’s fair to give the claim some trust.",
  },
  dive: {
    question: "How would they know?",
    name: "Tracing a claim to its source",
    why: "A claim can grow each time it’s retold. The people who measured it or decided it are the <strong>primary source</strong>, so go to them.",
    example: "“The concert’s cancelled!” says a friend of a friend. The venue’s own page says it’s moved to Sunday.",
    hear: "“Scientists say”, “studies show”, “I heard that”",
    remind: "Go to whoever measured it or decided it. Keep only the words they back up.",
    holds: "When the people who’d know say the same thing, you can pass it on.",
  },
  gap: {
    question: "What has to be true?",
    name: "Spotting assumptions",
    why: "An <strong>assumption</strong> is something an argument needs but doesn’t say. People often don’t notice they’re making one. If it’s wrong, the argument falls.",
    example: "“That café is always full, so the food must be good.” That only works if people go for the food. It might just be cheap, or the only place open.",
    hear: "“so”, “that means”, “obviously”",
    remind: "Look for what the argument needs but doesn’t say. Leave out anything it can do without.",
    holds: "Sometimes nothing is missing. If the facts are true, the ending has to be true too.",
  },
  ask: {
    question: "Did the question pick the answer?",
    name: "Asking without leading",
    why: "A <strong>leading question</strong> hints at the answer it wants. People lean towards it, and AIs can too, so you just hear your own view again.",
    example: "“You liked the film, didn’t you?” Most friends will say yes. Ask “What did you think of it?” and you’ll find out.",
    hear: "“Tell me why…”, “Explain why…”",
    remind: "Take out the words that hint at the answer you want. Keep the facts.",
    holds: "A plain question that gives the facts is fine as it is.",
  },
};
export const GAMES = Object.keys(SKILLS);
export const FIRST = GAMES[0];

// The five questions as buttons, each in its game's colour. `data-k` is the question's place in GAMES.
export const questionButtons = () => GAMES.map((g, k) => `<button type="button" class="on-ink c-${g}" data-k="${k}">${SKILLS[g].question}</button>`).join("");

// After a case goes wrong: the idea again, in a line. A claim that held up needs the other half of it.
export const reminder = (game, sound) => `<p class="idea"><strong>${SKILLS[game].name}.</strong> ${sound ? SKILLS[game].holds : SKILLS[game].remind}</p>`;
