import type { CSSProperties } from "react"

/** Feature's alphabet: every tool has one shape and one ink, and keeps them everywhere on the page. */
export type Form = { tool: string, shape: number, ink: string }

const inks = ["#ff4b2b", "#38a3ff", "#ff93c3", "#00b46e", "#ffcf33"]
/** Width of each shape for a height of 1. */
const ratios = [1, 2, 1, 0.42, 1.05, 1]
const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, "")

function hash(text: string) {
  let value = 0x811c9dc5
  for (const character of text) value = Math.imul(value ^ character.codePointAt(0)!, 0x01000193)
  return value >>> 0
}

/** Gives out shapes in reading order. Neighbours never share a shape or an ink, and all 30 pairs are used before one repeats. */
export function alphabet(tools: string[]) {
  const forms = new Map<string, Form>()
  const used = new Set<string>()
  let last = -1
  for (const tool of tools) {
    const known = forms.get(key(tool))
    if (known) {
      // "Kafka" from the person reads better than "kafka" from a repository topic.
      if (known.tool === known.tool.toLowerCase()) known.tool = tool
      continue
    }
    const ink = inks[forms.size % inks.length]
    if (used.size === 30) used.clear()
    const start = hash(key(tool)) % 6
    const order = Array.from({ length: 6 }, (_, step) => (start + step) % 6)
    const free = order.filter(shape => !used.has(shape + ink))
    const shape = free.find(option => option !== last) ?? free[0] ?? start
    used.add(shape + ink)
    last = shape
    forms.set(key(tool), { tool, shape, ink })
  }
  return (tool: string) => forms.get(key(tool))!
}

/** Draws one shape standing on `base`, with its left edge at `x`. */
function path(shape: number, x: number, base: number, height: number) {
  const width = height * ratios[shape], top = base - height, r = height / 2
  switch (shape) {
    case 0: return `M${x} ${base - r}a${r} ${r} 0 1 0 ${height} 0a${r} ${r} 0 1 0 ${-height} 0`
    case 1: return `M${x} ${base}a${height} ${height} 0 0 1 ${width} 0z`
    case 2: return `M${x} ${base - r}a${r} ${r} 0 1 0 ${height} 0a${r} ${r} 0 1 0 ${-height} 0M${x + r / 2} ${base - r}a${r / 2} ${r / 2} 0 1 1 ${r} 0a${r / 2} ${r / 2} 0 1 1 ${-r} 0`
    case 3: return `M${x} ${base}V${top}h${width}V${base}z`
    case 4: return `M${x} ${base}L${x + width / 2} ${top}L${x + width} ${base}z`
    default: return `M${x} ${base}V${top}a${height} ${height} 0 0 1 ${width} ${height}z`
  }
}

/** The shapes overlap in one row across the frame, or climb the frame when it is tall. */
export function Print({ forms, width, height, className }: { forms: Form[], width: number, height: number, className?: string }) {
  const tall = height > width
  const overlap = 0.78
  const sum = forms.reduce((all, form) => all + Math.sqrt(ratios[form.shape]), 0)
  const unit = Math.min(height * (forms.length === 1 ? 1.5 : 1.22), width * 1.06 / (sum * overlap))
  let left = Math.min(0, (width - unit * sum * overlap) / 2) - unit * 0.06
  // Few shapes cannot fill a wide frame, so they stand to the right of centre.
  if (unit * sum * overlap < width * 0.9) left = (width - unit * sum * overlap) * 0.62
  return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
    {forms.map((form, index) => {
      const ratio = ratios[form.shape]
      let d: string
      if (tall) {
        const size = Math.min(width * 0.94 / ratio, height * (forms.length < 3 ? 0.86 : 0.58))
        const base = height - (forms.length > 1 ? (height * 0.98 - size) * (index / (forms.length - 1)) : 0)
        const room = width * 1.06 - size * ratio
        d = path(form.shape, index % 2 ? room : -width * 0.06, base, size)
      } else {
        const w = unit * Math.sqrt(ratio)
        const before = forms.slice(0, index).reduce((all, one) => all + unit * Math.sqrt(ratios[one.shape]), 0)
        d = path(form.shape, left + before * overlap, height, w / ratio)
      }
      return <path key={index} d={d} fill={form.ink} fillRule="evenodd" style={{ "--order": index } as CSSProperties}/>
    })}
  </svg>
}

/** One shape at text size, for keys and rows. */
export function Mark({ form }: { form: Form }) {
  const width = Math.max(6, 20 * ratios[form.shape])
  return <svg viewBox={`0 0 ${width} 20`} width={width * 0.9} height={18} aria-hidden="true"><path d={path(form.shape, 0, 20, 20)} fill={form.ink} fillRule="evenodd"/></svg>
}
