import type { StarterKey } from '@/lib/party-starters'
import type { EventKind } from '@/lib/event-utils'

// Invitation wording for the maker at /tools/invitation-wording and the assistant tools at /mcp.
// {who}, {when} and {where} are replaced with what the host typed.

export const TONES = { warm: 'Warm', funny: 'Funny', short: 'Short' } as const
export type Tone = keyof typeof TONES

export type WordingOccasion = {
  name: string
  /** What {who} means for this occasion. */
  who: { label: string; example: string }
  kind: EventKind
  start?: StarterKey
  text: Record<Tone, string>
}

export const WORDINGS = {
  'kids-birthday': {
    name: 'Kids’ birthday',
    who: { label: 'Birthday kid', example: 'Maya' },
    kind: 'birthday',
    start: 'kids-birthday',
    text: {
      warm: '{who} is having a birthday, and it won’t feel like one without you. Come for cake, games and plenty of running around. {when} at {where}.',
      funny: '{who} is another year older and has invited you to watch the cake disappear. {when} at {where}. We supply the sugar, you take it home with you.',
      short: '{who}’s birthday party! {when}, {where}. Cake included.',
    },
  },
  'adult-birthday': {
    name: 'Adult birthday',
    who: { label: 'Birthday person', example: 'Sam' },
    kind: 'other',
    text: {
      warm: 'We’re getting together to celebrate {who}. Good food, old friends and a cake with far too many candles. {when} at {where}.',
      funny: '{who} is not getting older, just more expensive to insure. Help us celebrate anyway. {when} at {where}.',
      short: 'Drinks and cake for {who}’s birthday. {when}, {where}.',
    },
  },
  'baby-shower': {
    name: 'Baby shower',
    who: { label: 'Parents-to-be', example: 'Ana and Tom' },
    kind: 'shower',
    start: 'baby-shower',
    text: {
      warm: 'A little one is on the way! Join us to celebrate {who} with food, games and all the love a new family needs. {when} at {where}.',
      funny: 'One last party before bedtime means 7 PM. Celebrate {who} with cake and questionable advice. {when} at {where}.',
      short: 'Baby shower for {who}. {when}, {where}. We’d love to see you.',
    },
  },
  'dinner-party': {
    name: 'Dinner party',
    who: { label: 'Hosts', example: 'Lee and Jo' },
    kind: 'dinner',
    text: {
      warm: 'Come sit at our table. We’re cooking, and we’d love a long evening with you. {when} at {where}. With love, {who}.',
      funny: 'We’re trying a new recipe and we need witnesses. Dinner is {when} at {where}. Pizza is on standby. {who}',
      short: 'Dinner with {who}. {when}, {where}. Come hungry.',
    },
  },
  potluck: {
    name: 'Potluck',
    who: { label: 'Hosts', example: 'The Parks' },
    kind: 'dinner',
    start: 'potluck',
    text: {
      warm: 'Everyone brings a dish, everyone leaves full. Join {who} for a potluck, {when} at {where}. Homemade or store-bought, it all counts.',
      funny: 'Last time we had six pasta salads. This time there’s a list. Potluck with {who}, {when} at {where}.',
      short: 'Potluck with {who}. {when}, {where}. Reply, then pick a dish.',
    },
  },
  'game-night': {
    name: 'Game night',
    who: { label: 'Hosts', example: 'Kim' },
    kind: 'games',
    start: 'game-night',
    text: {
      warm: 'Snacks, a big table and good company. {who} would love to have you over for game night, {when} at {where}. Bring a favorite game or just yourself.',
      funny: 'You are formally challenged. {when} at {where}, hosted by {who}. The winner gets bragging rights and the loser does the dishes.',
      short: 'Game night with {who}. {when}, {where}. Snacks provided.',
    },
  },
  housewarming: {
    name: 'Housewarming',
    who: { label: 'Who moved', example: 'Noor and Max' },
    kind: 'other',
    text: {
      warm: 'We finally have the keys, and now we want our people in it. Come see the new place and warm it up with us. {when} at {where}. Love, {who}.',
      funny: 'New home, nine unopened boxes, one working lamp. Come and see it anyway. {when} at {where}. {who}',
      short: 'Housewarming with {who}. {when}, {where}. Drop in any time.',
    },
  },
  cookout: {
    name: 'Cookout or BBQ',
    who: { label: 'Hosts', example: 'The Riveras' },
    kind: 'other',
    text: {
      warm: 'The grill is on and there’s a chair with your name on it. Join {who} for a cookout, {when} at {where}. Kids and appetites welcome.',
      funny: '{who} bought a new grill and now it’s everyone’s problem. {when} at {where}. Sauce will be spilled.',
      short: 'Cookout with {who}. {when}, {where}. Bring sunscreen.',
    },
  },
  graduation: {
    name: 'Graduation',
    who: { label: 'Graduate', example: 'Zoe' },
    kind: 'other',
    text: {
      warm: '{who} did it! Join us to celebrate the graduate, the late nights and everything that comes next. {when} at {where}.',
      funny: '{who} has graduated, and nobody is more surprised than {who}. Come celebrate before the job hunt starts. {when} at {where}.',
      short: '{who} graduated! Celebrate with us. {when}, {where}.',
    },
  },
  'holiday-party': {
    name: 'Holiday party',
    who: { label: 'Hosts', example: 'The Nguyens' },
    kind: 'holiday',
    text: {
      warm: 'Before the year runs away from us, come spend an evening together. Warm food, bright lights and good people. {when} at {where}. Love, {who}.',
      funny: 'We untangled the lights, so this party has to happen. {when} at {where}. Ugly sweaters earn extra dessert. {who}',
      short: 'Holiday party with {who}. {when}, {where}. Come as you are.',
    },
  },
} satisfies Record<string, WordingOccasion>

export type WordingKey = keyof typeof WORDINGS
export const WORDING_KEYS = Object.keys(WORDINGS) as WordingKey[]
export const isWording = (k: unknown): k is WordingKey => typeof k === 'string' && Object.hasOwn(WORDINGS, k)

/** Extra lines hosts often struggle to word. */
export const EXTRAS = {
  gifts: { label: 'No gifts', text: 'No gifts, please. Having you there is enough.' },
  siblings: { label: 'Siblings welcome', text: 'Siblings are welcome, just tell us how many are coming.' },
  dropoff: { label: 'Drop-off party', text: 'Parents can drop off and come back at the end. Please leave a phone number.' },
  adults: { label: 'Adults only', text: 'We love your kids, but this one is for grown-ups.' },
  allergies: { label: 'Ask about allergies', text: 'Please tell us about any allergies when you reply.' },
  dish: { label: 'Bring a dish', text: 'Please bring something to share.' },
  plusone: { label: 'Plus-ones welcome', text: 'Bring someone along if you like, just let us know.' },
} as const
export type ExtraKey = keyof typeof EXTRAS
export const isExtra = (k: unknown): k is ExtraKey => typeof k === 'string' && Object.hasOwn(EXTRAS, k)

export type WordingInput = { who?: string; when?: string; where?: string; replyBy?: string; extras?: ExtraKey[] }

export function wordingFor(occasion: WordingKey, tone: Tone, input: WordingInput = {}) {
  const fill: Record<string, string> = {
    who: input.who?.trim() || '[name]',
    when: input.when?.trim() || '[date and time]',
    where: input.where?.trim() || '[place]',
  }
  const text = WORDINGS[occasion].text[tone].replace(/\{(who|when|where)\}/g, (_, k: string) => fill[k])
  const reply = input.replyBy?.trim()
  const all = [text, ...(input.extras ?? []).map((k) => EXTRAS[k].text), ...(reply ? [`Please reply by ${reply}.`] : [])].join(' ')
  // A sentence can start with whatever the host typed, such as "the Parks".
  return all.replace(/(^|[.!?] )(\p{Ll})/gu, (_, before: string, c: string) => before + c.toUpperCase())
}
