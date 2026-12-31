import { describe, expect, it } from 'vitest'
import { coverCrop, frameOrder } from '@/lib/gif-maker'

describe('frameOrder', () => {
  it('plays forward by default', () => {
    expect(frameOrder(4, false)).toEqual([0, 1, 2, 3])
  })
  it('bounces back without repeating the ends', () => {
    expect(frameOrder(4, true)).toEqual([0, 1, 2, 3, 2, 1])
  })
  it('skips bounce when there are too few frames to matter', () => {
    expect(frameOrder(2, true)).toEqual([0, 1])
  })
})

describe('coverCrop', () => {
  it('crops the sides of a wide photo for a square GIF', () => {
    expect(coverCrop(2000, 1000, 480, 480)).toEqual({ sx: 500, sy: 0, sw: 1000, sh: 1000 })
  })
  it('crops the top and bottom of a tall photo for a wide GIF', () => {
    const c = coverCrop(1000, 2000, 540, 304)
    expect(c.sx).toBeCloseTo(0)
    expect(c.sw).toBeCloseTo(1000)
    expect(Math.round(c.sh)).toBe(563)
    expect(Math.round(c.sy)).toBe(719)
  })
})
