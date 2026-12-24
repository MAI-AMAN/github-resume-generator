"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { PiCheckBold, PiFileText, PiGithubLogo, PiUserSquare, PiXBold } from "react-icons/pi"
import { GitHubLoginButton } from "@/components/auth/github-login-button"
import { UserMenu } from "@/components/auth/user-menu"
import { REPO_URL, SITE_NAME } from "@/lib/config/site"
import { trackEvent } from "@/lib/utils/analytics"
import { githubHandle, githubInText, linkedinUrl } from "@/lib/utils/handles"
import { portfolioPath } from "@/templates/catalog"
import { localDraft, parseProfile, portrait, readProfile, type Draft } from "@/templates/deck-data"
import styles from "./landing.module.css"

type Key = "resume" | "name" | "github" | "linkedin" | "photo"
const order: Key[] = ["resume", "name", "github", "linkedin", "photo"]
const sections = { about: "About", experience: "Experience", projects: "Projects", skills: "Skills", education: "Education", awards: "Achievements" } as const
const sectionKeys = Object.keys(sections) as (keyof typeof sections)[]

export default function LandingPage() {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState({ name: "", github: "", linkedin: "" })
  const [resume, setResume] = useState<{ file: string, details: Draft }>()
  const [photo, setPhoto] = useState<{ file: string, src: string }>()
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({})
  const [busy, setBusy] = useState("")
  const [avatar, setAvatar] = useState("")

  const handle = githubHandle(values.github)
  useEffect(() => {
    if (!handle) return
    const timer = setTimeout(() => setAvatar(`https://github.com/${handle}.png?size=240`), 600)
    return () => clearTimeout(timer)
  }, [handle])

  const fail = (key: Key, message?: string) => setErrors(previous => ({ ...previous, [key]: message }))

  async function addResume(file: File) {
    setBusy("Reading resume…")
    fail("resume")
    try {
      const text = await readProfile(file)
      const details = parseProfile(text)
      setResume({ file: file.name, details })
      // Only fill what the person has not typed themselves.
      const github = githubInText(text)
      setValues(previous => ({
        name: previous.name || details.name || "",
        github: previous.github || github,
        linkedin: previous.linkedin || details.linkedin?.split("/in/")[1] || "",
      }))
      setErrors({})
    } catch (error) {
      setResume(undefined)
      const scanned = error instanceof Error && error.message.startsWith("This scan")
      fail("resume", scanned ? "This PDF is a scanned image. Export it from your editor as a PDF with selectable text."
        : error instanceof Error && /^(Choose|Use) /.test(error.message) ? error.message : "This file could not be opened. Try exporting it as a PDF again.")
    } finally { setBusy("") }
  }

  async function addPhoto(file: File) {
    setBusy("Preparing photo…")
    fail("photo")
    try { setPhoto({ file: file.name, src: await portrait(file) }) }
    catch (error) { fail("photo", error instanceof Error && error.message.startsWith("Use ") ? error.message : "This photo could not be opened. Try a JPG or PNG.") }
    finally { setBusy("") }
  }

  function show(found: Partial<Record<Key, string>>) {
    setErrors(found)
    const first = order.find(key => found[key])
    if (first) form.current?.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus()
    return !!first
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const linkedin = linkedinUrl(values.linkedin)
    if (show({
      resume: resume ? undefined : "Add your resume.",
      name: values.name.trim() ? undefined : "Enter your name.",
      github: handle ? undefined : "Enter a GitHub username, such as octocat.",
      linkedin: linkedin ? undefined : "Enter your LinkedIn ID or profile link.",
    }) || !resume) return

    setBusy("Checking GitHub…")
    try {
      // Only a clear "not found" stops the person. A rate limit or outage does not.
      const found = await fetch(`https://api.github.com/users/${handle}`).catch(() => null)
      if (found?.status === 404) {
        show({ github: `GitHub has no user named ${handle}.` })
        setBusy("")
        return
      }
      const saved = await localDraft(handle)
      await localDraft(handle, {
        ...saved, ...resume.details,
        // A new resume replaces the entries, and contact details start hidden.
        entries: undefined, share: saved?.share ?? [],
        name: values.name.trim(), linkedin,
        ...(photo ? { photo: photo.src, x: 50, y: 50, zoom: 1 } : {}),
      })
    } catch {
      show({ resume: "This browser blocked saving your details. Allow site storage, or leave private browsing." })
      setBusy("")
      return
    }
    trackEvent("portfolio-generation-started")
    router.push(portfolioPath(handle, "details"))
  }

  const text = (key: "name" | "github" | "linkedin", label: string, placeholder: string, autoComplete: string) => (
    <div className={styles.field}>
      <label htmlFor={key}>{label}</label>
      <input id={key} name={key} value={values[key]} placeholder={placeholder} autoComplete={autoComplete}
        autoCapitalize={key === "name" ? "words" : "none"} spellCheck={false}
        aria-invalid={!!errors[key]} aria-describedby={errors[key] ? key + "-error" : undefined}
        onChange={event => { setValues({ ...values, [key]: event.target.value }); fail(key) }}/>
      {errors[key] && <p id={key + "-error"} className={styles.error}>{errors[key]}</p>}
    </div>
  )

  const file = (key: "resume" | "photo", label: string, empty: string, accept: string, chosen: string | undefined, add: (file: File) => void, clear: () => void) => (
    <div className={styles.field}>
      <label htmlFor={key}>{label}</label>
      <div className={styles.file} data-chosen={!!chosen}>
        {chosen ? <PiCheckBold aria-hidden/> : key === "resume" ? <PiFileText aria-hidden/> : <PiUserSquare aria-hidden/>}
        <span>{chosen ?? empty}</span>
        <input id={key} name={key} type="file" accept={accept} disabled={!!busy}
          aria-invalid={!!errors[key]} aria-describedby={errors[key] ? key + "-error" : undefined}
          onChange={event => {
            const picked = event.target.files?.[0]
            if (picked) add(picked)
            event.target.value = ""
          }}/>
        {chosen && <button type="button" disabled={!!busy} aria-label={"Remove " + key} onClick={clear}><PiXBold/></button>}
      </div>
      {errors[key] && <p id={key + "-error"} className={styles.error}>{errors[key]}</p>}
    </div>
  )

  const details = resume?.details
  const found = sectionKeys.filter(key => details?.[key])
  const picture = photo?.src || (handle && avatar)

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <header className={styles.header}>
          <Link href="/">{SITE_NAME}</Link>
          <UserMenu/>
          <GitHubLoginButton className={styles.signin}/>
        </header>

        <form ref={form} className={styles.form} onSubmit={submit} noValidate>
          <h1>Turn your resume into a portfolio website</h1>
          {file("resume", "Resume", "Choose or drop a PDF", ".pdf,.txt", resume?.file, addResume, () => setResume(undefined))}
          {text("name", "Name", "Maya Rao", "name")}
          <div className={styles.pair}>
            {text("github", "GitHub ID", "maya-rao", "off")}
            {text("linkedin", "LinkedIn ID", "maya-rao", "off")}
          </div>
          {file("photo", "Photo (optional)", "Choose or drop a photo", "image/jpeg,image/png,image/webp", photo?.file, addPhoto, () => setPhoto(undefined))}
          <button type="submit" className={styles.submit} disabled={!!busy}>{busy || "Check your details"}</button>
          <p className={styles.note}>Your resume and photo stay in this browser.</p>
          <p className="sr-only" role="status">{busy || (resume ? found.length ? "Resume read. Found " + found.map(key => sections[key]).join(", ") : "Resume read. No sections were recognized." : "")}</p>
        </form>

        <footer className={styles.footer}>
          <a href={REPO_URL}><PiGithubLogo aria-hidden/>Source code</a>
          <a href={`${REPO_URL}/issues`}>Report a problem</a>
          <a href={`${REPO_URL}/blob/main/LICENSE`}>License</a>
        </footer>
      </main>

      <aside className={styles.scene} aria-hidden="true">
        <Image src="/bg.jpg" alt="" fill priority sizes="(max-width: 960px) 100vw, 55vw"/>
        <div className={styles.sheet}>
          <div className={styles.identity}>
            <div className={styles.portrait}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL or GitHub redirect */}
              {picture && <img src={picture} alt="" onError={() => setAvatar("")}/>}
            </div>
            <div>
              <strong data-empty={!values.name.trim()}>{values.name.trim() || "Your name"}</strong>
              {details?.headline ? <p>{details.headline}</p> : <i style={{ width: "62%" }}/>}
            </div>
          </div>
          {resume && !found.length && <p className={styles.nothing}>No section headings were recognized in this resume.</p>}
          {(found.length ? found : resume ? [] : sectionKeys).map((key, index) => (
            <section key={key} data-found={!!details?.[key]}>
              <h2>{sections[key]}</h2>
              {details?.[key] ? <p>{details[key]}</p> : <div>{[94, 100, 58].map((width, line) => <i key={line} style={{ width: width - (index % 4) * 6 + "%" }}/>)}</div>}
            </section>
          ))}
        </div>
      </aside>
    </div>
  )
}
