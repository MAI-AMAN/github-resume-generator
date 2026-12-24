import type { CSSProperties } from "react"
import { Gabarito } from "next/font/google"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import { toChart, toItems, type Item } from "./path-chart"
import { Strip } from "./path-strip"
import styles from "./path.module.css"

export const gabarito = Gabarito({ subsets: ["latin", "latin-ext"], weight: ["400", "600"], variable: "--path-type" })

const labels = { jobs: "Experience", work: "Work", education: "Education" }
const lines = (text: string) => text.split("\n").map(line => line.trim()).filter(Boolean)
const length = (years: number) => {
  const months = Math.max(1, Math.round(years * 12)), whole = Math.floor(months / 12), rest = months % 12
  return [whole && `${whole} ${whole === 1 ? "year" : "years"}`, rest && `${rest} ${rest === 1 ? "month" : "months"}`].filter(Boolean).join(", ")
}

/** Today as a decimal year. */
export function now() {
  const date = new Date()
  return date.getUTCFullYear() + (date.getUTCMonth() + date.getUTCDate() / 31) / 12
}

function Story({ item, today }: { item: Item, today: number }) {
  const time = item.dates || (item.span ? length((item.span.to ?? today) - item.span.from) : "")
  return <li id={item.id}>
    <h3><i data-band={item.band} aria-hidden="true"/>{item.title}</h3>
    {(item.place || time) && <p className={styles.quiet}>{[item.place, time].filter(Boolean).join(", ")}</p>}
    {lines(item.text).map((line, index) => <p key={index}>{line}</p>)}
    {item.tools.length > 0 && <p className={styles.quiet}>{item.tools.join(", ")}</p>}
    {(item.live || item.url) && <p className={styles.links}>
      {item.live && <a href={item.live} aria-label={`Open ${item.title}`}>Open</a>}
      {item.url && <a href={item.url} aria-label={`Source of ${item.title}`}>Source</a>}
    </p>}
  </li>
}

/** The argument: see how I got here. The first screen is every year at once, to scale. */
export function Path({ person }: DesignProps) {
  const today = now()
  const items = toItems(person)
  const chart = toChart(items, today)
  const bars = chart?.bands.flatMap(group => group.bars) ?? []
  const years = [...new Set(bars.map(bar => Math.floor(bar.span!.from)))].sort((a, b) => b - a)
  const undated = items.filter(item => !bars.some(bar => bar.id === item.id))
  // The small copy stacks the bands, so each one starts below the last.
  const below = (index: number) => chart?.bands.slice(0, index).reduce((sum, group) => sum + group.rows, 0) ?? 0
  const small = chart?.bands.flatMap((group, index) => group.bars.map(bar => ({ ...bar, row: bar.row + below(index) }))) ?? []
  const strip = chart && bars.length > 1 ? below(chart.bands.length) : 0
  const [first] = person.links
  const contact = first.label === "GitHub" ? `github.com/${first.text}` : first.text

  return <main className={`${styles.page} ${gabarito.variable}`}>
    <div className={styles.first}>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {person.photo && <div className={styles.photo}><img src={person.photo.src} alt="" style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/></div>}
        <div>
          <h1>{person.name}</h1>
          {person.headline && <p>{person.headline}</p>}
        </div>
      </header>
      {chart ? <nav className={styles.chart} aria-label="My years" data-bands={chart.bands.length}>
        <div className={styles.lines} aria-hidden="true">{chart.years.map(year => <span key={year} style={{ left: `${chart.at(year)}%` }}/>)}</div>
        {chart.bands.map(group => <div key={group.band} className={styles.band} data-band={group.band} style={{ "--rows": group.rows } as CSSProperties}>
          <h2>{labels[group.band]}</h2>
          <ul>{group.bars.map(bar => <li key={bar.id} style={{ "--left": `${bar.left}%`, "--width": `${bar.width}%`, "--row": bar.row, "--room": `${bar.room / bar.width * 100}%`, "--when": `${bar.left * 9}ms`, "--long": `${250 + bar.width * 9}ms` } as CSSProperties}>
            <a href={`#${bar.id}`} data-side={bar.side} data-open={bar.open || undefined}><i data-band={bar.band}/><span>{bar.title}</span></a>
          </li>)}</ul>
        </div>)}
        <div className={styles.years} aria-hidden="true"><b>{chart.start}</b>{Math.floor(today) > chart.start && <b>{Math.floor(today)}</b>}{chart.years.map(year => <span key={year} style={{ left: `${chart.at(year)}%` }}>{year}</span>)}</div>
      </nav> : person.about && <p className={styles.statement}>{person.about}</p>}
    </div>

    <div className={styles.story} style={{ "--strip": strip ? `${strip * 7 + 21}px` : "0px" } as CSSProperties}>
      {strip > 0 && <Strip bars={small} rows={strip}/>}
      {chart && person.about && <section><div/><div className={styles.about}>{lines(person.about).map((line, index) => <p key={index}>{line}</p>)}</div></section>}
      {chart && years.map(year => <section key={year} data-from={chart.at(year)} data-width={chart.at(year + 1) - chart.at(year)}>
        <h2>{year}</h2>
        <ul>{bars.filter(bar => Math.floor(bar.span!.from) === year).sort((a, b) => b.span!.from - a.span!.from).map(bar => <Story key={bar.id} item={bar} today={today}/>)}</ul>
      </section>)}
      {undated.length > 0 && <section><h2 className={styles.plain}>{chart ? "Also" : "Experience and work"}</h2><ul>{undated.map(item => <Story key={item.id} item={item} today={today}/>)}</ul></section>}
      {person.awards.length > 0 && <section><h2 className={styles.plain}>Awards</h2><ul>{person.awards.map((award, index) => <li key={index}>
        <h3>{award.title}</h3>
        {(award.place || award.dates) && <p className={styles.quiet}>{[award.place, award.dates].filter(Boolean).join(", ")}</p>}
        {lines(award.text).map((line, at) => <p key={at}>{line}</p>)}
      </li>)}</ul></section>}
      {person.skills.length > 0 && <section><h2 className={styles.plain}>Skills</h2><p>{person.skills.join(", ")}</p></section>}
    </div>

    <footer className={styles.foot}>
      <a href={first.href} style={{ "--measure": contact.length } as CSSProperties}>{contact}</a>
      <p>{person.links.slice(1).map(link => <a key={link.href} href={link.href}>{link.label === "Website" ? link.text : link.label}</a>)}{person.location && <span>{person.location}</span>}</p>
    </footer>
  </main>
}
