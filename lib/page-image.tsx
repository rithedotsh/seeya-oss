import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { INK, PAPER, SUN, imageFonts } from '@/lib/invite-image'

export const PAGE_IMAGE_SIZE = { width: 1200, height: 630 }

/** The link preview for an occasion or game page: its headline, with a picture or a color beside it. */
export async function pageImage({ label, title, cover, color }: { label: string; title: string; cover?: string | null; color: string }) {
  const picture = cover
    ? `data:image/jpeg;base64,${(await readFile(path.join(process.cwd(), 'public/covers/small', `${cover}.jpg`))).toString('base64')}`
    : null
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', backgroundColor: '#fff1c7', color: INK, fontFamily: 'Figtree' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 760, padding: '56px 48px 56px 64px' }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', backgroundColor: SUN, border: `4px solid ${INK}`, borderRadius: 999, padding: '8px 24px', fontSize: 28 }}>
            {label}
          </div>
          <div style={{ display: 'flex', fontFamily: 'Bricolage', fontSize: title.length > 48 ? 62 : 74, lineHeight: 1.02, letterSpacing: -2 }}>{title}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 28 }}>
            <span style={{ fontFamily: 'Bricolage', fontSize: 40, marginRight: 20 }}>seeya!</span>
            Free, no app, no ads
          </div>
        </div>
        <div style={{ display: 'flex', width: 440, borderLeft: `6px solid ${INK}`, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          {picture ? (
            <img src={picture} width={434} height={630} style={{ objectFit: 'cover' }} alt="" />
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                width: 320,
                minHeight: 320,
                padding: 24,
                borderRadius: 48,
                border: `6px solid ${INK}`,
                backgroundColor: PAPER,
                fontFamily: 'Bricolage',
                fontSize: 60,
                lineHeight: 1,
                transform: 'rotate(-4deg)',
              }}
            >
              {label}
            </div>
          )}
        </div>
      </div>
    ),
    { ...PAGE_IMAGE_SIZE, fonts: await imageFonts() },
  )
}
