import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, GitFork, Star, LayoutGrid } from "lucide-react"
import type { TemplateProps } from "./index"
import type { FeaturedProject, NormalizedProfile } from "@/types/github"
import { PRsByOrgSection } from "@/components/portfolio/prs-by-org-section"
import { ProofOfWorkSection } from "@/components/portfolio/proof-of-work-section"
import { ShareButton } from "@/components/portfolio/share-button"
import { portfolioPath, type TemplateId } from "./catalog"

export function Toolbar({ username, id }: { username: string, id: TemplateId }) {
  return <header className="design-bar">
    <Link href={portfolioPath(username,"gallery")}><LayoutGrid size={16}/> Templates</Link>
    <a href="#work">Work</a><a href="#activity">Activity</a>
    <ShareButton username={username} template={id}/>
  </header>
}

export function Details({ profile, linksOnly }: { profile: NormalizedProfile, linksOnly?:boolean }) {
  const joined = new Date(profile.created_at).getUTCFullYear()
  return <div className="design-details">
    {!linksOnly&&<p>{[profile.company, profile.location, "On GitHub since "+joined].filter(Boolean).join(" · ")}</p>}
    <div>
      <a href={`https://github.com/${profile.username}`}>GitHub ↗</a>
      {profile.website && /^https?:\/\//i.test(profile.website) && <a href={profile.website}>Website ↗</a>}
      {profile.linkedin_url && /^https?:\/\//i.test(profile.linkedin_url) && <a href={profile.linkedin_url}>LinkedIn ↗</a>}
      {profile.instagram_url && /^https?:\/\//i.test(profile.instagram_url) && <a href={profile.instagram_url}>Instagram ↗</a>}
      {profile.twitter_username && <a href={`https://x.com/${encodeURIComponent(profile.twitter_username)}`}>X ↗</a>}
      {profile.email && <a href={`mailto:${profile.email}`}>Email ↗</a>}
    </div>
  </div>
}

export function Stats({ profile }: { profile: NormalizedProfile }) {
  return <dl className="design-stats">
    <div><dt>Repositories</dt><dd>{profile.public_repos.toLocaleString("en-US")}</dd></div>
    <div><dt>Followers</dt><dd>{profile.followers.toLocaleString("en-US")}</dd></div>
    <div><dt>Following</dt><dd>{profile.following.toLocaleString("en-US")}</dd></div>
  </dl>
}

export function Project({ repo }: { repo: FeaturedProject }) {
  return <>
    <h3><a href={repo.url}>{repo.name} <ArrowUpRight size={20}/></a></h3>
    {repo.description && <p>{repo.description}</p>}
    <footer>{repo.language && <span>{repo.language}</span>}
      <span><Star aria-label="Stars" size={14}/>{repo.stars}</span>
      <span><GitFork aria-label="Forks" size={14}/>{repo.forks}</span>
      {repo.homepage && /^https?:\/\//i.test(repo.homepage) && <a href={repo.homepage}>Live site ↗</a>}
    </footer>
  </>
}

export function Languages({ data }: Pick<TemplateProps,"data">) {
  const languages = Object.entries(data.projects?.languages ?? {}).filter(([key])=>key !== "Unknown").sort((a,b)=>b[1]-a[1])
  if (!languages.length) return null
  return <section className="design-stack"><h2>Languages</h2>
    <ul>{languages.map(([name,count])=><li key={name}>{name} <small>{count}</small></li>)}</ul>
  </section>
}

export function Activity({ data, prsByOrg, children }: TemplateProps & { children?: React.ReactNode }) {
  const { username } = data.profile
  return <>
    <div id="activity"><ProofOfWorkSection username={username}/><PRsByOrgSection username={username} prsByOrg={prsByOrg}/></div>
    {children ?? <footer className="design-end"><Link href="/">Generate a portfolio ↗</Link><a href="#top">Back to top ↑</a></footer>}
  </>
}

export function WorkTitle({ username }: { username: string }) {
  return <header id="work"><h2>Selected work</h2><a href={`https://github.com/${username}?tab=repositories`}>All repositories ↗</a></header>
}

export function Liquid(props: TemplateProps) {
  const { profile, projects, about } = props.data
  return <main id="top" className="design liquid">
    <div className="liquid-sky" aria-hidden="true"/>
    <div className="design-width">
      <Toolbar username={profile.username} id="liquid"/>
      <section className="liquid-intro">
        <Image src={profile.avatar_url} width={112} height={112} priority unoptimized alt=""/>
        <a href={`https://github.com/${profile.username}`}>@{profile.username}</a>
        <h1>{profile.name || profile.username}</h1>
        {profile.bio && <p>{profile.bio}</p>}
        <Details profile={profile}/>
      </section>
      <div className="liquid-info"><Stats profile={profile}/><Languages data={props.data}/></div>
      {about?.summary && about.summary !== profile.bio && <p className="design-summary">{about.summary}</p>}
      <WorkTitle username={profile.username}/>
      <div className="liquid-grid">
        {projects?.featured.length ? projects.featured.map(repo=><article key={repo.url}><Project repo={repo}/></article>) : <p>No featured public projects available.</p>}
      </div>
      <Activity {...props}/>
    </div>
  </main>
}

export function Paper(props: TemplateProps) {
  const { profile, projects, about } = props.data
  return <main id="top" className="design paper">
    <div className="design-width">
      <Toolbar username={profile.username} id="paper"/>
      <section className="paper-title">
        <a href={`https://github.com/${profile.username}`}>@{profile.username}</a>
        <h1>{profile.name || profile.username}</h1>
        <Image src={profile.avatar_url} width={132} height={160} unoptimized priority alt=""/>
      </section>
      <div className="paper-body">
        <aside><Details profile={profile}/><Stats profile={profile}/><Languages data={props.data}/></aside>
        <div>
          {(profile.bio || about?.summary) && <p className="design-summary">{profile.bio || about?.summary}</p>}
          {profile.bio && about?.summary && profile.bio !== about.summary && <p>{about.summary}</p>}
          <WorkTitle username={profile.username}/>
          <ol>{projects?.featured.map(repo=><li key={repo.url}><article><Project repo={repo}/></article></li>)}</ol>
          {!projects?.featured.length && <p>No featured public projects available.</p>}
        </div>
      </div>
      <Activity {...props}/>
    </div>
  </main>
}
