import type { PortfolioData } from "@/types/portfolio"
import { catalog } from "./catalog"
import { LiveDesign } from "./five/live"

/** An address without a design, or with one that no longer exists, opens the first in the gallery. */
export function PortfolioTemplate({ template, data, preview }: { template?: string, data: PortfolioData, preview?: boolean }) {
  return <LiveDesign id={catalog.find(item => item.id === template)?.id ?? catalog[0].id} data={data} preview={preview}/>
}
