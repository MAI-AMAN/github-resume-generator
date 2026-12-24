import type { CSSProperties } from "react"
import type { DesignProps } from "."
import type { Work } from "./person"
import { crop } from "../deck-data"
import styles from "./feature.module.css"

type ShapeKind = "disc" | "halfDisc" | "ring" | "bar" | "triangle" | "quarter"

const SHAPES: readonly ShapeKind[] = ["disc", "halfDisc", "ring", "bar", "triangle", "quarter"]
const TONES = ["#d6d6d6", "#bdbdbd", "#8d8d8d", "#5c5c5c"] as const

function hashText(input: string): number {
  const normalized = input.trim().toLowerCase().replace(/[^a-z0-9]/g, "") || input.trim().toLowerCase()
  let h = 0x811c9dc5
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function longestWord(text: string): number {
  return text.split(/[\s-]+/).reduce((max, word) => Math.max(max, word.length), 6)
}

/** Characters on the title's widest line: one line when it is short, about two when it is long. */
function titleMeasure(title: string): number {
  return title.length <= 16 ? Math.max(title.length, 5) : Math.max(longestWord(title), Math.ceil(title.length / 2) + 2)
}

function splitLines(text: string): string[] {
  return text.split("\n").map(line => line.trim()).filter(Boolean)
}

function TextBlocks({ text, className }: { text: string; className?: string }) {
  const items = splitLines(text)
  if (!items.length) return null
  if (items.length === 1) return <p className={className}>{items[0]}</p>
  return (
    <ul className={`${styles.textList} ${className ?? ""}`}>
      {items.map((line, index) => <li key={index}>{line}</li>)}
    </ul>
  )
}

type PosterForm = {
  key: string
  shape: ShapeKind
  cx: number
  size: number
  fill: string
}

function buildForms(tools: string[], title: string, width: number, height: number, tall: boolean): PosterForm[] {
  const source = tools.length > 0 ? tools : [title]
  const count = source.length
  const baseUnit = tall ? width * 0.92 : height * 0.96
  const density = Math.max(1, Math.sqrt(count / 3.2))

  let previousTone = -1
  const forms: PosterForm[] = source.map((label, index) => {
    const h = hashText(label)
    const shape = SHAPES[h % SHAPES.length]

    let cx: number
    let size: number
    if (count === 1) {
      cx = width * (0.42 + ((h % 17) / 100))
      size = baseUnit * 1.12
    } else {
      const t = index / (count - 1)
      const jitter = (((h >>> 4) % 15) - 7) * 0.011
      cx = width * (0.08 + (t + jitter) * 0.84)
      const scale = (0.78 + ((h >>> 8) % 40) / 100) / density
      size = baseUnit * scale
    }

    let toneIndex = count === 1 ? 1 : (index + (h % 3)) % TONES.length
    if (toneIndex === previousTone) toneIndex = (toneIndex + 1) % TONES.length
    previousTone = toneIndex

    return { key: `${index}-${label}`, shape, cx, size, fill: TONES[toneIndex] }
  })

  return forms.sort((a, b) => b.size - a.size)
}

function renderShape(form: PosterForm, baseline: number) {
  const { key, shape, cx, size, fill } = form
  switch (shape) {
    case "disc": {
      const r = size * 0.52
      return <circle key={key} cx={cx} cy={baseline - r} r={r} fill={fill} />
    }
    case "halfDisc": {
      const r = size * 0.64
      return <path key={key} d={`M ${cx - r} ${baseline} A ${r} ${r} 0 0 1 ${cx + r} ${baseline} Z`} fill={fill} />
    }
    case "ring": {
      const outer = size * 0.52
      const inner = outer * 0.5
      const cy = baseline - outer
      return (
        <path
          key={key}
          fillRule="evenodd"
          fill={fill}
          d={`M ${cx - outer} ${cy} a ${outer} ${outer} 0 1 0 ${outer * 2} 0 a ${outer} ${outer} 0 1 0 ${-outer * 2} 0 M ${cx - inner} ${cy} a ${inner} ${inner} 0 1 1 ${inner * 2} 0 a ${inner} ${inner} 0 1 1 ${-inner * 2} 0`}
        />
      )
    }
    case "bar": {
      const w = size * 0.36
      const h = size * 1.18
      return <rect key={key} x={cx - w / 2} y={baseline - h} width={w} height={h} fill={fill} />
    }
    case "triangle": {
      const w = size * 0.96
      const h = size * 0.98
      return <polygon key={key} points={`${cx - w / 2},${baseline} ${cx + w / 2},${baseline} ${cx},${baseline - h}`} fill={fill} />
    }
    case "quarter": {
      const r = size * 0.88
      const x0 = cx - r * 0.45
      return <path key={key} d={`M ${x0} ${baseline} L ${x0} ${baseline - r} A ${r} ${r} 0 0 1 ${x0 + r} ${baseline} Z`} fill={fill} />
    }
  }
}

function PosterSvg({
  tools,
  title,
  width,
  height,
  tall,
  className,
}: {
  tools: string[]
  title: string
  width: number
  height: number
  tall: boolean
  className?: string
}) {
  const baseline = Math.round(height * 0.94)
  const forms = buildForms(tools, title, width, height, tall)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={className}
    >
      <rect width={width} height={height} fill="#f4f4f4" />
      {forms.map(form => renderShape(form, baseline))}
    </svg>
  )
}

function Poster({ work, variant }: { work: Work; variant: "lead" | "second" | "third" }) {
  if (variant === "lead") {
    return (
      <div className={styles.leadPoster}>
        <PosterSvg tools={work.tools} title={work.title} width={1200} height={500} tall={false} className={styles.svgWide} />
        <PosterSvg tools={work.tools} title={work.title} width={420} height={520} tall={true} className={styles.svgTall} />
      </div>
    )
  }
  const dims = variant === "second" ? { width: 680, height: 340 } : { width: 520, height: 260 }
  return (
    <div className={variant === "second" ? styles.secondPoster : styles.thirdPoster}>
      <PosterSvg tools={work.tools} title={work.title} width={dims.width} height={dims.height} tall={false} className={styles.svgFill} />
    </div>
  )
}

function WorkLinks({ work }: { work: Work }) {
  if (!work.live && !work.url) return null
  return (
    <div className={styles.links}>
      {work.live && <a href={work.live} className={styles.link}>Open it</a>}
      {work.url && <a href={work.url} className={styles.link}>Source</a>}
    </div>
  )
}

export function Feature({ person }: DesignProps) {
  const lead = person.work[0]
  const restWork = person.work.slice(1)
  const second = restWork[0]
  const third = restWork[1]
  const plainWork = restWork.slice(2)

  const hasPersonDetails = Boolean(person.photo || person.headline || person.about || !lead)
  const hasCareer = Boolean(person.jobs.length || person.education.length || person.awards.length || person.skills.length)
  const hasContact = Boolean(person.location || person.links.length)

  return (
    <main className={styles.page}>
      {lead && (
        <section className={styles.lead}>
          <div className={styles.wide}>
            <h1
              className={styles.leadHeading}
              style={{ "--longest": titleMeasure(lead.title) } as CSSProperties}
            >
              <span className={styles.leadTitle}>{lead.title}</span>
              {" "}
              <span className={styles.byline}>by {person.name}</span>
            </h1>
          </div>

          <Poster work={lead} variant="lead" />

          {(lead.text || lead.live || lead.url) && (
            <div className={styles.wide}>
              <div className={styles.leadFooter}>
                <TextBlocks text={lead.text} className={styles.leadText} />
                <WorkLinks work={lead} />
              </div>
            </div>
          )}
        </section>
      )}

      {hasPersonDetails && (
        <section className={styles.person}>
          <div className={styles.narrow}>
            {!lead && (
              <h1
                className={styles.leadTitle}
                style={{ "--longest": titleMeasure(person.name) } as CSSProperties}
              >
                {person.name}
              </h1>
            )}
            <div className={person.photo ? styles.personWithPhoto : styles.personTextOnly}>
              {person.photo && (
                <div className={styles.photoBox}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={person.photo.src}
                    alt={person.name}
                    className={styles.photo}
                    style={crop(person.photo)}
                  />
                </div>
              )}
              <div className={styles.personCopy}>
                {person.headline && <h2 className={styles.headline}>{person.headline}</h2>}
                {person.about && <TextBlocks text={person.about} className={`${styles.about} ${!person.photo && !person.headline && person.about.length < 200 ? styles.aboutAlone : ""}`} />}
              </div>
            </div>
          </div>
        </section>
      )}

      {restWork.length > 0 && (
        <section className={styles.section}>
          <div className={styles.wide}>
            <h2 className={styles.sectionHeading}>Work</h2>

            <div className={styles.workPair}>
            {second && (
              <article className={styles.workSecond}>
                <Poster work={second} variant="second" />
                <h3 className={styles.secondTitle}>{second.title}</h3>
                {second.text && <TextBlocks text={second.text} className={styles.body} />}
                <WorkLinks work={second} />
              </article>
            )}

            {third && (
              <article className={styles.workThird}>
                <Poster work={third} variant="third" />
                <h3 className={styles.thirdTitle}>{third.title}</h3>
                {third.text && <TextBlocks text={third.text} className={styles.body} />}
                <WorkLinks work={third} />
              </article>
            )}

            </div>

            {plainWork.length > 0 && (
              <ul className={styles.workRows}>
                {plainWork.map((item, index) => (
                  <li key={`${item.title}-${index}`} className={styles.workRow}>
                    <div className={styles.workRowMain}>
                      <h3 className={styles.rowTitle}>{item.title}</h3>
                      {item.text && <TextBlocks text={item.text} className={styles.rowText} />}
                    </div>
                    <WorkLinks work={item} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {hasCareer && (
        <section className={styles.section}>
          <div className={styles.wide}>
            <div className={styles.careerStack}>
              {person.jobs.length > 0 && (
                <div className={styles.twoCol}>
                  <h2 className={styles.colLabel}>Experience</h2>
                  <ul className={styles.entryList}>
                    {person.jobs.map((job, index) => (
                      <li key={`${job.title}-${index}`} className={styles.entry}>
                        <div className={styles.entryHead}>
                          {job.title && <h3 className={styles.entryTitle}>{job.title}</h3>}
                          {(job.place || job.dates) && (
                            <p className={styles.entryMeta}>
                              {[job.place, job.dates].filter(Boolean).join(", ")}
                            </p>
                          )}
                        </div>
                        {job.text && <TextBlocks text={job.text} className={styles.body} />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {person.education.length > 0 && (
                <div className={styles.twoCol}>
                  <h2 className={styles.colLabel}>Education</h2>
                  <ul className={styles.entryList}>
                    {person.education.map((edu, index) => (
                      <li key={`${edu.title}-${index}`} className={styles.entry}>
                        <div className={styles.entryHead}>
                          {edu.title && <h3 className={styles.entryTitle}>{edu.title}</h3>}
                          {(edu.place || edu.dates) && (
                            <p className={styles.entryMeta}>
                              {[edu.place, edu.dates].filter(Boolean).join(", ")}
                            </p>
                          )}
                        </div>
                        {edu.text && <TextBlocks text={edu.text} className={styles.body} />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {person.awards.length > 0 && (
                <div className={styles.twoCol}>
                  <h2 className={styles.colLabel}>Awards</h2>
                  <ul className={styles.entryList}>
                    {person.awards.map((award, index) => (
                      <li key={`${award.title}-${index}`} className={styles.entry}>
                        <div className={styles.entryHead}>
                          {award.title && <h3 className={styles.entryTitle}>{award.title}</h3>}
                          {(award.place || award.dates) && (
                            <p className={styles.entryMeta}>
                              {[award.place, award.dates].filter(Boolean).join(", ")}
                            </p>
                          )}
                        </div>
                        {award.text && <TextBlocks text={award.text} className={styles.body} />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {person.skills.length > 0 && (
                <div className={styles.twoCol}>
                  <h2 className={styles.colLabel}>Skills</h2>
                  <p className={styles.body}>{person.skills.join(", ")}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {hasContact && (
        <section className={styles.section}>
          <div className={styles.wide}>
            <div className={styles.twoCol}>
              <h2 className={styles.colLabel}>Contact</h2>
              <div className={styles.contactBody}>
                {person.location && <p className={styles.contactLocation}>{person.location}</p>}
                {person.links.length > 0 && (
                  <ul className={styles.contactList}>
                    {person.links.map(link => (
                      <li key={`${link.label}-${link.href}`}>
                        <a href={link.href} className={styles.contactRow}>
                          <span className={styles.contactKind}>{link.label}</span>
                          <span className={styles.contactValue}>{link.text}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
