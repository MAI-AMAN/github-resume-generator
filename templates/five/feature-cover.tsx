"use client"

import type { CSSProperties } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { grotesk, measure, posterOf } from "./feature"
import { Print } from "./forms"
import { usePerson } from "./use-person"
import { Words } from "./words"
import styles from "./feature-cover.module.css"

/** The gallery picture of Feature, printed from the person's own lead project. */
export function FeatureCover({ data }: { data: PortfolioData }) {
  const { title, forms } = posterOf(usePerson(data))
  return <div className={`${styles.cover} ${grotesk.variable}`} aria-hidden="true">
    <p style={{ "--measure": measure(title) } as CSSProperties}><Words>{title}</Words></p>
    <Print forms={forms} width={500} height={270}/>
  </div>
}
