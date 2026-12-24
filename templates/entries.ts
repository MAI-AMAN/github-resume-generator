export type EntryKind = "experience" | "projects" | "education" | "awards"
export type Entry = { title: string, place: string, dates: string, text: string }

const month = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s+|\d{1,2}\/)?`
const year = String.raw`(?:19|20)\d{2}`
const range = new RegExp(String.raw`\(?\b${month}${year}\s*(?:[-–—]|to)\s*(?:${month}${year}|present|current|now|ongoing)\b\)?`, "i")
const single = new RegExp(String.raw`[(,|–—-]?\s*\b${month}${year}\)?\s*$`, "i")
// Symbol fonts can turn a bullet into a private-use or control character.
const bullet = /^(?:[•●▪◦*○–-]|\p{Co}|\p{Cc})\s*|^o\s+(?=[A-Z])/u
const labelled = /^(company(?: name)?|organi[sz]ation|employer|role|position|designation|duration|period|responsibilities)\s*:\s*(.*)$/i
const role = /\b(engineer|developer|intern|manager|analyst|designer|lead|consultant|scientist|assistant|director|head|officer|architect|teacher|researcher|administrator|coordinator)\b/i
const degree = /\b(b\.?\s?e|b\.?\s?tech|b\.?\s?sc|b\.?\s?a|m\.?\s?sc|m\.?\s?tech|mba|ph\.?\s?d|bachelor|master|diploma|degree|class|higher secondary|certificate)\b/i

const tidy = (value: string) => value.replace(/^[\s|,•●–—-]+|[\s|,–—-]+$/g, "").trim()

/** PDF lines break at the page edge. Join those, and keep one line for each bullet. */
function unwrap(lines: string[]) {
  return lines.reduce<string[]>((all, line) => {
    if (!all.length || bullet.test(line)) all.push(line.replace(bullet, ""))
    else all[all.length - 1] += " " + line
    return all
  }, []).filter(Boolean).join("\n")
}

/** Projects often have no dates, so a short heading after finished bullets starts the next one. */
function blocks(text: string, kind: EntryKind) {
  const parts = text.split(/\n\s*\n/).map(part => part.split("\n").map(line => line.trim()).filter(Boolean)).filter(part => part.length)
  if (kind === "awards") return parts.flatMap(part => part.some(line => bullet.test(line)) ? unwrap(part).split("\n").map(line => [line]) : part.map(line => [line]))
  if (kind === "education") return parts.flatMap(part => {
    // The first entry shows how many lines sit above each date.
    const dated = part.flatMap((line, index) => range.test(line) || single.test(line) ? [index] : [])
    if (dated.length < 2 || dated[0] > 2) return [part]
    const starts = [0, ...dated.slice(1).map((at, index) => Math.max(dated[index] + 1, at - dated[0]))]
    return starts.map((start, index) => part.slice(start, starts[index + 1]))
  })
  if (kind !== "projects" || parts.length !== 1) return parts
  const found: string[][] = []
  let body = false
  for (const [index, line] of parts[0].entries()) {
    const previous = parts[0][index - 1] ?? ""
    const titled = /^(?:[•●▪*-]\s*)?title:/i.test(line)
    const heading = body && !bullet.test(line) && /^[A-Z0-9]/.test(line) && line.length < 110 && (/[.!]$/.test(previous) || previous.length < 60)
    if (!found.length || titled || heading) { found.push([line]); body = false }
    else { found.at(-1)!.push(line); body ||= bullet.test(line) }
  }
  return found
}

/** Splits a resume section into editable entries. A wrong guess is fixed by the person on the details screen. */
export function toEntries(text: string | undefined, kind: EntryKind): Entry[] {
  if (!text?.trim()) return []
  return blocks(text, kind).map(lines => {
    const entry: Entry = { title: "", place: "", dates: "", text: "" }
    const rest: string[] = []
    lines.forEach((raw, index) => {
      let line = raw
      const label = kind === "experience" ? raw.replace(bullet, "").match(labelled) : null
      if (label) {
        const [, key, value] = label
        if (/^(role|position|designation)/i.test(key)) { entry.title = value; return }
        if (/^(company|organi|employer)/i.test(key)) { entry.place = value; return }
        if (/^(duration|period)/i.test(key)) { entry.dates = value; return }
        if (!value) return
        line = value
      }
      const several = kind === "awards" && (line.match(/\b(?:19|20)\d{2}\b/g)?.length ?? 0) > 1
      const match = several || entry.dates || index > 3 || (index > 0 && bullet.test(line)) ? null : line.match(range) ?? (index < 3 ? line.match(single) : null)
      if (match) entry.dates = tidy(match[0].replace(/[()]/g, ""))
      const left = match ? tidy(line.replace(match[0], " ")) : line
      if (left) rest.push(left)
    })
    if (!entry.title) entry.title = tidy((rest.shift() ?? "").replace(bullet, "").replace(/^title:\s*/i, ""))
    if (kind === "projects") {
      // "Name | tools" and "Name: what it does" are both common on one line.
      const [name, ...tools] = entry.title.split(/\s*\|\s*/)
      if (tools.length) { entry.title = name; entry.place = tools.join(", ") }
      else {
        const parts = entry.title.match(/^([^:]{2,50}):\s+(.{12,})$/)
        if (parts) { entry.title = parts[1]; rest.unshift(parts[2][0].toUpperCase() + parts[2].slice(1)) }
      }
    } else if (kind !== "awards" && !entry.place && rest.length && !bullet.test(rest[0]) && rest[0].length < 110) {
      entry.place = tidy(rest.shift()!)
      const swap = kind === "experience" ? role.test(entry.place) && !role.test(entry.title) : degree.test(entry.place) && !degree.test(entry.title)
      if (swap) [entry.title, entry.place] = [entry.place, entry.title]
    }
    if (!entry.place && (kind === "experience" || kind === "education")) {
      // "Backend Engineer, Northwind Pay" on one line.
      const known = kind === "experience" ? role : degree
      const [left, right, more] = entry.title.split(/,\s+/)
      if (right && !more && known.test(left) && !known.test(right)) { entry.title = left; entry.place = right }
    }
    entry.text = unwrap(rest)
    return entry
  }).filter(entry => entry.title || entry.text)
}

/** The plain-text form: one block for each entry, with a blank line between them. */
export function fromEntries(entries: Entry[]) {
  return entries.map(entry => [entry.title, entry.place, entry.dates, entry.text].map(part => part.trim().replace(/\n\s*\n+/g, "\n")).filter(Boolean).join("\n")).filter(Boolean).join("\n\n")
}
