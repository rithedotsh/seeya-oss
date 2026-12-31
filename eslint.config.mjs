import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Unused code is a warning to clean up, not a blocker. A leading _ marks it as intended.
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Photos are private and streamed by the app (images.unoptimized), so next/image adds nothing.
      '@next/next/no-img-element': 'off',
      // The React Compiler rules flag some older effects that work fine today. Warnings for
      // now so they get cleaned up one by one, not in a risky sweep.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', '.album-local/**', 'node_modules/**']),
])
