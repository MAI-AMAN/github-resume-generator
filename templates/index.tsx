import type { PortfolioData } from "@/types/portfolio"
import type { PRByOrg } from "@/components/portfolio/prs-by-org-section"
import { GlassPortfolio } from "@/components/portfolio/glass-portfolio"
import { Liquid, Paper } from "./layouts"
import { catalog } from "./catalog"
import { NewDesign } from "./collection"
import { LiveDesign } from "./five/live"
import "./templates.css"
import "./collection.css"

export interface TemplateProps {
  data: PortfolioData
  prsByOrg: PRByOrg[]
}

const designs = { orbital: GlassPortfolio, liquid: Liquid, paper: Paper }

export function PortfolioTemplate({ template, ...props }: TemplateProps & { template?: string }) {
  const id = catalog.find(item => item.id === template)?.id ?? "orbital"
  if (id === "hello" || id === "feature" || id === "path" || id === "proof" || id === "walkthrough") return <LiveDesign id={id} data={props.data}/>
  if (id !== "orbital" && id !== "liquid" && id !== "paper") return <NewDesign id={id} {...props}/>
  const Design = designs[id]
  return <Design {...props}/>
}
