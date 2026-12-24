"use client"

import { Fragment, useRef, useSyncExternalStore, type CSSProperties } from "react"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { names, type Work } from "./person"
import styles from "./proof.module.css"

type EvidenceEntry = {
  key: string
  title: string
  place: string
  dates: string
  text: string
  tools?: string[]
  url?: string
}

type RecordRowData = {
  key: string
  title: string
  place: string
  dates: string
  text: string
  tools?: string[]
  url?: string
}

const hashListeners = new Set<() => void>()

function subscribeHash(listener: () => void) {
  hashListeners.add(listener)
  window.addEventListener("hashchange", listener)
  return () => {
    hashListeners.delete(listener)
    window.removeEventListener("hashchange", listener)
  }
}

const getClientHash = () => window.location.hash
const getServerHash = () => ""

function writeSkillHash(skill: string) {
  const next = `#skill=${encodeURIComponent(skill)}`
  if (window.location.hash !== next) {
    window.history.replaceState(null, "", next)
    for (const listener of hashListeners) listener()
  }
}

function readSkillFromHash(hash: string, candidates: string[]): string | null {
  if (!hash.startsWith("#")) return null
  const params = new URLSearchParams(hash.slice(1))
  const raw = params.get("skill")
  if (!raw) return null
  const exact = candidates.find(item => item === raw)
  if (exact) return exact
  const lower = raw.toLowerCase()
  return candidates.find(item => item.toLowerCase() === lower) ?? null
}

function skillRegex(skill: string, flags: string) {
  const safe = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?<![\\w+#])${safe}(?![\\w+#])`, flags)
}

function pickEvidenceLine(skill: string, text: string): string {
  const lines = text.split("\n").map(line => line.trim()).filter(Boolean)
  if (!lines.length) return ""
  const testPattern = skillRegex(skill, skill.length < 4 ? "" : "i")
  return lines.find(line => testPattern.test(line)) ?? lines[0]
}

function renderHighlightedLine(line: string, skill: string) {
  const pattern = skillRegex(skill, skill.length < 4 ? "g" : "gi")
  const matches = [...line.matchAll(pattern)]
  if (!matches.length) return line
  const nodes: React.ReactNode[] = []
  let cursor = 0
  matches.forEach((match, index) => {
    const start = match.index ?? 0
    if (start > cursor) nodes.push(line.slice(cursor, start))
    nodes.push(
      <strong key={`${start}-${index}`} className={styles.skillEm}>
        {match[0]}
      </strong>,
    )
    cursor = start + match[0].length
  })
  if (cursor < line.length) nodes.push(line.slice(cursor))
  return nodes
}

function uniqueCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    const norm = item.trim().toLowerCase()
    if (!norm || seen.has(norm)) continue
    seen.add(norm)
    result.push(item.trim())
  }
  return result
}

function formatWorkPlace(work: Work): string {
  return work.tools.join(", ")
}

export function Proof({ person }: DesignProps) {
  const evidenceRef = useRef<HTMLElement>(null)
  const hash = useSyncExternalStore(subscribeHash, getClientHash, getServerHash)

  const pool: EvidenceEntry[] = [
    ...person.jobs.map((job, index) => ({
      key: `job-${index}`,
      title: job.title,
      place: job.place,
      dates: job.dates,
      text: job.text,
    })),
    ...person.work.map((work, index) => ({
      key: `work-${index}`,
      title: work.title,
      place: formatWorkPlace(work),
      dates: work.dates,
      text: work.text,
      tools: work.tools,
      url: work.url,
    })),
  ]

  const allSkills = person.skills.length
    ? person.skills
    : uniqueCaseInsensitive(person.work.flatMap(work => work.tools))

  const evidenceBySkill = new Map<string, EvidenceEntry[]>()
  for (const skill of allSkills) {
    evidenceBySkill.set(
      skill,
      pool.filter(entry => names(skill, entry)),
    )
  }

  const provenSkills = allSkills.filter(skill => (evidenceBySkill.get(skill)?.length ?? 0) > 0)
  const unprovenSkills = allSkills.filter(skill => (evidenceBySkill.get(skill)?.length ?? 0) === 0)

  let defaultSkill: string | null = null
  let maxEvidenceCount = 0
  for (const skill of provenSkills) {
    const count = evidenceBySkill.get(skill)?.length ?? 0
    if (count > maxEvidenceCount) {
      maxEvidenceCount = count
      defaultSkill = skill
    }
  }

  const activeSkill = provenSkills.length
    ? readSkillFromHash(hash, provenSkills) ?? defaultSkill
    : null

  const activeEvidence = activeSkill ? evidenceBySkill.get(activeSkill) ?? [] : []

  function handleSelectSkill(skill: string) {
    writeSkillHash(skill)
    const panel = evidenceRef.current
    if (!panel) return
    if (!window.matchMedia("(max-width: 899px)").matches) return
    const rect = panel.getBoundingClientRect()
    const offScreen = rect.top >= window.innerHeight - 60 || rect.bottom <= 0
    if (offScreen) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      panel.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "nearest" })
    }
  }

  const longestSkillWord = provenSkills.reduce(
    (max, skill) => Math.max(max, ...skill.split(/\s+/).map(part => part.length)),
    0,
  )
  const count = provenSkills.length
  const baseMax = count <= 5 ? 128 : count <= 8 ? 92 : count <= 12 ? 72 : count <= 20 ? 54 : 40
  const skillMaxPx = longestSkillWord > 0 ? Math.min(baseMax, Math.floor(1300 / longestSkillWord)) : baseMax
  const skillMinPx = longestSkillWord > 0 ? Math.max(20, Math.min(32, Math.floor(460 / longestSkillWord))) : 32
  const skillFluid = `${(baseMax / 14.4).toFixed(2)}vw`

  const heroVars = {
    "--skill-min": `${skillMinPx}px`,
    "--skill-fluid": skillFluid,
    "--skill-max": `${Math.max(skillMinPx, skillMaxPx)}px`,
    "--max-evidence": String(Math.max(1, maxEvidenceCount)),
  } as CSSProperties

  const groups: { name: string; items: RecordRowData[] }[] = [
    {
      name: "Experience",
      items: person.jobs.map((job, index) => ({
        key: `exp-${index}`,
        title: job.title,
        place: job.place,
        dates: job.dates,
        text: job.text,
      })),
    },
    {
      name: "Work",
      items: person.work.map((work, index) => ({
        key: `wrk-${index}`,
        title: work.title,
        place: formatWorkPlace(work),
        dates: work.dates,
        text: work.text,
        tools: work.tools,
        url: work.url,
      })),
    },
    {
      name: "Education",
      items: person.education.map((edu, index) => ({
        key: `edu-${index}`,
        title: edu.title,
        place: edu.place,
        dates: edu.dates,
        text: edu.text,
      })),
    },
    {
      name: "Awards",
      items: person.awards.map((award, index) => ({
        key: `awd-${index}`,
        title: award.title,
        place: award.place,
        dates: award.dates,
        text: award.text,
      })),
    },
  ].filter(group => group.items.length > 0)

  const showSkillsStage = provenSkills.length > 0 || unprovenSkills.length > 0

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <div className={styles.identity}>
            {person.photo && (
              <div className={styles.photoBox}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={person.photo.src}
                  alt={person.name}
                  className={styles.photo}
                  style={crop(person.photo)}
                />
              </div>
            )}
            <div className={styles.nameBlock}>
              <h1 className={styles.name}>{person.name}</h1>
              {person.headline && <p className={styles.headline}>{person.headline}</p>}
            </div>
          </div>
          {(person.location || person.links.length > 0) && (
            <nav className={styles.contact} aria-label="Contact">
              {person.location && <span className={styles.location}>{person.location}</span>}
              {person.links.map(link => {
                const text = link.label === "Email" || link.label === "Website" ? link.text : link.label
                return (
                  <a
                    key={`${link.label}-${link.href}`}
                    href={link.href}
                    className={styles.contactLink}
                    title={text === link.text ? undefined : link.text}
                  >
                    {text}
                  </a>
                )
              })}
            </nav>
          )}
        </header>

        {showSkillsStage && (
          <section className={styles.hero} aria-label="Skills" style={heroVars}>
            <div className={styles.skillsColumn}>
              {provenSkills.length > 0 && (
                <div className={styles.skillWall}>
                  {provenSkills.map(skill => (
                    <button
                      key={skill}
                      type="button"
                      className={styles.skillButton}
                      aria-pressed={skill === activeSkill}
                      onClick={() => handleSelectSkill(skill)}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              )}

              {unprovenSkills.length > 0 && (
                <div className={styles.alsoUsed}>
                  <span className={styles.alsoLabel}>Also used</span>
                  <p className={styles.alsoList}>{unprovenSkills.join(", ")}</p>
                </div>
              )}
            </div>

            {activeSkill && (
              <aside
                ref={evidenceRef}
                className={styles.evidence}
                aria-live="polite"
              >
                <h2 className={styles.srOnly}>{activeSkill}</h2>
                <ul className={styles.evidenceList}>
                  {activeEvidence.map(entry => {
                    const line = pickEvidenceLine(activeSkill, entry.text)
                    const content = (
                      <>
                        <div className={styles.evidenceMeta}>
                          <span className={styles.evidenceTitle}>{entry.title}</span>
                          {entry.place && <span className={styles.evidenceSub}>{entry.place}</span>}
                          {entry.dates && <span className={styles.evidenceSub}>{entry.dates}</span>}
                        </div>
                        {line && (
                          <p className={styles.evidenceLine}>
                            {renderHighlightedLine(line, activeSkill)}
                          </p>
                        )}
                      </>
                    )
                    return (
                      <li key={entry.key} className={styles.evidenceItem}>
                        {entry.url ? (
                          <a href={entry.url} className={styles.evidenceLink}>
                            {content}
                          </a>
                        ) : (
                          content
                        )}
                      </li>
                    )
                  })}
                </ul>
              </aside>
            )}
          </section>
        )}

        {person.about && <p className={styles.about}>{person.about}</p>}

        {groups.length > 0 && (
          <section className={styles.record} aria-label="Experience and work">
            {groups.map(group => (
              <div key={group.name} className={styles.group}>
                <h2 className={styles.groupName}>{group.name}</h2>
                <ul className={styles.recordList}>
                  {group.items.map(item => {
                    const lines = item.text.split("\n").map(line => line.trim()).filter(Boolean)
                    const matched = activeSkill ? names(activeSkill, item) : undefined
                    const cells = (
                      <>
                        <span className={styles.recordDates}>{item.dates}</span>
                        <span className={styles.recordTitle}>{item.title}</span>
                        <span className={styles.recordPlace}>{item.place}</span>
                        <div className={styles.recordText}>
                          {lines.map((line, index) => (
                            <Fragment key={index}>
                              <p className={styles.recordLine}>{line}</p>
                            </Fragment>
                          ))}
                        </div>
                      </>
                    )
                    return (
                      <li
                        key={item.key}
                        className={styles.recordItem}
                        data-match={matched === undefined ? undefined : matched ? "true" : "false"}
                      >
                        {item.url ? (
                          <a href={item.url} className={styles.recordRowLink}>
                            {cells}
                          </a>
                        ) : (
                          <div className={styles.recordRow}>{cells}</div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  )
}
