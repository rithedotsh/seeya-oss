// Checks every theme in /themes: safe, readable, light enough for older phones, and listed.
// Usage: pnpm check:themes            (all themes)
//        pnpm check:themes pirate-cove
import { readFileSync, readdirSync } from 'node:fs'
import { LIMITS, checkTheme } from '../lib/themes/check.ts'

const dir = new URL('../themes/', import.meta.url)
const only = process.argv[2]?.replace(/^.*\//, '').replace(/\.json$/, '')
const index = readFileSync(new URL('index.ts', dir), 'utf8')
const files = readdirSync(dir).filter((f) => f !== 'index.ts' && f !== 'README.md')
const names = files.map((f) => f.replace(/\.json$/, ''))
let failed = 0

if (only && !names.includes(only)) {
  console.error(`There is no themes/${only}.json`)
  process.exit(1)
}

for (const [i, file] of files.entries()) {
  const id = names[i]
  if (only && id !== only) continue
  const problems = []
  if (!file.endsWith('.json')) problems.push('Only .json theme files belong in /themes.')
  else {
    const text = readFileSync(new URL(file, dir), 'utf8')
    const bytes = Buffer.byteLength(text)
    if (bytes > LIMITS.fileBytes) problems.push(`The file is ${bytes} bytes. The limit is ${LIMITS.fileBytes}.`)
    try {
      problems.push(...checkTheme(JSON.parse(text), id))
    } catch (error) {
      problems.push(`This isn't valid JSON: ${error.message}`)
    }
    if (!index.includes(`from './${file}'`)) problems.push('Add it to themes/index.ts, so hosts can pick it.')
  }
  if (problems.length) failed += 1
  console.log(problems.length ? `✗ ${id}` : `✓ ${id}`)
  for (const p of problems) console.log(`    ${p}`)
}

if (failed) {
  console.error(`\n${failed} ${failed === 1 ? 'theme needs' : 'themes need'} a fix.`)
  process.exit(1)
}
console.log('\nAll good. See it at http://localhost:3000/themes after pnpm dev.')
