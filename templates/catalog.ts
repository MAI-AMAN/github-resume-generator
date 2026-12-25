export const catalog = [
  { id: "hello", title: "Hello", description: "Your photo and your own words come first. The rest reads like a letter." },
  { id: "feature", title: "Feature", description: "Your best project fills the page as a poster, printed from the tools you built it with." },
  { id: "path", title: "Path", description: "Every job, project and degree on one chart, drawn to scale." },
  { id: "proof", title: "Proof", description: "Your skills fill the screen. Choose one to see the jobs and projects where you used it." },
  { id: "walkthrough", title: "Walkthrough", description: "A booklet for interviews and calls. Turn the pages while you talk." },
  { id: "console", title: "Console", description: "Browse projects like files in a dark developer workspace." },
  { id: "deck", title: "Deck", description: "Pair your GitHub projects with a portrait, resume and LinkedIn profile." },
  { id: "poster", title: "Poster", description: "Oversized lettering and bold, high-contrast project strips." },
  { id: "trail", title: "Trail", description: "Follow a dated timeline from the latest projects back to the beginning." },
  { id: "mosaic", title: "Mosaic", description: "An interactive dashboard of skills, statistics and filterable projects." },
  { id: "orbital", title: "Orbital", description: "Interactive rings, cinematic lighting and a dark project index." },
  { id: "liquid", title: "Liquid", description: "Frosted glass, soft color and a modular project grid." },
  { id: "paper", title: "Paper", description: "Serif typography, ink on cream and a numbered archive." },
] as const

export type TemplateId = typeof catalog[number]["id"]

export function portfolioPath(username: string, template: TemplateId | "gallery" | "details") {
  const path = "/" + encodeURIComponent(username)
  return template === "orbital" ? path : path + "?template=" + template
}

export function profileCounts(repositories: number, followers: number) {
  const repos = repositories === 1 ? "1 public repository" : `${repositories.toLocaleString("en-US")} public repositories`
  const audience = followers === 1 ? "1 follower" : `${followers.toLocaleString("en-US")} followers`
  return `${repos} · ${audience}`
}
