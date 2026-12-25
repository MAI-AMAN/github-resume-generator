"use client"

import type { CSSProperties } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { toEvidence, wallSize } from "./evidence"
import { archivo } from "./proof"
import { usePerson } from "./use-person"
import styles from "./proof-cover.module.css"

/** The gallery picture of Proof, set from the person's own skills. */
export function ProofCover({ data }: { data: PortfolioData }) {
  const person = usePerson(data)
  const { proven, first, rest } = toEvidence(person)
  const skills = [...proven.map(one => one.skill), ...rest].slice(0, 9)
  const words = skills.length ? skills : [person.name]
  return <div className={`${styles.cover} ${archivo.variable}`} aria-hidden="true">
    <p style={{ "--size": wallSize(words) } as CSSProperties}>{words.map(word => <span key={word} data-on={word === first?.skill || undefined}>{word}</span>)}</p>
  </div>
}
