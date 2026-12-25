"use client"

import { DeckCover } from "./deck"
import { FeatureCover } from "./five/feature-cover"
import { HelloCover } from "./five/hello-cover"
import { PathCover } from "./five/path-cover"
import { ProofCover } from "./five/proof-cover"
import { WalkthroughCover } from "./five/walkthrough-cover"
import Image from "next/image"
import Link from "next/link"
import { useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, Monitor, Smartphone, X } from "lucide-react"
import type { PortfolioData } from "@/types/portfolio"
import { catalog, portfolioPath, profileCounts, type TemplateId } from "./catalog"

function Cover({ data, id }: { data: PortfolioData, id: TemplateId }) {
  if (id === "deck") return <DeckCover data={data}/>
  if (id === "hello") return <HelloCover data={data}/>
  if (id === "feature") return <FeatureCover data={data}/>
  if (id === "path") return <PathCover data={data}/>
  if (id === "proof") return <ProofCover data={data}/>
  if (id === "walkthrough") return <WalkthroughCover data={data}/>
  const { profile, projects } = data
  const name = profile.name || profile.username
  const work = projects?.featured.slice(0, 2) ?? []
  return (
    <div className={`cover cover-${id}`} aria-hidden="true">
      <div className="cover-head">@{profile.username}<span>GitHub ↗</span></div>
      {["liquid","mosaic","trail","poster"].includes(id) && <Image src={profile.avatar_url} width={60} height={60} alt="" unoptimized />}
      <strong>{name}</strong>
      <small>{profile.bio || profileCounts(profile.public_repos, profile.followers)}</small>
      {id === "orbital" ? <span>Explore projects ↓</span> :
        <div className="cover-work">
          {work.map(project => <div key={project.url}>{project.name}<small>{project.language || "GitHub"}</small></div>)}
        </div>}
    </div>
  )
}

export function Gallery({ data }: { data: PortfolioData }) {
  const [selected, select] = useState<typeof catalog[number]>(catalog[0])
  const [mobile, setMobile] = useState(false)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { username, avatar_url } = data.profile
  return (
    <main className="studio">
      <header><Link href={portfolioPath(username,"details")}><ArrowLeft size={16}/> Edit details</Link>
        <span><Image src={avatar_url} width={32} height={32} unoptimized alt=""/> @{username}</span>
      </header>
      <h1>Choose your portfolio</h1>
      <p>Preview your GitHub profile in each design. You can switch templates anytime.</p>
      <div className="studio-grid">
        {catalog.map(item => (
          <article key={item.id}>
            <button className="cover-button" aria-label={`Preview ${item.title}`} onClick={() => {
              select(item)
              setMobile(false)
              setOpen(true)
              dialog.current?.showModal()
            }}>
              <Cover data={data} id={item.id}/>
              <span>Preview</span>
            </button>
            <h2>{item.title}</h2><p>{item.description}</p>
            <Link prefetch={false} href={portfolioPath(username,item.id)}>Use {item.title}<ArrowUpRight size={17}/></Link>
          </article>
        ))}
      </div>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={selected.title+" preview"}>
        <header>
          <button aria-label="Close preview" onClick={() => dialog.current?.close()}><X size={19}/></button>
          <strong>{selected.title}</strong>
          <div className="sizes">
            <button aria-label="Full width" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={18}/></button>
            <button aria-label="Phone width" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={18}/></button>
          </div>
          <Link prefetch={false} href={portfolioPath(username,selected.id)}>Use {selected.title} ↗</Link>
        </header>
        {open && <iframe title={selected.title+" portfolio"} width={mobile ? 390 : "100%"} src={portfolioPath(username,selected.id)}/>}
      </dialog>
    </main>
  )
}
