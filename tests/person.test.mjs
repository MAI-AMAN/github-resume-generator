import test from "node:test"
import assert from "node:assert/strict"
import {names,toPerson,toSpan,web} from "../templates/five/person.ts"
import {samples} from "../templates/five/samples.ts"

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
