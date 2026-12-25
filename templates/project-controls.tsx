"use client"

import { useState, type ReactNode } from "react"
import { FileCode2 } from "lucide-react"

interface Panel {
  name: string
  language: string | null
  content: ReactNode
}

export function ProjectControls({ mode, panels }: {
  mode: "console" | "mosaic"
  panels: Panel[]
}) {
  const [index, setIndex] = useState(0)
  const [filter, setFilter] = useState("All")
  if (!panels.length) return <p>No featured public projects available.</p>
  const current = panels[index] ?? panels[0]
  if (mode === "mosaic") {
    const languages = new Set(panels.flatMap(panel => panel.language ? [panel.language] : []))
    const matches = panels.filter(panel => filter === "All" || panel.language === filter)
    return <>
      {languages.size > 0 && <div className="filters" aria-label="Filter by language" role="group">
        {["All", ...languages].map(language =>
          <button key={language} aria-pressed={filter === language} onClick={() => setFilter(language)}>{language}</button>
        )}
      </div>}
      <div className="tiles" aria-live="polite">{matches.map(panel => <article key={panel.name}>{panel.content}</article>)}</div>
    </>
  }
  return <div className="explorer">
    <nav aria-label="Repository files">{panels.map((panel, i) =>
      <button key={panel.name} aria-pressed={index === i} onClick={() => setIndex(i)}>
        <FileCode2 size={16}/>{panel.name}
      </button>
    )}</nav>
    <article aria-live="polite" key={current.name}>{current.content}</article>
  </div>
}
