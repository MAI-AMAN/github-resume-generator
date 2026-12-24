"use client"

import type { PortfolioData } from "@/types/portfolio"
import { gabarito, now } from "./path"
import { toChart, toItems } from "./path-chart"
import { usePerson } from "./use-person"
import styles from "./path-cover.module.css"

/** The gallery picture of Path, drawn from the person's own years. */
export function PathCover({ data }: { data: PortfolioData }) {
  const person = usePerson(data)
  const chart = toChart(toItems(person), now())
  return <div className={`${styles.cover} ${gabarito.variable}`} aria-hidden="true">
    <p>{person.name}</p>
    <div>{chart?.bands.map(group => <div key={group.band} style={{ flex: group.rows }}>
      {group.bars.map(bar => <i key={bar.id} data-band={bar.band} style={{ left: `${bar.left}%`, width: `${bar.width}%`, top: `${bar.row * 100 / group.rows}%`, height: `max(1px, calc(${100 / group.rows}% - ${group.rows > 8 ? 1 : 2}px))` }}/>)}
    </div>)}</div>
  </div>
}
