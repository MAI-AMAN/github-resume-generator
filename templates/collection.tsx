import { Deck } from "./deck"
import Image from "next/image"
import type { TemplateProps } from "./index"
import type { TemplateId } from "./catalog"
import { Activity, Details, Languages, Project, Stats, Toolbar, WorkTitle } from "./layouts"
import { ProjectControls } from "./project-controls"

type CollectionId = Exclude<TemplateId, "hello" | "feature" | "path" | "proof" | "walkthrough" | "orbital" | "liquid" | "paper">

export function NewDesign({ id, ...props }: TemplateProps & { id: CollectionId }) {
  if (id === "deck") return <Deck {...props}/>
  const { data } = props
  const { profile, projects, about } = data
  const repos = projects?.featured ?? []
  const name = profile.name || profile.username
  const portrait = <Image src={profile.avatar_url} width={240} height={240} unoptimized priority alt=""/>
  const identity = <section className="identity">
    {portrait}
    <div>
      <a href={`https://github.com/${profile.username}`}>@{profile.username}</a>
      <h1>{name}</h1>
      {profile.bio && <p>{profile.bio}</p>}
      <Details profile={profile}/>
    </div>
  </section>
  const numbers = <Stats profile={profile}/>
  const stack = <Languages data={data}/>
  const summary = about?.summary && about.summary !== profile.bio &&
    about.summary !== `${name} is a developer with ${profile.public_repos} public repositories on GitHub.`
    ? <p className="intro-copy">{about.summary}</p> : null
  const workTitle = <WorkTitle username={profile.username}/>
  const panels = repos.map(repo => ({
    name: repo.name, language: repo.language, content: <Project repo={repo}/>
  }))
  const empty = !repos.length && <p>No featured public projects available.</p>

  return <main id="top" className={`design collection ${id}`}>
    <div className="design-width">
      <Toolbar username={profile.username} id={id}/>
      {id === "console" && <>
        {identity}{summary}{workTitle}
        <ProjectControls mode={id} panels={panels}/>
        <section className="console-summary">{numbers}{stack}</section>
      </>}
      {id === "poster" && <>
        {identity}{numbers}{summary}{workTitle}{empty}
        {repos.map(repo => <article key={repo.url}><Project repo={repo}/></article>)}
        {stack}
      </>}
      {id === "trail" && <div className="journey">
        <aside>{identity}{summary}{stack}{numbers}</aside>
        <section>{workTitle}{empty}
          <ol>{[...repos].sort((a,b) => b.created_at.localeCompare(a.created_at)).map(repo =>
            <li key={repo.url}>
              <time dateTime={repo.created_at}>{new Date(repo.created_at).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"})}</time>
              <article><Project repo={repo}/></article>
            </li>
          )}<li>Joined GitHub in {new Date(profile.created_at).getUTCFullYear()}</li></ol>
        </section>
      </div>}
      {id === "mosaic" && <>
        <div className="dashboard">{identity}{numbers}{stack}</div>
        {summary}{workTitle}<ProjectControls mode={id} panels={panels}/>
      </>}
      <Activity {...props}/>
    </div>
  </main>
}
