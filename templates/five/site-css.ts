type Rule = { head: string, body?: string }

/** Cuts a stylesheet into its outermost rules. Quotes, comments and brackets may hold braces of their own. */
function toRules(css: string) {
  const rules: Rule[] = []
  let start = 0, open = -1, depth = 0, brackets = 0
  for (let at = 0; at < css.length; at++) {
    const letter = css[at]
    if (letter === "\\") at++
    else if (letter === '"' || letter === "'") { while (++at < css.length && css[at] !== letter) if (css[at] === "\\") at++ }
    else if (letter === "/" && css[at + 1] === "*") {
      const end = css.indexOf("*/", at + 2)
      const after = end < 0 ? css.length : end + 2
      css = css.slice(0, at) + css.slice(after)
      at--
    }
    else if (letter === "(") brackets++
    else if (letter === ")") brackets--
    else if (brackets > 0) continue
    else if (letter === "{") { if (depth++ === 0) open = at }
    else if (letter === "}" && --depth === 0) {
      rules.push({ head: css.slice(start, open).trim(), body: css.slice(open + 1, at) })
      start = at + 1
    }
    else if (letter === ";" && depth === 0) {
      rules.push({ head: css.slice(start, at).trim() })
      start = at + 1
    }
  }
  return rules
}

/** Splits "a, b:is(c, d)" at the first comma only. */
function selectors(head: string) {
  const parts = [""]
  let depth = 0
  for (const letter of head) {
    if (letter === "(" || letter === "[") depth++
    if (letter === ")" || letter === "]") depth--
    if (letter === "," && !depth) parts.push("")
    else parts[parts.length - 1] += letter
  }
  return parts.map(part => part.trim())
}

const className = /\.((?:[a-z_-]|\\.|[^\x00-\x7f])(?:[\w-]|\\.|[^\x00-\x7f])*)/gi
/** ":is(.a, .b)" needs only one of its classes, so it is read as one selector for each. */
function branches(selector: string): string[] {
  const start = selector.search(/:(?:is|where)\(/i)
  if (start < 0) return [selector]
  const open = selector.indexOf("(", start)
  let end = open, depth = 0
  do { if (selector[end] === "(") depth++; if (selector[end] === ")") depth-- } while (depth && ++end < selector.length)
  return selectors(selector.slice(open + 1, end)).flatMap(part => branches(selector.slice(0, start) + part + selector.slice(end + 1)))
}
const needs = (selector: string) => [...selector.replace(/"[^"]*"|'[^']*'/g, "").replace(/\[[^\]]*\]|:not\([^)]*\)/g, "").matchAll(className)].map(([, name]) => name.replace(/\\/g, ""))

export type Face = { family: string, url?: string, base: string, text: string, range: string, weight: string }
const value = (body: string, name: string) => body.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, "i"))?.[1].trim() ?? ""

/** Keeps the rules that can apply to a page using these classes, and lists the fonts apart. */
export function pick(css: string, classes: Set<string>, base = ""): { css: string, faces: Face[] } {
  const faces: Face[] = []
  const walk = (text: string): string => toRules(text).map(({ head, body }) => {
    if (body === undefined) return /^@layer\b/i.test(head) ? `${head};` : ""
    if (/^@font-face\b/i.test(head)) {
      faces.push({
        family: value(body, "font-family").replace(/["']/g, ""), url: body.match(/url\(\s*["']?([^"')]+)/)?.[1], base, text: body,
        range: value(body, "unicode-range"), weight: value(body, "font-weight"),
      })
      return ""
    }
    if (/^@(media|supports|layer|container)\b/i.test(head)) {
      const inside = walk(body)
      return inside && `${head}{${inside}}`
    }
    if (/^@((-webkit-)?keyframes|property)\b/i.test(head)) return `${head}{${body}}`
    if (head.startsWith("@")) return ""
    const kept = selectors(head).filter(selector => branches(selector).some(branch => needs(branch).every(name => classes.has(name))))
    return kept.length ? `${kept.join(",")}{${body}}` : ""
  }).join("")
  const kept = walk(css)
  // An animation or property nothing refers to any more only adds weight.
  const used = kept.replace(/@(?:(?:-webkit-)?keyframes|property)\s+[\w-]+/g, "")
  return {
    faces,
    css: toRules(kept).filter(({ head }) => {
      const name = head.match(/^@(?:(?:-webkit-)?keyframes|property)\s+([\w-]+)/i)?.[1]
      return !name || new RegExp(`${name.startsWith("--") ? "var\\(\\s*" : "(?<![\\w-])"}${name}(?![\\w-])`).test(used)
    }).map(({ head, body }) => body === undefined ? `${head};` : `${head}{${body}}`).join("\n"),
  }
}

/** True when a font file holds at least one of the letters. A file without a range holds them all. */
export function covers(range: string, text: string) {
  if (!range) return true
  const spans = range.split(",").map(part => {
    const [from, to = from] = part.trim().replace(/^u\+/i, "").split("-")
    return [parseInt(from.replace(/\?/g, "0"), 16), parseInt(to.replace(/\?/g, "f"), 16)]
  })
  return [...new Set(text)].some(letter => {
    const code = letter.codePointAt(0)!
    return spans.some(([from, to]) => code >= from && code <= to)
  })
}

/** The font files this page needs. Two weights that share one file become one entry, so the file is stored once. */
export function facesFor(faces: Face[], css: string, text: string) {
  const needed = new Map<string, Face>()
  for (const face of faces) {
    if (!css.includes(face.family) || (face.url && !covers(face.range, text))) continue
    const id = face.text.replace(/font-weight:[^;]*;?/i, "")
    const same = needed.get(id)
    if (!same || !face.url) { needed.set(id, face); continue }
    const weights = `${same.weight} ${face.weight}`.split(/\s+/).map(Number).filter(Boolean).sort((a, b) => a - b)
    const weight = `${weights[0]} ${weights.at(-1)}`
    needed.set(id, { ...same, weight, text: same.text.replace(/font-weight:[^;]*/i, `font-weight:${weight}`) })
  }
  return [...needed.values()]
}
