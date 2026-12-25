import type { Entry } from "../entries"
import type { Person, Work } from "./person"

export type Paper = "red" | "sky" | "white" | "navy"
export type Item = { title: string, facts: string[], text: string, live?: string, url?: string }
export type Slide = { id: string, part: string, paper: Paper } & (
  | { kind: "cover" | "about" | "contact" }
  | { kind: "items", items: Item[] }
)

/** The line under the name. A short bio stands in for a missing headline, and is then not repeated inside. */
export const coverLine = (person: Person) => person.headline || (person.about.length <= 160 ? person.about : "")

const fromEntry = ({ title, place, dates, text }: Entry): Item => ({ title: title || place, facts: [[title && place, dates].filter(Boolean).join(", ")].filter(Boolean), text })
const fromWork = ({ title, text, tools, dates, live, url }: Work): Item => ({ title, facts: [tools.join(", "), dates].filter(Boolean), text, live, url })

/** About how many lines an entry takes on a slide. */
const height = ({ text }: Item) => 2 + text.split("\n").reduce((sum, line) => sum + Math.ceil(line.trim().length / 70), 0)

/** Puts short entries together, up to four on a slide, and leaves a long one the room it needs. */
export function group(items: Item[]) {
  const slides: Item[][] = []
  let left = 0
  for (const item of items) {
    const last = slides.at(-1)
    if (last && last.length < 4 && height(item) <= left) { last.push(item); left -= height(item) }
    else { slides.push([item]); left = 11 - height(item) }
  }
  // One entry alone after a full slide looks forgotten, so the last two slides share.
  for (;;) {
    const [before, last] = slides.slice(-2)
    if (!last || before.length < last.length + 2 || [before.at(-1)!, ...last].reduce((sum, item) => sum + height(item), 0) > 11) return slides
    last.unshift(before.pop()!)
  }
}

/** One subject at a time, in the order it would be told. */
export function toSlides(person: Person): Slide[] {
  const parts = (part: string, id: string, paper: Paper, items: Item[]): Slide[] =>
    group(items).map((some, index) => ({ kind: "items", id: `${id}-${index + 1}`, part, paper, items: some }))
  const about = person.about !== coverLine(person) && person.about
  return [
    { kind: "cover", id: "cover", part: "Cover", paper: "red" },
    ...(about ? [{ kind: "about", id: "about", part: "About", paper: "sky" } as const] : []),
    ...parts("Experience", "experience", "white", person.jobs.map(fromEntry)),
    ...parts("Work", "work", "navy", person.work.map(fromWork)),
    ...parts(person.education.length && person.awards.length ? "Education and awards" : person.education.length ? "Education" : "Awards", "education", "sky", [...person.education, ...person.awards].map(fromEntry)),
    { kind: "contact", id: "contact", part: "Contact", paper: "red" },
  ]
}
