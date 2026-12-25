import type { ReactNode } from "react"
import { MakingScreen } from "@/templates/making"

export default function PortfolioLayout({ children }: { children: ReactNode }) {
  return <MakingScreen>{children}</MakingScreen>
}
