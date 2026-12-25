"use client"

import type { CSSProperties } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { crop } from "../deck-data"
import { toSpreads } from "./booklet"
import { usePerson } from "./use-person"
import { besley, measure } from "./walkthrough"
import styles from "./walkthrough-cover.module.css"

/** The gallery picture of Walkthrough: the person's own cover and page edges. */
export function WalkthroughCover({ data }: { data: PortfolioData }) {
  const person = usePerson(data)
  return <div className={`${styles.cover} ${besley.variable}`} aria-hidden="true">
    <p style={{ "--longest": measure(person.name) } as CSSProperties}>{person.name}</p>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className={styles.photo}>{person.photo && <img src={person.photo.src} alt="" style={crop({ ...person.photo, y: person.photo.y ?? 25 })}/>}</div>
    <div className={styles.edge}>{toSpreads(person).map(spread => <i key={spread.id} data-paper={spread.paper}/>)}</div>
  </div>
}
