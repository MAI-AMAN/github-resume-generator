"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties, type ReactNode, type TouchEvent } from "react"
import { Besley } from "next/font/google"
import type { Entry } from "../entries"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { coverLine, toSpreads, type Group, type Spread } from "./booklet"
import type { Person, Work } from "./person"
import { setHash, useHash } from "./use-hash"
import styles from "./walkthrough.module.css"

export const besley = Besley({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--walk-type" })

const never = () => () => {}
const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)
const longest = (text: string) => Math.max(4, ...text.split(/[\s/-]+/).map(word => word.length))
/** Letters on the widest line: one line for a short name, about two for a long one. */
export const measure = (name: string) => name.length <= 16 ? Math.max(name.length, 5) : Math.max(longest(name), Math.ceil(name.length / 2) + 2)
const size = (count: number) => ({ "--longest": count }) as CSSProperties

function fit(box: HTMLElement | null) {
  if (!box) return
  delete box.dataset.step
  for (const step of ["1", "2"]) if (box.clientHeight && box.scrollHeight > box.clientHeight + 1) box.dataset.step = step
}

/** One side of a spread. When its words do not fit, the type goes down a size first; only then does the page scroll. */
function Page({ children, className = "" }: { children: ReactNode, className?: string }) {
  const page = useRef<HTMLDivElement>(null)
  // Also after each render, because the saved details arrive after the page does.
  useLayoutEffect(() => fit(page.current))
  useEffect(() => {
    const again = () => fit(page.current)
    const observer = new ResizeObserver(again)
    observer.observe(page.current!)
    document.fonts.ready.then(again)
    return () => observer.disconnect()
  }, [])
  return <div ref={page} className={`${styles.page} ${className}`}>{children}</div>
}

function Title({ children, as: Tag = "h2" }: { children: string, as?: "h2" | "h3" }) {
  return <Tag className={styles.title} style={size(longest(children))} tabIndex={-1}>{children}</Tag>
}

function Text({ text }: { text: string }) {
  return lines(text).map((line, index) => <p key={index}>{line}</p>)
}

function Details({ work }: { work: Work }) {
  const facts = [work.tools.join(", "), work.dates].filter(Boolean)
  return <div className={styles.body}>
    <div className={styles.lead}><Text text={work.text}/></div>
    {facts.map(fact => <p key={fact}>{fact}</p>)}
    {(work.live || work.url) && <p className={styles.links}>
      {work.live && <a href={work.live} aria-label={`Open ${work.title}`}>Open</a>}
      {work.url && <a href={work.url} aria-label={`Source of ${work.title}`}>Source</a>}
    </p>}
  </div>
}

function Entries({ entries }: { entries: Entry[] }) {
  return <ul className={styles.entries}>{entries.map((entry, index) => {
    const about = [entry.title && entry.place, entry.dates].filter(Boolean).join(", ")
    const title = entry.title || entry.place
    return <li key={index}>
      {title && <h3>{title}</h3>}
      {about && <p>{about}</p>}
      <Text text={entry.text}/>
    </li>
  })}</ul>
}

const Records = ({ group, as }: { group: Group, as?: "h3" }) => <Page><Title as={as}>{group.title}</Title><Entries entries={group.entries}/></Page>
const Skills = ({ skills }: { skills: string[] }) => <ul className={styles.skills}>{skills.map(skill => <li key={skill}>{skill}</li>)}</ul>

function Pages({ spread, person, contents }: { spread: Spread, person: Person, contents: ReactNode }) {
  const line = coverLine(person)
  switch (spread.kind) {
    case "cover": {
      const name = <span style={size(measure(person.name))}>{person.name}</span>
      // The name runs across the fold, so each page carries its own half of it.
      return <>
        <Page className={styles.cover}>
          <h1 className={styles.name} tabIndex={-1}>{name}</h1>
          {person.photo
            // eslint-disable-next-line @next/next/no-img-element
            ? <div className={styles.photo}><img src={person.photo.src} alt={person.name} style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/></div>
            : line && <p className={styles.headline}>{line}</p>}
        </Page>
        <Page className={styles.cover}>
          <div className={`${styles.name} ${styles.half}`} aria-hidden="true">{name}</div>
          <div className={styles.inside}>
            {person.photo && line && <p className={styles.headline}>{line}</p>}
            {contents}
          </div>
        </Page>
      </>
    }
    case "about": {
      const both = spread.subject === "About" && person.skills.length > 0
      return <>
        <Page><Title>{spread.subject}</Title>{both && <div className={styles.lead}><Text text={person.about}/></div>}</Page>
        <Page>{both && <Title as="h3">Skills</Title>}{person.skills.length > 0 ? <Skills skills={person.skills}/> : <div className={styles.lead}><Text text={person.about}/></div>}</Page>
      </>
    }
    case "job": {
      const { title, place, dates, text } = spread.job
      const about = [title && place, dates].filter(Boolean)
      const facts = <div className={styles.lead}>{about.map(fact => <p key={fact}>{fact}</p>)}</div>
      return <>
        <Page><Title>{title || place || spread.subject}</Title>{text && facts}</Page>
        <Page>{text ? <ul className={styles.points}>{lines(text).map((line, index) => <li key={index}>{line}</li>)}</ul> : facts}</Page>
      </>
    }
    case "work": {
      const [first, second] = spread.pair
      return <>
        <Page><Title>{first.title}</Title>{second && <Details work={first}/>}</Page>
        <Page>{second && <Title as="h3">{second.title}</Title>}<Details work={second ?? first}/></Page>
      </>
    }
    case "records":
      return spread.right
        ? <><Records group={spread.left}/><Records group={spread.right} as="h3"/></>
        : <><Page><Title>{spread.left.title}</Title></Page><Page><Entries entries={spread.left.entries}/></Page></>
    case "contact":
      return <>
        <Page><Title>Contact</Title>{person.location && <div className={styles.lead}><p>{person.location}</p></div>}</Page>
        <Page><ul className={styles.contact}>{person.links.map(link => <li key={link.href}>
          <span>{link.label}</span>
          <a href={link.href} style={size(link.text.length)}>{link.text}</a>
        </li>)}</ul></Page>
      </>
  }
}

/** Turns one leaf around the fold: the old page lifts to the middle, then the new one comes down from it. */
function turn(from: HTMLElement, to: HTMLElement, forward: boolean) {
  const [oldLeft, oldRight] = from.children as unknown as HTMLElement[]
  const [newLeft, newRight] = to.children as unknown as HTMLElement[]
  if (matchMedia("(max-width: 767px)").matches) {
    from.dataset.turning = ""
    to.style.zIndex = "4"
    const slide = to.animate([{ transform: `translateX(${forward ? 100 : -100}%)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" })
    const stop = () => {
      slide.onfinish = null
      slide.cancel()
      to.style.zIndex = ""
      delete from.dataset.turning
    }
    slide.onfinish = stop
    return stop
  }
  const lift = forward ? oldRight : oldLeft, land = forward ? newLeft : newRight
  const angle = (degrees: number) => `perspective(2600px) rotateY(${degrees}deg)`
  const end = forward ? -90 : 90
  from.dataset.turning = ""
  lift.style.cssText = `z-index: 3; transform-origin: ${forward ? "left" : "right"} center`
  land.style.cssText = `z-index: 3; transform-origin: ${forward ? "right" : "left"} center`
  // Until the new page comes down, the old one beside it stays in view.
  const under = forward ? oldLeft : oldRight
  under.style.zIndex = "2"
  const moves = [
    lift.animate([{ transform: angle(0), filter: "none" }, { transform: angle(end), filter: "brightness(0.72)" }], { duration: 230, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }),
    land.animate([{ transform: angle(-end), filter: "brightness(0.72)" }, { transform: angle(0), filter: "none" }], { duration: 300, delay: 230, easing: "cubic-bezier(0.1, 0.5, 0.3, 1)", fill: "backwards" }),
  ]
  const finish = () => {
    moves.forEach(move => { move.onfinish = null; move.cancel() })
    for (const page of [lift, land, under]) page.style.cssText = ""
    delete from.dataset.turning
  }
  moves[1].onfinish = finish
  return finish
}

/** The argument: let me take you through it. A booklet for an interview or a call, turned page by page. */
export function Walkthrough({ person }: DesignProps) {
  const ready = useSyncExternalStore(never, () => true, () => false)
  const hash = useHash()
  const spreads = useMemo(() => toSpreads(person), [person])
  const current = Math.max(0, spreads.findIndex(spread => spread.id === hash))
  const stage = useRef<HTMLElement>(null)
  const book = useRef<HTMLDivElement>(null)
  const shown = useRef(current)
  const tabs = useRef<HTMLUListElement>(null)
  /** Set by a turn the reader made. Opening a link or loading saved details changes the page without one. */
  const asked = useRef<{ focus: boolean } | null>(null)
  const finish = useRef<() => void>(undefined)
  const touch = useRef<{ x: number, y: number } | null>(null)

  const open = useCallback((index: number, focus = true) => {
    const next = spreads[index]
    if (!next) return
    asked.current = { focus }
    setHash(next.id)
  }, [spreads])

  useLayoutEffect(() => {
    const before = shown.current
    shown.current = current
    if (before === current || !book.current) return
    finish.current?.()
    const request = asked.current
    asked.current = null
    const tab = tabs.current?.children[current] as HTMLElement | undefined
    if (tab) tabs.current!.scrollLeft = tab.offsetLeft - (tabs.current!.clientWidth - tab.offsetWidth) / 2
    if (!request) return
    const all = book.current.children as unknown as HTMLElement[]
    const from = all[before], to = all[current]
    if (from && to && !matchMedia("(prefers-reduced-motion: reduce)").matches) finish.current = turn(from, to, current > before)
    if (request.focus) to?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true })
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
      // A page with more to read scrolls first.
      const spread = book.current?.children[shown.current]
      const more = event.key.startsWith("Page") && spread && [spread, ...spread.children].find(box => /auto|scroll/.test(getComputedStyle(box).overflowY)
        && (step > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 2 : box.scrollTop > 2))
      if (more) more.scrollBy({ top: step * more.clientHeight * 0.85 })
      else open(shown.current + step)
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [open])

  const lift = (event: TouchEvent) => {
    const start = touch.current, end = event.changedTouches[0]
    touch.current = null
    if (!start) return
    const x = end.clientX - start.x, y = end.clientY - start.y
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.5) open(current + (x < 0 ? 1 : -1), false)
  }

  const contents = <nav className={styles.contents} aria-label="Contents"><ul>{spreads.slice(1).map((spread, index) => <li key={spread.id}>
    <a href={`#${spread.id}`} onClick={event => { event.preventDefault(); open(index + 1) }}>{spread.label}</a>
  </li>)}</ul></nav>

  return <main ref={stage} className={`${styles.stage} ${besley.variable}`} data-ready={ready || undefined}>
    <div ref={book} className={styles.book}
      onTouchStart={event => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null }}
      onTouchEnd={lift}>
      {spreads.map((spread, index) => <section key={spread.id} id={ready ? undefined : spread.id} aria-label={spread.label} className={styles.spread} data-paper={spread.paper} data-away={(ready && index !== current) || undefined} inert={ready && index !== current}>
        <Pages spread={spread} person={person} contents={contents}/>
      </section>)}
    </div>
    <nav className={styles.edge} aria-label="Pages" hidden={!ready}>
      {/* The edges of the pages, each in the colour of its paper. */}
      <ul ref={tabs}>{spreads.map((spread, index) => <li key={spread.id} data-current={index === current || undefined}>
        <button type="button" data-paper={spread.paper} aria-label={spread.label} aria-current={index === current ? "page" : undefined} onClick={() => open(index)}>{index === current && spread.subject}</button>
      </li>)}</ul>
      <button type="button" disabled={current === 0} onClick={() => open(current - 1)}>Previous</button>
      <button type="button" disabled={current === spreads.length - 1} onClick={() => open(current + 1)}>Next</button>
    </nav>
    <p className={styles.live} aria-live="polite">{ready && spreads[current].label}</p>
  </main>
}
