export const catalog = [
  { id: "hello", title: "Hello", description: "Your photo and your own words come first. The rest reads like a letter." },
  { id: "feature", title: "Feature", description: "Your best project fills the page as a poster, printed from the tools you built it with." },
  { id: "path", title: "Path", description: "Every job, project and degree on one chart, drawn to scale." },
  { id: "proof", title: "Proof", description: "Your skills fill the screen. Choose one to see the jobs and projects where you used it." },
  { id: "walkthrough", title: "Walkthrough", description: "A booklet for interviews and calls. Turn the pages while you talk." },
] as const

export type TemplateId = typeof catalog[number]["id"]

export const portfolioPath = (username: string, template: TemplateId | "gallery" | "details") =>
  `/${encodeURIComponent(username)}?template=${template}`
