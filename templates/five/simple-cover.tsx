"use client"

import type { PortfolioData } from "@/types/portfolio"
import { crop } from "../deck-data"
import { onest } from "./simple"
import { usePerson } from "./use-person"
import styles from "./simple-cover.module.css"

/** The gallery picture of Simple: the top of the person's own page. */
export function SimpleCover({ data }: { data: PortfolioData }) {
  const { name, headline, photo, jobs, work } = usePerson(data)
  const rows = [...jobs.map(job => ({ title: job.title || job.place, dates: job.dates })), ...work.map(({ title, dates, span }) => ({ title, dates: dates || (span ? `${Math.floor(span.from)}` : "") }))]
  return <div className={`${styles.cover} ${onest.variable}`} aria-hidden="true">
    <div className={styles.top}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <div className={styles.photo}><img src={photo.src} alt="" style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
      <div><strong>{name}</strong>{headline && <p>{headline}</p>}</div>
    </div>
    {rows.slice(0, 5).map((row, index) => <div key={index} className={styles.row}><span>{row.title}</span><i>{row.dates}</i></div>)}
  </div>
}
