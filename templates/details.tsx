"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { PiArrowDown, PiArrowLeft, PiArrowUp, PiCamera, PiPlus, PiTrash, PiX } from "react-icons/pi"
import { linkedinUrl } from "@/lib/utils/handles"
import type { PortfolioData } from "@/types/portfolio"
import { portfolioPath } from "./catalog"
import { crop, localDraft, portrait, type Draft } from "./deck-data"
import { fromEntries, toEntries, type Entry, type EntryKind } from "./entries"
import styles from "./details.module.css"

type Shared = "email" | "location"
type Entries = Record<EntryKind, Entry[]>
type Working = Draft & { entries: Entries, share: Shared[], order: string[], hidden: string[], notes: Record<string, string> }

const kinds: Record<EntryKind, { heading: string, one: string, fields: [title: string, place?: string, text?: string] }> = {
  experience: { heading: "Experience", one: "job", fields: ["Role", "Company", "What did you do, and what changed because of it?"] },
  projects: { heading: "Projects", one: "project", fields: ["Project name", "Built with", "What does it do, and for whom?"] },
  education: { heading: "Education", one: "degree or course", fields: ["Degree or course", "School", "Grade, courses or activities"] },
  awards: { heading: "Achievements", one: "achievement", fields: ["Achievement"] },
}
const blank: Entry = { title: "", place: "", dates: "", text: "" }
const splitSkills = (text = "") => Array.from(new Set(text.split(/[,;•|\n]/).map(skill => skill.trim()).filter(Boolean)))

function begin({ profile, projects }: PortfolioData, saved?: Draft): Working {
  const draft: Draft = saved ?? {
    name: profile.name || profile.username, headline: profile.bio ?? "", location: profile.location ?? "",
    email: profile.email ?? "", linkedin: profile.linkedin_url ?? "",
  }
  const read = (kind: EntryKind) => draft.entries?.[kind] ?? toEntries(draft[kind], kind)
  const urls = projects?.featured.map(repo => repo.url) ?? []
  const order = (draft.order ?? (draft.first ? [draft.first] : [])).filter(url => urls.includes(url))
  return {
    ...draft,
    entries: { experience: read("experience"), projects: read("projects"), education: read("education"), awards: read("awards") },
    share: draft.share ?? [], hidden: draft.hidden ?? [], notes: draft.notes ?? {},
    order: [...order, ...urls.filter(url => !order.includes(url))],
  }
}

/** Keeps the plain-text fields in step with the entries, for designs that read text. */
function finish(draft: Working): Draft {
  const text = Object.fromEntries((Object.keys(kinds) as EntryKind[]).map(kind => [kind, fromEntries(draft.entries[kind])]))
  return { ...draft, ...text, first: draft.order.find(url => !draft.hidden.includes(url)), linkedin: linkedinUrl(draft.linkedin ?? "") || draft.linkedin }
}

function swap<T>(list: T[], from: number, to: number) {
  const next = [...list]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

export function DetailsScreen({ data }: { data: PortfolioData }) {
  const { profile, projects } = data
  const router = useRouter()
  const root = useRef<HTMLFormElement>(null)
  const dirty = useRef(false)
  const [draft, setDraft] = useState<Working>()
  const [status, setStatus] = useState("")
  const [undo, setUndo] = useState<{ what: string, draft: Working }>()
  const [errors, setErrors] = useState<{ email?: string, linkedin?: string, photo?: string }>({})
  const [skill, setSkill] = useState("")

  useEffect(() => {
    let active = true
    localDraft(profile.username).catch(() => undefined).then(saved => { if (active) setDraft(begin(data, saved)) })
    return () => { active = false }
  }, [data, profile.username])

  const failed = "Could not save. Allow site storage for this page, then edit again."
  useEffect(() => {
    if (!draft || !dirty.current) return
    const timer = setTimeout(() => {
      localDraft(profile.username, finish(draft)).then(() => { dirty.current = false; setStatus("Saved in this browser") }, () => setStatus(failed))
    }, 400)
    return () => clearTimeout(timer)
  }, [draft, profile.username])

  // Closing the tab inside the 400 ms before a save would lose the last edit.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty.current) event.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [])

  if (!draft) return <main className={styles.page}><p className={styles.loading} role="status">Opening your details…</p></main>

  function change(next: Partial<Working>) {
    dirty.current = true
    setStatus("Saving…")
    setUndo(undefined)
    setDraft(previous => previous && { ...previous, ...next })
  }
  function remove(what: string, next: Partial<Working>) {
    change(next)
    setUndo({ what, draft: draft! })
  }
  const setEntries = (kind: EntryKind, list: Entry[]) => ({ entries: { ...draft.entries, [kind]: list } })
  const focus = (selector: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus())

  /** After a move, focus follows the item, or its other button when it reaches the end. */
  function moved(group: string, to: number, last: number, up: boolean) {
    const way = up ? (to === 0 ? "down" : "up") : (to === last ? "up" : "down")
    focus(`[data-move="${group}-${to}-${way}"]`)
  }
  const movers = (group: string, name: string, index: number, count: number, act: (to: number) => void) => count > 1 && <>
    <button type="button" data-move={`${group}-${index}-up`} aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => { act(index - 1); moved(group, index - 1, count - 1, true) }}><PiArrowUp/></button>
    <button type="button" data-move={`${group}-${index}-down`} aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => { act(index + 1); moved(group, index + 1, count - 1, false) }}><PiArrowDown/></button>
  </>

  async function addPhoto(file: File) {
    try {
      change({ photo: await portrait(file), x: 50, y: 50, zoom: 1 })
      setErrors({ ...errors, photo: undefined })
    } catch (error) {
      setErrors({ ...errors, photo: error instanceof Error && error.message.startsWith("Use ") ? error.message : "This photo could not be opened. Try a JPG or PNG." })
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const found = {
      email: draft!.email?.trim() && !/^\S+@\S+\.\S+$/.test(draft!.email.trim()) ? "Check this email address." : undefined,
      linkedin: draft!.linkedin?.trim() && !linkedinUrl(draft!.linkedin) ? "Enter your LinkedIn ID or profile link." : undefined,
    }
    setErrors(found)
    if (found.email || found.linkedin) { focus(found.email ? "[name=email]" : "[name=linkedin]"); return }
    try {
      await localDraft(profile.username, finish(draft!))
      dirty.current = false
      router.push(portfolioPath(profile.username, "gallery"))
    } catch { setStatus(failed) }
  }

  function addSkills() {
    const next = Array.from(new Set([...splitSkills(draft!.skills), ...splitSkills(skill)]))
    if (skill.trim()) change({ skills: next.join(", ") })
    setSkill("")
  }

  const contact = (key: Shared, label: string, type: string) => {
    const shown = draft.share.includes(key)
    return <div className={styles.contact}>
      <label htmlFor={key}>{label}</label>
      <input id={key} name={key} type={type} value={draft[key] ?? ""} aria-invalid={key === "email" && !!errors.email}
        aria-describedby={key === "email" && errors.email ? "email-error" : undefined} onChange={event => change({ [key]: event.target.value })}/>
      <label className={styles.switch}>
        <input type="checkbox" role="switch" checked={shown} onChange={() => change({ share: shown ? draft.share.filter(item => item !== key) : [...draft.share, key] })}/>
        Show on website<span className="sr-only">: {label.toLowerCase()}</span>
      </label>
      {key === "email" && errors.email && <p id="email-error" className={styles.error}>{errors.email}</p>}
    </div>
  }

  const section = (kind: EntryKind) => {
    const { heading, one, fields: [title, place, text] } = kinds[kind]
    const list = draft.entries[kind]
    const edit = (index: number, next: Partial<Entry>) => change(setEntries(kind, list.map((entry, i) => i === index ? { ...entry, ...next } : entry)))
    return <section key={kind} className={styles.section} aria-labelledby={kind + "-heading"}>
      <h2 id={kind + "-heading"}>{heading}</h2>
      <div className={styles.list} data-empty={!list.length}>
        {list.map((entry, index) => {
          const name = entry.title || `${one} ${index + 1}`
          return <div key={index} role="group" aria-label={name} className={styles.entry} data-short={!text}>
            <textarea rows={1} data-entry={`${kind}-${index}`} className={styles.title} aria-label={title} placeholder={title} value={entry.title} onChange={event => edit(index, { title: event.target.value.replace(/\n/g, " ") })}/>
            <input className={styles.dates} aria-label={kind === "awards" ? "Date" : "Dates"} placeholder={kind === "awards" ? "Date" : "Dates"} value={entry.dates} onChange={event => edit(index, { dates: event.target.value })}/>
            {place && <input className={styles.place} aria-label={place} placeholder={place} value={entry.place} onChange={event => edit(index, { place: event.target.value })}/>}
            {text && <textarea rows={2} className={styles.text} aria-label="Description" placeholder={text} value={entry.text} onChange={event => edit(index, { text: event.target.value })}/>}
            <div className={styles.tools}>
              {movers(kind, name, index, list.length, to => change(setEntries(kind, swap(list, index, to))))}
              <button type="button" aria-label={`Remove ${name}`} onClick={() => { remove(name, setEntries(kind, list.filter((_, i) => i !== index))); focus("[data-undo]") }}><PiTrash/></button>
            </div>
          </div>
        })}
        <button type="button" className={styles.add} onClick={() => { change(setEntries(kind, [...list, blank])); focus(`[data-entry="${kind}-${list.length}"]`) }}><PiPlus aria-hidden/>Add {one}</button>
        {!list.length && <p className={styles.none}>Nothing here yet</p>}
      </div>
    </section>
  }

  const repos = draft.order.flatMap(url => projects?.featured.find(repo => repo.url === url) ?? [])
  const skills = splitSkills(draft.skills)

  return <main className={styles.page}>
    <div className={styles.meadow} aria-hidden="true"><Image src="/bg.jpg" alt="" fill sizes="100vw" priority/></div>
    <form ref={root} onSubmit={submit} noValidate>
      <header className={styles.bar}>
        <Link href="/" aria-label="Back to the start"><PiArrowLeft/></Link>
        <h1>Check your details</h1>
        <p role="status">{undo ? <>Removed {undo.what.length > 28 ? undo.what.slice(0, 28).trim() + "…" : undo.what} <button type="button" data-undo onClick={() => change(undo.draft)}>Undo</button></> : status}</p>
        <button type="submit">Choose a design</button>
      </header>

      <div className={styles.sheet}>
        <section className={styles.identity} aria-label="Profile">
          <div className={styles.photo}>
            <div className={styles.frame} data-movable={!!draft.photo} tabIndex={draft.photo ? 0 : undefined} role={draft.photo ? "group" : undefined}
              aria-label={draft.photo ? "Photo position. Drag, or use the arrow keys." : undefined}
              onKeyDown={event => {
                const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[event.key]
                if (!step || !draft.photo) return
                event.preventDefault()
                change({ x: Math.min(100, Math.max(0, (draft.x ?? 50) + step[0])), y: Math.min(100, Math.max(0, (draft.y ?? 50) + step[1])) })
              }}
              onPointerDown={event => { if (draft.photo) event.currentTarget.setPointerCapture(event.pointerId) }}
              onPointerMove={event => {
                if (!draft.photo || !event.currentTarget.hasPointerCapture(event.pointerId)) return
                const box = event.currentTarget.getBoundingClientRect()
                const shift = (at: number, delta: number, size: number) => Math.min(100, Math.max(0, at - delta / size * 100))
                change({ x: shift(draft.x ?? 50, event.movementX, box.width), y: shift(draft.y ?? 50, event.movementY, box.height) })
              }}>
              <Image src={draft.photo || profile.avatar_url} alt={draft.photo ? "Your photo" : "Your GitHub picture"} width={320} height={400} style={draft.photo ? crop(draft) : undefined} draggable={false} unoptimized/>
            </div>
            {draft.photo && <input type="range" aria-label="Photo zoom" min={1} max={3} step={.05} value={draft.zoom ?? 1} onChange={event => change({ zoom: Number(event.target.value) })}/>}
            <div>
              <label className={styles.upload}><PiCamera aria-hidden/>{draft.photo ? "Replace" : "Add photo"}
                <input type="file" aria-label={draft.photo ? "Replace photo" : "Add photo"} accept="image/jpeg,image/png,image/webp" onChange={event => {
                  const file = event.target.files?.[0]
                  if (file) addPhoto(file)
                  event.target.value = ""
                }}/>
              </label>
              {draft.photo && <button type="button" aria-label="Remove photo" onClick={() => { remove("photo", { photo: undefined, x: 50, y: 50, zoom: 1 }); focus("[data-undo]") }}><PiTrash/></button>}
            </div>
            {errors.photo && <p className={styles.error} role="alert">{errors.photo}</p>}
          </div>
          <div className={styles.about}>
            <textarea rows={1} className={styles.name} aria-label="Name" placeholder="Your name" value={draft.name ?? ""} onChange={event => change({ name: event.target.value.replace(/\n/g, " ") })}/>
            <textarea rows={1} className={styles.headline} aria-label="Headline" placeholder="What you do, in one line" value={draft.headline ?? ""} onChange={event => change({ headline: event.target.value.replace(/\n/g, " ") })}/>
            {contact("email", "Email", "email")}
            {contact("location", "Location", "text")}
            <div className={styles.contact}>
              <label htmlFor="linkedin">LinkedIn</label>
              <input id="linkedin" name="linkedin" value={(draft.linkedin ?? "").replace(/^https:\/\/www\.linkedin\.com\/in\//, "")} placeholder="LinkedIn ID" autoCapitalize="none" spellCheck={false}
                aria-invalid={!!errors.linkedin} aria-describedby={errors.linkedin ? "linkedin-error" : undefined} onChange={event => change({ linkedin: event.target.value })}/>
              {errors.linkedin && <p id="linkedin-error" className={styles.error}>{errors.linkedin}</p>}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2 id="about-heading">About</h2>
          <textarea rows={3} aria-labelledby="about-heading" placeholder="Two or three sentences about your work" value={draft.about ?? ""} onChange={event => change({ about: event.target.value })}/>
        </section>

        {section("experience")}

        {!!repos.length && <section className={styles.section} aria-labelledby="github-heading">
          <h2 id="github-heading">GitHub projects</h2>
          <div className={styles.list}>
            {repos.map((repo, index) => {
              const shown = !draft.hidden.includes(repo.url)
              return <div key={repo.url} className={styles.repo} data-shown={shown}>
                <label><input type="checkbox" checked={shown} onChange={() => change({ hidden: shown ? [...draft.hidden, repo.url] : draft.hidden.filter(url => url !== repo.url) })}/><span>{repo.name}</span></label>
                <div className={styles.tools}>{movers("repo", repo.name, index, repos.length, to => change({ order: swap(repos.map(item => item.url), index, to) }))}</div>
                {shown && <textarea rows={1} maxLength={240} aria-label={`Description of ${repo.name}`} placeholder={repo.description || "What does it do, and for whom?"} value={draft.notes[repo.url] ?? repo.description ?? ""}
                  onChange={event => change({ notes: { ...draft.notes, [repo.url]: event.target.value } })}/>}
              </div>
            })}
          </div>
        </section>}

        {section("projects")}

        <section className={styles.section}>
          <h2 id="skills-heading">Skills</h2>
          <div className={styles.skills}>
            {skills.map(item => <span key={item}>{item}<button type="button" aria-label={`Remove ${item}`} onClick={() => { remove(item, { skills: skills.filter(other => other !== item).join(", ") }); focus("[data-undo]") }}><PiX/></button></span>)}
            <input aria-label="Add a skill" placeholder="Add a skill" value={skill} onChange={event => setSkill(event.target.value)} onBlur={addSkills}
              onKeyDown={event => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addSkills() } }}/>
          </div>
        </section>

        {section("education")}
        {section("awards")}

        <footer className={styles.end}><p>Blank sections stay off your website.</p><button type="submit">Choose a design</button></footer>
      </div>
    </form>
  </main>
}
