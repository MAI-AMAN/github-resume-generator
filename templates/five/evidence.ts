import { names, unique, type Person } from "./person.ts"

export type Item = { title: string, place: string, dates: string, text: string, tools: string[], url?: string, live?: string }
export const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)

/** Every skill with the jobs and projects that name it. `rest` are the skills nothing else on the page mentions. */
export function toEvidence(person: Person) {
  const jobs: Item[] = person.jobs.map(job => ({ ...job, tools: [] }))
  const work: Item[] = person.work.map(item => ({ ...item, place: "" }))
  const all = person.skills.length ? person.skills : unique(person.work.flatMap(item => item.tools))
  const skills = all.map(skill => ({ skill, items: [...jobs, ...work].filter(item => names(skill, item)) }))
  const proven = skills.filter(({ items }) => items.length)
  const first = proven.reduce<typeof proven[number] | undefined>((best, one) => one.items.length > (best?.items.length ?? 0) ? one : best, undefined)
  return { jobs, work, proven, first, rest: skills.filter(({ items }) => !items.length).map(({ skill }) => skill) }
}

/** The one line of an entry that names the skill, or its first line when only the tools do. */
export const lineFor = (skill: string, { text }: Item) =>
  lines(text).find(line => names(skill, { title: "", text: line })) ?? lines(text)[0] ?? ""

/** Splits text so that every odd part is the skill. */
export function split(text: string, skill: string) {
  const safe = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return text.split(new RegExp(`(?<![\\w+#])(${safe})(?![\\w+#])`, skill.length < 4 ? "" : "i"))
}

/** Type size that lets the words fill the first screen, as a share of the column's width. */
export function wallSize(words: string[]) {
  const letters = words.join(" ").length + 1
  const longest = Math.max(1, ...words.flatMap(word => word.split(/\s+/)).map(word => word.length))
  return Math.min(100 * Math.sqrt(1.17 / letters), 100 / (longest * 0.56), 30)
}
