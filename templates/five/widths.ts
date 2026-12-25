import type { CSSProperties } from "react"

/** Rough width of a letter in ems, on the wide side: a title that is a little small is fine, a cut one is not. */
function em(letter: string) {
  if (/[MW@%]/.test(letter)) return 1.12
  if (/[mw]/.test(letter)) return 1
  if (/[A-Z&]/.test(letter)) return 0.84
  if (/[iljtfrI.,:;'!|()[\]/-]/.test(letter)) return 0.46
  if (/[a-z\d_]/.test(letter)) return 0.66
  return letter.codePointAt(0)! < 0x2e80 ? 0.84 : 1.06
}
export const ems = (text: string) => [...text].reduce((sum, letter) => sum + em(letter), 0)

/** The places where a name may go on to the next line: spaces, and after the signs that join words in "my-project_name". */
export const pieces = (text: string) => text.split(/(?<=[-_/.@])(?=[^-_/.@\s])/)

/** Width of the longest part that must stay in one piece. A stylesheet divides the room by it to get a size that fits. */
export const widest = (text: string) => Math.max(2, ...pieces(text).flatMap(piece => piece.split(/\s+/)).map(ems))
export const room = (text: string) => ({ "--widest": widest(text).toFixed(2) }) as CSSProperties
