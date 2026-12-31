import { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { CHECKLISTS, CHECKLIST_KEYS, checklistFor } from '@/lib/checklist'
import { EVENT_KINDS, type EventKind } from '@/lib/event-utils'
import { isClock, isDay, MAX_LINK_TITLE, MAX_LINK_WORDS, newPartyHref } from '@/lib/new-party'
import { FOOD_SOURCES, MAINS, foodText, partyFood, type MainKey } from '@/lib/party-food'
import { STARTERS, type StarterKey } from '@/lib/party-starters'
import { EXTRAS, TONES, WORDING_KEYS, wordingFor, type ExtraKey, type Tone } from '@/lib/wording'

// What AI assistants such as ChatGPT and Claude can do with Seeya, served at /mcp and explained at
// /assistants. These tools only calculate and write links. They never read or change the database,
// so an assistant can't see or touch anyone's party.

export const ASSISTANT_TOOLS = [
  { name: 'party_food', title: 'Work out party food', what: 'How much pizza, cake, drinks and ice to buy' },
  { name: 'invitation_wording', title: 'Write invitation wording', what: 'Warm, funny and short words for ten kinds of party' },
  { name: 'party_checklist', title: 'Make a party checklist', what: 'A to-do list with a date for every step' },
  { name: 'party_invite_link', title: 'Prepare a party invite', what: 'A link that opens a new invite with your details filled in' },
] as const

const SAFE = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const keys = <T extends string>(list: readonly string[]) => z.enum(list as [T, ...T[]])
const day = z.string().refine(isDay, 'Use a real date like 2027-06-12')
const text = (value: string) => [{ type: 'text' as const, text: value }]

export function assistantServer(base: string) {
  const server = new McpServer(
    { name: 'seeya', title: 'Seeya', version: '1.0.0', websiteUrl: base },
    { instructions: 'Seeya is a web app for party invitations and RSVPs. These tools help someone plan a party at home. party_invite_link only prepares a link: nothing is created or sent until the person opens it, signs in and saves.' },
  )
  const [food, wording, checklist, invite] = ASSISTANT_TOOLS

  server.registerTool(
    food.name,
    {
      title: food.title,
      description: 'Works out how much food, cake, drinks and ice a party needs from the number of adults, kids and hours. Use it for questions like "how many pizzas for 20 people".',
      inputSchema: z.object({
        adults: z.number().int().min(0).max(500),
        kids: z.number().int().min(0).max(500).default(0),
        hours: z.number().int().min(1).max(12).default(3),
        main: keys<MainKey>(Object.keys(MAINS)).default('pizza').describe('The main food'),
      }),
      annotations: SAFE,
    },
    async (size) => {
      if (size.adults + size.kids === 0) return { content: text('Give at least one adult or kid.'), isError: true }
      return {
        content: text(`${foodText(size)}\n\nAmounts follow ${FOOD_SOURCES.map((s) => s.name).join(', ')}. Calculator: ${base}/tools/party-food-calculator?${new URLSearchParams(Object.entries(size).map(([k, v]) => [k, String(v)]))}`),
        structuredContent: { items: partyFood(size) },
      }
    },
  )

  server.registerTool(
    wording.name,
    {
      title: wording.title,
      description: 'Writes party invitation wording in three tones for one kind of party. Use it when someone wants words for an invitation. Details that are left out stay as blanks in brackets.',
      inputSchema: z.object({
        occasion: keys<(typeof WORDING_KEYS)[number]>(WORDING_KEYS),
        who: z.string().max(80).optional().describe('Who it is for, or who is hosting'),
        when: z.string().max(80).optional().describe('Written out, like "Saturday, June 12 at 2 PM"'),
        where: z.string().max(80).optional().describe('The kind of place, like "our place" or "the park", not a street address'),
        reply_by: z.string().max(80).optional().describe('Written out, like "June 1"'),
        extras: z.array(keys<ExtraKey>(Object.keys(EXTRAS))).max(7).optional().describe('Lines to add, like no gifts or siblings welcome'),
      }),
      annotations: SAFE,
    },
    async ({ occasion, reply_by, ...rest }) => {
      const versions = (Object.keys(TONES) as Tone[]).map((tone) => ({ tone, text: wordingFor(occasion, tone, { ...rest, replyBy: reply_by }) }))
      return { content: text(versions.map((v) => `${TONES[v.tone]}: ${v.text}`).join('\n\n')), structuredContent: { versions } }
    },
  )

  server.registerTool(
    checklist.name,
    {
      title: checklist.title,
      description: 'Makes a party planning to-do list for one kind of party. Use it when someone asks what to do before a party, or when. With the party date, every step gets its own date.',
      inputSchema: z.object({ party: keys<(typeof CHECKLIST_KEYS)[number]>(CHECKLIST_KEYS), date: day.optional().describe('Party day as YYYY-MM-DD') }),
      annotations: SAFE,
    },
    async ({ party, date }) => {
      const items = checklistFor(party, date, new Date().toISOString().slice(0, 10))
      return {
        content: text(`${CHECKLISTS[party].name} to-do list:\n${items.map((i) => `- ${i.day ?? i.when}: ${i.title}${i.late ? ' (this date has passed)' : ''}`).join('\n')}`),
        structuredContent: { items },
      }
    },
  )

  server.registerTool(
    invite.name,
    {
      title: invite.title,
      description:
        'Prepares a link that opens a new Seeya invite with the name, date, time and words filled in. Use it when someone wants to make an online party invite. Nothing is created or sent until they open the link, sign in to Seeya and save. The fields are not for street addresses or phone numbers.',
      inputSchema: z.object({
        title: z.string().min(1).max(MAX_LINK_TITLE).describe('Party name, like "Maya turns 5"'),
        kind: keys<EventKind>(Object.keys(EVENT_KINDS)).default('other'),
        ready_made: keys<StarterKey>(Object.keys(STARTERS)).optional().describe('Starts with a to-do list, food list and questions for this occasion. When it is given, kind is ignored.'),
        date: day.optional().describe('YYYY-MM-DD'),
        time: z.string().refine(isClock, 'Use 24-hour time like 14:30').optional().describe('Start time as HH:MM, 24-hour'),
        words: z.string().max(MAX_LINK_WORDS).optional().describe('The message on the invite'),
      }),
      annotations: SAFE,
    },
    async ({ title, kind, ready_made, date, time, words }) => {
      const url = base + newPartyHref({ title, ...(ready_made ? { start: ready_made } : { kind }), date, time, description: words, from: 'assistant' })
      return { content: text(`Open this to finish the invite: ${url}\n\nNothing has been created yet. They sign in to Seeya to save it, and can change everything before sharing it.`), structuredContent: { url } }
    },
  )
  return server
}
