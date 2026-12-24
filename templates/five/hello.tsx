import type { CSSProperties } from "react"
import { Hedvig_Letters_Sans, Hedvig_Letters_Serif } from "next/font/google"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import type { Job, Person, Work } from "./person"
import styles from "./hello.module.css"

export const serif = Hedvig_Letters_Serif({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--hello-serif" })
const sans = Hedvig_Letters_Sans({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--hello-sans" })

/** A strip of printed dots that grow until they join up, so one colour dissolves into the next. It repeats along its edge. */
function dots(color: string, across: boolean) {
  const pitch = 14, steps = 12
  const circles = Array.from({ length: steps }, (_, step) => {
    const radius = (1.2 + (step / (steps - 1)) ** 1.15 * 9.6).toFixed(1)
    const along = step * pitch + pitch / 2
    return (step % 2 ? [pitch / 2] : [0, pitch]).map(side => `<circle cx="${across ? along : side}" cy="${across ? side : along}" r="${radius}"/>`).join("")
  }).join("")
  const [width, height] = across ? [steps * pitch, pitch] : [pitch, steps * pitch]
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="${color}">${circles}</svg>`)}")`
}
export const edges = { "--edge-side": dots("#ffc83d", true), "--edge-foot": dots("#ffc83d", false), "--edge-ink": dots("#161616", false) }

const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)
const longest = (text: string) => Math.max(1, ...text.split(/\s+/).map(word => word.length))

function Entries({ title, items, large }: { title: string, items: Omit<Job, "span">[], large?: boolean }) {
  if (!items.length) return null
  return <section className={large ? styles.now : undefined}>
    <h2>{title}</h2>
    <ul className={styles.entries}>
      {items.map((item, index) => <li key={index}>
        {(item.title || item.place) && <h3>{[item.title, item.place].filter(Boolean).join(", ")}</h3>}
        {item.dates && <p className={styles.dates}>{item.dates}</p>}
        {lines(item.text).map((line, at) => <p key={at}>{line}</p>)}
      </li>)}
    </ul>
  </section>
}

/** A project is a sentence: its name is the link, and what it does follows on. */
function Project({ work }: { work: Work }) {
  const href = work.live ?? work.url
  // With no description, what it was made with says more than a bare name.
  const [first, ...rest] = lines(work.text || work.tools.join(", "))
  return <li>
    <p>{href ? <a href={href}>{work.title}</a> : <strong>{work.title}</strong>}{first && ` ${first}`}{work.live && work.url && <> <a className={styles.source} aria-label={`Source of ${work.title}`} href={work.url}>Source</a></>}</p>
    {rest.map((line, index) => <p key={index}>{line}</p>)}
  </li>
}

const shown = (link: Person["links"][number]) => link.label === "Email" || link.label === "Website" ? link.text : link.label

/** The argument: meet me before you read about me. The first screen is a face and the person's own words, and the page goes on as a letter. */
export function Hello({ person }: DesignProps) {
  const { photo } = person
  // The first paragraph is the greeting. Any others open the letter.
  const [opening, ...more] = lines(person.about)
  const statement = opening || person.headline || person.name
  const named = statement === person.name
  const size = statement.length < 24 ? styles.tiny : statement.length < 80 ? styles.short : statement.length <= 400 ? styles.medium : styles.long
  const now = person.jobs.filter(job => job.span?.to === null)
  const [first] = person.links
  const closing = first.label === "GitHub" ? `github.com/${first.text}` : first.text

  return <main className={`${styles.page} ${serif.variable} ${sans.variable} ${photo ? styles.withPhoto : styles.plain}`} style={edges as CSSProperties}>
    <div className={styles.sheet}>
    {photo && <div className={styles.photo}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt={person.name} style={crop({ ...photo, y: photo.y ?? 25 })}/>
    </div>}
    <div className={styles.letter}>
      <header>
        {(!named || person.location) && <p className={styles.name}>{[!named && person.name, person.location].filter(Boolean).join(", ")}</p>}
        <h1 className={size} style={{ "--longest": longest(statement) } as CSSProperties}>{statement}</h1>
        {person.about && person.headline && <p className={styles.headline}>{person.headline}</p>}
        <nav aria-label="Contact">{person.links.map(link => <a key={link.href} href={link.href}>{shown(link)}</a>)}</nav>
      </header>
      <div className={styles.body}>
        {more.length > 0 && <div className={styles.more}>{more.map((line, index) => <p key={index}>{line}</p>)}</div>}
        <Entries title="Now" large items={now}/>
        <Entries title={now.length ? "Before" : "Experience"} items={person.jobs.filter(job => job.span?.to !== null)}/>
        {person.work.length > 0 && <section>
          <h2>Work</h2>
          <ul className={styles.work}>{person.work.map((work, index) => <Project key={index} work={work}/>)}</ul>
        </section>}
        {person.skills.length > 0 && <section><h2>Skills</h2><p>{person.skills.join(", ")}</p></section>}
        <Entries title="Education" items={person.education}/>
        <Entries title="Awards" items={person.awards}/>
      </div>
    </div>
    </div>
    <footer className={styles.closing} style={{ "--longest": closing.length } as CSSProperties}>
      <a href={first.href}>{closing}</a>
      <p>{person.name}</p>
    </footer>
  </main>
}
