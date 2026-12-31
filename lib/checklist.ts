import { shiftDay } from '@/lib/event-utils'
import { starterOf } from '@/lib/party-starters'
import { TEMPLATES } from '@/lib/templates'

// The dated to-do list at /tools/party-checklist. It's the same list a new party on Seeya gets.
export const CHECKLISTS = {
  'kids-birthday': { name: 'Kids’ birthday', tasks: () => starterOf('kids-birthday').tasks },
  'baby-shower': { name: 'Baby shower', tasks: () => starterOf('baby-shower').tasks },
  'dinner-party': { name: 'Dinner party', tasks: () => TEMPLATES.dinner.tasks },
  potluck: { name: 'Potluck', tasks: () => starterOf('potluck').tasks },
  'game-night': { name: 'Game night', tasks: () => starterOf('game-night').tasks },
  'holiday-party': { name: 'Holiday party', tasks: () => TEMPLATES.holiday.tasks },
  'new-years-eve': { name: 'New Year’s Eve', tasks: () => starterOf('new-years-eve').tasks },
} as const

export type ChecklistKey = keyof typeof CHECKLISTS
export const CHECKLIST_KEYS = Object.keys(CHECKLISTS) as ChecklistKey[]
export const isChecklist = (k: unknown): k is ChecklistKey => typeof k === 'string' && Object.hasOwn(CHECKLISTS, k)

/** "3 weeks before", "On the day", "2 days after". */
export function whenOf(offset: number) {
  if (offset === 0) return 'On the day'
  const days = Math.abs(offset)
  const amount = days % 7 === 0 ? `${days / 7} week${days === 7 ? '' : 's'}` : `${days} day${days === 1 ? '' : 's'}`
  return `${amount} ${offset < 0 ? 'before' : 'after'}`
}

export type ChecklistItem = { title: string; when: string; day: string | null; late: boolean }

/** The list in order. With a party day each item gets a date, and ones already past are marked late. */
export function checklistFor(key: ChecklistKey, day?: string | null, today?: string): ChecklistItem[] {
  return [...CHECKLISTS[key].tasks()]
    .sort((a, b) => a.offset - b.offset)
    .map((t) => {
      const due = day ? shiftDay(day, t.offset) : null
      return { title: t.title, when: whenOf(t.offset), day: due, late: !!due && !!today && due < today }
    })
}
