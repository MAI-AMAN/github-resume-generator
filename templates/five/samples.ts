import type { PortfolioData } from "@/types/portfolio"
import type { FeaturedProject } from "@/types/github"
import type { Draft } from "../deck-data"

/** Fictional people used to review the designs. Nobody here is real. */
const svg = (body: string, box: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`)}`
const avatar = svg('<rect width="5" height="5" fill="#e4e4e4"/><path fill="#8a8a8a" d="M1 0h1v1H1zM3 0h1v1H3zM0 1h5v1H0zM2 2h1v1H2zM1 3h3v1H1zM0 4h1v1H0zM4 4h1v1H4z"/>', "0 0 5 5")
const photo = svg('<rect width="800" height="1000" fill="#c9c9c9"/><path fill="#8d8d8d" d="M90 1000c0-210 130-300 310-300s310 90 310 300z"/><ellipse cx="400" cy="430" rx="165" ry="205" fill="#a5a5a5"/><path fill="#6f6f6f" d="M222 470c-30-190 50-300 180-300s215 110 176 300c-20-120-70-170-150-190-90 40-170 60-206 190z"/>', "0 0 800 1000")

const repo = (name: string, description: string | null, language: string | null, topics: string[], created: string, updated: string, stars = 0, homepage: string | null = null): FeaturedProject =>
  ({ name, description, language, topics, stars, homepage, forks: 0, url: `https://github.com/octocat/${name}`, created_at: created, updated_at: updated })

const featured = [
  repo("ledger-diff", "Compares two ledgers and explains each mismatch.", "Go", ["postgresql", "cli"], "2023-08-02", "2025-11-20", 214, "https://example.org/ledger-diff"),
  repo("queue-replay", "Replays failed Kafka messages in order, with a dry run first.", "Go", ["kafka"], "2024-02-11", "2025-10-03", 86),
  repo("refund-rules", "Refund policies written as plain tables that support staff can read.", "Python", ["postgresql"], "2022-04-18", "2023-05-09", 31),
  repo("bus-times-pune", "Next bus at your stop, built for slow phones.", "TypeScript", ["react"], "2021-06-05", "2022-08-14", 57, "https://example.org/bus"),
  repo("tiny-raft", "A small Raft implementation written to learn how leaders are elected.", "Go", [], "2020-11-01", "2021-03-22", 12),
  repo("dotfiles", null, "Shell", [], "2019-07-10", "2025-06-01"),
]
const base = (username: string, name: string | null, bio: string | null): PortfolioData => ({
  profile: { username, name, bio, avatar_url: avatar, location: null, email: null, website: null, twitter_username: null, company: null, followers: 48, following: 21, public_repos: 23, created_at: "2018-09-01" },
  projects: { featured, languages: {}, total_stars: 400, total_repos: 23 },
})

const entries: Draft["entries"] = {
  experience: [
    { title: "Backend Engineer", place: "Northwind Pay", dates: "Jun 2023 - Present", text: "Moved settlement jobs to a Kafka queue and cut failed runs by half.\nBuilt the reconciliation service in Go that finance uses every morning.\nOn call for card payments, one week in five." },
    { title: "Software Engineer", place: "Blue Harbor", dates: "Jul 2022 - May 2023", text: "Wrote the refund service in Python that the support team works in.\nReplaced nightly PostgreSQL exports with a live view." },
    { title: "Software Intern", place: "Blue Harbor", dates: "Jan 2022 - Jun 2022", text: "Added Docker builds so new engineers could run the product on day one." },
  ],
  projects: [
    { title: "Ledger Diff", place: "Go, PostgreSQL", dates: "", text: "Compares two ledgers line by line and explains each mismatch in a sentence. Finance teams use it to close the month without reading raw exports." },
    { title: "Monsoon Desk", place: "Python, React", dates: "Jun 2021 - Sep 2021", text: "A volunteer rota for flood relief in Pune. Forty volunteers used it across one season." },
  ],
  education: [{ title: "B.E. Computer Engineering", place: "Pune University", dates: "2018 - 2022", text: "Final-year project on payment retries." }],
  awards: [
    { title: "Winner, Pune Civic Hackathon", place: "", dates: "2021", text: "" },
    { title: "Certified Kubernetes Application Developer", place: "", dates: "2024", text: "" },
  ],
}
const maya: Draft = {
  name: "Maya Rao", headline: "Backend engineer who makes payments reliable", location: "Pune, India", email: "maya@example.org", linkedin: "https://www.linkedin.com/in/maya-rao-sample",
  about: "I build payment services and the tools that keep them running. Most of my work happens after something has gone wrong: finding the missing transaction, explaining it to the finance team, and making sure it cannot happen twice. I like small programs with clear names.",
  skills: "Go, Python, TypeScript, PostgreSQL, Kafka, Docker, Kubernetes, React, Redis, Terraform, gRPC", photo, share: ["email", "location"], entries,
}

export const samples = {
  full: { data: base("maya-rao-sample", "Maya Rao", null), draft: maya },
  github: { data: base("maya-rao-sample", "Maya Rao", "Backend engineer. Payments, queues, buses."), draft: {} },
  long: {
    data: base("venkatanarasimharajuvaripeta-b", null, null),
    draft: { ...maya, photo: undefined, share: ["email"], name: "Venkatanarasimharajuvaripeta Subrahmanyam-Balakrishnan", email: "venkatanarasimharajuvaripeta.subrahmanyam@example.org",
      headline: "Principal infrastructure engineer for regulated payment platforms, settlement systems and cross-border reconciliation",
      entries: { ...entries, experience: [{ title: "Principal Infrastructure and Reliability Engineer, Payments", place: "International Settlement and Reconciliation Services Private Limited", dates: "Jun 2023 - Present", text: entries.experience![0].text }, ...entries.experience!.slice(1)] } } as Draft,
  },
  sparse: {
    data: { ...base("sam-lee-sample", "Sam Lee", null), projects: { featured: [], languages: {}, total_stars: 0, total_repos: 0 } },
    draft: { photo, about: "Hello.\nI look after the systems other people rely on, and I like it best when nobody notices.\nBefore this I repaired church organs.", entries: { experience: [{ title: "", place: "", dates: "", text: "Kept the lights on." }] } } as Draft,
  },
  many: {
    data: base("many-sample", "Lucía 陳", null),
    draft: { ...maya, name: "Lucía 陳", skills: "C, C++, C#, 日本語, 한국어, हिन्दी, Go, Shell, TypeScript, Python, PostgreSQL, Kafka, React, cli, Payments, Tutor, Engineer, Reliability, Infrastructure, Raft, Slow phones, Refund policies, Mismatch, Leaders, Dry run", entries: {
      ...entries,
      experience: Array.from({ length: 12 }, (_, index) => ({ title: ["Senior Infrastructure Reliability Engineer for Payments", "ソフトウェアエンジニア", "Donaudampfschifffahrtsgesellschaftskapitän", "Tutor"][index % 4], place: "Somewhere", dates: `${2010 + index} - ${2011 + index + index % 3}`, text: "" })),
      projects: ["東京", "大阪", "C++", "A compiler that explains every one of its own mistakes"].map((title, index) => ({ title, place: "", dates: `${2014 + index * 3}`, text: "" })),
      education: [{ title: "", place: "Pune University", dates: "2018 - 2022", text: "" }],
    } } as Draft,
  },
  /** GitHub only, with the kind of names that used to be cut: capitals, underscores and no spaces. */
  shout: {
    data: { ...base("MAX-POWERMANN", "MAX-POWERMANN", null), projects: { featured: [
      repo("OPENBETTERSWARM", null, "Python", [], "2025-04-01", "2025-09-01"),
      repo("FSD_PROJECT", "Project work", "JavaScript", [], "2024-04-01", "2024-09-01"),
      repo("Weather-Data-Analysis-Power-BI-Dashboard-", null, "Jupyter Notebook", [], "2024-04-01", "2024-09-01", 1),
      repo("Crop_Price_Prediction.", null, "Jupyter Notebook", [], "2023-04-01", "2023-09-01"),
      repo("github-resume-generator", null, "TypeScript", [], "2025-04-01", "2025-09-01"),
    ], languages: {}, total_stars: 0, total_repos: 5 } },
    draft: {},
  },
} satisfies Record<string, { data: PortfolioData, draft: Draft }>
export type SampleId = keyof typeof samples
