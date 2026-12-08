// Path to a theme image in public/theme (assets from the PEMIRA graphics kit).
export const theme = (name: string) => `/theme/${name}.webp`

export const CURTAIN_KEY = 'pemira-curtain-opened'

/** Whether the curtain intro will play on this page load (first visit this session). */
export function curtainWillPlay() {
  try {
    return !sessionStorage.getItem(CURTAIN_KEY)
  } catch {
    return false
  }
}
