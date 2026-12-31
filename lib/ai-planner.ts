// The AI party planner. Hosts bring their own Claude key (and, for pictures, an OpenAI key).
// Keys live only in this browser's localStorage and go straight to the AI provider, so Seeya's
// server never sees them and Seeya pays nothing. Runs in the browser only.

import type Anthropic from '@anthropic-ai/sdk'
import type { PartyTheme } from '@/lib/party-ideas'

export type AiKeys = { anthropic: string; openai: string; imageModel: string }
export type AiPlan = Omit<PartyTheme, 'id' | 'kind'> & {
  shopping: string[]
  timeline: string[]
  sources: { title: string; url: string }[]
  image?: string
}

const KEYS = 'seeya-ai-keys'
const planKey = (eventId: string) => `seeya-ai-plan:${eventId}`

export const CLAUDE_MODEL = 'claude-opus-5-6'
// The image model can change faster than this code, so the host can override it in settings.
export const DEFAULT_IMAGE_MODEL = 'gpt-image-2.5-flare'

export function loadKeys(): AiKeys {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS) ?? '{}')
    return {
      anthropic: String(raw.anthropic ?? ''),
      openai: String(raw.openai ?? ''),
      imageModel: String(raw.imageModel || DEFAULT_IMAGE_MODEL),
    }
  } catch {
    return { anthropic: '', openai: '', imageModel: DEFAULT_IMAGE_MODEL }
  }
}

export function saveKeys(keys: AiKeys) {
  if (!keys.anthropic && !keys.openai) localStorage.removeItem(KEYS)
  else localStorage.setItem(KEYS, JSON.stringify(keys))
}

export function loadPlan(eventId: string): AiPlan | null {
  try {
    const raw = localStorage.getItem(planKey(eventId))
    return raw ? normalizePlan(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function savePlan(eventId: string, plan: AiPlan | null) {
  try {
    if (plan) localStorage.setItem(planKey(eventId), JSON.stringify(plan))
    else localStorage.removeItem(planKey(eventId))
  } catch {
    // A big mood board image can fill localStorage. Keep the plan without it.
    if (plan?.image) savePlan(eventId, { ...plan, image: undefined })
  }
}

const str = { type: 'string' } as const
const PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'blurb', 'palette', 'pattern', 'words', 'decor', 'food', 'activities', 'shopping', 'timeline', 'tip'],
  properties: {
    name: { type: 'string', description: 'Theme name, 2 to 4 words' },
    blurb: { type: 'string', description: 'One short sentence on the feel of the party' },
    palette: {
      type: 'array',
      description: 'Exactly 4 hex colors like #ffeedd: light background, main color, accent, dark ink',
      items: str,
    },
    pattern: { type: 'string', enum: ['dots', 'stripes', 'checks', 'waves'] },
    words: { type: 'array', description: 'Exactly 4 vibe words or short phrases', items: str },
    decor: { type: 'array', description: '5 to 7 concrete decor ideas a host can do at home', items: str },
    food: {
      type: 'array',
      description: '5 to 8 food and drink ideas with realistic per-person amounts',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'unit', 'perAdult', 'perKid'],
        properties: {
          name: str,
          unit: { type: 'string', description: 'Plural unit, e.g. slices, cups, pieces' },
          perAdult: { type: 'number' },
          perKid: { type: 'number' },
        },
      },
    },
    activities: { type: 'array', description: '3 to 5 activities or games', items: str },
    shopping: { type: 'array', description: 'Shopping list for decor and supplies, not food', items: str },
    timeline: { type: 'array', description: '4 to 6 short prep steps, e.g. "2 weeks before: order the cake"', items: str },
    tip: { type: 'string', description: 'One money- or time-saving tip' },
  },
} as const

const HEX = /^#[0-9a-f]{6}$/i
const PATTERNS = ['dots', 'stripes', 'checks', 'waves'] as const
const FALLBACK_PALETTE: AiPlan['palette'] = ['#fff4d6', '#ff6b6b', '#4ecdc4', '#2d2a32']

const texts = (v: unknown, max: number) =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim().slice(0, 160)).slice(0, max)
const amount = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, 50) : fallback)

/** Checks the model's JSON field by field, so a bad value can't break the page. */
export function normalizePlan(raw: unknown): AiPlan | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 60) : ''
  if (!name) return null
  const colors = texts(r.palette, 4).filter((c) => HEX.test(c)).map((c) => c.toLowerCase())
  const palette = (colors.length === 4 ? colors : FALLBACK_PALETTE) as AiPlan['palette']
  const words = texts(r.words, 4)
  while (words.length < 4) words.push(['Fun', 'Together', 'Easy', 'Bright'][words.length])
  const food = (Array.isArray(r.food) ? r.food : [])
    .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object' && typeof (f as { name?: unknown }).name === 'string')
    .slice(0, 10)
    .map((f) => ({
      name: String(f.name).trim().slice(0, 120),
      unit: typeof f.unit === 'string' && f.unit.trim() ? f.unit.trim().slice(0, 30) : 'servings',
      perAdult: amount(f.perAdult, 1),
      perKid: amount(f.perKid, 0.5),
    }))
  const sources = (Array.isArray(r.sources) ? r.sources : [])
    .filter((s): s is { title: string; url: string } => !!s && typeof s.url === 'string' && /^https:\/\//.test(s.url))
    .slice(0, 8)
    .map((s) => ({ title: String(s.title || s.url).slice(0, 120), url: s.url }))
  return {
    name,
    blurb: typeof r.blurb === 'string' ? r.blurb.trim().slice(0, 200) : '',
    palette,
    pattern: PATTERNS.includes(r.pattern as (typeof PATTERNS)[number]) ? (r.pattern as AiPlan['pattern']) : 'dots',
    words: words as AiPlan['words'],
    decor: texts(r.decor, 8),
    food,
    activities: texts(r.activities, 6),
    shopping: texts(r.shopping, 15),
    timeline: texts(r.timeline, 8),
    tip: typeof r.tip === 'string' ? r.tip.trim().slice(0, 240) : '',
    sources,
    image: typeof r.image === 'string' && r.image.startsWith('data:image/') ? r.image : undefined,
  }
}

const SYSTEM = `You are a warm, practical party planner helping someone host at home.
Plan for the party described. Fit the budget, the number of guests and any kids. Prefer ideas a
regular person can make or buy easily. Keep every item short and concrete, with no brand names
unless they matter. Food amounts are per person, realistic for a party with other dishes.`

/** Asks Claude for a party plan. With research on, Claude can search the web first. */
export async function planWithClaude(apiKey: string, brief: string, research: boolean): Promise<AiPlan> {
  const { default: AnthropicSdk } = await import('@anthropic-ai/sdk')
  // The key is the host's own and stays in their browser, which is what this option is for.
  const client = new AnthropicSdk({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 })
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: 'user',
      content: research
        ? `${brief}\n\nSearch the web for current, well-reviewed ideas for this kind of party (food, decor, activities) before you plan.`
        : brief,
    },
  ]
  const sources = new Map<string, string>()

  // Web search can pause a long turn. Continue it a couple of times, then give up.
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await client.beta.messages
      .stream({
        model: CLAUDE_MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: SYSTEM,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: PLAN_SCHEMA } },
        tools: research ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] : undefined,
        messages,
      })
      .finalMessage()

    for (const block of response.content) {
      if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
        for (const r of block.content) if (r.type === 'web_search_result') sources.set(r.url, r.title)
      }
    }
    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content })
      continue
    }
    if (response.stop_reason === 'refusal') throw new Error("Claude couldn't plan this one. Try describing the party differently.")
    if (response.stop_reason !== 'end_turn') throw new Error('The plan came back incomplete. Please try again.')
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error('The plan came back garbled. Please try again.')
    }
    const plan = normalizePlan({ ...(parsed as object), sources: [...sources].map(([url, title]) => ({ url, title })) })
    if (!plan) throw new Error('The plan came back empty. Please try again.')
    return plan
  }
  throw new Error('Research took too long. Try again, or turn research off.')
}

/** Draws a mood board picture for the plan with the host's OpenAI key. Returns a data URL. */
export async function moodBoardImage(apiKey: string, plan: AiPlan, model = DEFAULT_IMAGE_MODEL): Promise<string> {
  const prompt = `A styled flat-lay mood board photo for a home party themed "${plan.name}": ${plan.blurb}
Colors: ${plan.palette.join(', ')}. Show decor such as ${plan.decor.slice(0, 3).join('; ')}, and food such as
${plan.food.slice(0, 3).map((f) => f.name).join(', ')}. Bright natural light, no text, no people.`
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt }),
  }).catch(() => {
    // OpenAI's "bad key" answer has no CORS header, so the browser reports it as a network error.
    throw new Error("OpenAI couldn't be reached or turned the key down. Check the OpenAI key in AI settings.")
  })
  const json = (await res.json().catch(() => null)) as { data?: { b64_json?: string }[]; error?: { message?: string } } | null
  if (!res.ok) throw new Error(json?.error?.message || `OpenAI returned ${res.status}`)
  const b64 = json?.data?.[0]?.b64_json
  if (!b64) throw new Error('OpenAI sent no image back.')
  return `data:image/png;base64,${b64}`
}

/** Explains common API failures in plain words. */
export function friendlyError(error: unknown) {
  const status = (error as { status?: number })?.status
  if (status === 401) return 'That key was turned down. Check it in AI settings.'
  if (status === 429) return 'Your AI account is out of credit or rate limited. Try again in a minute.'
  if (status === 529 || status === 503) return 'The AI service is busy. Try again in a minute.'
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}
