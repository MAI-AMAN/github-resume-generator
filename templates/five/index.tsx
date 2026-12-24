import type { ComponentType } from "react"
import type { Person } from "./person"
import { Feature } from "./feature"
import { Hello } from "./hello"
import { Path } from "./path"
import { Proof } from "./proof"
import { Walkthrough } from "./walkthrough"

export type DesignProps = { person: Person }

/** Each design makes one argument for the person. That argument decides the first screen and the reading order. */
export const five = [
  { id: "feature", title: "Feature", argument: "Judge me by one piece of work", Design: Feature },
  { id: "hello", title: "Hello", argument: "Meet me before you read about me", Design: Hello },
  { id: "path", title: "Path", argument: "See how I got here", Design: Path },
  { id: "proof", title: "Proof", argument: "Every skill I list, I have used", Design: Proof },
  { id: "walkthrough", title: "Walkthrough", argument: "Let me take you through it", Design: Walkthrough },
] satisfies { id: string, title: string, argument: string, Design: ComponentType<DesignProps> }[]
