"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type TouchEvent,
} from "react"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import type { Entry } from "../entries"
import type { Job, Person, Work } from "./person"
import styles from "./walkthrough.module.css"

type TurnTrigger = "button" | "keyboard" | "swipe" | "hash"

type SpreadData =
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "cover" }
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "about", single: boolean }
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "job", job: Job, single: boolean }
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "work", pair: [Work] | [Work, Work], single: boolean }
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "credentials", single: boolean }
  | { id: string, subject: string, tocLabel: string, accessibleLabel: string, kind: "contact" }

const emptySubscribe = () => () => {}
const useIsHydrated = () => useSyncExternalStore(emptySubscribe, () => true, () => false)

const hashListeners = new Set<() => void>()

function subscribeHash(listener: () => void) {
  hashListeners.add(listener)
  const notify = () => listener()
  window.addEventListener("hashchange", notify)
  window.addEventListener("popstate", notify)
  return () => {
    hashListeners.delete(listener)
    window.removeEventListener("hashchange", notify)
    window.removeEventListener("popstate", notify)
  }
}

function getHashSnapshot() {
  return window.location.hash.replace(/^#/, "")
}

function writeHash(id: string) {
  const next = `#${id}`
  if (window.location.hash !== next) {
    window.history.replaceState(null, "", next)
  }
  hashListeners.forEach(listener => listener())
}

const lines = (text: string) =>
  text.split("\n").map(line => line.trim()).filter(Boolean)

function longestWord(text: string, splitHyphens = true) {
  const parts = text.trim().split(splitHyphens ? /[\s/-]+/ : /[\s/]+/).filter(Boolean)
  return parts.length ? Math.max(...parts.map(part => part.length)) : 1
}

function wordStyle(count: number): CSSProperties {
  return { "--longest": count } as CSSProperties
}

/** With no photo or headline, a short bio opens the cover instead of getting its own spread. */
const coverBio = (person: Person) => !person.photo && !person.headline && person.about.length <= 160 ? person.about : ""

function buildSpreads(person: Person): SpreadData[] {
  const spreads: SpreadData[] = [
    {
      id: "cover",
      subject: "Cover",
      tocLabel: "Cover",
      accessibleLabel: `Cover, ${person.name}`,
      kind: "cover",
    },
  ]

  const hasAbout = Boolean(person.about.trim()) && !coverBio(person)
  const hasSkills = person.skills.length > 0
  if (hasAbout || hasSkills) {
    const subject = hasAbout ? "About" : "Skills"
    const accessibleLabel = hasAbout && hasSkills ? "About and Skills" : subject
    spreads.push({
      id: "about",
      subject,
      tocLabel: subject,
      accessibleLabel,
      kind: "about",
      single: !(hasAbout && hasSkills),
    })
  }

  person.jobs.forEach((job, index) => {
    const label = [job.title, job.place].filter(Boolean).join(", ") || "Experience"
    spreads.push({
      id: person.jobs.length === 1 ? "experience" : `experience-${index + 1}`,
      subject: "Experience",
      tocLabel: label,
      accessibleLabel: `Experience: ${label}`,
      kind: "job",
      job,
      single: lines(job.text).length === 0,
    })
  })

  const pairs: ([Work] | [Work, Work])[] = []
  for (let i = 0; i < person.work.length; i += 2) {
    const first = person.work[i]
    const second = person.work[i + 1]
    pairs.push(second ? [first, second] : [first])
  }
  pairs.forEach((pair, index) => {
    const label = pair.map(item => item.title).join(", ")
    spreads.push({
      id: pairs.length === 1 ? "work" : `work-${index + 1}`,
      subject: "Work",
      tocLabel: label,
      accessibleLabel: `Work: ${label}`,
      kind: "work",
      pair,
      single: pair.length === 1,
    })
  })

  const hasEducation = person.education.length > 0
  const hasAwards = person.awards.length > 0
  if (hasEducation || hasAwards) {
    const subject = hasEducation && hasAwards ? "Education, Awards" : hasEducation ? "Education" : "Awards"
    spreads.push({
      id: "education",
      subject,
      tocLabel: subject,
      accessibleLabel: subject,
      kind: "credentials",
      single: !(hasEducation && hasAwards),
    })
  }

  if (person.links.length > 0) {
    spreads.push({
      id: "contact",
      subject: "Contact",
      tocLabel: "Contact",
      accessibleLabel: "Contact",
      kind: "contact",
    })
  }

  return spreads
}

function PagePane({
  className,
  active,
  hydrated,
  style,
  children,
}: {
  className: string
  active: boolean
  hydrated: boolean
  style?: CSSProperties
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (!hydrated || !active) {
      el.removeAttribute("data-step-down")
      return
    }
    const measure = () => {
      if (window.innerWidth < 768) {
        el.removeAttribute("data-step-down")
        return
      }
      el.removeAttribute("data-step-down")
      if (el.scrollHeight > el.clientHeight + 2) {
        el.setAttribute("data-step-down", "true")
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [active, hydrated])

  return (
    <div ref={ref} className={`${styles.page} ${className}`} style={style}>
      {children}
    </div>
  )
}

function ProjectView({
  project,
  headingLevel,
  setHeadingRef,
}: {
  project: Work
  headingLevel: "h2" | "h3"
  setHeadingRef?: (el: HTMLHeadingElement | null) => void
}) {
  const textLines = lines(project.text)
  const Heading = headingLevel
  const details = [project.tools.join(", "), project.dates].filter(Boolean)

  return (
    <>
      <Heading
        ref={setHeadingRef}
        tabIndex={setHeadingRef ? -1 : undefined}
        className={styles.displayHeading}
        style={wordStyle(longestWord(project.title))}
      >
        {project.title}
      </Heading>
      {(textLines.length > 0 || details.length > 0 || project.url || project.live) && (
        <div className={styles.projectBody}>
          {textLines.map((line, index) => (
            <p key={index} className={styles.bodyParagraph}>
              {line}
            </p>
          ))}
          {details.length > 0 && (
            <p className={styles.metaText}>{details.join(", ")}</p>
          )}
          {(project.url || project.live) && (
            <div className={styles.projectLinks}>
              {project.url && (
                <a className={styles.inlineLink} href={project.url}>
                  {project.fromGithub || /github\.com/i.test(project.url) ? "GitHub" : "Source"}
                </a>
              )}
              {project.live && (
                <a className={styles.inlineLink} href={project.live}>
                  Live
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}

function EntryBlock({ entry }: { entry: Entry }) {
  const entryLines = lines(entry.text)
  const sub = [entry.place, entry.dates].filter(Boolean).join(", ")
  return (
    <li className={styles.entryItem}>
      {entry.title && (
        <p className={styles.entryTitle}>{entry.title}</p>
      )}
      {sub && <p className={styles.metaText}>{sub}</p>}
      {entryLines.map((line, index) => (
        <p key={index} className={styles.bodyParagraph}>
          {line}
        </p>
      ))}
    </li>
  )
}

/** Booklet spread layout designed for walking an interviewer through a profile page by page. */
export function Walkthrough({ person }: DesignProps) {
  const hydrated = useIsHydrated()
  const hashSlug = useSyncExternalStore(subscribeHash, getHashSnapshot, () => "")
  const spreads = useMemo(() => buildSpreads(person), [person])

  const activeIndex = useMemo(() => {
    if (!hydrated || !hashSlug) return 0
    const found = spreads.findIndex(spread => spread.id === hashSlug)
    return found >= 0 ? found : 0
  }, [hydrated, hashSlug, spreads])

  const lastIndexRef = useRef(0)
  const pendingTriggerRef = useRef<TurnTrigger | null>(null)
  const spreadRefs = useRef<(HTMLElement | null)[]>([])
  const headingRefs = useRef<(HTMLHeadingElement | null)[]>([])
  const liveRef = useRef<HTMLDivElement>(null)
  const touchStartRef = useRef<{ x: number, y: number, time: number } | null>(null)

  const goTo = useCallback(
    (nextIndex: number, trigger: TurnTrigger) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, nextIndex))
      if (clamped === activeIndex) return
      pendingTriggerRef.current = trigger
      writeHash(spreads[clamped].id)
    },
    [activeIndex, spreads],
  )

  useEffect(() => {
    if (!hydrated) return
    const previous = lastIndexRef.current
    if (previous === activeIndex) return

    const dir = activeIndex > previous ? 1 : -1
    lastIndexRef.current = activeIndex
    const trigger = pendingTriggerRef.current ?? "hash"
    pendingTriggerRef.current = null

    const spreadEl = spreadRefs.current[activeIndex]
    if (spreadEl && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spreadEl.getAnimations().forEach(anim => anim.cancel())
      spreadEl.animate(
        [
          { opacity: 0, transform: `translateX(${dir * 32}px)` },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: 260, easing: "ease-out" },
      )
    }

    if (liveRef.current) {
      liveRef.current.textContent = spreads[activeIndex].accessibleLabel
    }

    if (trigger === "button" || trigger === "keyboard") {
      headingRefs.current[activeIndex]?.focus({ preventScroll: true })
    }
  }, [activeIndex, hydrated, spreads])

  useEffect(() => {
    if (!hydrated) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return
      }
      if (event.key === "ArrowRight") {
        event.preventDefault()
        goTo(activeIndex + 1, "keyboard")
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        goTo(activeIndex - 1, "keyboard")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeIndex, goTo, hydrated])

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (!hydrated || event.touches.length !== 1) {
      touchStartRef.current = null
      return
    }
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() }
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!hydrated || !touchStartRef.current || event.changedTouches.length !== 1) return
    const start = touchStartRef.current
    touchStartRef.current = null
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    const elapsed = Date.now() - start.time
    if (elapsed > 600 || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.3) return
    if (dx < 0) goTo(activeIndex + 1, "swipe")
    else goTo(activeIndex - 1, "swipe")
  }

  const currentSpread = spreads[activeIndex] ?? spreads[0]
  const nameMeasure = person.name.length <= 16 ? Math.max(person.name.length, 5) : Math.max(longestWord(person.name), Math.ceil(person.name.length / 2) + 2)
  const contactLongest = person.links.length
    ? Math.max(...person.links.map(link => link.text.length))
    : 1

  return (
    <main className={styles.stage} data-interactive={hydrated ? "true" : undefined}>
      <div ref={liveRef} className={styles.srOnly} aria-live="polite" aria-atomic="true" />

      <div
        className={styles.booklet}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {spreads.map((spread, index) => {
          const isActive = !hydrated || index === activeIndex
          const setSpreadRef = (el: HTMLElement | null) => {
            spreadRefs.current[index] = el
          }
          const setHeadingRef = (el: HTMLHeadingElement | null) => {
            headingRefs.current[index] = el
          }

          return (
            <section
              key={spread.id}
              id={spread.id}
              ref={setSpreadRef}
              aria-label={spread.accessibleLabel}
              className={`${styles.spread} ${spread.kind === "cover" ? styles.cover : ""}`}
              hidden={!isActive}
              inert={!isActive ? true : undefined}
            >
              {spread.kind === "cover" && (
                <>
                  {/* The name runs across the fold, over both pages. */}
                  <h1 ref={setHeadingRef} tabIndex={-1} className={styles.coverName} style={wordStyle(nameMeasure)}>
                    {person.name}
                  </h1>
                  <div className={`${styles.leftPage} ${styles.coverLeft}`}>
                    {person.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={person.photo.src} alt={person.name} className={styles.photo} style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/>
                    ) : (person.headline || coverBio(person)) && <p className={styles.headline}>{person.headline || coverBio(person)}</p>}
                  </div>
                  <PagePane className={`${styles.rightPage} ${styles.coverBody} ${person.photo ? "" : styles.coverPlain}`} active={isActive} hydrated={hydrated}>
                    {((person.photo && person.headline) || person.location) && (
                      <div className={styles.coverHeader}>
                        {person.photo && person.headline && <p className={styles.headline}>{person.headline}</p>}
                        {person.location && <p className={styles.metaText}>{person.location}</p>}
                      </div>
                    )}
                    {spreads.length > 1 && (
                      <nav aria-label="Contents">
                        <ul className={styles.tocList}>
                          {spreads.slice(1).map((target, offset) => (
                            <li key={target.id}>
                              <button type="button" className={styles.tocButton} onClick={() => goTo(offset + 1, "button")}>
                                {target.tocLabel}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </nav>
                    )}
                  </PagePane>
                </>
              )}

              {spread.kind === "about" && (
                <>
                  {person.about.trim() && !coverBio(person) && (
                    <PagePane
                      className={`${spread.single ? styles.singlePage : styles.leftPage} ${styles.aboutPage}`}
                      active={isActive}
                      hydrated={hydrated}
                    >
                      <h2 ref={setHeadingRef} tabIndex={-1} className={styles.spreadHeading}>
                        About
                      </h2>
                      <div className={styles.aboutCopy}>
                        {lines(person.about).map((paragraph, pIndex) => (
                          <p key={pIndex} className={styles.leadParagraph}>
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </PagePane>
                  )}

                  {person.skills.length > 0 && (
                    <PagePane
                      className={`${spread.single ? styles.singlePage : styles.rightPage} ${styles.skillsPage}`}
                      active={isActive}
                      hydrated={hydrated}
                    >
                      {!person.about.trim() || coverBio(person) ? (
                        <h2 ref={setHeadingRef} tabIndex={-1} className={styles.spreadHeading}>
                          Skills
                        </h2>
                      ) : (
                        <h3 className={styles.spreadHeading}>Skills</h3>
                      )}
                      <ul className={styles.skillsList}>
                        {person.skills.map(skill => (
                          <li key={skill} className={styles.skillItem}>
                            {skill}
                          </li>
                        ))}
                      </ul>
                    </PagePane>
                  )}
                </>
              )}

              {spread.kind === "job" && (
                <>
                  <PagePane
                    className={`${spread.single ? styles.singlePage : styles.leftPage} ${styles.jobLeft}`}
                    active={isActive}
                    hydrated={hydrated}
                  >
                    <h2
                      ref={setHeadingRef}
                      tabIndex={-1}
                      className={styles.displayHeading}
                      style={wordStyle(longestWord(spread.job.title || spread.job.place || "Experience"))}
                    >
                      {spread.job.title || spread.job.place || "Experience"}
                    </h2>
                    {spread.job.title && spread.job.place && (
                      <p className={styles.jobPlace}>{spread.job.place}</p>
                    )}
                    {spread.job.dates && <p className={styles.jobDates}>{spread.job.dates}</p>}
                  </PagePane>

                  {!spread.single && (
                    <PagePane className={`${styles.rightPage} ${styles.jobRight}`} active={isActive} hydrated={hydrated}>
                      <ul className={styles.statementList}>
                        {lines(spread.job.text).map((statement, lineIndex) => (
                          <li key={lineIndex} className={styles.statementItem}>
                            {statement}
                          </li>
                        ))}
                      </ul>
                    </PagePane>
                  )}
                </>
              )}

              {spread.kind === "work" && (
                <>
                  <PagePane
                    className={`${spread.single ? styles.singlePage : styles.leftPage} ${styles.projectPage} ${
                      lines(spread.pair[0].text).length <= 1 && spread.pair[0].text.length < 160
                        ? styles.projectPageLow
                        : ""
                    }`}
                    active={isActive}
                    hydrated={hydrated}
                  >
                    <ProjectView
                      project={spread.pair[0]}
                      headingLevel="h2"
                      setHeadingRef={setHeadingRef}
                    />
                  </PagePane>

                  {spread.pair[1] && (
                    <PagePane
                      className={`${styles.rightPage} ${styles.projectPage} ${
                        lines(spread.pair[1].text).length <= 1 && spread.pair[1].text.length < 160
                          ? styles.projectPageLow
                          : ""
                      }`}
                      active={isActive}
                      hydrated={hydrated}
                    >
                      <ProjectView project={spread.pair[1]} headingLevel="h3" />
                    </PagePane>
                  )}
                </>
              )}

              {spread.kind === "credentials" && (
                <>
                  {person.education.length > 0 && (
                    <PagePane
                      className={`${spread.single ? styles.singlePage : styles.leftPage} ${styles.entryColumn}`}
                      active={isActive}
                      hydrated={hydrated}
                    >
                      <h2 ref={setHeadingRef} tabIndex={-1} className={styles.spreadHeading}>
                        Education
                      </h2>
                      <ul className={styles.entryList}>
                        {person.education.map((entry, entryIndex) => (
                          <EntryBlock key={entryIndex} entry={entry} />
                        ))}
                      </ul>
                    </PagePane>
                  )}

                  {person.awards.length > 0 && (
                    <PagePane
                      className={`${spread.single ? styles.singlePage : styles.rightPage} ${styles.entryColumn}`}
                      active={isActive}
                      hydrated={hydrated}
                    >
                      {person.education.length === 0 ? (
                        <h2 ref={setHeadingRef} tabIndex={-1} className={styles.spreadHeading}>
                          Awards
                        </h2>
                      ) : (
                        <h3 className={styles.spreadHeading}>Awards</h3>
                      )}
                      <ul className={styles.entryList}>
                        {person.awards.map((entry, entryIndex) => (
                          <EntryBlock key={entryIndex} entry={entry} />
                        ))}
                      </ul>
                    </PagePane>
                  )}
                </>
              )}

              {spread.kind === "contact" && (
                <>
                  <PagePane className={`${styles.leftPage} ${styles.contactLeft}`} active={isActive} hydrated={hydrated}>
                    <h2 ref={setHeadingRef} tabIndex={-1} className={styles.displayHeading}>
                      Contact
                    </h2>
                  </PagePane>

                  <PagePane className={`${styles.rightPage} ${styles.contactRight}`} active={isActive} hydrated={hydrated}>
                    <ul className={styles.contactList} style={wordStyle(contactLongest)}>
                      {person.links.map(link => (
                        <li key={`${link.label}:${link.href}`}>
                          <a className={styles.contactLink} href={link.href}>
                            <span className={styles.contactText}>{link.text}</span>
                            <span className={styles.contactKind}>{link.label}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </PagePane>
                </>
              )}
            </section>
          )
        })}
      </div>

      <nav className={styles.controls} aria-label="Booklet pages" hidden={!hydrated}>
        <button
          type="button"
          className={`${styles.turnButton} ${styles.prevButton}`}
          disabled={activeIndex === 0}
          onClick={() => goTo(activeIndex - 1, "button")}
        >
          Previous
        </button>

        <div className={styles.indexWrap}>
          <p className={styles.indexLabel} aria-hidden="true">
            {currentSpread.subject}
          </p>
          <div className={styles.indexTrack}>
            {spreads.map((spread, index) => (
              <button
                key={spread.id}
                type="button"
                className={styles.indexTab}
                aria-label={spread.accessibleLabel}
                aria-current={index === activeIndex ? "page" : undefined}
                onClick={() => goTo(index, "button")}
              >
                <span className={styles.indexBar} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className={`${styles.turnButton} ${styles.nextButton}`}
          disabled={activeIndex === spreads.length - 1}
          onClick={() => goTo(activeIndex + 1, "button")}
        >
          Next
        </button>
      </nav>
    </main>
  )
}
