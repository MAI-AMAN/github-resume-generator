"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { PiArrowLeft, PiDesktop, PiDeviceMobile, PiX } from "react-icons/pi"
import type { PortfolioData } from "@/types/portfolio"
import { catalog, portfolioPath } from "./catalog"
import { FeatureCover } from "./five/feature-cover"
import { HelloCover } from "./five/hello-cover"
import { PathCover } from "./five/path-cover"
import { ProofCover } from "./five/proof-cover"
import { SimpleCover } from "./five/simple-cover"
import { WalkthroughCover } from "./five/walkthrough-cover"
import styles from "./gallery.module.css"
import { useMaking } from "./making"

const covers = { hello: HelloCover, feature: FeatureCover, path: PathCover, proof: ProofCover, walkthrough: WalkthroughCover, simple: SimpleCover }

export function Gallery({ data }: { data: PortfolioData }) {
  const [selected, select] = useState<typeof catalog[number]>(catalog[0])
  const [mobile, setMobile] = useState(false)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { username } = data.profile
  const { make } = useMaking()
  return <main className={styles.page}>
    <header className={styles.bar}>
      <Link href={portfolioPath(username, "details")} aria-label="Back to your details"><PiArrowLeft/></Link>
      <h1>Choose a design</h1>
    </header>
    <ul className={styles.designs}>
      {catalog.map(item => {
        const Cover = covers[item.id]
        return <li key={item.id}>
          <button type="button" className={styles.cover} aria-label={`Preview ${item.title}`} onClick={() => {
            select(item)
            setMobile(false)
            setOpen(true)
            dialog.current?.showModal()
          }}>
            <Cover data={data}/>
            <span>Preview</span>
          </button>
          <div className={styles.about}>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <Link prefetch={false} className={styles.use} href={portfolioPath(username, item.id)} onClick={event => make(event, username, item.id)}>Use {item.title}</Link>
          </div>
        </li>
      })}
    </ul>
    <dialog ref={dialog} className={styles.preview} onClose={() => setOpen(false)} aria-label={`${selected.title} preview`}>
      <header>
        <button type="button" aria-label="Close preview" onClick={() => dialog.current?.close()}><PiX/></button>
        <h2>{selected.title}</h2>
        <div className={styles.sizes}>
          <button type="button" aria-label="Computer width" aria-pressed={!mobile} onClick={() => setMobile(false)}><PiDesktop/></button>
          <button type="button" aria-label="Phone width" aria-pressed={mobile} onClick={() => setMobile(true)}><PiDeviceMobile/></button>
        </div>
        <Link prefetch={false} className={styles.use} href={portfolioPath(username, selected.id)} onClick={event => make(event, username, selected.id)}>Use {selected.title}</Link>
      </header>
      {open && <iframe title={`${selected.title} portfolio`} width={mobile ? 390 : "100%"} src={`${portfolioPath(username, selected.id)}&preview=1`}/>}
    </dialog>
  </main>
}
