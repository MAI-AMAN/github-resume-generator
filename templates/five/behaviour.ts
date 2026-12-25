/*
 * What the designs do when they are used. The download copies the source of these functions into the finished
 * website, so each one may only use its own arguments and the browser: no imports, no names from outside itself.
 */

/** Splits text so that every odd part is the skill. */
export function split(text: string, skill: string) {
  const safe = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return text.split(new RegExp(`(?<![\\w+#])(${safe})(?![\\w+#])`, skill.length < 4 ? "" : "i"))
}

/** Path: moves the marker on the small chart to the year being read. */
export function followYears(strip: HTMLElement) {
  const marker = strip.querySelector<HTMLElement>("span")
  const years = [...document.querySelectorAll<HTMLElement>("[data-from]")]
  let frame = 0
  const follow = () => {
    frame = 0
    strip.toggleAttribute("data-pinned", strip.getBoundingClientRect().top <= 1)
    const line = innerHeight * 0.4
    const current = years.filter(year => year.getBoundingClientRect().top <= line).at(-1) ?? years[0]
    if (!current || !marker) return
    marker.style.left = `${current.dataset.from}%`
    marker.style.width = `${current.dataset.width}%`
  }
  const ask = () => { frame ||= requestAnimationFrame(follow) }
  follow()
  addEventListener("scroll", ask, { passive: true })
  addEventListener("resize", ask)
  return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask) }
}

/** Walkthrough: finds the largest type at which everything on the slide is still in view. */
export function fit(slide: HTMLElement | null) {
  if (!slide?.clientHeight) return
  for (const scale of [1.35, 1.2, 1.1, 1, 0.92, 0.85, 0.78, 0.7]) {
    slide.style.setProperty("--fit", String(scale))
    if (slide.scrollHeight <= slide.clientHeight + 1) return
  }
}

/** Walkthrough: lays the next slide over the one before, from the side it comes from. */
export function turn(from: HTMLElement, to: HTMLElement, forward: boolean) {
  const side = forward ? 1 : -1
  const options = { duration: 420, easing: "cubic-bezier(0.22, 0.8, 0.24, 1)" }
  from.dataset.turning = ""
  to.style.zIndex = "2"
  const moves = [
    to.animate([{ transform: `translateX(${100 * side}%)` }, { transform: "none" }], options),
    from.animate([{ transform: "none" }, { transform: `translateX(${-18 * side}%)` }], options),
  ]
  const finish = () => {
    moves.forEach(move => { move.onfinish = null; move.cancel() })
    to.style.zIndex = ""
    delete from.dataset.turning
  }
  moves[0].onfinish = finish
  return finish
}

/** Walkthrough: scrolls a slide that has more to read. False when it is at its end, and the next one can come. */
export function readOn(slide: Element | undefined, step: number) {
  if (!slide || !(step > 0 ? slide.scrollTop + slide.clientHeight < slide.scrollHeight - 2 : slide.scrollTop > 2)) return false
  slide.scrollBy({ top: step * slide.clientHeight * 0.85 })
  return true
}

/** Walkthrough: 1 for a swipe to the next page, -1 for the one before, 0 when the finger was scrolling. */
export function swiped(x: number, y: number) {
  return Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.5 ? (x < 0 ? 1 : -1) : 0
}

/** Proof in the downloaded website: the page arrives with one skill chosen, and this lets the reader choose another. */
export function startProof(main: HTMLElement, cut: typeof split) {
  const buttons = [...main.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")]
  const sheet = main.querySelector<HTMLElement>("[data-evidence]")
  if (!sheet || !buttons.length) return
  const lists = [...sheet.querySelectorAll("ul")]
  const said = sheet.querySelector("[aria-live]")
  const words = [...main.querySelectorAll("[data-words]")]
  const first = buttons.findIndex(button => button.getAttribute("aria-pressed") === "true")
  const show = (index: number) => {
    const skill = buttons[index].textContent
    buttons.forEach((button, at) => button.setAttribute("aria-pressed", String(at === index)))
    lists.forEach((list, at) => list.toggleAttribute("data-on", at === index))
    if (said) said.textContent = `${skill}: ${[...lists[index].querySelectorAll("h2")].map(title => title.textContent).join(", ")}`
    for (const place of words) place.replaceChildren(...cut(place.textContent, skill).map((part, at) => {
      if (at % 2 === 0) return part
      const mark = document.createElement("mark")
      mark.textContent = part
      return mark
    }))
  }
  const read = () => {
    const wanted = new URLSearchParams(location.hash.slice(1)).get("skill")?.toLowerCase()
    const found = buttons.findIndex(button => button.textContent.toLowerCase() === wanted)
    show(found < 0 ? first : found)
  }
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    show(index)
    try { history.replaceState(null, "", `#skill=${encodeURIComponent(button.textContent)}`) } catch { /* Some previews do not allow it. */ }
    if (sheet.getBoundingClientRect().top > innerHeight - 160) sheet.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }))
  addEventListener("hashchange", read)
  if (location.hash) read()
}

/** Walkthrough in the downloaded website: the slides arrive one under another, and this shows them one at a time. */
export function startWalkthrough(main: HTMLElement, tools: { fit: typeof fit, turn: typeof turn, readOn: typeof readOn, swiped: typeof swiped }) {
  const book = main.firstElementChild as HTMLElement
  const slides = [...book.children] as HTMLElement[]
  const ids = slides.map(slide => slide.id)
  const bar = main.querySelector<HTMLElement>(":scope > nav")!
  const list = bar.querySelector("ul")!
  const tabs = [...list.querySelectorAll("button")]
  const place = bar.querySelector("span")!
  const said = main.querySelector(":scope > [aria-live]")!
  const [previous, next] = bar.querySelectorAll<HTMLButtonElement>(":scope > button")
  const wanted = () => Math.max(0, ids.indexOf(location.hash.slice(1)))
  let current = wanted()
  let finish: (() => void) | undefined
  const show = () => {
    slides.forEach((slide, index) => {
      slide.toggleAttribute("data-away", index !== current)
      slide.inert = index !== current
    })
    const part = slides[current].getAttribute("aria-label")
    for (const tab of tabs) {
      if (tab.textContent !== part) { tab.removeAttribute("aria-current"); continue }
      tab.setAttribute("aria-current", "page")
      list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2
    }
    previous.disabled = current === 0
    next.disabled = current === slides.length - 1
    place.textContent = `${current + 1} of ${slides.length}`
    said.textContent = `${part}, ${place.textContent}`
    tools.fit(slides[current])
  }
  const open = (index: number, focus = true) => {
    if (!slides[index] || index === current) return
    const from = slides[current], to = slides[index], forward = index > current
    finish?.()
    current = index
    show()
    try { history.replaceState(null, "", `#${ids[index]}`) } catch { /* Some previews do not allow it. */ }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) finish = tools.turn(from, to, forward)
    if (focus) to.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true })
  }

  slides.forEach(slide => slide.removeAttribute("id"))
  main.setAttribute("data-ready", "")
  bar.hidden = false
  show()
  scrollTo(0, 0)
  const refit = () => tools.fit(slides[current])
  new ResizeObserver(refit).observe(book)
  document.fonts.ready.then(refit)

  previous.addEventListener("click", () => open(current - 1, false))
  next.addEventListener("click", () => open(current + 1, false))
  tabs.forEach(tab => tab.addEventListener("click", () => open(ids.indexOf(tab.dataset.open!))))
  for (const link of book.querySelectorAll<HTMLAnchorElement>("a[href^='#']")) link.addEventListener("click", event => {
    event.preventDefault()
    open(ids.indexOf(link.hash.slice(1)))
  })
  addEventListener("hashchange", () => { finish?.(); current = wanted(); show() })
  addEventListener("keydown", event => {
    const steps: Record<string, number> = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }
    const step = steps[event.key]
    if (!step || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    if (!(event.key.startsWith("Page") && tools.readOn(slides[current], step))) open(current + step)
  })
  let touch: { x: number, y: number } | null = null
  book.addEventListener("touchstart", event => { touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null }, { passive: true })
  book.addEventListener("touchend", event => {
    const end = event.changedTouches[0]
    const step = touch ? tools.swiped(end.clientX - touch.x, end.clientY - touch.y) : 0
    touch = null
    if (step) open(current + step, false)
  })
}
