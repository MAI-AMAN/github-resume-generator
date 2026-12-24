import { notFound } from "next/navigation"
import { five } from "@/templates/five"
import { toPerson } from "@/templates/five/person"
import { samples, type SampleId } from "@/templates/five/samples"

export const metadata = { title: "Layout draft", robots: { index: false } }

/** Review page for the grey layouts, filled with fictional people. Remove it once the designs are in the gallery. */
export default async function LayoutDraft({ params, searchParams }: { params: Promise<{ design: string }>, searchParams: Promise<{ person?: string }> }) {
  const { design } = await params
  const { person = "full" } = await searchParams
  const found = five.find(item => item.id === design)
  if (!found || !Object.hasOwn(samples, person)) notFound()
  const { data, draft } = samples[person as SampleId]
  return <found.Design person={toPerson(data, draft)}/>
}
