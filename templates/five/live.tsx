"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { portfolioPath } from "../catalog"
import { useMaking } from "../making"
import { localDraft, type Draft } from "../deck-data"
import { five, type FiveId } from "."
import { toPerson } from "./person"
import styles from "./live.module.css"

/** Shows a design with the details saved in this browser. Anyone else sees the public GitHub profile. A preview has no buttons around it. */
export function LiveDesign({ id, data, preview }: { id: FiveId, data: PortfolioData, preview?: boolean }) {
  const { username } = data.profile
  const [draft, setDraft] = useState<Draft | null>()
  const [download, setDownload] = useState<"busy" | "done" | "failed">()
  const note = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let active = true
    localDraft(username).then(saved => { if (active) setDraft(saved ?? null) }).catch(() => { if (active) setDraft(null) })
    return () => { active = false }
  }, [username])
  const { ready } = useMaking()
  useEffect(() => { if (draft !== undefined) ready() }, [draft, ready])
  const { Design } = five.find(item => item.id === id)!
  const person = toPerson(data, draft ?? {})

  async function save() {
    setDownload("busy")
    try {
      const { downloadWebsite } = await import("./download")
      await downloadWebsite(id, person)
      setDownload("done")
    } catch (error) {
      console.error(error)
      setDownload("failed")
    }
    note.current?.showPopover()
  }

  return <div className={preview ? undefined : styles.live}>
    {!preview && <><nav className={styles.bar} aria-label="Your portfolio">
      <Link href={portfolioPath(username, "details")}>Edit details</Link>
      <Link href={portfolioPath(username, "gallery")}>Change design</Link>
      <button type="button" className={styles.download} disabled={draft === undefined || download === "busy"} 
        onPointerEnter={() => { void import("./download") }} onFocus={() => { void import("./download") }} onClick={save}>Download</button>
    </nav>
    <div ref={note} popover="auto" className={styles.note} role="status">
      {download === "done" && <>
        <p>Your website is in your downloads as index.html.</p>
        <p>Open it to check it, then upload it to any web host. It works without this site.</p>
      </>}
      {download === "failed" && <p>The download did not work. Check your connection and try again.</p>}
      <button type="button" onClick={() => note.current?.hidePopover()}>Close</button>
    </div></>}
    {/* Hidden for the moment it takes to read the saved details, so the page never opens on one version and jumps to another. */}
    <div className={draft === undefined ? styles.waiting : undefined}>
      <Design person={person}/>
    </div>
  </div>
}
