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

/** Walkthrough: takes the type down a size, then another, when a page's words do not fit. */
export function fit(box: HTMLElement | null) {
  if (!box) return
  delete box.dataset.step
  for (const step of ["1", "2"]) if (box.clientHeight && box.scrollHeight > box.clientHeight + 1) box.dataset.step = step
}

/** Walkthrough: turns one leaf around the fold: the old page lifts to the middle, then the new one comes down from it. */
export function turn(from: HTMLElement, to: HTMLElement, forward: boolean) {
  const [oldLeft, oldRight] = from.children as unknown as HTMLElement[]
  const [newLeft, newRight] = to.children as unknown as HTMLElement[]
  if (matchMedia("(max-width: 767px)").matches) {
    from.dataset.turning = ""
    to.style.zIndex = "4"
    const slide = to.animate([{ transform: `translateX(${forward ? 100 : -100}%)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" })
    const stop = () => {
      slide.onfinish = null
      slide.cancel()
      to.style.zIndex = ""
      delete from.dataset.turning
    }
    slide.onfinish = stop
    return stop
  }
  const lift = forward ? oldRight : oldLeft, land = forward ? newLeft : newRight
  const angle = (degrees: number) => `perspective(2600px) rotateY(${degrees}deg)`
  const end = forward ? -90 : 90
  from.dataset.turning = ""
  lift.style.cssText = `z-index: 3; transform-origin: ${forward ? "left" : "right"} center`
  land.style.cssText = `z-index: 3; transform-origin: ${forward ? "right" : "left"} center`
  // Until the new page comes down, the old one beside it stays in view.
  const under = forward ? oldLeft : oldRight
  under.style.zIndex = "2"
  const moves = [
    lift.animate([{ transform: angle(0), filter: "none" }, { transform: angle(end), filter: "brightness(0.72)" }], { duration: 230, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }),
    land.animate([{ transform: angle(-end), filter: "brightness(0.72)" }, { transform: angle(0), filter: "none" }], { duration: 300, delay: 230, easing: "cubic-bezier(0.1, 0.5, 0.3, 1)", fill: "backwards" }),
  ]
  const finish = () => {
    moves.forEach(move => { move.onfinish = null; move.cancel() })
    for (const page of [lift, land, under]) page.style.cssText = ""
    delete from.dataset.turning
  }
  moves[1].onfinish = finish
  return finish
}

/** Walkthrough: scrolls a page that has more to read. False when it is at its end, and the next page can be turned. */
export function readOn(spread: Element | undefined, step: number) {
  const more = spread && [spread, ...spread.children].find(box => /auto|scroll/.test(getComputedStyle(box).overflowY)
    && (step > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 2 : box.scrollTop > 2))
  more?.scrollBy({ top: step * more.clientHeight * 0.85 })
  return Boolean(more)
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

/** Walkthrough in the downloaded website: the pages arrive one under another, and this binds them into a booklet. */
export function startWalkthrough(main: HTMLElement, tools: { fit: typeof fit, turn: typeof turn, readOn: typeof readOn, swiped: typeof swiped }) {
  const book = main.firstElementChild as HTMLElement
  const spreads = [...book.children] as HTMLElement[]
  const ids = spreads.map(spread => spread.id)
  const edge = main.querySelector<HTMLElement>(":scope > nav")!
  const tabs = edge.querySelector("ul")!
  const said = main.querySelector(":scope > [aria-live]")!
  const [previous, next] = edge.querySelectorAll<HTMLButtonElement>(":scope > button")
  const wanted = () => Math.max(0, ids.indexOf(location.hash.slice(1)))
  let current = wanted()
  let finish: (() => void) | undefined
  const show = () => {
    spreads.forEach((spread, index) => {
      spread.toggleAttribute("data-away", index !== current)
      spread.inert = index !== current
    })
    ;[...tabs.children].forEach((tab, index) => {
      const button = tab.querySelector("button")!
      tab.toggleAttribute("data-current", index === current)
      button.textContent = index === current ? button.dataset.subject ?? "" : ""
      if (index === current) button.setAttribute("aria-current", "page")
      else button.removeAttribute("aria-current")
    })
    previous.disabled = current === 0
    next.disabled = current === spreads.length - 1
    said.textContent = spreads[current].getAttribute("aria-label")
    const tab = tabs.children[current] as HTMLElement
    tabs.scrollLeft = tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2
  }
  const open = (index: number, focus = true) => {
    if (!spreads[index] || index === current) return
    const from = spreads[current], to = spreads[index], forward = index > current
    finish?.()
    current = index
    show()
    try { history.replaceState(null, "", `#${ids[index]}`) } catch { /* Some previews do not allow it. */ }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) finish = tools.turn(from, to, forward)
    if (focus) to.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true })
  }

  spreads.forEach(spread => spread.removeAttribute("id"))
  main.setAttribute("data-ready", "")
  edge.hidden = false
  show()
  scrollTo(0, 0)
  const pages = spreads.flatMap(spread => [...spread.children] as HTMLElement[])
  const refit = () => pages.forEach(page => tools.fit(page))
  const observer = new ResizeObserver(entries => entries.forEach(entry => tools.fit(entry.target as HTMLElement)))
  pages.forEach(page => observer.observe(page))
  document.fonts.ready.then(refit)

  previous.addEventListener("click", () => open(current - 1, false))
  next.addEventListener("click", () => open(current + 1, false))
  ;[...tabs.children].forEach((tab, index) => tab.addEventListener("click", () => open(index)))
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
    if (!(event.key.startsWith("Page") && tools.readOn(spreads[current], step))) open(current + step)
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
