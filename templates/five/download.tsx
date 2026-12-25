import { followYears, fit, readOn, split, startProof, startWalkthrough, swiped, turn } from "./behaviour"
import { five, type FiveId } from "."
import type { Person } from "./person"
import { facesFor, pick, type Face } from "./site-css"

/** The source of the same functions the page itself uses. Hello and Feature move with CSS alone. */
const scripts: Partial<Record<FiveId, () => string>> = {
  path: () => `const strip=document.querySelector("[data-strip]");if(strip)(${followYears})(strip)`,
  proof: () => `(${startProof})(document.querySelector("main"),${split})`,
  walkthrough: () => `(${startWalkthrough})(document.querySelector("main"),{fit:${fit},turn:${turn},readOn:${readOn},swiped:${swiped}})`,
}

async function load(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load ${url}`)
  return response
}

async function dataUrl(url: string) {
  const blob = await (await load(url)).blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function toFace(face: Face) {
  if (!face.url) return `@font-face{${face.text}}`
  const src = await dataUrl(new URL(face.url, face.base).href)
  // Everything else the font says about itself stays, such as how narrow it can get.
  return `@font-face{${face.text.replace(/url\([^)]*\)/, () => `url(${src})`)}}`
}

/** One file that holds the whole website: the page, its styles, its fonts and the photo. It asks no other server for anything. */
export async function toWebsite(id: FiveId, person: Person) {
  const { renderToStaticMarkup } = await import("react-dom/server")
  const { Design } = five.find(item => item.id === id)!
  const site = document.implementation.createHTMLDocument(person.name)
  // Drawn afresh, so the file holds the page as a new visitor finds it and none of the owner's buttons.
  site.body.innerHTML = renderToStaticMarkup(<Design person={person}/>)
  site.querySelectorAll("link, script").forEach(extra => extra.remove())

  const classes = new Set([...site.body.querySelectorAll("*")].flatMap(element => [...element.classList]))
  const sheets = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(link => link.href)
  const parts = await Promise.all([...new Set(sheets)].map(async href => pick(await (await load(href)).text(), classes, href)))
  const css = parts.map(part => part.css).join("\n")
  const fonts = await Promise.all(facesFor(parts.flatMap(part => part.faces), css, site.body.textContent ?? "").map(toFace))
  const paper = document.querySelector("main") && getComputedStyle(document.querySelector("main")!).backgroundColor

  site.documentElement.lang = "en"
  const tag = (name: string, attributes: Record<string, string>) => {
    const element = site.createElement(name)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    return element
  }
  const about = (person.headline || person.about).replace(/\s+/g, " ").trim()
  const description = about.length > 160 ? `${about.slice(0, 160).replace(/\s+\S*$/, "")}…` : about
  site.head.prepend(tag("meta", { charset: "utf-8" }), tag("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }))
  if (description) site.head.append(tag("meta", { name: "description", content: description }), tag("meta", { property: "og:description", content: description }))
  site.head.append(tag("meta", { property: "og:title", content: person.name }), tag("meta", { property: "og:type", content: "website" }))
  // Stops browsers from asking for a favicon that is not there.
  site.head.append(tag("link", { rel: "icon", href: "data:," }))
  const style = site.createElement("style")
  style.textContent = [...fonts, css, paper && `body{background:${paper}}`].filter(Boolean).join("\n")
  site.head.append(style)
  const script = scripts[id]?.()
  if (script) {
    const element = site.createElement("script")
    element.textContent = script
    site.body.append(element)
  }
  return `<!doctype html>\n${site.documentElement.outerHTML}\n`
}

export async function downloadWebsite(id: FiveId, person: Person) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob([await toWebsite(id, person)], { type: "text/html;charset=utf-8" }))
  link.download = "index.html"
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}
