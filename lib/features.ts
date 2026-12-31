// Feature flags. Every feature is on unless you turn it off with an env setting,
// for example FEATURE_GAMES=false. See the "Feature flags" table in the README.

const off = (value: string | undefined) => !!value && ['0', 'false', 'off', 'no'].includes(value.trim().toLowerCase())

export const features = {
  /** Shared photo and video album, plus the TV slideshow. */
  album: !off(process.env.FEATURE_ALBUM),
  /** Seeya Games (Quiz Rush, Zingers, Most Likely To, Dial It In, Doodle Dash, Who Said It, Photo Bingo) and Guess Who's the Baby. */
  games: !off(process.env.FEATURE_GAMES),
  /** Anyone can create a host account. Turn off for a private install once you've signed up. */
  signups: !off(process.env.FEATURE_SIGNUPS),
  /** The gray card that tells hosts about the print shop on seeya.events. The shop itself isn't part of this code. */
  printLink: !off(process.env.FEATURE_PRINT_LINK),
}

export type Features = typeof features

/** Which URL prefixes belong to which feature, so a switched-off feature answers 404 everywhere. */
export const featurePaths: { feature: keyof Features; pattern: RegExp }[] = [
  { feature: 'album', pattern: /^\/(a\/|api\/album\/|events\/[^/]+\/album(\/|$)|tv\/[^/]+\/slideshow(\/|$))/ },
  { feature: 'games', pattern: /^\/(games(\/|$)|play(\/|$)|api\/play\/|b\/|g\/|api\/baby\/|api\/events\/[^/]+\/baby\/|events\/[^/]+\/game(\/|$)|tv\/[^/]+(\/(guess|print))?\/?$)/ },
  { feature: 'signups', pattern: /^\/(sign-up|invitations)(\/|$)/ },
]
