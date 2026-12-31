import type { EventKind } from '@/lib/event-utils'

// Hand-picked party themes for the Plan page: a mood board (colors, textures, vibe words),
// decor, food and activities. Each food idea can go straight on the menu and each decor idea
// straight on the to-do list. Free, offline and works the same in every Seeya install.

export type IdeaFood = { name: string; unit: string; perAdult: number; perKid: number }

export type PartyTheme = {
  id: string
  kind: Exclude<EventKind, 'other'>
  name: string
  blurb: string
  /** Four colors, darkest last: background, main, accent, ink. */
  palette: [string, string, string, string]
  /** CSS pattern for the mood board's texture tile. */
  pattern: 'dots' | 'stripes' | 'checks' | 'waves'
  words: [string, string, string, string]
  decor: string[]
  food: IdeaFood[]
  activities: string[]
  tip: string
  /** The invite theme that goes with it, if there is one. */
  invite?: string
}

export const PARTY_THEMES: PartyTheme[] = [
  // Kids' birthdays
  {
    id: 'jungle-safari',
    invite: 'jungle-safari',
    kind: 'birthday',
    name: 'Jungle safari',
    blurb: 'Leaves, animal prints and a little adventure in the backyard.',
    palette: ['#eef5e1', '#5b8c3a', '#f2a541', '#22311b'],
    pattern: 'waves',
    words: ['Wild', 'Leafy', 'Explorer', 'Roar'],
    decor: [
      'Green streamers hung like vines in doorways',
      'Paper palm leaves on the walls',
      'Stuffed animals hiding around the house',
      'Binoculars from toilet paper rolls as favors',
      'Animal print plates and napkins',
    ],
    food: [
      { name: 'Ants on a log (celery, peanut butter, raisins)', unit: 'pieces', perAdult: 1, perKid: 2 },
      { name: 'Animal crackers', unit: 'handfuls', perAdult: 0.5, perKid: 1 },
      { name: 'Banana "monkey" pops', unit: 'pops', perAdult: 0.5, perKid: 1 },
      { name: 'Jungle juice (lemonade with fruit)', unit: 'cups', perAdult: 1, perKid: 2 },
      { name: 'Sliders', unit: 'sliders', perAdult: 2, perKid: 1 },
    ],
    activities: ['Safari hunt for hidden toy animals', 'Animal charades', 'Face painting stripes and spots'],
    tip: 'Hide the toy animals before guests arrive and keep a count so none get lost.',
  },
  {
    id: 'space-mission',
    invite: 'space-mission',
    kind: 'birthday',
    name: 'Space mission',
    blurb: 'Blast off with planets, stars and glow-in-the-dark everything.',
    palette: ['#14143a', '#7b5cff', '#ffd23f', '#f5f3ff'],
    pattern: 'dots',
    words: ['Cosmic', 'Glow', 'Rockets', 'Countdown'],
    decor: [
      'Glow-in-the-dark stars on the ceiling',
      'Planet balloons (paint dots on round balloons)',
      'Cardboard box rocket for photos',
      'Fairy lights and a dimmed room',
      'Foil "launch pad" table runner',
    ],
    food: [
      { name: 'Star-shaped sandwiches', unit: 'pieces', perAdult: 1, perKid: 2 },
      { name: 'Planet cake pops', unit: 'pops', perAdult: 1, perKid: 1 },
      { name: 'Galaxy popcorn', unit: 'cups', perAdult: 0.5, perKid: 1 },
      { name: 'Moon rock cookies', unit: 'cookies', perAdult: 1, perKid: 2 },
      { name: 'Rocket fuel punch', unit: 'cups', perAdult: 1, perKid: 2 },
    ],
    activities: ['Countdown balloon launch', 'Astronaut training obstacle course', 'Glow stick dance party'],
    tip: 'Glow sticks double as decor and favors. Hand them out when the lights go down.',
  },

  // Dinner parties
  {
    id: 'tuscan-table',
    kind: 'dinner',
    name: 'Tuscan table',
    blurb: 'Long table, candles, olive branches and food passed family style.',
    palette: ['#f6efe4', '#a4673f', '#7a8450', '#2f2419'],
    pattern: 'stripes',
    words: ['Rustic', 'Candlelit', 'Olive', 'Linen'],
    decor: [
      'Linen runner down the middle of the table',
      'Mismatched candlesticks at different heights',
      'Olive or eucalyptus branches as a centerpiece',
      'Lemons in a bowl for color',
      'Handwritten place cards on kraft tags',
    ],
    food: [
      { name: 'Bruschetta', unit: 'pieces', perAdult: 3, perKid: 1 },
      { name: 'Burrata with tomatoes', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Baked pasta', unit: 'servings', perAdult: 1.25, perKid: 0.75 },
      { name: 'Focaccia', unit: 'slices', perAdult: 2, perKid: 1 },
      { name: 'Tiramisu', unit: 'servings', perAdult: 1, perKid: 0.5 },
    ],
    activities: ['Pass-the-plate family style service', 'Wine or soda tasting flight', 'Toast round: one story each'],
    tip: 'Light the candles 10 minutes before guests arrive so the room already glows.',
  },
  {
    id: 'taco-night',
    invite: 'taco-night',
    kind: 'dinner',
    name: 'Taco night',
    blurb: 'Build-your-own bar, bright colors and zero plating stress.',
    palette: ['#fff3e0', '#e85d3f', '#2bb3a3', '#3a1f14'],
    pattern: 'checks',
    words: ['Fiesta', 'Colorful', 'Hands-on', 'Lime'],
    decor: [
      'Papel picado banner over the food',
      'Bright striped tablecloth',
      'Mini cacti or succulents as centerpieces',
      'Chalkboard sign labeling each topping',
      'Mason jars for drinks and cutlery',
    ],
    food: [
      { name: 'Tortillas', unit: 'tortillas', perAdult: 3, perKid: 2 },
      { name: 'Seasoned chicken or beans', unit: 'cups', perAdult: 0.5, perKid: 0.25 },
      { name: 'Guacamole', unit: 'cups', perAdult: 0.25, perKid: 0.1 },
      { name: 'Chips and salsa', unit: 'handfuls', perAdult: 2, perKid: 1 },
      { name: 'Churros', unit: 'churros', perAdult: 1, perKid: 1 },
    ],
    activities: ['Salsa taste-off', 'Build the weirdest taco contest', 'Playlist where each guest adds a song'],
    tip: 'Set the bar in the order people build: tortillas, filling, toppings, sauces.',
  },
  {
    id: 'moody-supper',
    invite: 'candlelit-supper',
    kind: 'dinner',
    name: 'Moody supper club',
    blurb: 'Dark florals, deep colors and a slow, grown-up evening.',
    palette: ['#2b2233', '#8c2f4b', '#d4a373', '#f7efe6'],
    pattern: 'waves',
    words: ['Velvet', 'Low light', 'Jewel tones', 'Slow'],
    decor: [
      'Dark tablecloth or bare wood table',
      'Burgundy and plum flowers in small vases',
      'Taper candles in brass holders',
      'Printed menu at each seat',
      'A jazz or soul playlist on low',
    ],
    food: [
      { name: 'Cheese and charcuterie board', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Roast chicken with herbs', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Roasted root vegetables', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Chocolate pots de crème', unit: 'pots', perAdult: 1, perKid: 1 },
      { name: 'Signature cocktail or mocktail', unit: 'glasses', perAdult: 2, perKid: 1 },
    ],
    activities: ['Question cards at each place setting', 'Blind taste test of dark chocolate', 'Swap seats for dessert'],
    tip: 'Print the menu even if it is three lines. Guests love knowing what is coming.',
  },

  // Baby showers
  {
    id: 'garden-tea',
    invite: 'garden-tea',
    kind: 'shower',
    name: 'Garden tea party',
    blurb: 'Florals, pastel china and little sandwiches.',
    palette: ['#fdf6f0', '#f2b5c4', '#a8c69f', '#4a3b3f'],
    pattern: 'dots',
    words: ['Floral', 'Pastel', 'Dainty', 'Sunlit'],
    decor: [
      'Thrifted mismatched teacups as vases',
      'Flower wall or hanging floral garland',
      'Lace or gingham tablecloth',
      'Tiered cake stands for treats',
      'Diaper "cake" centerpiece',
    ],
    food: [
      { name: 'Finger sandwiches', unit: 'pieces', perAdult: 4, perKid: 2 },
      { name: 'Scones with jam and cream', unit: 'scones', perAdult: 1.5, perKid: 1 },
      { name: 'Macarons', unit: 'pieces', perAdult: 2, perKid: 1 },
      { name: 'Fruit tart', unit: 'slices', perAdult: 1, perKid: 1 },
      { name: 'Iced tea and lemonade', unit: 'cups', perAdult: 2, perKid: 2 },
    ],
    activities: ['Advice-for-the-parents cards', 'Guess the baby food', 'Decorate onesies'],
    tip: 'Ask everyone to bring a teacup. It becomes decor and a keepsake.',
  },
  {
    id: 'little-cloud',
    invite: 'little-cloud',
    kind: 'shower',
    name: 'Little cloud',
    blurb: 'Soft blues and whites, fluffy clouds and calm.',
    palette: ['#f4f8fc', '#a9c9e8', '#f7d488', '#34495e'],
    pattern: 'waves',
    words: ['Dreamy', 'Soft', 'Airy', 'Gentle'],
    decor: [
      'White balloons clustered like clouds',
      'Cotton wool clouds hanging on fishing line',
      'Gold star confetti on the tables',
      'Pale blue napkins folded as clouds',
      'Raining-love sign with hanging paper drops',
    ],
    food: [
      { name: 'Cloud meringues', unit: 'pieces', perAdult: 2, perKid: 2 },
      { name: 'Mini quiches', unit: 'pieces', perAdult: 2, perKid: 1 },
      { name: 'Blueberry yogurt parfaits', unit: 'cups', perAdult: 1, perKid: 1 },
      { name: 'Cotton candy', unit: 'cones', perAdult: 0.5, perKid: 1 },
      { name: 'Sparkling lemonade', unit: 'cups', perAdult: 2, perKid: 2 },
    ],
    activities: ['Wishes for baby on paper clouds', 'Baby photo guessing game', 'Book instead of a card'],
    tip: 'Seeya has a baby photo guessing game in the Games tab. It fits this theme well.',
  },
  {
    id: 'oh-baby-boho',
    kind: 'shower',
    name: 'Boho blooms',
    blurb: 'Dried flowers, rattan and warm neutrals.',
    palette: ['#f5ede1', '#c98b6b', '#b7a57a', '#3d2f26'],
    pattern: 'stripes',
    words: ['Earthy', 'Pampas', 'Cozy', 'Natural'],
    decor: [
      'Pampas grass in tall vases',
      'Macramé or rattan backdrop',
      'Floor cushions and blankets for a lounge corner',
      'Terracotta pots with succulents as favors',
      'Neutral balloon garland with dried flowers tucked in',
    ],
    food: [
      { name: 'Grazing board', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Veggie wraps', unit: 'halves', perAdult: 2, perKid: 1 },
      { name: 'Honey cake', unit: 'slices', perAdult: 1, perKid: 1 },
      { name: 'Granola cups', unit: 'cups', perAdult: 1, perKid: 1 },
      { name: 'Herbal iced tea', unit: 'cups', perAdult: 2, perKid: 1 },
    ],
    activities: ['Plant-a-succulent favor station', 'Name suggestions jar', 'Polaroid guestbook'],
    tip: 'Dried flowers last for weeks, so they can go home with the parents after.',
  },

  // Holiday gatherings
  {
    id: 'cozy-winter',
    invite: 'cozy-winter',
    kind: 'holiday',
    name: 'Cozy winter cabin',
    blurb: 'Plaid, pine and warm drinks by the fire.',
    palette: ['#f3ede4', '#a83232', '#2f5d50', '#2a211b'],
    pattern: 'checks',
    words: ['Plaid', 'Pine', 'Fireside', 'Warm'],
    decor: [
      'Buffalo plaid throws on the sofa',
      'Pine branches and pinecones on the table',
      'String lights in mason jars',
      'Hot cocoa bar with toppings',
      'Candles in every window',
    ],
    food: [
      { name: 'Hot cocoa', unit: 'mugs', perAdult: 1.5, perKid: 1.5 },
      { name: 'Slow-cooker chili', unit: 'bowls', perAdult: 1, perKid: 0.5 },
      { name: 'Cornbread', unit: 'squares', perAdult: 1.5, perKid: 1 },
      { name: 'Gingerbread cookies', unit: 'cookies', perAdult: 2, perKid: 2 },
      { name: 'Mulled cider', unit: 'cups', perAdult: 2, perKid: 1 },
    ],
    activities: ['White elephant gift swap', 'Cookie decorating', 'Holiday movie in pajamas'],
    tip: 'Set a gift swap price limit on the invite so nobody guesses.',
  },
  {
    id: 'new-year-sparkle',
    invite: 'fireworks',
    kind: 'holiday',
    name: 'Midnight sparkle',
    blurb: 'Black, gold and glitter for a countdown to remember.',
    palette: ['#14121c', '#d4af37', '#e8e3f0', '#fffaf0'],
    pattern: 'dots',
    words: ['Glitter', 'Gold', 'Countdown', 'Cheers'],
    decor: [
      'Gold and black balloons with a clock balloon',
      'Sequin table runner',
      'Countdown clock on the TV',
      'Photo booth with hats, tiaras and noisemakers',
      'Fairy lights draped over everything',
    ],
    food: [
      { name: 'Mini sliders', unit: 'sliders', perAdult: 2, perKid: 1 },
      { name: 'Shrimp cocktail', unit: 'pieces', perAdult: 4, perKid: 1 },
      { name: 'Cheese puffs (gougères)', unit: 'pieces', perAdult: 3, perKid: 2 },
      { name: 'Chocolate-dipped strawberries', unit: 'pieces', perAdult: 2, perKid: 2 },
      { name: 'Bubbly or sparkling juice', unit: 'glasses', perAdult: 2, perKid: 1 },
    ],
    activities: ['Resolutions in a jar, read next year', 'Year-in-review trivia', 'Noisemaker countdown at midnight'],
    tip: 'For kids, run a "noon year" countdown so they get the moment too.',
  },
  {
    id: 'harvest-table',
    invite: 'harvest-table',
    kind: 'holiday',
    name: 'Harvest table',
    blurb: 'Pumpkins, warm oranges and a big shared meal.',
    palette: ['#faf1e4', '#d9772b', '#8a9a5b', '#3b2a1e'],
    pattern: 'stripes',
    words: ['Golden', 'Gathered', 'Grateful', 'Spiced'],
    decor: [
      'Mini pumpkins and gourds down the table',
      'Kraft paper runner where guests write what they are thankful for',
      'Wheat or dried leaves in vases',
      'Amber glass candle holders',
      'Wooden crates as risers for dishes',
    ],
    food: [
      { name: 'Roast turkey or squash', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Mashed potatoes', unit: 'scoops', perAdult: 1.5, perKid: 1 },
      { name: 'Roasted Brussels sprouts', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Pumpkin pie', unit: 'slices', perAdult: 1, perKid: 1 },
      { name: 'Apple cider', unit: 'cups', perAdult: 2, perKid: 2 },
    ],
    activities: ['Gratitude round at the table', 'Pie tasting vote', 'Leaf rubbing craft for kids'],
    tip: 'Ask guests to bring one side each. List them in the menu so there are no doubles.',
  },

  // Game nights
  {
    id: 'retro-arcade',
    invite: 'retro-arcade',
    kind: 'games',
    name: 'Retro arcade',
    blurb: 'Neon colors, pixel snacks and high scores.',
    palette: ['#1a1033', '#ff3cac', '#2bd2ff', '#f9f871'],
    pattern: 'checks',
    words: ['Neon', 'Pixel', 'High score', 'Loud'],
    decor: [
      'Neon tape on the walls in pixel shapes',
      'Colored LED bulbs in the lamps',
      'Leaderboard on a whiteboard',
      'Coin jar for tokens and prizes',
      'Checkered tablecloth',
    ],
    food: [
      { name: 'Pizza', unit: 'slices', perAdult: 3, perKid: 2 },
      { name: 'Candy buffet', unit: 'scoops', perAdult: 1, perKid: 2 },
      { name: 'Nachos', unit: 'plates', perAdult: 0.5, perKid: 0.25 },
      { name: 'Soda floats', unit: 'floats', perAdult: 1, perKid: 1 },
      { name: 'Pixel rice crispy treats', unit: 'squares', perAdult: 1, perKid: 2 },
    ],
    activities: ['Seeya party games on the TV', 'Tournament bracket', 'Prize for the lowest score too'],
    tip: 'Seeya Games runs on the TV with phones as controllers. No consoles needed.',
  },
  {
    id: 'murder-mystery',
    kind: 'games',
    name: 'Murder mystery',
    blurb: 'Dress up, dim the lights and find out who did it.',
    palette: ['#1f1b16', '#7d1d1d', '#c9a227', '#efe6d5'],
    pattern: 'stripes',
    words: ['Suspense', 'Vintage', 'Clues', 'Candlelight'],
    decor: [
      'Crime scene tape across a doorway',
      'Old books, magnifying glasses and keys as table props',
      'Character name cards for each guest',
      'Red roses and candles',
      'An "evidence board" with string and photos',
    ],
    food: [
      { name: 'Deviled eggs', unit: 'halves', perAdult: 2, perKid: 1 },
      { name: 'Meatballs on toothpicks', unit: 'pieces', perAdult: 4, perKid: 2 },
      { name: 'Red velvet cupcakes', unit: 'cupcakes', perAdult: 1, perKid: 1 },
      { name: 'Poison apple punch', unit: 'cups', perAdult: 2, perKid: 2 },
      { name: 'Cheese straws', unit: 'pieces', perAdult: 3, perKid: 2 },
    ],
    activities: ['Assign characters a week before', 'Clue reveal every 30 minutes', 'Best costume vote'],
    tip: 'Send each guest their character through a reminder message so they can dress up.',
  },
  {
    id: 'cozy-board-games',
    invite: 'game-night',
    kind: 'games',
    name: 'Cozy board games',
    blurb: 'Blankets, snacks within reach and a stack of games.',
    palette: ['#f7f0e3', '#e07a5f', '#3d405b', '#81b29a'],
    pattern: 'dots',
    words: ['Snug', 'Snacky', 'Friendly', 'Competitive'],
    decor: [
      'Games stacked as a centerpiece',
      'Snack bowls at every table so play never stops',
      'Floor cushions and throws',
      'Warm lamps instead of overheads',
      'Scoreboard on a mirror with a dry-erase marker',
    ],
    food: [
      { name: 'Snack mix', unit: 'cups', perAdult: 1, perKid: 1 },
      { name: 'Grilled cheese bites', unit: 'pieces', perAdult: 3, perKid: 2 },
      { name: 'Veggie and dip platter', unit: 'servings', perAdult: 1, perKid: 0.5 },
      { name: 'Brownies', unit: 'squares', perAdult: 1, perKid: 1 },
      { name: 'Tea, coffee and cocoa', unit: 'mugs', perAdult: 2, perKid: 1 },
    ],
    activities: ['One quick game, one long game, one party game', 'Losers pick the next game', 'Teams by drawing cards'],
    tip: 'Pick finger foods that are not greasy, so the cards stay clean.',
  },

  // Kept last on purpose
  {
    id: 'rainbow-confetti',
    invite: 'rainbow-party',
    kind: 'birthday',
    name: 'Rainbow confetti',
    blurb: 'Every color at once. Cheap, cheerful and impossible to get wrong.',
    palette: ['#fff4d6', '#ff6b6b', '#4ecdc4', '#2d2a32'],
    pattern: 'dots',
    words: ['Bright', 'Messy fun', 'Sprinkles', 'Balloons'],
    decor: [
      'Balloon arch in five colors by the front door',
      'Paper streamers twisted across the ceiling',
      'Confetti tablecloth (kraft paper and stickers)',
      'Number balloon for the birthday age',
      'Photo corner with a tinsel curtain',
    ],
    food: [
      { name: 'Rainbow fruit skewers', unit: 'skewers', perAdult: 1, perKid: 2 },
      { name: 'Mini pizzas', unit: 'pieces', perAdult: 2, perKid: 2 },
      { name: 'Sprinkle cupcakes', unit: 'cupcakes', perAdult: 1, perKid: 1.5 },
      { name: 'Popcorn cups', unit: 'cups', perAdult: 0.5, perKid: 1 },
      { name: 'Juice boxes', unit: 'boxes', perAdult: 0, perKid: 2 },
    ],
    activities: ['Balloon pop with tiny prizes inside', 'Freeze dance', 'Decorate-your-own cupcake station'],
    tip: 'Buy one big bag of mixed balloons instead of themed packs. Half the price, same effect.',
  },
]

/** Themes for an event kind. "Something else" shows them all. */
export function themesFor(kind: string) {
  const own = PARTY_THEMES.filter((t) => t.kind === kind)
  return own.length ? own : PARTY_THEMES
}

/** Due date for a decor task: three days before the party, but never before today. */
export function decorDueDate(partyDay: string, today: string) {
  const d = new Date(`${partyDay}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 3)
  const due = d.toISOString().slice(0, 10)
  return due < today ? today : due
}
