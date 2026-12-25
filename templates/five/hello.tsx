import type { CSSProperties } from "react"
import { Hedvig_Letters_Sans, Hedvig_Letters_Serif, Spline_Sans_Mono } from "next/font/google"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { toEvidence } from "./evidence"
import type { Job, Person, Work } from "./person"
import { room, widest } from "./widths"
import { Words } from "./words"
import styles from "./hello.module.css"

export const serif = Hedvig_Letters_Serif({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--hello-serif" })
const sans = Hedvig_Letters_Sans({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--hello-sans" })
/** Only for what a machine reads: repository names and addresses. */
const mono = Spline_Sans_Mono({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--hello-mono" })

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

function Entries({ title, items }: { title: string, items: Omit<Job, "span">[] }) {
  if (!items.length) return null
  return <section>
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

const years = ({ dates, span }: Work) => {
  if (dates || !span) return dates
  const from = Math.floor(span.from), to = Math.floor(span.to ?? span.from)
  return from === to ? `${from}` : `${from} to ${to}`
}

/** A repository the way a developer lists it: its real name, what it does, what it is written in and when it was worked on. */
function Project({ work }: { work: Work }) {
  const facts = [work.tools.join(", "), work.stars > 0 && `${work.stars.toLocaleString("en-US")} ${work.stars === 1 ? "star" : "stars"}`, years(work)].filter(Boolean)
  const name = work.fromGithub && work.url ? work.url.replace(/\/$/, "").split("/").at(-1)! : work.title
  const href = work.url ?? work.live
  return <li>
    <h3 className={work.fromGithub ? styles.repo : undefined} style={room(name)}>{href ? <a href={href}><Words>{name}</Words></a> : <Words>{name}</Words>}</h3>
    {lines(work.text).map((line, index) => <p key={index}>{line}</p>)}
    <ul className={styles.facts}>
      {facts.map(fact => <li key={String(fact)}>{fact}</li>)}
      {work.live && work.url && <li><a aria-label={`Open ${work.title}`} href={work.live}>Open</a></li>}
    </ul>
  </li>
}

/** What they build with. The printed dots count: one for each job or project that names the tool. */
function Stack({ person }: { person: Person }) {
  const { proven, rest } = toEvidence(person)
  if (!proven.length && !rest.length) return null
  const most = [...proven].sort((a, b) => b.items.length - a.items.length)
  return <section>
    <h2>Stack</h2>
    {most.length > 0 && <>
      <ul className={styles.stack}>{most.map(({ skill, items }) => <li key={skill}>
        <span>{skill}</span>
        <span role="img" aria-label={`In ${items.length} ${items.length === 1 ? "place" : "places"} on this page`}>{items.map((_, index) => <i key={index}/>)}</span>
      </li>)}</ul>
      <p className={styles.quiet}>One dot for each job or project here that used it.</p>
    </>}
    {rest.length > 0 && <p className={styles.rest}>{most.length > 0 && "Also "}{rest.join(", ")}</p>}
  </section>
}

const shown = (link: Person["links"][number]) => link.label === "GitHub" ? <span className={styles.address}>github.com/{link.text}</span> : link.label === "LinkedIn" ? link.label : link.text

/** The argument: meet me before you read about me. The first screen is a face and the person's own words. Their repositories follow at once, because this is how a developer says hello. */
export function Hello({ person }: DesignProps) {
  const { photo } = person
  // The first paragraph is the greeting. Any others open the letter.
  const [opening, ...more] = lines(person.about)
  const statement = opening || person.headline || person.name
  const named = statement === person.name
  const size = statement.length < 24 ? styles.tiny : statement.length < 80 ? styles.short : statement.length <= 400 ? styles.medium : styles.long
  const [first] = person.links
  const closing = first.label === "GitHub" ? `github.com/${first.text}` : first.text

  return <main className={`${styles.page} ${serif.variable} ${sans.variable} ${mono.variable} ${photo ? styles.withPhoto : styles.plain}`} style={edges as CSSProperties}>
    <div className={styles.sheet}>
    {photo && <div className={styles.photo}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt={person.name} style={crop({ ...photo, y: photo.y ?? 25 })}/>
    </div>}
    <div className={styles.letter}>
      <header>
        <div className={styles.name}>
          {!named && <p>{person.name}</p>}
          {person.about && person.headline && <p>{person.headline}</p>}
          {person.location && <p>{person.location}</p>}
        </div>
        <h1 className={size} style={room(statement)}>{named ? <Words>{statement}</Words> : statement}</h1>
        <nav aria-label="Contact">{person.links.map(link => <a key={link.href} href={link.href}>{shown(link)}</a>)}</nav>
      </header>
      <div className={styles.body}>
        {more.length > 0 && <div className={styles.more}>{more.map((line, index) => <p key={index}>{line}</p>)}</div>}
        {person.work.length > 0 && <section>
          <h2>{person.work.some(work => work.fromGithub) ? "Repositories" : "Projects"}</h2>
          <ul className={styles.work}>{person.work.map((work, index) => <Project key={index} work={work}/>)}</ul>
        </section>}
        <Entries title="Experience" items={person.jobs}/>
        <Stack person={person}/>
        <Entries title="Education" items={person.education}/>
        <Entries title="Awards" items={person.awards}/>
      </div>
    </div>
    </div>
    <footer className={styles.closing} style={{ "--widest": widest(closing.replace(/[-_/.@]/g, "x")).toFixed(2) } as CSSProperties}>
      <a href={first.href}>{closing}</a>
      <p>{person.name}</p>
    </footer>
  </main>
}
