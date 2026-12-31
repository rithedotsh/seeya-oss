import { BINGO_PACKS, DIAL_SPECTRA, DOODLE_WORDS, LIKELY_PACKS, LIKELY_PROMPTS, QUIZ_PACKS, WHO_PACKS, ZINGER_PACKS, ZINGER_PROMPTS, type PromptPack } from '@/lib/games/content'
import { GAMES, MAX_PLAYERS, SECONDS, type GameKind } from '@/lib/games/engine'

// The page for each party game at /games/<slug>. Rules, timings and sample prompts come from the
// games themselves, so the pages can't drift from how the games really play.

export type GamePage = {
  slug: string
  /** Missing for Guess Who's the Baby, which starts from a party instead of a game room. */
  kind?: GameKind
  name: string
  emoji: string
  color: string
  /** Search result title and description. */
  title: string
  description: string
  h1: string
  lead: string
  howTo: string[]
  facts: { label: string; value: string }[]
  scoring: string
  samples: { title: string; note: string; items: string[] }
  tips: string[]
}

const questions = QUIZ_PACKS.reduce((n, p) => n + p.questions.length, 0)
const promptCount = (packs: PromptPack[]) => packs.reduce((n, p) => n + p.prompts.length, 0)
const inPacks = (packs: PromptPack[]) => `${promptCount(packs)} in ${packs.length} packs`
const players = (kind: GameKind) => {
  const min = GAMES[kind].minPlayers
  return min === 1 ? `1 to ${MAX_PLAYERS}` : `${min} to ${MAX_PLAYERS}`
}
const from = (kind: GameKind) => ({
  kind,
  name: GAMES[kind].title,
  emoji: GAMES[kind].emoji,
  color: GAMES[kind].color,
  howTo: GAMES[kind].howTo,
})

export const GAME_PAGES: GamePage[] = [
  {
    ...from('quiz'),
    slug: 'quiz-rush',
    title: 'Free trivia game for the TV, played on phones',
    description: `Quiz Rush is a free party trivia game. Questions show on your TV and up to ${MAX_PLAYERS} players answer on their phones. No app and no buzzers.`,
    h1: 'A free trivia game for the whole room',
    lead: 'Questions go up on the TV, everyone answers on their phone, and the fastest right answer scores the most.',
    facts: [
      { label: 'Players', value: players('quiz') },
      { label: 'Per question', value: `${SECONDS.quiz.play} seconds` },
      { label: 'Questions', value: `${questions} in ${QUIZ_PACKS.length} packs` },
    ],
    scoring: 'A right answer is worth 500 to 1,000 points, and it drops as the clock runs down. A wrong answer costs nothing.',
    samples: {
      title: 'Sample trivia questions',
      note: 'One from each pack. The TV shows four answers to choose from.',
      items: QUIZ_PACKS.flatMap((p) => p.questions.slice(2, 3).map((q) => q.q)),
    },
    tips: [
      'Start with the Mixed bag pack, so nobody feels out of their depth.',
      'Got more people than phones? Play in teams with one phone each.',
      'A 5-question round is a good warm-up while people are still arriving.',
    ],
  },
  {
    ...from('zingers'),
    slug: 'zingers',
    title: 'Funny write-and-vote party game for phones',
    description: `Zingers is a free party game where everyone writes a funny answer and the room votes. Play on your TV with phones, 3 to ${MAX_PLAYERS} players, no app.`,
    h1: 'The party game where the funniest answer wins',
    lead: 'Everyone gets the same prompt and writes their best line. The answers go up on the TV with no names, and the room votes.',
    facts: [
      { label: 'Players', value: players('zingers') },
      { label: 'Time to write', value: `${SECONDS.zingers.play} seconds` },
      { label: 'Prompts', value: inPacks(ZINGER_PACKS) },
    ],
    scoring: 'Each vote is worth 100 points, and the round’s favorite answer gets 250 more. You can’t vote for yourself.',
    samples: { title: 'Sample prompts', note: 'All family friendly. How far the answers go is up to your friends.', items: ZINGER_PROMPTS.slice(0, 10) },
    tips: [
      'Short answers win. Two words often beat a sentence.',
      'Read the answers out loud before voting. The delivery is half the joke.',
      'Best with five or more players, so there are enough answers to choose from.',
    ],
  },
  {
    ...from('likely'),
    slug: 'most-likely-to',
    title: 'Most Likely To: free online game with prompts',
    description: `Play Most Likely To on your TV with phones. ${promptCount(LIKELY_PACKS)} family-friendly prompts, live voting and scores for 3 to ${MAX_PLAYERS} players. Free, no app.`,
    h1: 'Most Likely To, with the votes on the TV',
    lead: 'A prompt shows up, everyone picks a person on their phone, and the TV reveals who the room chose.',
    facts: [
      { label: 'Players', value: players('likely') },
      { label: 'Per prompt', value: `${SECONDS.likely.play} seconds` },
      { label: 'Prompts', value: inPacks(LIKELY_PACKS) },
    ],
    scoring: 'You score 200 points when you pick the same person as most of the room.',
    samples: {
      title: 'Most likely to… prompts',
      note: 'Use these with or without a TV.',
      items: LIKELY_PROMPTS.slice(0, 16).map((p) => `Who’s most likely to ${p}?`),
    },
    tips: [
      'Great as a first game, because nobody has to know anything or be funny.',
      'Ask the winner of each round to defend themselves.',
      'Works best when people know each other a little.',
    ],
  },
  {
    ...from('dial'),
    slug: 'dial-it-in',
    title: 'Dial It In: a free one-clue guessing game',
    description: `One player gives a clue, everyone else guesses the spot on a scale. A free party game for the TV and phones, 2 to ${MAX_PLAYERS} players, no app.`,
    h1: 'One clue. One scale. How well do you know each other?',
    lead: 'One player sees a secret spot between two opposites, like Cold and Hot, and gives a short clue. Everyone else slides to where they think it is.',
    facts: [
      { label: 'Players', value: players('dial') },
      { label: 'Time for a clue', value: `${SECONDS.dial.clue} seconds` },
      { label: 'Scales', value: String(DIAL_SPECTRA.length) },
    ],
    scoring: 'The closer your guess, the more you score, up to 400 points. The clue-giver gets the room’s average, so a good clue helps everyone.',
    samples: { title: 'Sample scales', note: 'The secret spot can be anywhere between the two ends.', items: DIAL_SPECTRA.slice(0, 12).map(([a, b]) => `${a} ↔ ${b}`) },
    tips: [
      'Clues are better when they’re specific. “Gas station sushi” beats “bad food”.',
      'Let people argue out loud before they lock in a guess.',
      'Good for couples and small groups, since two players is enough.',
    ],
  },
  {
    ...from('doodle'),
    slug: 'doodle-dash',
    title: 'Free drawing and guessing game for TV and phones',
    description: `Doodle Dash is a free drawing game. Draw on your phone, it shows live on the TV, and everyone races to guess. 2 to ${MAX_PLAYERS} players, no app.`,
    h1: 'Draw on your phone. The room guesses on the TV.',
    lead: 'One player gets a secret word and draws it with a finger. The drawing appears on the TV as they go, and everyone races to guess it.',
    facts: [
      { label: 'Players', value: players('doodle') },
      { label: 'Per drawing', value: `${SECONDS.doodle.play} seconds` },
      { label: 'Words', value: String(DOODLE_WORDS.length) },
    ],
    scoring: 'Faster right guesses score more, up to 400 points. The artist earns 100 for each person who gets it, up to 500.',
    samples: { title: 'Easy things to draw', note: 'Borrow these for pen and paper too.', items: DOODLE_WORDS.slice(0, 24) },
    tips: [
      'No letters or numbers in the drawing. It’s funnier that way.',
      'Kids who can’t type yet can shout guesses for a grown-up to enter.',
      'Start with the big shape. Details can wait.',
    ],
  },
  {
    ...from('whosaid'),
    slug: 'who-said-it',
    title: 'Who Said It: a free get-to-know-you game',
    description: `Everyone answers a question in secret, then the room guesses who wrote what. A free party game for TV and phones, 3 to ${MAX_PLAYERS} players, no app.`,
    h1: 'Who said it? Find out how well you know the room',
    lead: 'Everyone answers the same question in secret. The answers come up on the TV with no names, and you guess who wrote each one.',
    facts: [
      { label: 'Players', value: players('whosaid') },
      { label: 'Time to answer', value: `${SECONDS.whosaid.play} seconds` },
      { label: 'Questions', value: inPacks(WHO_PACKS) },
    ],
    scoring: 'Guess right and you score 300. When someone guesses wrong about your answer, you score 100.',
    samples: {
      title: 'Sample icebreaker questions',
      note: 'These work around a table too, with slips of paper.',
      items: WHO_PACKS[0].prompts.slice(0, 12),
    },
    tips: [
      'A good opener when half the guests haven’t met yet.',
      'Answer honestly, but in a way that sounds like someone else.',
      'Try the “When we were kids” pack at a family party.',
    ],
  },
  {
    ...from('bingo'),
    slug: 'photo-bingo',
    title: 'Photo Bingo: a free party photo scavenger hunt',
    description: `A free photo scavenger hunt for parties. Each phone gets a bingo card of things to find and snap. 2 to ${MAX_PLAYERS} players, nothing to install.`,
    h1: 'Photo Bingo, a scavenger hunt for your party',
    lead: 'Every phone gets a card with nine things to find around the party. Snap a photo of each, and race to get three in a row.',
    facts: [
      { label: 'Players', value: players('bingo') },
      { label: 'Length', value: `${GAMES.bingo.lengths.join(', ')} minutes` },
      { label: 'Things to find', value: inPacks(BINGO_PACKS) },
    ],
    scoring: 'Each photo is worth 100 points and each line 200. The first player to get a line earns 500 more.',
    samples: { title: 'Photo scavenger hunt ideas', note: 'Print the list if you’d rather play on paper.', items: BINGO_PACKS[0].prompts.slice(0, 15) },
    tips: [
      'Play it early. It gets people talking to guests they don’t know.',
      'Ask before taking a photo of someone’s kids.',
      'Pick 5 minutes for a quick burst, or 20 to let it run in the background.',
    ],
  },
  {
    slug: 'guess-the-baby',
    name: 'Guess Who’s the Baby',
    emoji: '👶',
    color: '#ff9ec4',
    title: 'Guess Who’s the Baby: free baby photo game',
    description:
      'Guests send in baby photos, everyone guesses who’s who on their phone, and the TV does the reveal. A free game for baby showers and family parties.',
    h1: 'Guess who’s the baby, with your guests’ own photos',
    lead: 'Collect a baby photo from each guest before the party. On the night the TV shows the babies, everyone guesses on their phone, and then comes the reveal.',
    howTo: [
      'Make a party and open its Games tab. You get a link that collects baby photos.',
      'Guests upload one from their phone. No account needed.',
      'At the party, put the photos on the TV and everyone matches names to babies.',
      'Open the reveal and show the answers one at a time.',
    ],
    facts: [
      { label: 'Good for', value: 'Showers, birthdays, reunions' },
      { label: 'You need', value: 'One photo per guest' },
      { label: 'No phone?', value: 'Print the paper sheets' },
    ],
    scoring: 'Each right match counts, and the TV shows who knows everyone best.',
    samples: {
      title: 'What to send guests',
      note: 'Paste one of these with the photo link.',
      items: [
        'Got a baby photo of yourself? Send it here for a game at the party. The sillier, the better.',
        'Secret mission: upload a photo of you as a baby before Friday. Don’t show anyone!',
        'We’re playing Guess Who’s the Baby. Add your photo here, it takes a minute.',
      ],
    },
    tips: [
      'Ask for photos a week ahead. People have to call their parents.',
      'Pick photos with one baby and no names or dates in the frame.',
      'Keep it to one photo per person, so every baby has one right answer.',
    ],
  },
]

export function gamePageOf(slug: string) {
  return GAME_PAGES.find((g) => g.slug === slug)
}

export function gamePath(kind: GameKind) {
  return `/games/${GAME_PAGES.find((g) => g.kind === kind)?.slug ?? ''}`
}
