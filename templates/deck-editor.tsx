import Image from "next/image"
import {useEffect,useRef,useState} from "react"
import {X} from "lucide-react"
import {fields,crop,fileData,parseProfile,portrait,readProfile,localDraft,type Draft,type Field} from "./deck-data"
import type {PortfolioData} from "@/types/portfolio"

export function DeckEditor({data,initial,finish,close}:{data:PortfolioData,initial?:Draft,finish:(d?:Draft)=>void,close:()=>void}) {
  const {profile,projects}=data
  const dialog=useRef<HTMLDialogElement>(null)
  const [d,set]=useState<Draft>(initial??{
    name:profile.name||profile.username,headline:profile.bio||"",location:profile.location||"",
    email:profile.email||"",linkedin:profile.linkedin_url||""
  })
  const [source,setSource]=useState("")
  const [resume,remember]=useState(initial?.resume)
  const [choices,suggest]=useState<Draft>({})
  const [message,notify]=useState("")
  const [busy,wait]=useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  function merge(text:string) {
    const next=parseProfile(text)
    const updates:Draft={}
    const pending:Draft={}
    for(const key of Object.keys(next) as Field[]) {
      if(!d[key]) updates[key]=next[key]
      else if(d[key]!==next[key]) pending[key]=next[key]
    }
    set(prev=>({...prev,...updates}))
    suggest(pending)
    notify(Object.keys(next).length?"Review the fields below. Existing values are kept unless you choose the imported version.":"No matching headings found. Copy details from the source text below.")
  }
  async function load(file:File,type:string){
    wait(true)
    notify("Reading "+file.name+"…")
    try{
      if(type==="Portrait"){
        const photo=await portrait(file)
        set(prev=>({...prev,photo,x:50,y:50,zoom:1}))
        notify("Adjust the crop below.")
      }else{
        const text=await readProfile(file)
        if(type==="Resume" && /\.pdf$/i.test(file.name)){
          remember(await fileData(file))
        }
        setSource(text)
        merge(text)
        if(type==="Resume" && !/\.pdf$/i.test(file.name)) remember(undefined)
        if(type==="Resume") set(prev=>({...prev,resume:undefined}))
      }
    }catch(error){notify(error instanceof Error?error.message:"Unable to import this file. Paste the text below.")}
    finally{wait(false)}
  }
  async function save(value:Draft|null){
    wait(true)
    try{await localDraft(profile.username,value);finish(value??undefined)}
    catch{notify("Could not save. Check browser storage or remove the PDF.");wait(false)}
  }
  return <dialog ref={dialog} className="deck-editor" aria-label="Personalize Deck" onCancel={event=>{if(busy) event.preventDefault();else close()}}>
    <form onSubmit={event=>{
      event.preventDefault()
      const cleaned={...d}
      for(const key of Object.keys(fields) as Field[]) cleaned[key]=d[key]?.trim()
      if(cleaned.linkedin&&!/^https:\/\/([a-z]+\.)?linkedin\.com\/in\/[^/\s?#]+\/?([?#].*)?$/i.test(cleaned.linkedin)){
        notify("Use a LinkedIn profile URL starting with https://www.linkedin.com/in/")
        dialog.current?.querySelector<HTMLInputElement>('[name=linkedin]')?.focus()
        return
      }
      save(cleaned)
    }}>
      <header><h2>Personalize Deck</h2><button type="button" disabled={busy} onClick={close} aria-label="Close editor"><X/></button></header>
      <fieldset disabled={busy}>
        <p>Everything here is optional and stays in this browser.</p>
        <h3>Import details</h3>
        <p>PDFs need selectable text. For LinkedIn, open your profile and save it as a PDF.</p>
        <div className="deck-files">{["Resume","LinkedIn PDF","Portrait"].map(type=><label key={type}>{type}
          <input type="file" aria-label={type} accept={type==="Portrait"?"image/jpeg,image/png,image/webp":".pdf,.txt"} onChange={e=>{
            const file=e.target.files?.[0]
            if(file) load(file,type)
            e.target.value=""
          }}/>
        </label>)}</div>
        <details><summary>Paste or review source text</summary>
          <textarea aria-label="Source text" rows={8} value={source} onChange={e=>setSource(e.target.value)}/>
          <button type="button" onClick={()=>merge(source)}>Extract details</button>
        </details>
        {resume&&<label><input type="checkbox" checked={!!d.resume} onChange={e=>set({...d,resume:e.target.checked?resume:undefined})}/> Include original PDF as a public download in the exported site</label>}
        {d.photo&&<div className="deck-crop">
          <div><Image src={d.photo} alt="Portrait crop" width={160} height={200} style={crop(d)} unoptimized/></div>
          <section>{(["x","y","zoom"] as const).map((k,i)=><label key={k}>{["Horizontal","Vertical","Zoom"][i]}
            <input type="range" min={i===2?1:0} max={i===2?3:100} step={i===2?.05:1} value={d[k]??(i===2?1:50)} onChange={e=>set({...d,[k]:Number(e.target.value)})}/>
          </label>)}
          <button type="button" onClick={()=>set({...d,photo:undefined,x:50,y:50,zoom:1})}>Remove portrait</button></section>
        </div>}
        <h3>Review your profile</h3>
        <p>Blank fields are hidden. Leave an empty line between jobs, degrees, projects or awards to give each its own card.</p>
        {(Object.keys(fields) as Field[]).map((k,i)=>{
          const props={name:k,value:d[k]??"",onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>set({...d,[k]:e.target.value})}
          return <div key={k}><label>{fields[k]}
            {i<5?<input {...props} type={k==="email"?"email":k==="linkedin"?"url":"text"}/>:<textarea rows={k==="skills"?2:4} {...props}/>}
          </label>
          {choices[k]&&choices[k]!==d[k]&&<details open><summary>Imported alternative</summary>
            <p style={{whiteSpace:"pre-wrap"}}>{choices[k]}</p>
            <button type="button" onClick={()=>{set({...d,[k]:choices[k]});suggest({...choices,[k]:undefined})}}>Use imported {fields[k].toLowerCase()}</button>
            {i>=5&&<button type="button" onClick={()=>{set({...d,[k]:[d[k],choices[k]].join(k==="skills"?", ":"\n\n")});suggest({...choices,[k]:undefined})}}>Keep both</button>}
          </details>}</div>
        })}
        {!!projects?.featured.length&&<><h3>GitHub projects</h3>
          {projects.featured.map(repo=><div key={repo.url}><label><input type="checkbox" checked={!d.hidden?.includes(repo.url)} onChange={e=>set({...d,hidden:e.target.checked?d.hidden?.filter(url=>url!==repo.url):[...d.hidden??[],repo.url]})}/> {repo.name}</label>
            {!d.hidden?.includes(repo.url)&&<input type="text" maxLength={240} aria-label={"Description of "+repo.name} placeholder={repo.description||"What does it do, and for whom?"} value={d.notes?.[repo.url]??""} onChange={e=>set({...d,notes:{...d.notes,[repo.url]:e.target.value}})}/>}
          </div>)}
          <label>First project<select value={d.first??""} onChange={e=>set({...d,first:e.target.value})}><option value="">GitHub order</option>
          {projects.featured.filter(repo=>!d.hidden?.includes(repo.url)).map(repo=><option key={repo.url} value={repo.url}>{repo.name}</option>)}</select></label>
        </>}
        {initial&&<button type="button" onClick={()=>{if(confirm("Remove this browser’s saved Deck edits for @"+profile.username+"?")) save(null)}}>Reset to GitHub</button>}
      </fieldset>
      <footer><span role="status">{message||"Saved locally. Export HTML to publish your edits."}</span><button type="submit" disabled={busy}>Save & preview</button></footer>
    </form>
  </dialog>
}
