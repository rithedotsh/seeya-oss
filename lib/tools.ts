// The free tools at /tools. Search result titles and descriptions: keep under 52 and 160 characters.
export const TOOLS = [
  {
    slug: 'party-food-calculator',
    name: 'Party food calculator',
    emoji: '🍕',
    title: 'Party food calculator: how much to buy',
    description: 'How many pizzas, tacos, drinks and bags of ice for your party? Enter adults, kids and hours to get a shopping list. Free, no account.',
    lead: 'Pizzas, drinks, cake and ice for your number of guests.',
  },
  {
    slug: 'invitation-wording',
    name: 'Invitation wording maker',
    emoji: '✍️',
    title: 'Invitation wording maker for any party',
    description: 'Type the name, date and place and get invitation wording to copy: warm, funny or short, for birthdays, showers, potlucks and more. No account.',
    lead: 'Warm, funny or short words, ready to copy.',
  },
  {
    slug: 'party-checklist',
    name: 'Party checklist',
    emoji: '✅',
    title: 'Party planning checklist with real dates',
    description: 'Pick your party and its date to get a to-do list with a day for each step. Print it or copy it. Free, no account.',
    lead: 'A to-do list with a day for every step.',
  },
] as const
export type ToolSlug = (typeof TOOLS)[number]['slug']
export const toolOf = (slug: ToolSlug) => TOOLS.find((t) => t.slug === slug)!
