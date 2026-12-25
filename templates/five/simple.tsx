import { Onest } from "next/font/google"
import { crop } from "../deck-data"
import type { Entry } from "../entries"
import type { DesignProps } from "."
import type { Work } from "./person"
import { Words } from "./words"
import styles from "./simple.module.css"

export const onest = Onest({ subsets: ["latin", "latin-ext"], variable: "--simple-type" })

const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)
const Text = ({ text }: { text: string }) => lines(text).map((line, index) => <p key={index}>{line}</p>)

function Records({ title, items }: { title: string, items: Entry[] }) {
  if (!items.length) return null
  return <section>
    <h2>{title}</h2>
    <ul>{items.map((item, index) => <li key={index}>
      <div className={styles.row}>
        {(item.title || item.place) && <h3>{item.title || item.place}</h3>}
        {item.dates && <span>{item.dates}</span>}
      </div>
      {item.title && item.place && <p>{item.place}</p>}
      <Text text={item.text}/>
    </li>)}</ul>
  </section>
}

const when = ({ dates, span }: Work) => {
  if (dates || !span) return dates
  const from = Math.floor(span.from), to = Math.floor(span.to ?? span.from)
  return from === to ? `${from}` : `${from} - ${to}`
}

/** The argument: everything about me, on one plain page. One typeface, three sizes, no colour. */
export function Simple({ person }: DesignProps) {
  const { photo } = person
  return <main className={`${styles.page} ${onest.variable}`}>
    <header>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <div className={styles.photo}><img src={photo.src} alt="" style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
      <div>
        <h1>{person.name}</h1>
        {person.headline && <p>{person.headline}</p>}
        {person.location && <p>{person.location}</p>}
      </div>
    </header>
    {person.about && <div className={styles.about}><Text text={person.about}/></div>}
    <Records title="Experience" items={person.jobs}/>
    {person.work.length > 0 && <section>
      <h2>Projects</h2>
      <ul>{person.work.map((work, index) => {
        const href = work.live ?? work.url, date = when(work)
        return <li key={index}>
          <div className={styles.row}>
            <h3>{href ? <a href={href}><Words>{work.title}</Words></a> : <Words>{work.title}</Words>}</h3>
            {date && <span>{date}</span>}
          </div>
          <Text text={work.text}/>
          {(work.tools.length > 0 || (work.live && work.url)) && <p className={styles.tools}>
            {work.tools.length > 0 && <span>{work.tools.join(", ")}</span>}
            {work.live && work.url && <a href={work.url} aria-label={`Source of ${work.title}`}>Source</a>}
          </p>}
        </li>
      })}</ul>
    </section>}
    <Records title="Education" items={person.education}/>
    <Records title="Awards" items={person.awards}/>
    {person.skills.length > 0 && <section><h2>Skills</h2><p className={styles.skills}>{person.skills.join(", ")}</p></section>}
    <section>
      <h2>Contact</h2>
      <ul className={styles.contact}>{person.links.map(link => <li key={link.href} className={styles.row}>
        <span>{link.label}</span><a href={link.href}><Words>{link.text}</Words></a>
      </li>)}</ul>
    </section>
  </main>
}
