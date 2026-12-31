import type { EventKind } from '@/lib/event-utils'
import type { Question } from '@/lib/db/schema'

type Template = {
  description: string
  accent: string
  questions: Question[]
  tasks: { title: string; offset: number }[]
  budget: { category: string; label: string; planned: number }[]
  menu: { name: string; unit: string; perAdult: number; perKid: number }[]
}

const commonTasks = [
  { title: 'Finalize guest list', offset: -28 },
  { title: 'Send invites', offset: -21 },
  { title: 'Nudge anyone who has not replied', offset: -12 },
  { title: 'Confirm final headcount', offset: -8 },
  { title: 'Shopping run', offset: -2 },
  { title: 'Set up the house', offset: -1 },
  { title: 'Clean up', offset: 0 },
  { title: 'Send thank-you messages', offset: 3 },
]

export const TEMPLATES: Record<EventKind, Template> = {
  birthday: {
    description:
      'Come celebrate with cake, games and lots of running around. Little siblings are welcome!',
    accent: 'tangerine',
    questions: [],
    tasks: [
      ...commonTasks,
      { title: 'Order the cake', offset: -14 },
      { title: 'Book entertainment', offset: -30 },
      { title: 'Buy favors and decorations', offset: -10 },
      { title: 'Safety prep: gate stairs, cover outlets, clear breakables', offset: -1 },
      { title: 'Charge camera, set up a photo spot', offset: -1 },
    ],
    budget: [
      { category: 'Food', label: 'Food and snacks', planned: 25000 },
      { category: 'Food', label: 'Cake', planned: 8000 },
      { category: 'Decor', label: 'Balloons and decorations', planned: 6000 },
      { category: 'Entertainment', label: 'Performer or activity', planned: 25000 },
      { category: 'Favors', label: 'Favor bags', planned: 5000 },
    ],
    menu: [
      { name: 'Pizza slices', unit: 'slices', perAdult: 2, perKid: 1 },
      { name: 'Fruit platter', unit: 'servings', perAdult: 1, perKid: 1 },
      { name: 'Juice boxes', unit: 'boxes', perAdult: 0, perKid: 2 },
      { name: 'Cake', unit: 'slices', perAdult: 1, perKid: 1 },
    ],
  },
  dinner: {
    description: 'A relaxed evening of good food and conversation.',
    accent: 'berry',
    questions: [],
    tasks: [...commonTasks, { title: 'Plan the menu', offset: -10 }, { title: 'Pick up wine', offset: -1 }],
    budget: [
      { category: 'Food', label: 'Groceries', planned: 20000 },
      { category: 'Drinks', label: 'Wine and drinks', planned: 10000 },
      { category: 'Decor', label: 'Flowers and candles', planned: 4000 },
    ],
    menu: [
      { name: 'Main course', unit: 'portions', perAdult: 1, perKid: 0.5 },
      { name: 'Wine', unit: 'glasses', perAdult: 2.5, perKid: 0 },
      { name: 'Dessert', unit: 'portions', perAdult: 1, perKid: 1 },
    ],
  },
  shower: {
    description: 'Join us to shower the parents-to-be with love (and maybe some onesies).',
    accent: 'lagoon',
    questions: [{ id: 'guess', label: 'Your guess for the due date', type: 'text', required: false }],
    tasks: [...commonTasks, { title: 'Plan games', offset: -10 }, { title: 'Set up registry link', offset: -25 }],
    budget: [
      { category: 'Food', label: 'Brunch food', planned: 20000 },
      { category: 'Decor', label: 'Decorations', planned: 8000 },
      { category: 'Favors', label: 'Favors', planned: 5000 },
    ],
    menu: [
      { name: 'Finger sandwiches', unit: 'pieces', perAdult: 4, perKid: 2 },
      { name: 'Mocktails', unit: 'glasses', perAdult: 2, perKid: 1 },
    ],
  },
  holiday: {
    description: 'Gathering everyone together for the holidays. Bring your appetite.',
    accent: 'meadow',
    questions: [
      {
        id: 'dish',
        label: 'Bringing something?',
        type: 'choice',
        options: ['Side dish', 'Dessert', 'Drinks', 'Just ourselves'],
        required: false,
      },
    ],
    tasks: [...commonTasks, { title: 'Order the main', offset: -14 }],
    budget: [
      { category: 'Food', label: 'Main and sides', planned: 30000 },
      { category: 'Drinks', label: 'Drinks', planned: 10000 },
    ],
    menu: [
      { name: 'Main', unit: 'portions', perAdult: 1, perKid: 0.5 },
      { name: 'Sides', unit: 'portions', perAdult: 2, perKid: 1 },
    ],
  },
  games: {
    description: 'Board games, snacks and friendly trash talk.',
    accent: 'cobalt',
    questions: [{ id: 'game', label: 'A game you want to play?', type: 'text', required: false }],
    tasks: commonTasks.filter((t) => t.offset > -22),
    budget: [{ category: 'Food', label: 'Snacks and drinks', planned: 6000 }],
    menu: [{ name: 'Snack bowls', unit: 'servings', perAdult: 2, perKid: 1 }],
  },
  other: {
    description: '',
    accent: 'tangerine',
    questions: [],
    tasks: commonTasks,
    budget: [],
    menu: [],
  },
}
