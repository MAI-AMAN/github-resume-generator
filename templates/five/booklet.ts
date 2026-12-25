import type { Entry } from "../entries"
import type { Job, Person, Work } from "./person"

export type Paper = "red" | "sky" | "white" | "navy"
export type Spread = { id: string, subject: string, label: string, paper: Paper } & (
  | { kind: "cover" | "about" | "contact" }
  | { kind: "job", job: Job }
  | { kind: "work", pair: Work[] }
  | { kind: "records", left: Group, right?: Group }
)
export type Group = { title: string, entries: Entry[] }

/** The line under the name. A short bio stands in for a missing headline when there is no photo, and is then not repeated inside. */
export const coverLine = (person: Person) => person.headline || (!person.photo && person.about.length <= 160 ? person.about : "")

/** One subject per spread, in the order it would be told. */
export function toSpreads(person: Person): Spread[] {
  const spreads: Spread[] = [{ kind: "cover", id: "cover", subject: "Cover", label: "Cover", paper: "red" }]
  const about = person.about !== coverLine(person) && person.about
  if (about || person.skills.length) {
    const subject = about ? "About" : "Skills"
    spreads.push({ kind: "about", id: "about", subject, label: subject, paper: "sky" })
  }
  person.jobs.forEach((job, index) => spreads.push({
    kind: "job", id: `experience-${index + 1}`, subject: "Experience", paper: "white", job,
    label: [job.title, job.place].filter(Boolean).join(", ") || "Experience",
  }))
  for (let at = 0; at < person.work.length; at += 2) {
    const pair = person.work.slice(at, at + 2)
    spreads.push({ kind: "work", id: `work-${at / 2 + 1}`, subject: "Work", label: pair.map(item => item.title).join(", "), paper: "navy", pair })
  }
  const groups = [{ title: "Education", entries: person.education as Entry[] }, { title: "Awards", entries: person.awards }].filter(group => group.entries.length)
  if (groups.length) {
    const label = groups.map(group => group.title).join(" and ")
    spreads.push({ kind: "records", id: "education", subject: groups[0].title, label, paper: "sky", left: groups[0], right: groups[1] })
  }
  spreads.push({ kind: "contact", id: "contact", subject: "Contact", label: "Contact", paper: "red" })
  return spreads
}
