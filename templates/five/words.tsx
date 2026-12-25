import { Fragment } from "react"
import { pieces } from "./widths"

/** Text that breaks only between words, never inside one. */
export function Words({ children }: { children: string }) {
  return pieces(children).map((part, index) => <Fragment key={index}>{index > 0 && <wbr/>}{part}</Fragment>)
}
