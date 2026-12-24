import { OrbitalPortfolioHero } from "./orbital-portfolio-hero"
import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight, BookOpen, GitFork, Github, MapPin, Star } from "lucide-react"
import type { PortfolioData } from "@/types/portfolio"
import { ShareButton } from "./share-button"
import { ProofOfWorkSection } from "./proof-of-work-section"
import { PRsByOrgSection, type PRByOrg } from "./prs-by-org-section"
import { GitHubLoginButton } from "@/components/auth/github-login-button"
import { UserMenu } from "@/components/auth/user-menu"

export function GlassPortfolio({data, prsByOrg}: {data: PortfolioData, prsByOrg: PRByOrg[]}) {
  const {profile: p, projects, about} = data
  const github = `https://github.com/${p.username}`
  const languages = Object.entries(projects?.languages ?? {}).filter(([name]) => name !== "Unknown").sort((a,b) => b[1]-a[1])
  const contacts = [
    ["Website", p.website], ["LinkedIn", p.linkedin_url], ["Instagram", p.instagram_url],
    ["X", p.twitter_username && `https://x.com/${encodeURIComponent(p.twitter_username)}`],
  ].filter((entry): entry is [string,string] => !!entry[1] && /^https?:\/\//i.test(entry[1]))
  const stats = [["Repositories",p.public_repos],["Followers",p.followers],["Following",p.following]]
  const metrics = p.metrics
  const languageTotal = languages.reduce((sum, [, count]) => sum + count, 0)
  return <div id="portfolio-top" className="glass-portfolio">
    <OrbitalPortfolioHero key={p.username} username={p.username} name={p.name || p.username} bio={p.bio || "Public projects and contributions on GitHub."} repositories={p.public_repos} followers={p.followers}/>
    <main className="folio-wrap">
      <header className="folio-nav pane">
        <Link href="/" aria-label="Portfolio generator"><Github size={20}/> Portfolio</Link>
        <nav aria-label="Portfolio sections"><Link href={`/${p.username}?template=gallery`}>Templates</Link><a href="#projects">Projects</a><a href="#activity">Activity</a></nav>
        <div className="folio-actions"><UserMenu/><GitHubLoginButton/><ShareButton username={p.username}/></div>
      </header>
      <div className="folio-layout"><aside className="folio-rail">
      <section className="folio-hero pane">
        <div className="folio-portrait"><Image src={p.avatar_url} alt={`${p.username}’s GitHub avatar`} width={180} height={180} priority unoptimized/></div>
        <div className="folio-identity"><a className="folio-handle" href={github}>@{p.username}</a>
          <h2>{p.name || p.username}</h2>

          <div className="folio-meta">{p.location && <span><MapPin size={15}/>{p.location}</span>}{p.company && <span>{p.company}</span>}<span>Joined {new Date(p.created_at).getUTCFullYear()}</span></div>
          <div className="folio-links"><a className="folio-primary" href={github}>GitHub profile <ArrowUpRight size={15}/></a>{contacts.map(([label,url])=><a key={label} href={url}>{label} ↗</a>)}{p.email && <a href={`mailto:${p.email}`}>Email ↗</a>}</div>
        </div>
      </section>
      <dl className="folio-stats pane">{stats.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value.toLocaleString("en-US")}</dd></div>)}</dl>
      {about?.summary && about.summary !== p.bio && <section className="folio-notes pane reveal"><h2>About</h2><p>{about.summary}</p></section>}
      {!!languages.length && <section className="folio-notes pane reveal"><h2>Languages</h2><p>Primary languages across ranked public repositories.</p>
        <div className="folio-bar" aria-hidden="true">{languages.map(([name,count],i)=><i key={name} style={{flexGrow:count, backgroundColor:`hsl(${(167+i*49)%360} 40% 44%)`}}/>)}</div>
        <ul className="folio-language-list">{languages.map(([name,count],i)=><li key={name}><i aria-hidden="true" style={{backgroundColor:`hsl(${(167+i*49)%360} 40% 44%)`}}/>{name} <small>{Math.round(100*count/languageTotal)}%</small></li>)}</ul></section>}
      </aside><div className="folio-content">
      <section id="projects" className="folio-section"><header><h2>Selected work<span aria-hidden="true">.</span></h2><a href={github+"?tab=repositories"}>All repositories ↗</a></header>
        {projects?.featured.length ? <div className="folio-grid">{projects.featured.map((repo, index)=><article className={`folio-project pane reveal ${index === 0 ? "folio-lead" : ""}`} key={repo.url}>
          {index === 0 && <a className="folio-preview" href={repo.url} aria-label={`View ${repo.name} on GitHub`}>
            <Image src={`https://opengraph.githubassets.com/portfolio/${p.username}/${encodeURIComponent(repo.name)}`} width={1200} height={630} alt="" unoptimized />
          </a>}
          <div className="folio-project-top"><BookOpen size={20}/><span>{repo.language}</span></div>
          <h3><a href={repo.url}>{repo.name}</a></h3>{repo.description && <p>{repo.description}</p>}
          {!!repo.topics.length && <div className="folio-tags">{repo.topics.slice(0,3).map(topic=><span key={topic}>{topic}</span>)}</div>}
          <footer><span aria-label={repo.stars+" stars"}><Star size={14}/>{repo.stars}</span><span aria-label={repo.forks+" forks"}><GitFork size={14}/>{repo.forks}</span>{repo.homepage && /^https?:\/\//i.test(repo.homepage) && <a href={repo.homepage}>Live site ↗</a>}</footer>
        </article>)}</div> : <p className="folio-notes pane">No featured public projects to display.</p>}
      </section>
      <div id="activity" className="folio-activity pane reveal"><ProofOfWorkSection username={p.username}/>
        {metrics && <p>{metrics.prs_merged} merged pull requests · {metrics.issues_opened} issues opened</p>}
        <PRsByOrgSection username={p.username} prsByOrg={prsByOrg}/></div>
      </div></div>
      <footer className="folio-foot"><div><strong>{p.name || p.username}</strong><a href={github}>@{p.username}</a></div><nav aria-label="Footer"><Link href={`/${p.username}?template=gallery`}>Change template</Link><a href="#portfolio-top">Back to top ↑</a><Link href="/">Generate a portfolio ↗</Link></nav></footer>
    </main>
  </div>
}
