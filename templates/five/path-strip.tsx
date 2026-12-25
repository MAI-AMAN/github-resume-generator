"use client"

import { useEffect, useRef } from "react"
import { followYears } from "./behaviour"
import type { Bar } from "./path-chart"
import styles from "./path.module.css"

/** The chart again, small and pinned. Its marker follows the year being read. */
export function Strip({ bars, rows }: { bars: Bar[], rows: number }) {
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => followYears(strip.current!), [bars])
  return <div ref={strip} className={styles.strip} data-strip="" aria-hidden="true">
    <div style={{ height: rows * 7 - 3 }}>
      <span className={styles.marker}/>
      {bars.map(bar => <i key={bar.id} data-band={bar.band} style={{ left: `${bar.left}%`, width: `${bar.width}%`, top: bar.row * 7 }}/>)}
    </div>
  </div>
}
