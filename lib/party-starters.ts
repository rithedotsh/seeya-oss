import type { EventKind } from '@/lib/event-utils'
import type { ThemeKey } from '@/lib/invite'
import { TEMPLATES } from '@/lib/templates'

// Ready-made parties. Each occasion page (/invitations/...) links to a new party with one of
// these already picked. Anything a starter leaves out comes from the template for its kind.

type Template = (typeof TEMPLATES)[EventKind]

export type Starter = Partial<Template> & {
  kind: EventKind
  theme: ThemeKey
  /** Filled in as the party's name. Left out when the host has to say whose party it is. */
  title?: string
  /** Start time and length in hours. */
  time: string
  hours: number
  /** Things guests can claim to bring. */
  bring?: { note: string; items: string[] }
}

const lastWeek = [
  { title: 'Nudge anyone who has not replied', offset: -5 },
  { title: 'Clear fridge and counter space', offset: -1 },
  { title: 'Clean up', offset: 0 },
  { title: 'Send thank-you messages', offset: 2 },
]

export const STARTERS = {
  'kids-birthday': { kind: 'birthday', theme: 'balloons', time: '14:00', hours: 2 },
  'baby-shower': { kind: 'shower', theme: 'balloons', time: '11:00', hours: 3 },
  'game-night': { kind: 'games', theme: 'confetti', time: '19:00', hours: 4, title: 'Game night' },
  potluck: {
    kind: 'dinner',
    theme: 'sparkle',
    accent: 'meadow',
    time: '17:00',
    hours: 4,
    title: 'Potluck',
    description: 'Bring a dish, take home leftovers. Reply first, then pick what you’re bringing from the list below.',
    questions: [{ id: 'dish', label: 'What’s in your dish? (nuts, dairy, meat…)', type: 'text', required: false }],
    bring: {
      note: 'Pick one so we don’t end up with six pasta salads.',
      items: [
        'Main dish',
        'Main dish (vegetarian)',
        'Green salad',
        'Pasta or potato salad',
        'Hot side',
        'Bread and butter',
        'Chips and dip',
        'Fruit',
        'Dessert',
        'Dessert (nut-free)',
        'Drinks for the kids',
        'Ice',
      ],
    },
    tasks: [
      { title: 'Send invites', offset: -14 },
      { title: 'Check the dish list for gaps', offset: -4 },
      { title: 'Buy plates, cups, napkins and labels', offset: -3 },
      { title: 'Find serving spoons, extension cords and trivets', offset: -1 },
      ...lastWeek,
    ],
    budget: [
      { category: 'Food', label: 'Your own dish', planned: 3000 },
      { category: 'Supplies', label: 'Plates, cups, napkins, dish labels', planned: 2000 },
    ],
    menu: [
      { name: 'Drinks', unit: 'cups', perAdult: 2, perKid: 2 },
      { name: 'Plates', unit: 'plates', perAdult: 2, perKid: 1 },
    ],
  },
  'new-years-eve': {
    kind: 'holiday',
    theme: 'fireworks',
    accent: 'cobalt',
    time: '20:00',
    hours: 5,
    title: 'New Year’s Eve party',
    description: 'Food, games and a countdown at midnight. Stay for the fireworks or slip out after dinner, both are fine.',
    questions: [
      {
        id: 'stay',
        label: 'Staying for midnight?',
        type: 'choice',
        options: ['Of course', 'We’ll see', 'Leaving early'],
        required: false,
      },
      { id: 'song', label: 'One song for the playlist', type: 'text', required: false },
    ],
    tasks: [
      { title: 'Send invites', offset: -21 },
      { title: 'Buy noisemakers, hats and sparkling drinks', offset: -5 },
      { title: 'Make the playlist from everyone’s songs', offset: -2 },
      { title: 'Test the countdown and games on the TV', offset: -1 },
      ...lastWeek,
    ],
    menu: [
      { name: 'Mini sliders', unit: 'sliders', perAdult: 2, perKid: 1 },
      { name: 'Snack plates', unit: 'servings', perAdult: 2, perKid: 1 },
      { name: 'Midnight toast', unit: 'glasses', perAdult: 1, perKid: 1 },
      { name: 'Dessert bites', unit: 'pieces', perAdult: 3, perKid: 2 },
    ],
  },
} satisfies Record<string, Starter>

export type StarterKey = keyof typeof STARTERS

export function isStarter(key: unknown): key is StarterKey {
  return typeof key === 'string' && Object.hasOwn(STARTERS, key)
}

/** The full party a starter makes, with its kind's template filling the gaps. */
export function starterOf(key: StarterKey): Starter & Template {
  const starter: Starter = STARTERS[key]
  return { ...TEMPLATES[starter.kind], ...starter }
}
