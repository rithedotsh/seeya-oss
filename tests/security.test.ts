import { afterEach, describe, expect, it } from 'vitest'
import { blockedFileName, looksLikeMedia, mediaType } from '@/lib/album'
import { clientIp } from '@/lib/client-ip'

const h = (init: Record<string, string>) => new Headers(init)

describe('client IP for rate limits', () => {
  afterEach(() => {
    delete process.env.VERCEL
  })

  it('takes the right-most public address a reverse proxy appended', () => {
    expect(clientIp(h({ 'x-forwarded-for': '1.2.3.4, 203.0.113.7' }))).toBe('203.0.113.7')
  })

  it('skips private proxy hops such as a Docker network', () => {
    expect(clientIp(h({ 'x-forwarded-for': '1.2.3.4, 203.0.113.7, 172.18.0.1' }))).toBe('203.0.113.7')
  })

  it('falls back to x-real-ip, then a shared bucket', () => {
    expect(clientIp(h({ 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2')
    expect(clientIp(h({}))).toBe('unknown')
  })

  it('uses the platform header on Vercel', () => {
    process.env.VERCEL = '1'
    expect(clientIp(h({ 'x-vercel-forwarded-for': '203.0.113.9', 'x-forwarded-for': '1.2.3.4' }))).toBe('203.0.113.9')
  })
})

describe('album upload checks', () => {
  it('refuses web pages and programs whatever type the browser claims', () => {
    expect(blockedFileName('party.html')).toBe(true)
    expect(blockedFileName('cake.svg')).toBe(true)
    expect(blockedFileName('setup.exe')).toBe(true)
    expect(blockedFileName('IMG_0042.HEIC')).toBe(false)
    expect(mediaType('text/html', 'party.html')).toBeNull()
  })

  it('checks the first bytes really are a photo or video', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
    const mp4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])
    const html = new TextEncoder().encode('<!doctype html><script>')
    expect(looksLikeMedia(jpeg, 'photo')).toBe(true)
    expect(looksLikeMedia(mp4, 'video')).toBe(true)
    expect(looksLikeMedia(html, 'photo')).toBe(false)
    expect(looksLikeMedia(mp4, 'jpeg')).toBe(false)
  })
})
