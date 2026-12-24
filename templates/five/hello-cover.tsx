"use client"

import type { CSSProperties } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { crop } from "../deck-data"
import { edges, serif } from "./hello"
import { usePerson } from "./use-person"
import styles from "./hello-cover.module.css"

/** The gallery picture of Hello, made from the person's own photo and words. */
export function HelloCover({ data }: { data: PortfolioData }) {
  const { photo, about, headline, name } = usePerson(data)
  const statement = about || headline || name
  return <div className={`${styles.cover} ${serif.variable}`} style={edges as CSSProperties} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {photo && <div className={styles.photo}><img src={photo.src} alt="" style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
    <p className={!photo && statement.length < 80 ? styles.large : undefined}>{statement}</p>
  </div>
}
