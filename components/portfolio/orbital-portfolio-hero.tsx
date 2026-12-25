"use client"

import { profileCounts } from "@/templates/catalog"
import { useEffect, useRef, useState } from "react"

interface HeroProps {
  username: string
  name: string
  bio: string
  repositories: number
  followers: number
}

export function OrbitalPortfolioHero({ username, name, bio, repositories, followers }: HeroProps) {
  const mount = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const github = `https://github.com/${username}`

  useEffect(() => {
    const host = mount.current
    if (!host) return
    let cancelled = false
    let dispose: (() => void) | undefined
    async function start(container: HTMLDivElement) {
      try {
        const { createOrbitalRings } = await import("./orbital-rings.js")
        if (cancelled) return
        const scene = createOrbitalRings(container, {
          image: "/orbital-rings.webp", company: `@${username}`, headline: name, sub: bio,
          primary: "Explore projects ↓", primaryLink: "#projects", link: "GitHub ↗", linkHref: github,
          proof: profileCounts(repositories, followers),
        })
        await scene.ready
        if (cancelled) scene.dispose()
        else { dispose = scene.dispose; setReady(true) }
      } catch {
        container.replaceChildren()
      }
    }
    void start(host)
    return () => { cancelled = true; dispose?.() }
  }, [username, name, bio, repositories, followers, github])

  return <div className="orbital-stage">
    <div className="orbital-mount" ref={mount} style={{visibility:ready ? "visible" : "hidden"}}/>
    {!ready && <section className="orbital-static"><a href={github}>@{username}</a><h1>{name}</h1><p>{bio}</p><a href="#projects">Explore projects ↓</a></section>}
  </div>
}
