import type { CSSProperties } from "react"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import type { Span } from "./person"
import styles from "./path.module.css"

type Band = "experience" | "work" | "education"

type TimelineItem = {
  id: string
  band: Band
  title: string
  place: string
  dates: string
  text: string
  tools: string[]
  span: Span | null
  url?: string
  live?: string
}

type DesktopPlacement = "inside" | "right" | "left"

type DesktopBar = TimelineItem & {
  span: Span
  barStartPct: number
  barWidthPct: number
  occStartPct: number
  occWidthPct: number
  placement: DesktopPlacement
  openEnded: boolean
  labelLines: number
}

type DesktopRow = {
  items: DesktopBar[]
  maxLines: number
}

type YearTick = {
  year: number
  pct: number
  alignEdge: "start" | "center" | "end"
}

const BAND_LABELS: Record<Band, string> = {
  experience: "Experience",
  work: "Work",
  education: "Education",
}

const BAND_ORDER: Record<Band, number> = {
  experience: 0,
  work: 1,
  education: 2,
}

const REF_CHART_PX = 720

function estimateLabelWidthPx(text: string): number {
  let width = 0
  for (const ch of text) {
    if ("ilIjtfr.,:;!| ".includes(ch)) width += 4.8
    else if ("mwMWGOQD@".includes(ch)) width += 10.5
    else if (ch >= "A" && ch <= "Z") width += 9.2
    else width += 7.8
  }
  return Math.ceil(width) + 24
}

function longestWordLength(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return 6
  return Math.max(...words.map((word) => word.length))
}

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
}

function packDesktopBand(
  items: (TimelineItem & { span: Span })[],
  axisStart: number,
  totalYears: number,
): DesktopRow[] {
  const sorted = [...items].sort((a, b) => {
    const aEnd = a.span.to ?? axisStart + totalYears
    const bEnd = b.span.to ?? axisStart + totalYears
    return bEnd - aEnd || b.span.from - a.span.from
  })

  const rows: {
    items: DesktopBar[]
    occupied: { start: number; end: number }[]
    maxLines: number
  }[] = []

  for (const item of sorted) {
    const openEnded = item.span.to === null
    const effectiveTo = item.span.to ?? axisStart + totalYears
    const rawStart = ((item.span.from - axisStart) / totalYears) * 100
    const rawEnd = ((effectiveTo - axisStart) / totalYears) * 100
    const barStartPct = Math.max(0, Math.min(99.1, rawStart))
    const barEndPct = openEnded
      ? 100
      : Math.min(100, Math.max(rawEnd, barStartPct + 0.9))
    const barWidthPct = Math.max(0.9, barEndPct - barStartPct)

    const barWidthPx = (barWidthPct / 100) * REF_CHART_PX
    const labelWidthPx = estimateLabelWidthPx(item.title) + (openEnded ? 20 : 0)
    const labelWidthPct = (labelWidthPx / REF_CHART_PX) * 100

    const rightSpacePct = 100 - barEndPct
    const leftSpacePct = barStartPct

    let placement: DesktopPlacement
    let occStartPct: number
    let occEndPct: number
    let availablePct: number

    if (labelWidthPx <= barWidthPx) {
      placement = "inside"
      occStartPct = barStartPct
      occEndPct = barEndPct
      availablePct = barWidthPct
    } else if (!openEnded && labelWidthPct <= rightSpacePct) {
      placement = "right"
      occStartPct = barStartPct
      occEndPct = barEndPct + labelWidthPct
      availablePct = rightSpacePct
    } else if (labelWidthPct <= leftSpacePct) {
      placement = "left"
      occStartPct = barStartPct - labelWidthPct
      occEndPct = barEndPct
      availablePct = leftSpacePct
    } else if (barWidthPct >= rightSpacePct && barWidthPct >= leftSpacePct) {
      placement = "inside"
      occStartPct = barStartPct
      occEndPct = barEndPct
      availablePct = barWidthPct
    } else if (!openEnded && rightSpacePct >= leftSpacePct) {
      placement = "right"
      occStartPct = barStartPct
      occEndPct = 100
      availablePct = rightSpacePct
    } else {
      placement = "left"
      occStartPct = 0
      occEndPct = barEndPct
      availablePct = leftSpacePct
    }

    const occWidthPct = Math.max(barWidthPct, occEndPct - occStartPct)
    const labelLines = Math.max(
      1,
      Math.ceil(labelWidthPct / Math.max(4, availablePct)),
    )

    const placed: DesktopBar = {
      ...item,
      barStartPct,
      barWidthPct,
      occStartPct,
      occWidthPct,
      placement,
      openEnded,
      labelLines,
    }

    const pad = 0.8
    let targetRow = rows.find((row) =>
      row.occupied.every(
        (box) => occEndPct + pad <= box.start || occStartPct - pad >= box.end,
      ),
    )

    if (!targetRow) {
      targetRow = { items: [], occupied: [], maxLines: 1 }
      rows.push(targetRow)
    }

    targetRow.items.push(placed)
    targetRow.occupied.push({ start: occStartPct, end: occEndPct })
    targetRow.maxLines = Math.max(targetRow.maxLines, labelLines)
  }

  return rows.map(({ items: rowItems, maxLines }) => ({
    items: rowItems,
    maxLines,
  }))
}

function buildHorizontalTicks(
  axisStart: number,
  axisEnd: number,
  totalYears: number,
): YearTick[] {
  const firstYear = Math.ceil(axisStart)
  const lastYear = Math.floor(axisEnd)
  const step = totalYears > 13 ? Math.ceil(totalYears / 10) : 1
  const ticks: YearTick[] = []

  for (let year = firstYear; year <= lastYear; year += step) {
    const pct = ((year - axisStart) / totalYears) * 100
    ticks.push({
      year,
      pct,
      alignEdge: pct < 2 ? "start" : pct > 94 ? "end" : "center",
    })
  }

  if (lastYear > firstYear && ticks.at(-1)?.year !== lastYear) {
    const lastPct = ((lastYear - axisStart) / totalYears) * 100
    const prev = ticks.at(-1)
    if (prev && lastPct - prev.pct < 6) ticks.pop()
    ticks.push({
      year: lastYear,
      pct: lastPct,
      alignEdge: lastPct > 94 ? "end" : "center",
    })
  }

  if (ticks.length >= 2) {
    const last = ticks[ticks.length - 1]
    const prev = ticks[ticks.length - 2]
    if (last.pct - prev.pct < 5.5) ticks.splice(ticks.length - 2, 1)
  }

  return ticks
}

export function Path({ person }: DesignProps) {
  const now = new Date()
  const nowDecimal =
    now.getUTCFullYear() + (now.getUTCMonth() + now.getUTCDate() / 31) / 12

  const allItems: TimelineItem[] = [
    ...person.jobs.map((job, index) => ({
      id: `path-experience-${index}`,
      band: "experience" as const,
      title: job.title,
      place: job.place,
      dates: job.dates,
      text: job.text,
      tools: [],
      span: job.span,
    })),
    ...person.work.map((item, index) => ({
      id: `path-work-${index}`,
      band: "work" as const,
      title: item.title,
      place: "",
      dates: item.dates,
      text: item.text,
      tools: item.tools,
      span: item.span,
      url: item.url,
      live: item.live,
    })),
    ...person.education.map((edu, index) => ({
      id: `path-education-${index}`,
      band: "education" as const,
      title: edu.title,
      place: edu.place,
      dates: edu.dates,
      text: edu.text,
      tools: [],
      span: edu.span,
    })),
  ]

  const datedItems = allItems.filter(
    (item): item is TimelineItem & { span: Span } => item.span !== null,
  )
  const undatedItems = allItems.filter((item) => item.span === null)

  const hasChart = datedItems.length > 0
  const axisStart = hasChart
    ? Math.floor(Math.min(...datedItems.map((item) => item.span.from)))
    : 0
  const axisEnd = hasChart
    ? Math.max(
        nowDecimal,
        ...datedItems.map((item) => item.span.to ?? nowDecimal),
        ...datedItems.map((item) => item.span.from + 1 / 12),
        axisStart + 1,
      )
    : 1
  const totalYears = Math.max(1, axisEnd - axisStart)

  const bands: Band[] = ["experience", "work", "education"]
  const activeBands = bands
    .map((band) => ({
      band,
      items: datedItems.filter((item) => item.band === band),
    }))
    .filter((group) => group.items.length > 0)

  const singleBandOnly = activeBands.length === 1
  const desktopBands = activeBands.map((group) => ({
    band: group.band,
    rows: packDesktopBand(group.items, axisStart, totalYears),
  }))

  const horizontalTicks = hasChart
    ? buildHorizontalTicks(axisStart, axisEnd, totalYears)
    : []
  const yearGroupsMap = new Map<number, (TimelineItem & { span: Span })[]>()
  for (const item of datedItems) {
    const startYear = Math.floor(item.span.from)
    const existing = yearGroupsMap.get(startYear)
    if (existing) existing.push(item)
    else yearGroupsMap.set(startYear, [item])
  }

  const yearGroups = [...yearGroupsMap.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, items]) => ({
      year,
      items: items.sort(
        (a, b) =>
          b.span.from - a.span.from || BAND_ORDER[a.band] - BAND_ORDER[b.band],
      ),
    }))

  const hasContact = person.links.length > 0 || Boolean(person.location)
  const nameWordLength = longestWordLength(person.name)

  return (
    <main
      className={styles.page}
      style={{ "--longest-word": nameWordLength } as CSSProperties}
    >
      <div className={styles.firstScreen}>
        <header className={styles.header}>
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
          <div className={styles.identity}>
            <h1 className={styles.name}>{person.name}</h1>
            {person.headline && (
              <p className={styles.headline}>{person.headline}</p>
            )}
          </div>
        </header>

        {hasChart && (
          <section className={styles.chartSection} aria-label="Timeline chart">
            <div className={styles.desktopChart}>
              <div className={`${styles.desktopPlot} ${singleBandOnly ? styles.plotSolo : ""}`}>
                <div className={styles.gridLayer} aria-hidden="true">
                  {horizontalTicks.map((tick) => (
                    <span
                      key={tick.year}
                      className={styles.gridLine}
                      style={{ left: `${tick.pct}%` }}
                    />
                  ))}
                </div>

                <div className={styles.bandsStack}>
                  {desktopBands.map(({ band, rows }) => (
                    <div key={band} className={styles.bandBlock}>
                      <p className={styles.bandLabel}>{BAND_LABELS[band]}</p>
                      <div className={styles.bandRows}>
                        {rows.map((row, rowIndex) => {
                          const rowMinHeight =
                            row.maxLines > 1 ? row.maxLines * 20 + 8 : undefined
                          return (
                            <div
                              key={`${band}-row-${rowIndex}`}
                              className={`${styles.barRow} ${
                                band === "experience"
                                  ? styles.rowExperience
                                  : band === "education"
                                    ? styles.rowEducation
                                    : singleBandOnly
                                      ? styles.rowWorkSolo
                                      : styles.rowWork
                              }`}
                              style={
                                rowMinHeight
                                  ? { minHeight: `${rowMinHeight}px` }
                                  : undefined
                              }
                            >
                              {row.items.map((item) => {
                                const barWidthInLink =
                                  (item.barWidthPct / item.occWidthPct) * 100
                                const barStyle: CSSProperties = {
                                  width:
                                    item.placement === "inside"
                                      ? "100%"
                                      : `${Math.min(100, barWidthInLink)}%`,
                                }
                                const bandBarClass =
                                  band === "experience"
                                    ? styles.barExperience
                                    : band === "education"
                                      ? styles.barEducation
                                      : styles.barWork

                                return (
                                  <a
                                    key={item.id}
                                    href={`#${item.id}`}
                                    className={`${styles.barLink} ${
                                      item.placement === "left"
                                        ? styles.placeLeft
                                        : item.placement === "right"
                                          ? styles.placeRight
                                          : styles.placeInside
                                    }`}
                                    style={{
                                      left: `${item.occStartPct}%`,
                                      width: `${item.occWidthPct}%`,
                                    }}
                                  >
                                    {item.placement === "left" && (
                                      <span className={styles.barLabelOutside}>
                                        {item.title}
                                      </span>
                                    )}

                                    <span
                                      className={`${styles.barShape} ${bandBarClass} ${
                                        item.openEnded ? styles.barOpenRight : ""
                                      }`}
                                      style={barStyle}
                                    >
                                      {item.placement === "inside" && (
                                        <span className={styles.barLabelInside}>
                                          {item.title}
                                        </span>
                                      )}
                                      {item.openEnded && (
                                        <span
                                          className={styles.openTailRight}
                                          aria-hidden="true"
                                        >
                                          <span className={styles.openDash} />
                                          <span className={styles.openDash} />
                                        </span>
                                      )}
                                    </span>

                                    {item.placement === "right" && (
                                      <span className={styles.barLabelOutside}>
                                        {item.title}
                                      </span>
                                    )}
                                  </a>
                                )
                              })}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.desktopAxis} aria-hidden="true">
                {horizontalTicks.map((tick) => (
                  <span
                    key={tick.year}
                    className={`${styles.axisTick} ${
                      tick.alignEdge === "start"
                        ? styles.axisTickStart
                        : tick.alignEdge === "end"
                          ? styles.axisTickEnd
                          : styles.axisTickCenter
                    }`}
                    style={
                      tick.alignEdge === "end"
                        ? { right: 0 }
                        : { left: `${tick.pct}%` }
                    }
                  >
                    {tick.year}
                  </span>
                ))}
              </div>
            </div>

            {/* On a phone each title sits above its bar, so nothing has to be squeezed or turned. */}
            <div className={styles.phoneChart}>
              {desktopBands.map(({ band, rows }) => (
                <div key={band} className={styles.phoneBand}>
                  <p className={styles.bandLabel}>{BAND_LABELS[band]}</p>
                  {rows.flatMap((row) => row.items).map((item) => (
                    <a key={item.id} href={`#${item.id}`} className={styles.phoneRow}>
                      <span className={styles.phoneTitle}>{item.title}</span>
                      <span className={styles.phoneTrack}>
                        <span
                          className={`${styles.phoneBar} ${band === "experience" ? styles.barExperience : band === "education" ? styles.barEducation : styles.barWork}`}
                          style={{ left: `${item.barStartPct}%`, width: `${item.barWidthPct}%` }}
                        />
                      </span>
                    </a>
                  ))}
                </div>
              ))}
              <div className={styles.phoneAxis} aria-hidden="true">
                <span>{Math.floor(axisStart)}</span>
                <span>{Math.floor(axisEnd)}</span>
              </div>
            </div>
          </section>
        )}
      </div>

      <div className={styles.story}>
        {person.about && (
          <section className={styles.yearGroup} aria-label="About">
            <div className={styles.emptyRail} aria-hidden="true" />
            <div className={styles.groupBody}>
              <p className={styles.about}>{person.about}</p>
            </div>
          </section>
        )}

        {yearGroups.map(({ year, items }) => (
          <section key={year} className={styles.yearGroup}>
            <div className={styles.yearRail}>
              <h2 className={styles.yearHeading}>{year}</h2>
            </div>
            <ul className={styles.entryList}>
              {items.map((item) => (
                <EntryBlock key={item.id} item={item} />
              ))}
            </ul>
          </section>
        ))}

        {undatedItems.length > 0 && (
          <section className={styles.yearGroup}>
            <div className={styles.yearRail}>
              <h2 className={styles.sectionHeading}>Also</h2>
            </div>
            <ul className={styles.entryList}>
              {undatedItems.map((item) => (
                <EntryBlock key={item.id} item={item} />
              ))}
            </ul>
          </section>
        )}

        {person.skills.length > 0 && (
          <section className={styles.yearGroup}>
            <div className={styles.yearRail}>
              <h2 className={styles.sectionHeading}>Skills</h2>
            </div>
            <div className={styles.groupBody}>
              <p className={styles.skillsText}>{person.skills.join(", ")}</p>
            </div>
          </section>
        )}

        {person.awards.length > 0 && (
          <section className={styles.yearGroup}>
            <div className={styles.yearRail}>
              <h2 className={styles.sectionHeading}>Awards</h2>
            </div>
            <ul className={styles.entryList}>
              {person.awards.map((award, index) => {
                const meta = [award.place, award.dates]
                  .filter(Boolean)
                  .join(", ")
                const lines = splitLines(award.text)
                return (
                  <li key={`award-${index}`} className={styles.entryItem}>
                    {award.title && (
                      <h3 className={styles.entryTitle}>{award.title}</h3>
                    )}
                    {meta && <p className={styles.entryMeta}>{meta}</p>}
                    {lines.length === 1 && (
                      <p className={styles.entryBody}>{lines[0]}</p>
                    )}
                    {lines.length > 1 && (
                      <ul className={styles.bulletList}>
                        {lines.map((line, lineIndex) => (
                          <li key={lineIndex}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {hasContact && (
          <section className={styles.yearGroup}>
            <div className={styles.yearRail}>
              <h2 className={styles.sectionHeading}>Contact</h2>
            </div>
            <div className={styles.groupBody}>
              {person.location && (
                <p className={styles.contactLocation}>{person.location}</p>
              )}
              {person.links.length > 0 && (
                <ul className={styles.contactList}>
                  {person.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} className={styles.contactLink}>
                        <span className={styles.contactLabel}>{link.label}</span>
                        <span className={styles.contactValue}>{link.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

function EntryBlock({ item }: { item: TimelineItem }) {
  const lines = splitLines(item.text)
  const metaParts = [
    item.place,
    item.tools.length > 0 ? item.tools.join(", ") : "",
    item.dates,
  ].filter(Boolean)

  return (
    <li id={item.id} className={styles.entryItem}>
      <h3 className={styles.entryTitle}>{item.title}</h3>
      {metaParts.length > 0 && (
        <p className={styles.entryMeta}>{metaParts.join(", ")}</p>
      )}
      {lines.length === 1 && <p className={styles.entryBody}>{lines[0]}</p>}
      {lines.length > 1 && (
        <ul className={styles.bulletList}>
          {lines.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      )}
      {(item.url || item.live) && (
        <div className={styles.entryLinks}>
          {item.url && (
            <a href={item.url} className={styles.entryLink}>
              GitHub
            </a>
          )}
          {item.live && (
            <a href={item.live} className={styles.entryLink}>
              Live
            </a>
          )}
        </div>
      )}
    </li>
  )
}
