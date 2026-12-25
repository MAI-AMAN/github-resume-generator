import type { PortfolioData } from "@/types/portfolio"
import type { Draft } from "../deck-data"
import type { Entry } from "../entries"

/** Years as decimals, so June 2023 is 2023.42. `to` is null while something is still going. */
export type Span = { from: number, to: number | null }
export type Job = Entry & { span: Span | null }
export type Work = {
  title: string, text: string, tools: string[], dates: string, span: Span | null
  url?: string, live?: string, stars: number, fromGithub: boolean
}
export type Person = {
  name: string, username: string, headline: string, about: string
  /** Only a photo the person uploaded. The GitHub avatar can be a tiny generated pattern, so never enlarge it. */
  photo?: { src: string, x?: number, y?: number, zoom?: number }
  avatar: string
  location?: string
  links: { label: "GitHub" | "LinkedIn" | "Email" | "Website", href: string, text: string }[]
  jobs: Job[], work: Work[], education: Job[], awards: Entry[], skills: string[]
}

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const point = /(?:([a-z]{3})[a-z]*\.?,?\s+|(\d{1,2})\/)?((?:19|20)\d{2})/gi

export function toSpan(dates: string): Span | null {
  const found = [...dates.matchAll(point)].map(([, word, number, year]) => {
    const month = word ? months.indexOf(word.toLowerCase()) : number ? Number(number) - 1 : -1
    return { year: Number(year), month: month >= 0 && month < 12 ? month : null }
  })
  if (!found.length) return null
  const [start, end] = found
  const from = start.year + (start.month ?? 0) / 12
  if (/present|current|now|ongoing/i.test(dates)) return { from, to: null }
  // "2018 - 2022" and "May 2023" both run to the end of what they name.
  const last = end ?? start
  const to = last.year + (last.month === null ? (end ? 0.5 : 1) : (last.month + 1) / 12)
  return { from, to: Math.max(to, from + 1 / 12) }
}

const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, "")
const list = (value = "") => value.split(",").map(item => item.trim()).filter(Boolean)
export const unique = (items: string[]) => items.filter((item, index) => items.findIndex(other => key(other) === key(item)) === index)
const decimal = (iso: string) => { const date = new Date(iso); return date.getUTCFullYear() + date.getUTCMonth() / 12 }

/** A web address that is safe to link to. "example.org" gains https, and anything that is not a web page is dropped. */
export function web(value?: string | null) {
  const text = value?.trim()
  if (!text) return undefined
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(text) ? text : `https://${text}`)
    return /^https?:$/.test(url.protocol) ? url.href : undefined
  } catch { return undefined }
}

/** Everything a design may show. Hidden projects and unshared contact details never get this far. */
export function toPerson({ profile, projects }: PortfolioData, draft: Draft = {}): Person {
  const share = draft.share ?? []
  const repos = (projects?.featured ?? []).filter(repo => !draft.hidden?.includes(repo.url))
  const place = (url: string) => { const at = draft.order?.indexOf(url) ?? -1; return at < 0 ? Infinity : at }
  if (draft.order) repos.sort((a, b) => place(a.url) === place(b.url) ? 0 : place(a.url) - place(b.url))
  const own = (draft.entries?.projects ?? []).filter(entry => entry.title.trim())
  const work: Work[] = repos.map(repo => {
    const match = own.find(entry => key(entry.title) === key(repo.name))
    const from = decimal(repo.created_at)
    return {
      title: match?.title ?? repo.name,
      text: draft.notes?.[repo.url]?.trim() || match?.text || repo.description || "",
      tools: unique([...list(match?.place), ...(repo.language ? [repo.language] : []), ...repo.topics]),
      dates: match?.dates ?? "", span: toSpan(match?.dates ?? "") ?? { from, to: Math.max(from, decimal(repo.pushed_at ?? repo.updated_at)) },
      url: repo.url, live: web(repo.homepage), stars: repo.stars, fromGithub: true,
    }
  })
  for (const entry of own) if (!repos.some(repo => key(repo.name) === key(entry.title)))
    work.push({ title: entry.title, text: entry.text, tools: list(entry.place), dates: entry.dates, span: toSpan(entry.dates), stars: 0, fromGithub: false })
  const dated = (entries: Entry[] = []) => entries.filter(entry => entry.title.trim() || entry.place.trim() || entry.text.trim()).map(entry => ({ ...entry, span: toSpan(entry.dates) }))
  const links: Person["links"] = [{ label: "GitHub", href: `https://github.com/${profile.username}`, text: profile.username }]
  const linkedin = web(draft.linkedin), website = web(profile.website), email = draft.email?.trim()
  if (linkedin) links.push({ label: "LinkedIn", href: linkedin, text: linkedin.replace(/^.*\/in\//, "").replace(/\/$/, "") })
  if (email && share.includes("email")) links.unshift({ label: "Email", href: `mailto:${email}`, text: email })
  if (website) links.push({ label: "Website", href: website, text: website.replace(/^https?:\/\/(www\.)?|\/$/g, "") })
  return {
    name: draft.name?.trim() || profile.name || profile.username, username: profile.username,
    headline: draft.headline?.trim() || "", about: draft.about?.trim() || profile.bio || "",
    photo: draft.photo ? { src: draft.photo, x: draft.x, y: draft.y, zoom: draft.zoom } : undefined,
    avatar: profile.avatar_url, location: share.includes("location") ? draft.location?.trim() || undefined : undefined, links,
    jobs: dated(draft.entries?.experience), work, education: dated(draft.entries?.education),
    awards: (draft.entries?.awards ?? []).filter(entry => entry.title.trim() || entry.text.trim()),
    skills: unique(draft.skills ? list(draft.skills) : repos.flatMap(repo => repo.language ? [repo.language] : [])),
  }
}

/** True when the entry itself names the skill. "Go" must not match "Google" or "ago", and "Java" must not match "JavaScript". */
export function names(skill: string, entry: { title: string, text: string, place?: string, tools?: string[] }) {
  if (entry.tools?.some(tool => key(tool) === key(skill))) return true
  const safe = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  // A short name such as "Go" or "R" is also a word, so its case has to match.
  return new RegExp(`(?<![\\w+#])${safe}(?![\\w+#])`, skill.length < 4 ? "" : "i").test([entry.title, entry.place, entry.text].join("\n"))
}
