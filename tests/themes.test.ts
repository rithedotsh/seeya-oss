import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PARTY_THEMES, themesFor } from '@/lib/party-ideas'
import { ART_THEMES, artTheme, inviteColors, isTheme, themeChoices, themeOf } from '@/lib/themes'
import { type ArtTheme, LIMITS, checkTheme } from '@/lib/themes/check'
import { themeSvg } from '@/lib/themes/draw'
import { THEME_FILES } from '@/themes'

const files = readdirSync('themes').filter((f) => f !== 'index.ts' && f !== 'README.md')
const read = (f: string) => readFileSync(`themes/${f}`, 'utf8')

describe('theme files', () => {
  it.each(files)('%s passes the check', (file) => {
    expect(file).toMatch(/\.json$/)
    expect(Buffer.byteLength(read(file))).toBeLessThanOrEqual(LIMITS.fileBytes)
    expect(checkTheme(JSON.parse(read(file)), file.replace(/\.json$/, ''))).toEqual([])
  })
  it('are all listed once in themes/index.ts', () => {
    const ids = (THEME_FILES as ArtTheme[]).map((t) => `${t.id}.json`)
    expect([...ids].sort()).toEqual([...files].sort())
  })
  it('draw as a still picture', () => {
    for (const t of ART_THEMES) {
      const svg = themeSvg(t)
      expect(svg).not.toMatch(/undefined|NaN|<script|href|url\((?!#sky\))/)
      expect(svg.length).toBeGreaterThan(1000)
    }
  })
})

describe('the theme check', () => {
  const good = () => JSON.parse(read('under-the-sea.json'))
  const problems = (change: (t: ReturnType<typeof good>) => void) => {
    const t = good()
    change(t)
    return checkTheme(t).join('\n')
  }
  it('refuses anything that could run code or load something', () => {
    expect(problems((t) => (t.scene[0].onclick = 'alert(1)'))).toContain('onclick')
    expect(problems((t) => (t.scene[0].fill = 'url(https://example.com/x)'))).toContain('must be a color')
    expect(problems((t) => (t.sky[0] = 'red;}body{display:none'))).toContain('must be a color')
    expect(problems((t) => (t.scene[0].path = 'M0 0"/><script>'))).toContain('SVG path data')
    expect(problems((t) => (t.colors.page = '#ffffff}</style>'))).toContain('must be a color')
    expect(problems((t) => (t.name = '<b>Hi</b>'))).toContain('simple punctuation')
    expect(problems((t) => (t.author = 'x/../../evil'))).toContain('GitHub username')
    expect(problems((t) => (t.css = '*{}'))).toContain('"css"')
    expect(problems((t) => (t.scene.push({ image: 'x.png', fill: '#ffffff' })))).toContain('exactly one of')
  })
  it('refuses unknown motions and themes too heavy for older phones', () => {
    expect(problems((t) => (t.floaters[0].motion = 'strobe'))).toContain('must be one of')
    expect(problems((t) => (t.floaters[0].count = 41))).toContain('from 1 to 40')
    expect(problems((t) => (t.scene = Array(401).fill(t.scene[0])))).toContain('The limit is 400')
  })
  it('refuses text that is hard to read', () => {
    expect(problems((t) => (t.colors.onMain = '#1a8090'))).toContain('hard to read')
  })
  it('refuses a built-in name, a file name mismatch and junk', () => {
    expect(problems((t) => (t.id = 'fireworks'))).toContain('built-in')
    expect(checkTheme(good(), 'other').join()).toContain('match the file name')
    for (const junk of [null, 4, 'x', [], {}]) expect(checkTheme(junk).length).toBeGreaterThan(0)
    expect(problems((t) => (t.parts = { __proto__x: 1 }))).not.toBe('')
  })
})

describe('choosing a theme', () => {
  it('knows built-in and drawn themes, and falls back to confetti', () => {
    expect(themeOf('fireworks')).toBe('fireworks')
    expect(themeOf('jungle-safari')).toBe('jungle-safari')
    expect(themeOf('nope')).toBe('confetti')
    expect(isTheme('toString')).toBe(false)
    expect(artTheme('fireworks')).toBeNull()
  })
  it('keeps the host color for built-in themes only', () => {
    expect(inviteColors({ theme: 'confetti', accent: 'berry' }).color).toBe('#c2366b')
    expect(inviteColors({ theme: 'space-mission', accent: 'berry' }).color).toBe('#ffd23f')
  })
  it('keeps rainbow party last', () => {
    expect(ART_THEMES.at(-1)?.id).toBe('rainbow-party')
    expect(themeChoices().at(-1)).toMatchObject({ key: 'rainbow-party', bestFor: [] })
    expect(themesFor('birthday').at(-1)?.invite).toBe('rainbow-party')
    expect(themesFor('other').at(-1)?.invite).toBe('rainbow-party')
  })
  it('offers every party idea an invite theme that exists', () => {
    for (const idea of PARTY_THEMES) if (idea.invite) expect(isTheme(idea.invite)).toBe(true)
    expect(new Set(themeChoices().map((t) => t.key)).size).toBe(themeChoices().length)
  })
})
