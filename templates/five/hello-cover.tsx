"use client"

import { useEffect, useState, type CSSProperties } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { crop, localDraft, type Draft } from "../deck-data"
import { edges, serif } from "./hello"
import { toPerson } from "./person"
import styles from "./hello-cover.module.css"

/** The gallery picture of Hello, made from the person's own photo and words. */
export function HelloCover({ data }: { data: PortfolioData }) {
  const { username } = data.profile
  const [draft, setDraft] = useState<Draft>()
  useEffect(() => {
    let active = true
    localDraft(username).then(saved => { if (active) setDraft(saved) }).catch(() => {})
    return () => { active = false }
  }, [username])
  const { photo, about, headline, name } = toPerson(data, draft)
  const statement = about || headline || name
  return <div className={`${styles.cover} ${serif.variable}`} style={edges as CSSProperties} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {photo && <div className={styles.photo}><img src={photo.src} alt="" style={crop({ ...photo, y: photo.y ?? 25 })}/></div>}
    <p className={!photo && statement.length < 80 ? styles.large : undefined}>{statement}</p>
  </div>
}
