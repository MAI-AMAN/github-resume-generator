import type { CSSProperties } from "react"
import { Familjen_Grotesk } from "next/font/google"
import { crop } from "../deck-data"
import type { Entry } from "../entries"
import type { DesignProps } from "."
import { alphabet, Mark, Print, type Form } from "./forms"
import type { Person, Work } from "./person"
import { ems, widest } from "./widths"
import { Words } from "./words"
import styles from "./feature.module.css"

export const grotesk = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--feature-type" })

const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)
/** Room for the widest line, in ordinary letters: one line when the title is short, about two when it is long. No word is ever split. */
export const measure = (title: string) => Math.max(5, (title.length <= 16 ? ems(title) : Math.max(widest(title), ems(title) / 2 + 1.3)) / 0.62)

function Text({ text }: { text: string }) {
  return lines(text).map((line, index) => <p key={index}>{line}</p>)
}

function Links({ work }: { work: Work }) {
  if (!work.live && !work.url) return null
  return <div className={styles.links}>
    {work.live && <a href={work.live} aria-label={`Open ${work.title}`}>Open</a>}
    {work.url && <a href={work.url} aria-label={`Source of ${work.title}`}>Source</a>}
  </div>
}

function Key({ forms }: { forms: Form[] }) {
  if (!forms.length) return null
  return <ul className={styles.key}>{forms.map(form => <li key={form.tool}><Mark form={form}/>{form.tool}</li>)}</ul>
}

function Record({ title, items }: { title: string, items: Entry[] }) {
  if (!items.length) return null
  return <section className={styles.record}>
    <h2>{title}</h2>
    <ul>{items.map((item, index) => <li key={index}>
      {item.title && <h3>{item.title}</h3>}
      {(item.place || item.dates) && <p className={styles.quiet}>{[item.place, item.dates].filter(Boolean).join(", ")}</p>}
      <Text text={item.text}/>
    </li>)}</ul>
  </section>
}

// A project without tools is printed from its own name.
const toolsOf = (item: Work) => item.tools.length ? item.tools.slice(0, 6) : [item.title]

/** The first screen: the lead project, or the person when there is no project. */
export function posterOf({ name, work, skills }: Person) {
  const form = alphabet([...work.flatMap(toolsOf), ...skills, ...(work.length || skills.length ? [] : [name])])
  const everything = [...new Set((skills.length ? skills : work.flatMap(item => item.tools)).map(form))]
  const lead = work.at(0)
  const forms = lead ? toolsOf(lead).map(form) : everything.length ? everything.slice(0, 6) : [form(name)]
  return { title: lead?.title ?? name, forms, everything, form }
}

/** The argument: judge me by one piece of work. The lead project is a poster and the person is its byline. */
export function Feature({ person }: DesignProps) {
  const { photo, work } = person
  const { title, forms: opening, everything, form } = posterOf(person)
  const forms = (item: Work) => toolsOf(item).map(form)
  const [lead, ...others] = work
  const large = others.slice(0, 2), rows = others.slice(2)
  const base = Array.from({ length: Math.max(1, Math.ceil(9 / Math.max(1, everything.length))) }, () => everything).flat().slice(0, 14)
  const [first, ...links] = person.links
  const contact = first.label === "GitHub" ? `github.com/${first.text}` : first.text

  return <main className={`${styles.page} ${grotesk.variable}`}>
    <header className={styles.lead}>
      <h1 style={{ "--measure": measure(title) } as CSSProperties}>
        <b><Words>{title}</Words></b>{lead && <span> by {person.name}</span>}
      </h1>
      <div className={styles.poster}>
        <Print forms={opening} width={1440} height={440} className={styles.wide}/>
        <Print forms={opening} width={390} height={440} className={styles.tall}/>
      </div>
      {lead && <div className={styles.about}>
        <div><Text text={lead.text}/></div>
        <Links work={lead}/>
        {lead.tools.length > 0 && <Key forms={forms(lead)}/>}
      </div>}
    </header>

    {(photo || person.headline || person.about) && <section className={styles.person} aria-label={`About ${person.name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <div className={styles.photo}><img src={photo.src} alt={person.name} style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
      <div>
        {person.headline ? <><h2>{person.headline}</h2><Text text={person.about}/></> : <div className={styles.bio}><Text text={person.about}/></div>}
      </div>
    </section>}

    {others.length > 0 && <section className={styles.work} aria-label="More work">
      {large.map((item, index) => <article key={index}>
        <div className={styles.print}><Print forms={forms(item)} width={index ? 480 : 820} height={index ? 260 : 400}/></div>
        <h2 style={{ "--widest": widest(item.title) } as CSSProperties}><Words>{item.title}</Words></h2>
        <Text text={item.text}/>
        <Links work={item}/>
      </article>)}
      {rows.length > 0 && <ul className={styles.rows}>{rows.map((item, index) => <li key={index}>
        <span className={styles.marks}>{forms(item).slice(0, 4).map(one => <Mark key={one.tool} form={one}/>)}</span>
        <h2 style={{ "--widest": widest(item.title) } as CSSProperties}><Words>{item.title}</Words></h2>
        <div><Text text={item.text || item.tools.join(", ")}/></div>
        <Links work={item}/>
      </li>)}</ul>}
    </section>}

    <div className={styles.records}>
      <Record title="Experience" items={person.jobs}/>
      <Record title="Education" items={person.education}/>
      <Record title="Awards" items={person.awards}/>
      {everything.length > 0 && <section className={styles.record}><h2>Skills</h2><Key forms={everything}/></section>}
    </div>

    <footer className={styles.foot}>
      <a className={styles.first} href={first.href} style={{ "--measure": Math.max(contact.length, ems(contact) / 0.62) } as CSSProperties}><Words>{contact}</Words></a>
      {(links.length > 0 || person.location) && <p>{links.map(link => <a key={link.href} href={link.href}>{link.label === "Website" ? link.text : link.label}</a>)}{person.location && <span>{person.location}</span>}</p>}
      {everything.length > 1 && <Print forms={base} width={1440} height={200}/>}
    </footer>
  </main>
}
