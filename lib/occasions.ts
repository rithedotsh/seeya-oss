import type { StarterKey } from '@/lib/party-starters'

// The words on each occasion page at /invitations/<slug>. The to-dos, questions and food on the
// page come from the matching starter in lib/party-starters.ts, so they always match what the
// button really creates.

export type Occasion = {
  slug: StarterKey
  /** Short name for links and breadcrumbs. */
  name: string
  emoji: string
  /** Search result title and description. Keep under about 60 and 155 characters. */
  title: string
  description: string
  h1: string
  lead: string
  /** A picture in public/covers, or null for the night sky. */
  cover: string | null
  sample: { title: string; when: string; where: string }
  points: { title: string; body: string }[]
  wording: { label: string; text: string }[]
  /** Ids from lib/party-ideas.ts. */
  themes: string[]
  game: { href: string; title: string; body: string }
  faq: { q: string; a: string }[]
}

export const OCCASIONS: Occasion[] = [
  {
    slug: 'kids-birthday',
    name: 'Kids’ birthday',
    emoji: '🎂',
    title: 'Free kids’ birthday invitations with RSVP',
    description:
      'Send a birthday invite as one link. Parents reply with kids, ages and allergies, no app or account needed. Free, with no ads.',
    h1: 'Kids’ birthday invitations that get the headcount right',
    lead: 'Text one link to the class chat. Parents tell you how many kids are coming, how old they are and who can’t have peanuts.',
    cover: 'birthday',
    sample: { title: 'Maya turns 7!', when: 'Sat, June 12 · 2:00 PM', where: 'Pinecrest Park, shelter B' },
    points: [
      { title: 'Siblings get counted', body: 'Each reply asks for adults and kids separately, with ages, so you buy enough cake and the right party favors.' },
      { title: 'Allergies up front', body: 'Parents add allergies when they reply. You see them all in one place before you shop.' },
      { title: 'Photos from every parent', body: 'Everyone drops their pictures into one album behind a password, so you’re not chasing them afterwards.' },
    ],
    wording: [
      { label: 'Simple', text: 'Maya is turning 7! Join us for cake, games and a lot of running around. Saturday, June 12, 2 to 4 PM at Pinecrest Park. Siblings welcome.' },
      { label: 'Drop-off party', text: 'You’re invited to Leo’s 8th birthday! Drop off at 2, pick up at 4, and we’ll handle the sugar. Please add any allergies and a phone number for you when you reply.' },
      { label: 'No gifts', text: 'Come help Nina celebrate turning 5! Your kid’s company is the present, so please, no gifts. Cake at 3.' },
      { label: 'First birthday', text: 'One whole year of Sam! Stop by for lunch, cake and a very short nap schedule. Sunday from 11 to 1.' },
    ],
    themes: ['jungle-safari', 'space-mission', 'rainbow-confetti'],
    game: { href: '/games/doodle-dash', title: 'Doodle Dash', body: 'One kid draws on a phone, it shows up live on the TV, and everyone shouts guesses.' },
    faq: [
      { q: 'Do parents need an account to reply?', a: 'No. They open the link in any phone browser, type their name and reply. Only you, the host, have an account.' },
      { q: 'When should I send a kids’ birthday invitation?', a: 'About three weeks before is a good target. It’s early enough to beat other weekend plans and late enough that people don’t forget. Seeya adds that to your to-do list with the date worked out.' },
      { q: 'Can I hide our home address?', a: 'Yes. By default the address only shows to guests who say they’re coming.' },
      { q: 'Is it really free?', a: 'Yes. Invites, replies, the album and the games are free, and there are no ads on your invite.' },
    ],
  },
  {
    slug: 'baby-shower',
    name: 'Baby shower',
    emoji: '🍼',
    title: 'Free baby shower invitations with RSVP',
    description:
      'A baby shower invite you send as one link, with RSVPs, a wishlist guests can claim from and a baby photo guessing game. Free, no ads.',
    h1: 'Baby shower invitations with the wishlist and the games built in',
    lead: 'One link holds the invite, the replies and the gift list. Then play Guess Who’s the Baby with your guests’ own baby photos.',
    cover: 'shower',
    sample: { title: 'A shower for Ana & Tom', when: 'Sun, April 18 · 11:00 AM', where: 'Rosa’s garden' },
    points: [
      { title: 'No duplicate gifts', body: 'Add a wishlist and guests claim what they’re bringing. Or add one link to a group gift fund.' },
      { title: 'Guess the due date', body: 'The reply form already asks for a guess. Read out the closest one when the baby arrives.' },
      { title: 'A game that’s about your people', body: 'Guests send in a baby photo before the party, then everyone guesses who’s who on the TV.' },
    ],
    wording: [
      { label: 'Classic', text: 'Please join us for a baby shower honoring Ana. Sunday, April 18 at 11 AM in Rosa’s garden. Brunch, games and tiny socks.' },
      { label: 'For both parents', text: 'Ana and Tom are about to be outnumbered. Come shower them with love, advice and diapers! Sunday, April 18 at 11 AM.' },
      { label: 'Books instead of cards', text: 'A baby is on the way! In place of a card, please bring a favorite children’s book with a note inside the cover.' },
      { label: 'Second baby', text: 'One more to love! Join us for a small sprinkle for Ana. No big gifts needed, just diapers, cake and good company.' },
    ],
    themes: ['garden-tea', 'little-cloud', 'oh-baby-boho'],
    game: { href: '/games/guess-the-baby', title: 'Guess Who’s the Baby', body: 'Your guests’ baby photos on the TV, and everyone guessing from their phones.' },
    faq: [
      { q: 'Can I link the registry?', a: 'Yes. You can add wishlist items with links, or put one link to a gift fund on the invite. Guests see it on the same page as the reply form.' },
      { q: 'When should baby shower invitations go out?', a: 'Three to four weeks before works for most families, and longer if people are traveling. Your to-do list starts with the dates filled in.' },
      { q: 'Can I host it for someone else?', a: 'Yes. You run the party from your account, and the host name on the invite can be whatever you like.' },
      { q: 'What if some guests aren’t comfortable with phones?', a: 'The baby photo game has printable sheets, so people can play on paper next to everyone on phones.' },
    ],
  },
  {
    slug: 'game-night',
    name: 'Game night',
    emoji: '🎲',
    title: 'Game night invitations, with free party games',
    description:
      'Invite friends to game night with one link, see who’s in, then play free party games on your TV with phones as controllers. No app.',
    h1: 'Game night invitations that come with the games',
    lead: 'Send one link and see who’s in. On the night, open Seeya on the TV and everyone plays from their phone.',
    cover: 'games',
    sample: { title: 'Friday game night', when: 'Fri, March 5 · 7:00 PM', where: 'Our place' },
    points: [
      { title: 'Know if you have enough players', body: 'Replies roll up into one headcount, so you know if it’s a two-table night.' },
      { title: 'Ask what they want to play', body: 'The reply form already asks for a game, so you can dig it out of the closet before they arrive.' },
      { title: 'Games built in', body: 'Trivia, drawing, funny answers, photo bingo and more, for up to 24 players in a room. Nothing to buy or install.' },
    ],
    wording: [
      { label: 'Casual', text: 'Game night at ours! Friday at 7. We have snacks, a big table and strong opinions about the rules. Bring a game or just bring yourself.' },
      { label: 'Competitive', text: 'You are formally challenged. Friday, 7 PM. Winner gets bragging rights, loser does the dishes.' },
      { label: 'With kids', text: 'Family game night! Come at 5, pizza at 6, games until bedtime. All ages can play, including the ones who can’t sit still.' },
      { label: 'Every month', text: 'First Friday game night is back. Same place, 7 PM. Reply so I know how many chairs to borrow.' },
    ],
    themes: ['cozy-board-games', 'retro-arcade', 'murder-mystery'],
    game: { href: '/games/quiz-rush', title: 'Quiz Rush', body: 'Fast trivia for the whole room. The quicker the right answer, the bigger the score.' },
    faq: [
      { q: 'What do we need to play the games?', a: 'A TV or laptop with a browser, and a phone for each player. Guests scan a code on the screen and type their name.' },
      { q: 'How many people can play?', a: 'Up to 24 in one room. Some games need at least two or three players to be fun.' },
      { q: 'Can I reuse the invite for next month?', a: 'Yes. When you make a new party, start it as a copy of the last one and change the date.' },
      { q: 'Can we play without sending an invite?', a: 'Yes. Open the games page on the TV and start a room whenever you like.' },
    ],
  },
  {
    slug: 'potluck',
    name: 'Potluck',
    emoji: '🥘',
    title: 'Potluck invitation with a free sign-up list',
    description:
      'One link for the invite, the RSVPs and the potluck sign-up sheet. Guests claim a dish so nothing doubles up. Free, no app, no accounts.',
    h1: 'A potluck invitation with the sign-up sheet inside',
    lead: 'Guests reply, then claim a dish from your list. No shared spreadsheet, and no six pasta salads.',
    cover: 'dinner',
    sample: { title: 'Block potluck', when: 'Sat, May 22 · 5:00 PM', where: 'The Garcias’ backyard' },
    points: [
      { title: 'Dishes get claimed once', body: 'When someone picks “Dessert”, it’s marked as taken for everyone else. They can undo it if plans change.' },
      { title: 'A list to start from', body: 'Mains, sides, desserts, drinks and ice are already on it. Add your own or remove what you don’t need.' },
      { title: 'Safe for allergies', body: 'Replies include allergies, and guests can say what’s in their dish, so you can label the table.' },
    ],
    wording: [
      { label: 'Neighbors', text: 'Block potluck! Saturday at 5 in our backyard. We’ll do the grill and the drinks. Reply, then pick a dish from the list.' },
      { label: 'Office', text: 'Team potluck on Thursday at noon in the big kitchen. Sign up for a dish below. Store-bought is completely fine.' },
      { label: 'Holiday', text: 'We’re making the main, you bring the rest. Claim a side or a dessert when you reply, and tell us about any allergies.' },
      { label: 'No-stress', text: 'Potluck at ours on Sunday! Homemade, takeout or a bag of ice, it all counts. Come hungry.' },
    ],
    themes: ['harvest-table', 'taco-night', 'tuscan-table'],
    game: { href: '/games/zingers', title: 'Zingers', body: 'Everyone writes the funniest answer to a prompt, then the room votes. Good for after dinner.' },
    faq: [
      { q: 'How does the sign-up list work?', a: 'You keep a list of dishes on the invite. After guests reply, they tap “I’ll bring it” next to one, and it shows as taken to everyone else.' },
      { q: 'How many dishes do I need?', a: 'A simple rule is one dish per household, with a mix of roughly one main, two sides and one dessert for every eight people.' },
      { q: 'Can two people bring the same kind of dish?', a: 'Yes. Add “Dessert” to the list twice and each one can be claimed separately.' },
      { q: 'Do guests need to sign up for an account?', a: 'No. They reply with their name and pick a dish on the same page.' },
    ],
  },
  {
    slug: 'new-years-eve',
    name: 'New Year’s Eve',
    emoji: '🎆',
    title: 'New Year’s Eve party invitations with RSVP',
    description:
      'A New Year’s Eve invite with fireworks, a live countdown and RSVPs in one link. Then party games on the TV until midnight. Free, no ads.',
    h1: 'New Year’s Eve invitations with fireworks and a countdown',
    lead: 'Guests open a night sky with fireworks and a countdown to your party, then reply in a few taps.',
    cover: null,
    sample: { title: 'New Year’s Eve party', when: 'Thu, December 31 · 8:00 PM', where: 'Our place' },
    points: [
      { title: 'Who’s staying for midnight', body: 'The reply form already asks, so you know how many glasses to pour at 11:59.' },
      { title: 'A playlist from your guests', body: 'Everyone adds one song when they reply. No more arguing over the speaker.' },
      { title: 'Something to do at 10 PM', body: 'Put party games or a photo slideshow on the TV to fill the gap between dinner and the countdown.' },
    ],
    wording: [
      { label: 'House party', text: 'Say goodbye to this year with us! December 31, from 8 PM until the last person leaves. Food, games and a countdown at midnight.' },
      { label: 'With kids', text: 'New Year’s Eve, family edition. Dinner at 6, a kids’ countdown at 8, and a second one at midnight for whoever is still standing.' },
      { label: 'Low-key', text: 'No plans? Good. Come over on New Year’s Eve for soup, board games and a toast. Slippers welcome.' },
      { label: 'Dressed up', text: 'One night, too much glitter. Join us on December 31 at 8 PM for cocktails and a midnight toast. Dress: sparkly.' },
    ],
    themes: ['new-year-sparkle', 'cozy-winter'],
    game: { href: '/games/most-likely-to', title: 'Most Likely To', body: 'It has a New Year pack. Everyone votes on their phone, and the TV shows who the room picked.' },
    faq: [
      { q: 'When should I send New Year’s Eve invitations?', a: 'Early December, because people settle their plans before the holidays. A last-minute invite still works, since guests can reply in seconds.' },
      { q: 'Does it work for a New Year’s Day party?', a: 'Yes. Pick January 1 as the date and keep the fireworks, or switch to a different look.' },
      { q: 'Can kids join the games?', a: 'Yes. The questions and prompts are written to be family friendly.' },
      { q: 'Where do the photos go?', a: 'Into one shared album behind a password. You can play it as a slideshow on the TV during the party.' },
    ],
  },
]

export function occasionOf(slug: string) {
  return OCCASIONS.find((o) => o.slug === slug)
}
