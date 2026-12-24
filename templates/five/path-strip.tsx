"use client"

import { useEffect, useRef } from "react"
import type { Bar } from "./path-chart"
import styles from "./path.module.css"

/** The chart again, small and pinned. Its marker follows the year being read. */
export function Strip({ bars, rows }: { bars: Bar[], rows: number }) {
  const strip = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const years = [...document.querySelectorAll<HTMLElement>("[data-from]")]
    let frame = 0
    const follow = () => {
      frame = 0
      strip.current?.toggleAttribute("data-pinned", strip.current.getBoundingClientRect().top <= 1)
      const line = innerHeight * 0.4
      const current = years.filter(year => year.getBoundingClientRect().top <= line).at(-1) ?? years[0]
      if (!current || !marker.current) return
      marker.current.style.left = `${current.dataset.from}%`
      marker.current.style.width = `${current.dataset.width}%`
          }
    const ask = () => { frame ||= requestAnimationFrame(follow) }
    follow()
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask) }
  }, [bars])
  return <div ref={strip} className={styles.strip} aria-hidden="true">
    <div style={{ height: rows * 7 - 3 }}>
      <span ref={marker} className={styles.marker}/>
      {bars.map(bar => <i key={bar.id} data-band={bar.band} style={{ left: `${bar.left}%`, width: `${bar.width}%`, top: bar.row * 7 }}/>)}
    </div>
  </div>
}
