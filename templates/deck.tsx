"use client"

import Image from "next/image"
import Link from "next/link"
import { ShareButton } from "@/components/portfolio/share-button"
import { portfolioPath } from "./catalog"
import { DeckEditor } from "./deck-editor"
import { crop, localDraft, type Draft } from "./deck-data"
import { downloadDeck } from "./deck-export"
import { useEffect, useRef, useState } from "react"
import { ArrowUp, LayoutGrid, ArrowLeft, ArrowRight, ArrowUpRight, GitFork, Star } from "lucide-react"
import { Activity, Details, Stats } from "./layouts"
import type { TemplateProps } from "./index"
import type { FeaturedProject } from "@/types/github"
import "./deck.css"
import "./deck-profile.css"

const inks = ["#f7d951", "#ffa38b", "#93e0cf", "#c5adff", "#f7b2d0", "#b7e373", "#a0d8ff", "#ffac56"]

function Artwork({ index }: { index: number }) {
  return <div className={`print-art motif-${index % 4}`} aria-hidden="true" style={{backgroundColor:inks[index % inks.length]}}>
    {Array.from({length:36}, (_,i) => <i key={i} style={{"--step":i} as React.CSSProperties}/>)}
  </div>
}

export function DeckCover({ data }: Pick<TemplateProps,"data">) {
  const { profile, projects } = data
  return <div className="cover cover-deck" aria-hidden="true">
    <div className="cover-head">@{profile.username}<span>GitHub ↗</span></div>
    <strong>{profile.name || profile.username}</strong>
    <div className="mini-print"><Artwork index={0}/><small>{projects?.featured[0]?.name || profile.username}</small></div>
  </div>
}

function ProjectCard({ repo, index, hidden }: { repo: FeaturedProject, index: number, hidden:boolean }) {
  const date = new Date(repo.updated_at).toLocaleDateString("en-US", {
    month:"short", day:"numeric", year:"numeric", timeZone:"UTC"
  })
  return <article hidden={hidden} className="project-print">
    <Artwork index={index}/>
    <div className="print-copy">
      <div className="print-meta">
        {repo.language && <span>{repo.language}</span>}
        <time dateTime={repo.updated_at}>Updated {date}</time>
      </div>
      <h3><a href={repo.url}>{repo.name} <ArrowUpRight aria-hidden size={26}/></a></h3>
      {repo.description && <p>{repo.description}</p>}
      {!!repo.topics?.length && <div className="print-topics">{repo.topics.slice(0,4).join(", ")}</div>}
      <footer>
        <span aria-label={repo.stars+" stars"}><Star size={15}/>{repo.stars}</span>
        <span aria-label={repo.forks+" forks"}><GitFork size={15}/>{repo.forks}</span>
        {repo.homepage && /^https?:\/\//i.test(repo.homepage) && <a href={repo.homepage}>Live site ↗</a>}
        <a href={repo.url}>View code ↗</a>
      </footer>
    </div>
  </article>
}

function Entries({title,text}:{title:string,text?:string}){
  if(!text?.trim()) return null
  return <section className="deck-entries"><h2>{title}</h2><div>
    {text.trim().split(/\n\s*\n/).map((entry,i)=>{
      const [first,...body]=entry.split("\n")
      return <article key={i}><h3>{first}</h3>{body.length>0&&<p>{body.join("\n")}</p>}</article>
    })}
  </div></section>
}

export function Deck(props:TemplateProps){
  return <PersonalDeck key={props.data.profile.username} {...props}/>
}

function PersonalDeck(props: TemplateProps) {
  const { profile:base, projects } = props.data
  const [saved,setSaved]=useState<Draft>()
  const [editing,edit]=useState(false)
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    let active=true
    localDraft(base.username).then(d=>{if(active)setSaved(d)}).catch(()=>{}).finally(()=>{if(active)setReady(true)})
    return ()=>{active=false}
  },[base.username])
  const d=saved??{}
  const profile={...base,name:d.name??base.name,location:d.location??base.location,email:d.email??base.email,linkedin_url:d.linkedin??base.linkedin_url}
  const repos = (projects?.featured ?? []).filter(r=>!d.hidden?.includes(r.url)).sort((a,b)=>Number(b.url===d.first)-Number(a.url===d.first))
    .map(r=>({...r,description:d.notes?.[r.url]?.trim()||r.description}))
  const [selected, setSelected] = useState(0)
  const start = useRef<{x:number,y:number} | null>(null)
  const index = selected < repos.length ? selected : 0
  const move = (delta:number) => setSelected((index + delta + repos.length) % repos.length)
  const languages = Object.entries(projects?.languages ?? {}).filter(([name]) => name !== "Unknown").sort((a,b) => b[1]-a[1])
  const name = profile.name || profile.username
  const skills=Array.from(new Set((d.skills??"").split(/[,;•|\n]/).map(s=>s.trim()).filter(Boolean)))
  const headline=d.headline??profile.bio
  const github = "https://github.com/" + profile.username

  return <main id="top" className="design deck">
    <div className="design-width">
      <header className="deck-head">
        <a className="deck-brand" href="#top">
          <span aria-hidden="true"><i/><i/><i/></span>
          <b>@{profile.username}</b>
        </a>
        <nav aria-label="Portfolio">
          <a href="#work">Work</a>
          {d.experience&&<a href="#career">Experience</a>}
          <a href="#activity">Activity</a>
          <a href="#connect">Connect</a>
        </nav>
        <div className="deck-actions">
          <Link href={portfolioPath(profile.username,"gallery")} aria-label="Templates"><LayoutGrid size={17}/><span>Templates</span></Link>
          <button disabled={!ready} onClick={()=>edit(true)}>Edit Deck</button>
          {saved?<button title="Download a snapshot including visible profile details" onClick={()=>downloadDeck(profile.username).catch(()=>alert("Could not build the file. Reload the page and try again."))}>Export HTML</button>:<ShareButton username={profile.username} template="deck"/>}
        </div>
      </header>
      {editing&&<DeckEditor data={props.data} initial={saved} close={()=>edit(false)} finish={value=>{setSaved(value);setSelected(0);edit(false)}}/>}
      <section className="deck-intro">
        <div>
          <div className="deck-kicker">{[profile.location,profile.company].filter(Boolean).join(", ")||"On GitHub since "+new Date(profile.created_at).getUTCFullYear()}</div>
          <h1>{name}</h1>
          {headline&&<p>{headline}</p>}
          <Details profile={profile} linksOnly/>
          {d.resume&&<a className="deck-resume" download={profile.username+"-resume.pdf"} href={d.resume}>Download resume ↓</a>}
        </div>
        <figure className="deck-portrait">
          <div><span><Image src={d.photo||profile.avatar_url} width={420} height={525} style={crop(d)} alt={name} priority unoptimized/></span></div>
          <figcaption>@{profile.username}<span aria-hidden="true">✳</span></figcaption>
        </figure>
      </section>
      {d.about&&<section className="deck-story"><h2>About</h2><p>{d.about}</p></section>}
      {d.experience&&<div id="career"><Entries title="Experience" text={d.experience}/></div>}
      {!!repos.length&&<div className="deck-spread" id="work">
        <header className="deck-work-head"><h2>Selected work</h2><a href={github+"?tab=repositories"}>All repositories ↗</a></header>
        <section className="deck-stage" aria-label="Project deck"
          onKeyDown={event => {
            if (event.key === "ArrowLeft") move(-1)
            if (event.key === "ArrowRight") move(1)
          }}>
          <div className="deck-stack" aria-live="polite"
            onTouchStart={event => {
              const point = event.touches[0]
              start.current = event.touches.length === 1 ? {x:point.clientX,y:point.clientY} : null
            }}
            onTouchCancel={() => { start.current = null }}
            onTouchEnd={event => {
              if (!start.current) return
              const point = event.changedTouches[0]
              const dx = point.clientX - start.current.x
              const dy = point.clientY - start.current.y
              if (Math.abs(dx) > Math.max(52,Math.abs(dy)*1.5)) move(dx < 0 ? 1 : -1)
              start.current = null
            }}>
            {repos.map((repo,i)=><ProjectCard key={repo.url} repo={repo} index={i} hidden={i!==index}/>)}
          </div>
          {repos.length > 1 && <div className="deck-turn">
            <button aria-label="Previous project" onClick={() => move(-1)}><ArrowLeft size={19}/></button>
            <span>{index + 1} / {repos.length}</span>
            <button aria-label="Next project" onClick={() => move(1)}><ArrowRight size={19}/></button>
          </div>}
        </section>
        <section className="deck-list" aria-label="Choose a project">
          {repos.map((repo,i) => <button key={repo.url} aria-pressed={i===index}
            onClick={event => {
              setSelected(i)
              if (window.matchMedia("(max-width: 820px)").matches) {
                event.currentTarget.closest(".deck-spread")?.querySelector(".deck-stage")?.scrollIntoView({block:"start"})
              }
            }}>
            <i style={{backgroundColor:inks[i%inks.length]}}/>
            <span>{repo.name}</span><small>{repo.language}</small><ArrowRight size={17}/>
          </button>)}
        </section>
      </div>}
      {!repos.length&&<div id="work"><a href={github+"?tab=repositories"}>View repositories on GitHub ↗</a></div>}
      <Entries title="Additional projects" text={d.projects}/>
      {!!skills.length&&<section className="deck-story"><h2>Skills</h2><ul>{skills.map(skill=><li key={skill}>{skill}</li>)}</ul></section>}
      <Entries title="Education" text={d.education}/>
      <Entries title="Achievements & certifications" text={d.awards}/>
      <div className="deck-record">
        <Stats profile={profile}/>
        {!!languages.length && <section>
          <h2>Languages by repository</h2>
          <div className="deck-meter" aria-hidden="true">{languages.map(([lang,count],i) => <i key={lang} style={{flex:count,backgroundColor:inks[i%inks.length]}}/>)}</div>
          <ul>{languages.map(([lang,count],i) => <li key={lang}><i style={{backgroundColor:inks[i%inks.length]}}/>{lang} <span>{count}</span></li>)}</ul>
        </section>}
      </div>
      <Activity {...props}>
        <footer id="connect" className="deck-foot">
          <div className="deck-signoff">
            <div>
              <h2>Connect with {name}</h2>
              <a href={profile.email ? "mailto:"+profile.email : github}>
                {profile.email ? "Email me" : "Find me on GitHub"} <ArrowUpRight aria-hidden/>
              </a>
              {profile.linkedin_url && /^https?:\/\//i.test(profile.linkedin_url) && <a className="deck-linkedin" href={profile.linkedin_url}>LinkedIn ↗</a>}
            </div>
            <div aria-hidden="true" className="deck-fan">
              {[1,2,0].map(i => <div key={i}><Artwork index={i}/></div>)}
            </div>
          </div>
          <div className="deck-baseline">
            <span>© {new Date().getUTCFullYear()} {name}</span>
            <Link href="/">Generate a portfolio ↗</Link>
            <a href="#top">Back to top <ArrowUp size={16}/></a>
          </div>
        </footer>
      </Activity>
    </div>
  </main>
}
