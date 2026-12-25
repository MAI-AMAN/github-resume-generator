"use client"

import { useRouter } from "next/navigation"
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react"
import { catalog, portfolioPath, type TemplateId } from "./catalog"
import styles from "./making.module.css"

type Box = [left: number, top: number, width: number, height: number]
/** Each design as a small drawing: its paper, then its photo, title, text and one more piece, in percent of the page. */
const drawings: Record<TemplateId, { paper: string, boxes: [Box, string][] }> = {
  hello: { paper: "#ffc83d", boxes: [[[0, 0, 42, 100], "#161616"], [[50, 24, 42, 13], "#161616"], [[50, 44, 34, 5], "#161616"], [[50, 64, 26, 5], "#161616"]] },
  feature: { paper: "#ffffff", boxes: [[[0, 36, 100, 42], "#f4492a"], [[8, 11, 66, 15], "#141414"], [[8, 86, 34, 5], "#141414"], [[80, 86, 12, 5], "#141414"]] },
  path: { paper: "#0e3b2e", boxes: [[[58, 34, 34, 11], "#ff7f50"], [[8, 12, 40, 11], "#ffffff"], [[8, 53, 62, 11], "#9fe3bb"], [[30, 72, 32, 11], "#c9b6ff"]] },
  proof: { paper: "#ff9ec7", boxes: [[[66, 0, 34, 100], "#ffffff"], [[8, 26, 46, 17], "#161616"], [[8, 50, 36, 17], "#161616"], [[72, 16, 20, 5], "#161616"]] },
  walkthrough: { paper: "#ff5a3c", boxes: [[[62, 0, 38, 90], "#17161c"], [[8, 13, 44, 22], "#17161c"], [[8, 70, 34, 6], "#17161c"], [[0, 90, 100, 10], "#232c66"]] },
  simple: { paper: "#ffffff", boxes: [[[26, 16, 9, 12], "#171717"], [[39, 19, 28, 6], "#171717"], [[26, 42, 48, 5], "#a3a3a3"], [[26, 56, 48, 5], "#a3a3a3"]] },
}
const beat = 560, moves = 4

const Making = createContext<{ make: (event: MouseEvent, username: string, id: TemplateId) => void, ready: () => void }>({ make: () => {}, ready: () => {} })
export const useMaking = () => useContext(Making)

/** The moment between choosing a design and seeing it. It lives in the layout, so it stays up while the page behind it changes. */
export function MakingScreen({ children }: { children: ReactNode }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [chosen, setChosen] = useState<TemplateId>()
  const [shown, setShown] = useState<TemplateId>("simple")
  const [played, setPlayed] = useState(false)
  const [arrived, setArrived] = useState(false)

  const make = useCallback((event: MouseEvent, username: string, id: TemplateId) => {
    // A new tab opens the design directly.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setPlayed(false)
    setArrived(false)
    setChosen(id)
    dialog.current?.showModal()
    router.push(portfolioPath(username, id))
  }, [router])
  const ready = useCallback(() => setArrived(true), [])

  useEffect(() => {
    if (!chosen) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const others = catalog.map(item => item.id).filter(id => id !== chosen)
    const order: TemplateId[] = still ? [chosen] : [...others.slice(-moves + 1), chosen]
    const timers = order.map((id, index) => setTimeout(() => setShown(id), index * beat))
    timers.push(setTimeout(() => setPlayed(true), still ? 1200 : order.length * beat + 300))
    // If the page cannot be loaded, whatever explains it is behind this screen.
    timers.push(setTimeout(() => setArrived(true), 15_000))
    return () => timers.forEach(clearTimeout)
  }, [chosen])

  const over = played && arrived
  useEffect(() => {
    if (!over) return
    const box = dialog.current
    const leave = setTimeout(() => { box?.close(); setChosen(undefined) }, 260)
    return () => clearTimeout(leave)
  }, [over])

  const { paper, boxes } = drawings[shown]
  return <Making value={{ make, ready }}>
    {children}
    <dialog ref={dialog} className={styles.screen} data-over={over || undefined} aria-labelledby="making" onCancel={event => event.preventDefault()}>
      <div className={styles.icon} style={{ background: paper }} aria-hidden="true">
        {boxes.map(([[left, top, width, height], color], index) =>
          <i key={index} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, background: color, "--order": index } as CSSProperties}/>)}
      </div>
      <p id="making" role="status">Customizing your portfolio</p>
    </dialog>
  </Making>
}
