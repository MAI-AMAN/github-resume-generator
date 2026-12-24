export const fields = {
  name:"Name", headline:"Headline", location:"Location", email:"Email",
  linkedin:"LinkedIn profile URL", about:"About", experience:"Experience",
  skills:"Skills", projects:"Additional projects", education:"Education", awards:"Achievements & certifications"
}
export type Field = keyof typeof fields
export type Draft = Partial<Record<Field,string>> & {
  photo?:string, x?:number, y?:number, zoom?:number, resume?:string,
  hidden?:string[], first?:string, notes?:Record<string,string>
}

const headings: Partial<Record<Field, RegExp>> = {
  about:/^(about( me)?|profile|objective|(professional |career )?summary)$/i,
  experience:/^((relevant |professional |work |employment |industry |internship )?(experience|history)|employment|internships?)$/i,
  skills:/^((core |technical |top |key |professional )?skills( and tools)?|technologies|competencies|tools)$/i,
  education:/^(education(al background)?|academics?|qualifications)$/i,
  projects:/^((academic |personal |selected |key )?projects?)$/i,
  awards:/^(honors?(&| and )awards|awards|honors|certifications?|achievements?|accomplishments|publications|licenses & certifications)$/i,
}
const dates=/\b(?:19|20)\d{2}\b\s*(?:[-–—]|to)\s*(?:(?:[a-z]{3,9}\.?|\d{1,2}\/)?\s*(?:19|20)\d{2}\b|present|current|now|ongoing)/i
const bullet=/^[•●▪◦*–-]\s*/
// Entries render one card per blank-line block, but PDF text has no blank lines.
// The first entry shows how many title lines sit above each date range.
export function splitEntries(text:string) {
  const lines=text.split("\n")
  const dated=lines.flatMap((line,i)=>dates.test(line)?[i]:[])
  if(dated.length<2||dated[0]>3) return text
  const starts=new Set<number>()
  dated.slice(1).forEach((at,n)=>{
    let start=at
    while(start>dated[n]+1&&at-start<dated[0]&&!bullet.test(lines[start-1])&&!/[.;:,]$/.test(lines[start-1])&&lines[start-1].length<90) start--
    starts.add(start)
  })
  return lines.map((line,i)=>(starts.has(i)?"\n":"")+line).join("\n")
}
const email = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i
const linkedin = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w%.-]+/i
export function parseProfile(text:string) {
  const result:Draft={}
  const address=text.match(email)?.[0]
  const social=text.match(linkedin)?.[0]
  if(address) result.email=address
  if(social) result.linkedin="https://"+social.replace(/^https?:\/\//i,"")
  // LinkedIn exports often put contact and top skills in a sidebar before the name.
  const rows=text.split(/\r?\n/).map(row=>row.trim()).filter(Boolean)
  const summary=rows.findIndex(row=>/^(summary|experience)$/i.test(row))
  if(summary>=3 && /^(contact|top skills)$/i.test(rows[0])) {
    const start=summary-(rows[summary-1].includes(",")?3:2)
    if(start>0) text=[...rows.slice(start,summary),...rows.slice(0,start),...rows.slice(summary)].join("\n")
  }
  let key: Field | "header" | undefined="header"
  const header:string[]=[]
  for (const raw of text.split(/\r?\n/)) {
    const line=raw.trim().replace(/\s+/g," ")
    if(!line || /^page \d+ (of|\/) \d+$/i.test(line)) continue
    const label=line.split(":")[0].trim()
    // "Tools: Go" or "Projects: Built an API" inside a job is a detail, not a new section.
    const detail:boolean=["experience","projects"].includes(key??"")&&/:\s*\S/.test(line)&&/^(tools|technologies|projects?|languages|courses|achievements?|links)$/i.test(label)
    const match:Field|undefined=detail?undefined:(Object.keys(headings) as Field[]).find(k=>headings[k]?.test(label))
    if(match) key=match
    else if(!detail&&/^(contact( information)?|languages|interests|hobbies|references|declaration|personal details|courses|volunteering|recommendations|links)$/i.test(label)) {key=undefined;continue}
    const content=match?line.slice(line.indexOf(":")<0?line.length:line.indexOf(":")+1).trim():line
    if(!content || email.test(content)||linkedin.test(content)||/\+?\d[\d ().-]{8,}\d/.test(content.replace(dates,""))) continue
    if(key==="header") {
      if(!/https?:|github\.com|^(resume|curriculum vitae)$/i.test(content)) header.push(content)
    } else if(key) {
      result[key]=[result[key],content].filter(Boolean).join(key==="skills"?", ":key==="about"?" ":"\n")
    }
  }
  for(const key of ["experience","education"] as const) if(result[key]) result[key]=splitEntries(result[key])
  if(header[0] && header[0].length<65) result.name=header[0]
  if(header[1] && header[1].length<130) result.headline=header[1]
  if(header[2] && header[2].length<80 && header[2].includes(",")) result.location=header[2]
  return result
}

export async function readProfile(file:File) {
  if(file.size>8*1024*1024) throw Error("Choose a document under 8 MB.")
  if(/\.txt$/i.test(file.name)) return file.text()
  if(!/\.pdf$/i.test(file.name)) throw Error("Use a PDF or plain text file.")
  const pdf=await import("pdfjs-dist")
  pdf.GlobalWorkerOptions.workerSrc="/deck-reader.mjs"
  const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true})
  try {
    const doc=await task.promise
    if(doc.numPages>25) throw Error("Use a PDF with up to 25 pages.")
    let text=""
    for(let n=1;n<=doc.numPages;n++){
      const page=await doc.getPage(n)
      const {items}=await page.getTextContent()
      let lastY=0
      for(const item of items) {
        if(!("str" in item)) continue
        const y=item.transform[5]
        if(Math.abs(lastY-y)>4) text+="\n"
        text+=item.str+(item.hasEOL?"\n":" ")
        lastY=y
      }
      text+="\n"
    }
    if(!text.trim()) throw Error("This scan has no readable text. Paste its text below.")
    return text
  } finally { await task.destroy() }
}

export function fileData(file:File) {
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(Error("Could not read the file."))
    reader.readAsDataURL(file)
  })
}

export async function portrait(file:File) {
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>10*1024*1024) throw Error("Use a JPG, PNG or WebP under 10 MB.")
  const image=await createImageBitmap(file)
  try {
    const scale=Math.min(1,1400/Math.max(image.width,image.height))
    const canvas=document.createElement("canvas")
    canvas.width=Math.max(1,Math.round(image.width*scale))
    canvas.height=Math.max(1,Math.round(image.height*scale))
    const ctx=canvas.getContext("2d")!
    ctx.fillStyle="#fffaf0"
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas.toDataURL("image/jpeg",.88)
  } finally {image.close()}
}
export const crop=(d:Draft)=>({
  objectPosition:(d.x??50)+"% "+(d.y??50)+"%",
  transformOrigin:(d.x??50)+"% "+(d.y??50)+"%",
  transform:"scale("+(d.zoom??1)+")"
})

export function localDraft(user:string, value?:Draft|null) {
  return new Promise<Draft|undefined>((resolve,reject)=>{
    const db=indexedDB.open("deck-local",1)
    db.onupgradeneeded=()=>db.result.createObjectStore("profiles")
    db.onerror=()=>reject(db.error)
    db.onsuccess=()=>{
      const tx=db.result.transaction("profiles",value===undefined?"readonly":"readwrite")
      const store=tx.objectStore("profiles")
      const key=user.toLowerCase()
      const request=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key)
      tx.oncomplete=()=>resolve(value===undefined?request.result:value??undefined)
      tx.onabort=()=>reject(tx.error)
      db.result.close()
    }
  })
}
