import confetti from 'canvas-confetti'

const COLORS = ['#ff6b2c', '#3dccc7', '#ffd84d', '#24143d', '#ffffff']

export function celebrate(extraColor?: string | string[]) {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const colors = Array.isArray(extraColor) ? extraColor : extraColor ? [extraColor, ...COLORS] : COLORS
  const shared = { colors, disableForReducedMotion: true, zIndex: 60, scalar: 1.1 }
  confetti({ ...shared, particleCount: 70, spread: 70, origin: { x: 0.2, y: 0.9 }, angle: 60 })
  confetti({ ...shared, particleCount: 70, spread: 70, origin: { x: 0.8, y: 0.9 }, angle: 120 })
}
