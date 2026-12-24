import { useEffect, useState } from "react"
import type { PortfolioData } from "@/types/portfolio"
import { localDraft, type Draft } from "../deck-data"
import { toPerson } from "./person"

/** The person with the details saved in this browser, for the gallery pictures. */
export function usePerson(data: PortfolioData) {
  const { username } = data.profile
  const [draft, setDraft] = useState<Draft>()
  useEffect(() => {
    let active = true
    localDraft(username).then(saved => { if (active) setDraft(saved) }).catch(() => {})
    return () => { active = false }
  }, [username])
  return toPerson(data, draft)
}
