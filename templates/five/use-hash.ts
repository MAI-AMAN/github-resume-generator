import { useSyncExternalStore } from "react"

const listen = (notify: () => void) => {
  window.addEventListener("hashchange", notify)
  return () => window.removeEventListener("hashchange", notify)
}
const read = () => window.location.hash.slice(1)

/** The part of the address after #, so what is on screen can be sent as a link. Empty on the server. */
export const useHash = () => useSyncExternalStore(listen, read, () => "")

/** Changes it without adding a step to the browser's history. */
export function setHash(value: string) {
  window.history.replaceState(window.history.state, "", `#${value}`)
  window.dispatchEvent(new HashChangeEvent("hashchange"))
}
