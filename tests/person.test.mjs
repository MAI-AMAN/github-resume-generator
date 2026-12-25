import test from "node:test"
import assert from "node:assert/strict"
import {names,toPerson,toSpan,web} from "../templates/five/person.ts"
import {samples} from "../templates/five/samples.ts"
import {toChart,toItems} from "../templates/five/path-chart.ts"
import {split} from "../templates/five/behaviour.ts"
import {toEvidence} from "../templates/five/evidence.ts"
import {widest} from "../templates/five/widths.ts"
import {toSlides} from "../templates/five/booklet.ts"

test("Dates become spans a chart can draw",()=>{
  const near=(span,from,to)=>{assert.ok(Math.abs(span.from-from)<.01,`from ${span.from}`);to===null?assert.equal(span.to,null):assert.ok(Math.abs(span.to-to)<.01,`to ${span.to}`)}
  near(toSpan("Jun 2023 - Present"),2023.42,null)
  near(toSpan("Jan 2022 – Jun 2022"),2022,2022.5)
  near(toSpan("06/2021 - 09/2021"),2021.42,2021.75)
  near(toSpan("2018 - 2022"),2018,2022.5)
  near(toSpan("2021"),2021,2022)
  assert.equal(toSpan("Last summer"),null)
})

test("A resume project and its repository become one",()=>{
  const {data,draft}=samples.full
  const work=toPerson(data,draft).work
  const same=work.filter(item=>/ledger/i.test(item.title))
  assert.equal(same.length,1)
  assert.equal(same[0].title,"Ledger Diff")
  assert.match(same[0].text,/close the month/)
  assert.equal(same[0].url,"https://github.com/octocat/ledger-diff")
  assert.ok(work.some(item=>item.title==="Monsoon Desk"&&!item.url))
})

test("Hidden projects and unshared contact details stay out",()=>{
  const {data,draft}=samples.full
  const url="https://github.com/octocat/dotfiles"
  const person=toPerson(data,{...draft,share:[],hidden:[url],order:["https://github.com/octocat/tiny-raft"]})
  assert.ok(!JSON.stringify(person).includes("maya@example.org"))
  assert.equal(person.location,undefined)
  assert.ok(!person.work.some(item=>item.url===url))
  assert.equal(person.work[0].title,"tiny-raft")
})

test("A skill only counts where it is named",()=>{
  const entry=text=>({title:"",text})
  assert.ok(names("Go",entry("Built it in Go.")))
  assert.ok(!names("Go",entry("Ready to go, a year ago, at Google")))
  assert.ok(!names("Java",entry("JavaScript only")))
  assert.ok(!names("C",entry("Wrote C++ and C#")))
  assert.ok(names("C++",entry("Wrote C++ daily")))
  assert.ok(names("PostgreSQL",{title:"",text:"",tools:["postgresql"]}))
})

test("Only real web addresses become links",()=>{
  assert.equal(web("example.org/a"),"https://example.org/a")
  assert.equal(web(" http://example.org "),"http://example.org/")
  assert.equal(web("localhost:3000"),"https://localhost:3000/")
  for(const bad of ["","  ","javascript:alert(1)","data:text/html,x",null,undefined]) assert.equal(web(bad),undefined)
  const {data}=samples.github
  const person=toPerson(data,{email:" ",location:" ",linkedin:"linkedin.com/in/maya",share:["email","location"]})
  assert.deepEqual(person.links.map(link=>link.href),["https://github.com/maya-rao-sample","https://linkedin.com/in/maya"])
  assert.equal(person.location,undefined)
})

test("A repository ends at its last push, and the person's own dates win",()=>{
  const {data}=samples.github
  const [repo]=data.projects.featured
  const one=changes=>toPerson({...data,projects:{...data.projects,featured:[{...repo,created_at:"2020-01-01T00:00:00Z",updated_at:"2026-01-01T00:00:00Z",...changes}]}}).work[0].span
  assert.ok(Math.abs(one({pushed_at:"2021-01-01T00:00:00Z"}).to-2021)<.05)
  // A fork can carry a push from before it was made.
  const fork=one({pushed_at:"2019-01-01T00:00:00Z"})
  assert.equal(fork.to,fork.from)
  const own=toPerson({...data,projects:{...data.projects,featured:[repo]}},{entries:{projects:[{title:repo.name,place:"",dates:"2015 - 2016",text:""}]}}).work[0]
  assert.equal(own.span.from,2015)
})

test("Bars and their titles never cover each other",()=>{
  for(const {data,draft} of Object.values(samples)){
    const chart=toChart(toItems(toPerson(data,draft)),2026.9)
    for(const group of chart?.bands??[]) for(const a of group.bars){
      assert.ok(a.left>=0&&a.left+a.width<=100.01,a.title)
      for(const b of group.bars) if(a!==b&&a.row===b.row) assert.ok(a.left+a.width<=b.left||b.left+b.width<=a.left,`${a.title} and ${b.title}`)
    }
  }
  assert.equal(toChart([],2026.9),null)
})

test("Skills that differ only by a sign or a script stay apart",()=>{
  const {data,draft}=samples.many
  const person=toPerson(data,draft)
  assert.deepEqual(person.skills.slice(0,7),["C","C++","C#","日本語","한국어","हिन्दी","Go"])
  assert.equal(person.education[0].place,"Pune University")
  assert.ok(["東京","大阪","C++"].every(title=>person.work.some(item=>item.title===title)))
})

test("Every shown skill has evidence, and only the skill itself is marked",()=>{
  const {data,draft}=samples.full
  const {proven,rest,first}=toEvidence(toPerson(data,draft))
  assert.equal(first.skill,"Go")
  assert.ok(proven.every(({items})=>items.length))
  assert.deepEqual(rest,["Kubernetes","Redis","Terraform","gRPC"])
  assert.deepEqual(split("Go is good, Google is not. Go","Go").filter((_,index)=>index%2),["Go","Go"])
  assert.deepEqual(split("C++ and C","C").filter((_,index)=>index%2),["C"])
})

test("The slides tell everything once and always have a cover and a contact slide",()=>{
  for(const {data,draft} of Object.values(samples)){
    const person=toPerson(data,draft),slides=toSlides(person)
    assert.equal(slides[0].kind,"cover")
    assert.equal(slides.at(-1).kind,"contact")
    assert.equal(new Set(slides.map(slide=>slide.id)).size,slides.length)
    assert.equal(slides.flatMap(slide=>slide.items??[]).length,person.jobs.length+person.work.length+person.education.length+person.awards.length)
    assert.ok(slides.every(slide=>(slide.items?.length??1)>=1&&(slide.items?.length??1)<=4))
  }
})

test("A name breaks only at a space or a joining sign",()=>{
  assert.ok(widest("FSD_PROJECT")<widest("FSDPROJECT"))
  assert.ok(widest("OPENBETTERSWARM")>12)
  assert.equal(widest("Linus Torvalds"),widest("Torvalds"))
})
