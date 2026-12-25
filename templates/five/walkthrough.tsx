"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type TouchEvent } from "react"
import { Besley } from "next/font/google"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { fit, readOn, swiped, turn } from "./behaviour"
import { coverLine, toSlides, type Item, type Slide } from "./booklet"
import type { Person } from "./person"
import { setHash, useHash } from "./use-hash"
import { room } from "./widths"
import { Words } from "./words"
import styles from "./walkthrough.module.css"

export const besley = Besley({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--walk-type" })

const never = () => () => {}
const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)

function Text({ text }: { text: string }) {
  return lines(text).map((line, index) => <p key={index}>{line}</p>)
}

function Links({ item }: { item: Item }) {
  if (!item.live && !item.url) return null
  return <p className={styles.links}>
    {item.live && <a href={item.live} aria-label={`Open ${item.title}`}>Open</a>}
    {item.url && <a href={item.url} aria-label={`Source of ${item.title}`}>Source</a>}
  </p>
}

const Facts = ({ item }: { item: Item }) => <div className={styles.facts}>{item.facts.map(fact => <p key={fact}>{fact}</p>)}<Links item={item}/></div>

function Content({ slide, slides, person }: { slide: Slide, slides: Slide[], person: Person }) {
  const line = coverLine(person)
  switch (slide.kind) {
    case "cover": {
      const parts = slides.slice(1).filter((other, index, all) => all.findIndex(one => one.part === other.part) === index)
      return <div className={styles.cover} data-photo={person.photo ? "" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {person.photo && <div className={styles.photo}><img src={person.photo.src} alt={person.name} style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/></div>}
        <div className={styles.front}>
          <h1 style={room(person.name)} tabIndex={-1}><Words>{person.name}</Words></h1>
          <div className={styles.foot}>
            {line && <p className={styles.lead}>{line}</p>}
            {!slides.some(other => other.kind === "about") && person.skills.length > 0 && <p>{person.skills.join(", ")}</p>}
            <nav aria-label="Contents"><ul>{parts.map(part => <li key={part.id}><a href={`#${part.id}`}>{part.part}</a></li>)}</ul></nav>
          </div>
        </div>
      </div>
    }
    case "about":
      return <>
        <h2 tabIndex={-1} style={room(slide.part)}>{slide.part}</h2>
        <div className={styles.lead}><Text text={person.about}/></div>
        {person.skills.length > 0 && <ul className={styles.skills}>{person.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
      </>
    case "items": {
      const [only] = slide.items
      if (slide.items.length === 1) return <>
        <h2 tabIndex={-1} style={room(only.title || slide.part)}><Words>{only.title || slide.part}</Words></h2>
        <div className={styles.one}>
          <Facts item={only}/>
          <div className={styles.lead}><Text text={only.text}/></div>
        </div>
      </>
      return <>
        <h2 className={styles.part} tabIndex={-1} style={room(slide.part)}>{slide.part}</h2>
        <ul className={styles.rows}>{slide.items.map((item, index) => <li key={index}>
          <div><h3 style={room(item.title)}><Words>{item.title}</Words></h3><Facts item={item}/></div>
          {item.text && <div><Text text={item.text}/></div>}
        </li>)}</ul>
      </>
    }
    case "contact":
      return <>
        <h2 tabIndex={-1} style={room("Contact")}>Contact</h2>
        <ul className={styles.contact}>
          {person.links.map(link => <li key={link.href}><span>{link.label}</span><a href={link.href} style={room(link.text)}><Words>{link.text}</Words></a></li>)}
          {person.location && <li><span>Location</span><p style={room(person.location)}>{person.location}</p></li>}
        </ul>
      </>
  }
}

/** The argument: let me take you through it. Slides for an interview or a call, one subject at a time. */
export function Walkthrough({ person }: DesignProps) {
  const ready = useSyncExternalStore(never, () => true, () => false)
  const hash = useHash()
  const slides = useMemo(() => toSlides(person), [person])
  const current = Math.max(0, slides.findIndex(slide => slide.id === hash))
  const stage = useRef<HTMLElement>(null)
  const book = useRef<HTMLDivElement>(null)
  const shown = useRef(current)
  const tabs = useRef<HTMLUListElement>(null)
  /** Set by a turn the reader made. Opening a link or loading saved details changes the slide without one. */
  const asked = useRef<{ focus: boolean } | null>(null)
  const finish = useRef<() => void>(undefined)
  const touch = useRef<{ x: number, y: number } | null>(null)
  const parts = slides.filter((slide, index) => slides[index - 1]?.part !== slide.part)
  const label = `${slides[current].part}, ${current + 1} of ${slides.length}`

  const open = useCallback((index: number, focus = true) => {
    if (!slides[index]) return
    asked.current = { focus }
    setHash(slides[index].id)
  }, [slides])

  // After each render, because the saved details arrive after the page does.
  useLayoutEffect(() => { for (const slide of book.current?.children ?? []) fit(slide as HTMLElement) })
  useEffect(() => {
    const again = () => { for (const slide of book.current?.children ?? []) fit(slide as HTMLElement) }
    const observer = new ResizeObserver(again)
    observer.observe(book.current!)
    document.fonts.ready.then(again)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const before = shown.current
    shown.current = current
    if (before === current || !book.current) return
    finish.current?.()
    const request = asked.current
    asked.current = null
    const tab = tabs.current?.querySelector<HTMLElement>("[aria-current]")
    if (tab) tabs.current!.scrollLeft = tab.offsetLeft - (tabs.current!.clientWidth - tab.offsetWidth) / 2
    if (!request) return
    const from = book.current.children[before] as HTMLElement | undefined, to = book.current.children[current] as HTMLElement
    if (from && !matchMedia("(prefers-reduced-motion: reduce)").matches) finish.current = turn(from, to, current > before)
    if (request.focus) to.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true })
  }, [current])

  useEffect(() => {
    // Presentation remotes send Page Up and Page Down.
    const steps: Record<string, number> = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }
    const press = (event: KeyboardEvent) => {
      const step = steps[event.key]
      if (!step || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target as Element
      if (target !== document.body && !stage.current?.contains(target)) return
      event.preventDefault()
      if (!(event.key.startsWith("Page") && readOn(book.current?.children[shown.current], step))) open(shown.current + step)
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [open])

  const lift = (event: TouchEvent) => {
    const start = touch.current, end = event.changedTouches[0]
    touch.current = null
    const step = start ? swiped(end.clientX - start.x, end.clientY - start.y) : 0
    if (step) open(current + step, false)
  }

  return <main ref={stage} className={`${styles.stage} ${besley.variable}`} data-ready={ready || undefined}>
    <div ref={book} className={styles.book}
      onClick={event => {
        const link = (event.target as Element).closest<HTMLAnchorElement>("a[href^='#']")
        if (!link || event.metaKey || event.ctrlKey) return
        event.preventDefault()
        open(slides.findIndex(slide => slide.id === link.hash.slice(1)))
      }}
      onTouchStart={event => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null }}
      onTouchEnd={lift}>
      {slides.map((slide, index) => <section key={slide.id} id={ready ? undefined : slide.id} aria-label={slide.part} className={styles.slide} data-paper={slide.paper} data-away={(ready && index !== current) || undefined} inert={ready && index !== current}>
        <Content slide={slide} slides={slides} person={person}/>
      </section>)}
    </div>
    <nav className={styles.bar} aria-label="Slides" hidden={!ready}>
      <ul ref={tabs}>{parts.map(({ id, part }) => <li key={id}>
        <button type="button" data-open={id} aria-current={part === slides[current].part ? "page" : undefined} onClick={() => open(slides.findIndex(slide => slide.id === id))}>{part}</button>
      </li>)}</ul>
      <span aria-hidden="true">{current + 1} of {slides.length}</span>
      <button type="button" disabled={current === 0} onClick={() => open(current - 1, false)}>Previous</button>
      <button type="button" disabled={current === slides.length - 1} onClick={() => open(current + 1, false)}>Next</button>
    </nav>
    <p className={styles.live} aria-live="polite">{ready && label}</p>
  </main>
}
