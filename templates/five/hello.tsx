import type { CSSProperties } from "react"
import { crop } from "../deck-data"
import type { DesignProps } from "."
import type { Person } from "./person"
import styles from "./hello.module.css"

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)

function linkText(link: Person["links"][number], fullAddress = false) {
  if (link.label === "Email" || link.label === "Website") return link.text
  if (fullAddress) return link.href.replace(/^https?:\/\/(www\.)?|\/$/g, "")
  return link.label
}

function statementClass(statement: string, hasPhoto: boolean) {
  const length = statement.length
  const tier =
    length < 80
      ? hasPhoto
        ? styles.statementShortPhoto
        : styles.statementShortWide
      : length > 400
        ? hasPhoto
          ? styles.statementLongPhoto
          : styles.statementLongWide
        : hasPhoto
          ? styles.statementMediumPhoto
          : styles.statementMediumWide

  return `${styles.statement} ${tier}`
}

function longestToken(text: string) {
  return text.split(/\s+/).reduce((max, word) => Math.max(max, word.length), 0)
}

function joinParts(...parts: (string | undefined)[]) {
  return parts.map(part => part?.trim()).filter(Boolean).join(", ")
}

export function Hello({ person }: DesignProps) {
  const statement = person.about || person.headline || person.name
  const statementIsName = !person.about && !person.headline
  const longestWord = longestToken(statement)
  const statementStyle =
    longestWord >= 18
      ? ({ "--word-len": longestWord } as CSSProperties)
      : undefined

  const currentJobs = person.jobs.filter(job => job.span?.to === null)
  const earlierJobs = person.jobs.filter(job => job.span?.to !== null)
  const primaryLink = person.links[0]
  const primaryText = primaryLink ? linkText(primaryLink, true) : ""
  const closingLong = primaryText.length > 28 || longestToken(primaryText) > 18

  return (
    <main className={`${styles.page} ${person.photo ? styles.withPhoto : styles.noPhoto}`}>
      {person.photo && (
        <div className={styles.photoColumn}>
          <div className={styles.photoFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={person.photo.src}
              alt={person.name}
              className={styles.photo}
              style={crop(person.photo)}
            />
          </div>
        </div>
      )}

      <div className={styles.letterColumn}>
        <header className={styles.hero}>
          {(!statementIsName || person.location) && (
            <p className={styles.byline}>
              {!statementIsName && <strong className={styles.bylineName}>{person.name}</strong>}
              {!statementIsName && person.location && <span className={styles.bylineLocation}>, {person.location}</span>}
              {statementIsName && person.location && <span className={styles.bylineLocation}>{person.location}</span>}
            </p>
          )}

          <h1
            className={`${statementClass(statement, Boolean(person.photo))} ${longestWord >= 18 ? styles.statementWordGuard : ""}`}
            style={statementStyle}
          >
            {statement}
          </h1>

          {person.links.length > 0 && (
            <nav className={styles.contactNav} aria-label="Contact">
              {person.links.map(link => (
                <a key={link.label + link.href} href={link.href} className={styles.contactLink}>
                  {linkText(link)}
                </a>
              ))}
            </nav>
          )}
        </header>

        <div className={styles.letterBody}>
          {currentJobs.length > 0 && (
            <section className={styles.section} aria-labelledby="hello-now">
              <h2 id="hello-now" className={styles.sectionHeading}>
                Now
              </h2>
              <ul className={styles.entryList}>
                {currentJobs.map((job, index) => {
                  const paragraphs = lines(job.text)
                  const heading = joinParts(job.title, job.place)
                  return (
                    <li key={`${job.title}-${job.place}-${index}`} className={styles.nowEntry}>
                      {heading && <p className={styles.nowRole}>{heading}</p>}
                      {job.dates && <p className={styles.meta}>{job.dates}</p>}
                      {paragraphs.map((paragraph, pIndex) => (
                        <p key={pIndex} className={styles.nowProse}>
                          {paragraph}
                        </p>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {earlierJobs.length > 0 && (
            <section className={styles.section} aria-labelledby="hello-experience">
              <h2 id="hello-experience" className={styles.sectionHeading}>
                Experience
              </h2>
              <ul className={styles.entryList}>
                {earlierJobs.map((job, index) => {
                  const paragraphs = lines(job.text)
                  const heading = joinParts(job.title, job.place)
                  return (
                    <li key={`${job.title}-${job.place}-${index}`} className={styles.entry}>
                      {heading && <p className={styles.entryTitle}>{heading}</p>}
                      {job.dates && <p className={styles.meta}>{job.dates}</p>}
                      {paragraphs.map((paragraph, pIndex) => (
                        <p key={pIndex} className={styles.prose}>
                          {paragraph}
                        </p>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {person.work.length > 0 && (
            <section className={styles.section} aria-labelledby="hello-work">
              <h2 id="hello-work" className={styles.sectionHeading}>
                Work
              </h2>
              <ul className={styles.workList}>
                {person.work.map((item, index) => {
                  const paragraphs = lines(item.text)
                  const href = item.url ?? item.live
                  const titleNode = href ? (
                    <a href={href} className={styles.workLink}>
                      {item.title}
                    </a>
                  ) : (
                    <span className={styles.workTitle}>{item.title}</span>
                  )

                  return (
                    <li key={`${item.title}-${index}`} className={styles.workItem}>
                      <p className={styles.prose}>
                        {titleNode}
                        {paragraphs[0] ? ` ${paragraphs[0]}` : ""}
                      </p>
                      {paragraphs.slice(1).map((paragraph, pIndex) => (
                        <p key={pIndex} className={styles.prose}>
                          {paragraph}
                        </p>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {person.education.length > 0 && (
            <section className={styles.section} aria-labelledby="hello-education">
              <h2 id="hello-education" className={styles.sectionHeading}>
                Education
              </h2>
              <ul className={styles.entryList}>
                {person.education.map((edu, index) => {
                  const paragraphs = lines(edu.text)
                  const heading = joinParts(edu.title, edu.place)
                  return (
                    <li key={`${edu.title}-${edu.place}-${index}`} className={styles.entry}>
                      {heading && <p className={styles.entryTitle}>{heading}</p>}
                      {edu.dates && <p className={styles.meta}>{edu.dates}</p>}
                      {paragraphs.map((paragraph, pIndex) => (
                        <p key={pIndex} className={styles.prose}>
                          {paragraph}
                        </p>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {person.awards.length > 0 && (
            <section className={styles.section} aria-labelledby="hello-awards">
              <h2 id="hello-awards" className={styles.sectionHeading}>
                Awards
              </h2>
              <ul className={styles.entryList}>
                {person.awards.map((award, index) => {
                  const paragraphs = lines(award.text)
                  const heading = joinParts(award.title, award.place)
                  return (
                    <li key={`${award.title}-${index}`} className={styles.entry}>
                      {heading && <p className={styles.entryTitle}>{heading}</p>}
                      {award.dates && <p className={styles.meta}>{award.dates}</p>}
                      {paragraphs.map((paragraph, pIndex) => (
                        <p key={pIndex} className={styles.prose}>
                          {paragraph}
                        </p>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <footer className={styles.closing}>
            {primaryLink && (
              <a
                href={primaryLink.href}
                className={`${styles.closingLink} ${closingLong ? styles.closingLinkLong : ""}`}
              >
                {primaryText}
              </a>
            )}
            <p className={styles.signature}>{person.name}</p>
          </footer>
        </div>
      </div>
    </main>
  )
}
