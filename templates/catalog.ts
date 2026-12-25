export const catalog = [
  { id: "hello", title: "Hello", description: "Your photo and your own words, then your repositories and the tools you build with." },
  { id: "feature", title: "Feature", description: "Your best project fills the page as a poster, printed from the tools you built it with." },
  { id: "path", title: "Path", description: "Every job, project and degree on one chart, drawn to scale." },
  { id: "proof", title: "Proof", description: "Your skills fill the screen. Choose one to see the jobs and projects where you used it." },
  { id: "walkthrough", title: "Walkthrough", description: "Slides for interviews and calls. Move through them while you talk." },
  { id: "simple", title: "Simple", description: "Everything about you on one plain page. Quick to read, nothing extra." },
] as const

export type TemplateId = typeof catalog[number]["id"]

export const portfolioPath = (username: string, template: TemplateId | "gallery" | "details") =>
  `/${encodeURIComponent(username)}?template=${template}`
