export type KidGender = 'boy' | 'girl' | ''
export type KidDetail = { age: number | null; gender: KidGender }

export const DIETS = ['No preference', 'Veg', 'Non-veg', 'Eggetarian', 'Vegan'] as const
export type Diet = (typeof DIETS)[number]

export const ALLERGENS = ['Nuts', 'Dairy', 'Gluten', 'Egg', 'Seafood'] as const
// Shown as a chip on the RSVP form; stored as no allergies (null).
export const NO_ALLERGIES = 'None'

export const KID_AGES = Array.from({ length: 18 }, (_, i) => i)

export function ageLabel(age: number) {
  return age === 0 ? 'Under 1' : `${age}`
}

export function formatKids(kids: KidDetail[]) {
  return kids
    .filter((k) => k.age !== null || k.gender)
    .map((k) => {
      const age = k.age === null ? '?' : k.age === 0 ? 'under 1' : `${k.age}`
      return k.gender ? `${age} (${k.gender})` : age
    })
    .join(', ')
}

/** Host-facing wording, e.g. "Boy, 2 yrs · Girl, under 1", so an age never reads as a count. */
export function describeKids(kids: KidDetail[]) {
  return kids
    .filter((k) => k.age !== null || k.gender)
    .map((k) => {
      const who = k.gender === 'boy' ? 'Boy' : k.gender === 'girl' ? 'Girl' : 'Kid'
      const age = k.age === null ? '' : k.age === 0 ? ', under 1' : `, ${k.age} ${k.age === 1 ? 'yr' : 'yrs'}`
      return who + age
    })
    .join(' · ')
}

export function parseKids(raw: string, count: number): KidDetail[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw || '[]')
  } catch {
    parsed = []
  }
  const list = Array.isArray(parsed) ? parsed : []
  return Array.from({ length: count }, (_, i) => {
    const item = (list[i] ?? {}) as Record<string, unknown>
    const age = Number(item.age)
    const gender = item.gender === 'boy' || item.gender === 'girl' ? item.gender : ''
    return {
      age: item.age !== null && item.age !== '' && Number.isInteger(age) && age >= 0 && age <= 17 ? age : null,
      gender,
    }
  })
}

export function splitAllergies(value: string) {
  const parts = value
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  const known = parts.filter((p) => (ALLERGENS as readonly string[]).includes(p))
  const other = parts.filter((p) => !(ALLERGENS as readonly string[]).includes(p)).join(', ')
  return { known, other }
}
