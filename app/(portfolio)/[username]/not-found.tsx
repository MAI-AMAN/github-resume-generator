import Link from "next/link"

export default function NotFound() {
  return <main className="grid min-h-dvh content-center justify-items-start gap-3 bg-white px-6 text-[#1d1d1b] sm:justify-items-center sm:text-center" style={{ fontFamily: "var(--font-geist-sans), sans-serif" }}>
    <h1 className="text-3xl font-semibold tracking-tight">No GitHub account has this name</h1>
    <p className="max-w-md text-[#5f5f5b]">Check the spelling of the GitHub ID and try again.</p>
    <Link href="/" className="mt-3 flex h-11 items-center rounded-[10px] bg-[#1d1d1b] px-5 font-medium text-white hover:bg-[#3a3a37]">Start again</Link>
  </main>
}
