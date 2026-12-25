"use client"

import { useRef, type CSSProperties } from "react"
import { Archivo } from "next/font/google"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { split } from "./behaviour"
import { lineFor, lines, toEvidence, wallSize, type Item } from "./evidence"
import { setHash, useHash } from "./use-hash"
import styles from "./proof.module.css"

export const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--proof-type" })

function Marked({ text, skill }: { text: string, skill?: string }) {
  if (!skill) return text
  return split(text, skill).map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part)
}

function Links({ item }: { item: Item }) {
  if (!item.live && !item.url) return null
  return <p className={styles.links}>
    {item.live && <a href={item.live} aria-label={`Open ${item.title}`}>Open</a>}
    {item.url && <a href={item.url} aria-label={`Source of ${item.title}`}>Source</a>}
  </p>
}

function Record({ title, items, skill }: { title: string, items: Item[], skill?: string }) {
  if (!items.length) return null
  return <section>
    <h2>{title}</h2>
    <ul>{items.map((item, index) => {
      const about = [item.title && item.place, item.dates].filter(Boolean).join(", ")
      return <li key={index}>
        <div>
          {(item.title || item.place) && <h3 data-words=""><Marked text={item.title || item.place} skill={skill}/></h3>}
          {about && <p>{about}</p>}
        </div>
        <div>
          {lines(item.text).map((line, at) => <p key={at} data-words=""><Marked text={line} skill={skill}/></p>)}
          {item.tools.length > 0 && <p data-words=""><Marked text={item.tools.join(", ")} skill={skill}/></p>}
          <Links item={item}/>
        </div>
      </li>
    })}</ul>
  </section>
}

function chosen(hash: string) {
  try { return new URLSearchParams(hash).get("skill")?.toLowerCase() } catch { return undefined }
}

/** The argument: every skill I list, I have used. White means proven: pick a skill and it is marked wherever it was used. */
export function Proof({ person }: DesignProps) {
  const sheet = useRef<HTMLDivElement>(null)
  const { jobs, work, proven, first, rest } = toEvidence(person)
  const wanted = chosen(useHash())
  const active = proven.find(one => one.skill.toLowerCase() === wanted) ?? first
  const skill = active?.skill
  const wall = proven.length ? proven.map(one => one.skill) : rest
  const plain = (entries: typeof person.education | typeof person.awards): Item[] => entries.map(entry => ({ ...entry, tools: [] }))

  function choose(next: string) {
    setHash(`skill=${encodeURIComponent(next)}`)
    const box = sheet.current?.getBoundingClientRect()
    // On a phone the evidence is below the skills. Bring it in only when it cannot be seen.
    if (box && box.top > innerHeight - 160) sheet.current!.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }

  const bare = !wall.length
  const longest = Math.max(4, ...person.name.split(/[\s-]+/).map(word => word.length))

  return <main className={`${styles.page} ${archivo.variable}`}>
    <div className={styles.first} data-bare={bare || undefined}>
      <div className={styles.left}>
        <header>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {person.photo && <div className={styles.photo}><img src={person.photo.src} alt="" style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/></div>}
          <div>
            <h1 style={{ "--longest": longest } as CSSProperties}>{person.name}</h1>
            {person.headline && <p>{person.headline}</p>}
          </div>
        </header>
        {wall.length > 0 && <section className={styles.skills} aria-label="Skills">
          <ul className={styles.wall} style={{ "--size": wallSize(wall) } as CSSProperties}>{wall.map(word => <li key={word}>
            {proven.length ? <button type="button" aria-pressed={word === skill} onClick={() => choose(word)}><span>{word}</span></button> : word}
          </li>)}</ul>
          {proven.length > 0 && rest.length > 0 && <p>Also used: {rest.join(", ")}</p>}
        </section>}
        <address>
          {person.links.map(link => <a key={link.href} href={link.href}>{link.label === "Email" || link.label === "Website" ? link.text : link.label}</a>)}
          {person.location && <span>{person.location}</span>}
        </address>
      </div>
      {proven.length > 0 ? <div ref={sheet} className={styles.sheet} data-evidence="">
        <p className={styles.live} aria-live="polite">{active && `${active.skill}: ${active.items.map(item => item.title || item.place).filter(Boolean).join(", ")}`}</p>
        {/* Every list keeps its place, so choosing a skill never moves the page. */}
        {proven.map(one => <ul key={one.skill} data-on={one === active || undefined}>{one.items.map((item, index) => {
          const line = lineFor(one.skill, item)
          const tools = item.tools.length > 0 && !split(`${item.title} ${line}`, one.skill)[1]
          const about = [item.title && item.place, item.dates].filter(Boolean).join(", ")
          return <li key={index}>
            {(item.title || item.place) && <h2><Marked text={item.title || item.place} skill={one.skill}/></h2>}
            {about && <p>{about}</p>}
            {line && <p><Marked text={line} skill={one.skill}/></p>}
            {tools && <p><Marked text={item.tools.join(", ")} skill={one.skill}/></p>}
          </li>
        })}</ul>)}
      </div> : person.about && <div className={`${styles.sheet} ${styles.about}`}>{lines(person.about).map((line, index) => <p key={index}>{line}</p>)}</div>}
    </div>

    {proven.length > 0 && person.about && <div className={styles.about}>{lines(person.about).map((line, index) => <p key={index}>{line}</p>)}</div>}
    <div className={styles.record}>
      <Record title="Experience" items={jobs} skill={skill}/>
      <Record title="Work" items={work} skill={skill}/>
      <Record title="Education" items={plain(person.education)} skill={skill}/>
      <Record title="Awards" items={plain(person.awards)} skill={skill}/>
    </div>
  </main>
}
