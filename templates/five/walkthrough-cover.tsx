"use client"

import type { PortfolioData } from "@/types/portfolio"
import { crop } from "../deck-data"
import { usePerson } from "./use-person"
import { besley } from "./walkthrough"
import { room } from "./widths"
import { Words } from "./words"
import styles from "./walkthrough-cover.module.css"

/** The gallery picture of Walkthrough: the person's own first slide. */
export function WalkthroughCover({ data }: { data: PortfolioData }) {
  const { name, headline, photo } = usePerson(data)
  return <div className={`${styles.cover} ${besley.variable}`} aria-hidden="true">
    <div className={styles.front}>
      <p className={styles.name} style={room(name)}><Words>{name}</Words></p>
      {headline && <p>{headline}</p>}
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {photo && <div className={styles.photo}><img src={photo.src} alt="" style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
  </div>
}
