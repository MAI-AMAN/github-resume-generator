import type { Person, Span } from "./person"

export type Band = "work" | "jobs" | "education"
export type Item = {
  id: string, band: Band, title: string, place: string, dates: string, text: string, tools: string[]
  span: Span | null, url?: string, live?: string
}
/** Positions are percentages of the chart's width. `side` is where the title goes and `room` is the space it has there. */
export type Bar = Item & { left: number, width: number, side: "in" | "right" | "left", room: number, open: boolean, row: number }

export function toItems(person: Person): Item[] {
  return [
    ...person.jobs.map((job, index) => ({ ...job, id: `job-${index}`, band: "jobs" as const, tools: [] })),
    ...person.work.map((work, index) => ({ ...work, id: `work-${index}`, band: "work" as const, place: "" })),
    ...person.education.map((entry, index) => ({ ...entry, id: `education-${index}`, band: "education" as const, tools: [] })),
  ].map(item => ({ ...item, title: item.title || item.place || "Untitled", place: item.title ? item.place : "" }))
}

/** Room a title needs, as a percentage of the chart on the narrowest screen that shows one. Chinese, Japanese and Korean letters are twice as wide. */
const measure = (title: string) => ([...title].reduce((sum, letter) => sum + (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(letter) ? 1.9 : 1), 0) * 8.6 + 26) / 706 * 100

/** Puts dated items on one clock and packs them into rows so that no bar or title covers another. */
export function toChart(items: Item[], today: number) {
  const dated = items.filter((item): item is Item & { span: Span } => item.span !== null && item.span.from <= today)
  if (!dated.length) return null
  const start = Math.floor(Math.min(...dated.map(item => item.span.from)))
  const total = Math.max(1, today - start)
  const at = (year: number) => Math.min(100, Math.max(0, (year - start) / total * 100))
  const bands = (["jobs", "work", "education"] as const).map(band => {
    const rows: { from: number, to: number }[][] = []
    const bars = dated.filter(item => item.band === band)
      .sort((a, b) => (b.span.to ?? Infinity) - (a.span.to ?? Infinity) || b.span.from - a.span.from)
      .map((item): Bar => {
        const open = item.span.to === null
        const left = Math.min(at(item.span.from), 99)
        const width = Math.max(1, at(item.span.to ?? today) - left)
        const need = measure(item.title), end = left + width
        const spaces = { in: width, right: 100 - end, left }
        const sides = ["in", "right", "left"] as const
        // A title too long for every place takes the widest one and is cut there. The story has it in full.
        const side = sides.find(place => need <= spaces[place]) ?? sides.reduce((a, b) => spaces[b] > spaces[a] ? b : a)
        const room = side === "in" ? width : Math.min(need, spaces[side])
        const from = side === "left" ? left - room : left, to = side === "right" ? end + room : end
        let row = rows.findIndex(taken => taken.every(box => to + 0.6 <= box.from || from - 0.6 >= box.to))
        if (row < 0) row = rows.push([]) - 1
        rows[row].push({ from, to })
        return { ...item, left, width, side, room, open, row }
      })
    return { band, bars, rows: rows.length }
  }).filter(group => group.bars.length)
  const step = Math.ceil(total / 12)
  const years = Array.from({ length: Math.floor(today) - start + 1 }, (_, index) => start + index).filter(year => (year - start) % step === 0 && (year === start || at(year) < 94))
  return { start, total, bands, at, years }
}
