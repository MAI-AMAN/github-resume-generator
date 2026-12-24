"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { portfolioPath } from "../catalog"
import { localDraft, type Draft } from "../deck-data"
import { five, type FiveId } from "."
import { toPerson } from "./person"
import styles from "./live.module.css"

/** Shows a design with the details saved in this browser. Anyone else sees the public GitHub profile. */
export function LiveDesign({ id, data }: { id: FiveId, data: PortfolioData }) {
  const { username } = data.profile
  const [draft, setDraft] = useState<Draft | null>()
  useEffect(() => {
    let active = true
    localDraft(username).then(saved => { if (active) setDraft(saved ?? null) }).catch(() => { if (active) setDraft(null) })
    return () => { active = false }
  }, [username])
  const { Design } = five.find(item => item.id === id)!
  return <div className={styles.live}>
    <nav className={styles.bar} aria-label="Your portfolio">
      <Link href={portfolioPath(username, "details")}>Edit details</Link>
      <Link href={portfolioPath(username, "gallery")}>Change design</Link>
    </nav>
    {/* Hidden for the moment it takes to read the saved details, so the page never opens on one version and jumps to another. */}
    <div className={draft === undefined ? styles.waiting : undefined}>
      <Design person={toPerson(data, draft ?? {})}/>
    </div>
  </div>
}
