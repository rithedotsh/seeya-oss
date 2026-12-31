// Search engines and AI assistants that send people here, worked out from the site they came from.
// ChatGPT often sends no referrer but adds ?utm_source=chatgpt.com to its links.

export const CHANNELS = {
  google: { name: 'Google', ai: false, hosts: /^(.+\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$|^com\.google\.android/ },
  bing: { name: 'Bing', ai: false, hosts: /^(.+\.)?bing\.com$/ },
  duckduckgo: { name: 'DuckDuckGo', ai: false, hosts: /^(.+\.)?duckduckgo\.com$/ },
  yahoo: { name: 'Yahoo', ai: false, hosts: /^(.+\.)?yahoo\.[a-z]{2,3}(\.[a-z]{2})?$/ },
  brave: { name: 'Brave Search', ai: false, hosts: /^search\.brave\.com$/ },
  ecosia: { name: 'Ecosia', ai: false, hosts: /^(.+\.)?ecosia\.org$/ },
  chatgpt: { name: 'ChatGPT', ai: true, hosts: /^(.+\.)?(chatgpt|openai)\.com$/ },
  claude: { name: 'Claude', ai: true, hosts: /^(.+\.)?claude\.(ai|com)$/ },
  perplexity: { name: 'Perplexity', ai: true, hosts: /^(.+\.)?perplexity(\.ai)?$/ },
  gemini: { name: 'Gemini', ai: true, hosts: /^gemini\.google\.com$/ },
  copilot: { name: 'Copilot', ai: true, hosts: /^copilot\.(microsoft|cloud\.microsoft|com)(\.com)?$/ },
} as const

export type Channel = keyof typeof CHANNELS

/** Which search engine or assistant a host name belongs to, or null for any other site. */
export function channelOf(host: string | null | undefined): Channel | null {
  if (!host) return null
  const h = host.toLowerCase().replace(/^www\./, '')
  // Gemini lives on a Google address, so assistants are checked first.
  const keys = (Object.keys(CHANNELS) as Channel[]).sort((a, b) => Number(CHANNELS[b].ai) - Number(CHANNELS[a].ai))
  return keys.find((k) => CHANNELS[k].hosts.test(h)) ?? null
}

export const isChannel = (k: unknown): k is Channel => typeof k === 'string' && Object.hasOwn(CHANNELS, k)

/** Kept in the tab's own storage until it closes, and sent along with a sign-up. */
export const FOUND_KEY = 'seeya-found'
export const FOUND_HEADER = 'x-seeya-found'
