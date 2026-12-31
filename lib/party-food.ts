// How much food and drink a party needs. Used by the calculator at /tools/party-food-calculator and
// by the assistant tools at /mcp. Amounts come from published guides, listed in FOOD_SOURCES.

export const FOOD_SOURCES = [
  { name: 'Instacart pizza calculator', href: 'https://company.instacart.com/ideas/pizza-calculator', used: 'Pizza: 3 slices an adult, 1 or 2 a child' },
  { name: 'Homebody Eats food quantity guide', href: 'https://homebodyeats.com/food-quantity-guide/', used: 'Tacos, burgers, hot dogs, sandwiches, bites, chips, cake and ice' },
  { name: 'Crazy for Crust party guide', href: 'https://www.crazyforcrust.com/?p=50061', used: 'Drinks: 2 in the first hour, then 1 an hour' },
]

type Food = {
  name: string
  /** What one of them is called, for one and for many. */
  unit: [string, string]
  adult: number
  kid: number
  /** How it is bought: "3 pizzas (8 slices each)". */
  pack?: { of: number; name: [string, string]; note: string }
}

export const MAINS = {
  pizza: { name: 'Pizza', unit: ['slice', 'slices'], adult: 3, kid: 1.5, pack: { of: 8, name: ['large pizza', 'large pizzas'], note: '8 slices each' } },
  tacos: { name: 'Tacos', unit: ['taco', 'tacos'], adult: 3, kid: 2 },
  burgers: { name: 'Burgers', unit: ['burger', 'burgers'], adult: 1.5, kid: 1 },
  hotdogs: { name: 'Hot dogs', unit: ['hot dog', 'hot dogs'], adult: 2, kid: 1 },
  sandwiches: { name: 'Sandwiches', unit: ['sandwich', 'sandwiches'], adult: 1.5, kid: 1 },
  bites: { name: 'Appetizer bites', unit: ['bite', 'bites'], adult: 6, kid: 4 },
} satisfies Record<string, Food>

export type MainKey = keyof typeof MAINS
export const isMain = (k: unknown): k is MainKey => typeof k === 'string' && Object.hasOwn(MAINS, k)

const SIDES: Food[] = [
  { name: 'Chips', unit: ['ounce', 'ounces'], adult: 4, kid: 3 },
  // The guides give one cup a person. Half of that for kids is our own guess.
  { name: 'Fruit and vegetables', unit: ['cup', 'cups'], adult: 1, kid: 0.5 },
  { name: 'Cake', unit: ['slice', 'slices'], adult: 1, kid: 1 },
]

export type FoodLine = { name: string; amount: number; unit: string; buy: string | null }
export type PartySize = { adults: number; kids: number; hours: number; main: MainKey }

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = typeof n === 'string' && n.trim() ? Number(n) : typeof n === 'number' ? n : NaN
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback
}

/** Cleans up numbers from a form or a link. */
export function readPartySize(raw: { adults?: unknown; kids?: unknown; hours?: unknown; main?: unknown }): PartySize {
  return {
    adults: clamp(raw.adults, 0, 500, 12),
    kids: clamp(raw.kids, 0, 500, 8),
    hours: clamp(raw.hours, 1, 12, 3),
    main: isMain(raw.main) ? raw.main : 'pizza',
  }
}

const line = (f: Food, { adults, kids }: PartySize): FoodLine => {
  const amount = Math.ceil(f.adult * adults + f.kid * kids)
  const packs = f.pack && Math.ceil(amount / f.pack.of)
  return {
    name: f.name,
    amount,
    unit: f.unit[amount === 1 ? 0 : 1],
    buy: f.pack && packs ? `${packs} ${f.pack.name[packs === 1 ? 0 : 1]} (${f.pack.note})` : null,
  }
}

export function partyFood(size: PartySize): FoodLine[] {
  const people = size.adults + size.kids
  const drinks = people * (size.hours + 1)
  return [
    line(MAINS[size.main], size),
    ...SIDES.map((f) => line(f, size)),
    { name: 'Drinks', amount: drinks, unit: drinks === 1 ? 'drink' : 'drinks', buy: null },
    { name: 'Ice', amount: people, unit: people === 1 ? 'pound' : 'pounds', buy: null },
  ]
}

export const foodText = (size: PartySize) =>
  [`Food for ${size.adults} adults and ${size.kids} kids, ${size.hours} ${size.hours === 1 ? 'hour' : 'hours'}:`, ...partyFood(size).map((l) => `- ${l.name}: ${l.amount} ${l.unit}${l.buy ? `, so ${l.buy}` : ''}`)].join('\n')
