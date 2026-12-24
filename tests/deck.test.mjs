import test from "node:test"
import assert from "node:assert/strict"
import {parseProfile,splitEntries} from "../templates/deck-data.ts"

test("Empty imports leave all fields unset",()=>{
  assert.deepEqual(parseProfile(""),{})
})

test("Resume recognizes dates and separates professional fields",()=>{
  const data=parseProfile("Alex Sample\nEngineer\nPortland, OR\nalex@example.org\nSummary\nI build tools.\nExperience\nDesigner\n2021 - 2024\nSkills: CSS, HTML\nEducation\nCollege\nCertifications\nCredential")
  assert.equal(data.name,"Alex Sample")
  assert.equal(data.email,"alex@example.org")
  assert.equal(data.experience,"Designer\n2021 - 2024")
  assert.equal(data.skills,"CSS, HTML")
  assert.equal(data.education,"College")
  assert.equal(data.awards,"Credential")
})

test("LinkedIn sidebar is separate from the name and summary",()=>{
  const data=parseProfile("Contact\nlinkedin.com/in/alex\nTop Skills\nCSS\nDesign\nAlex Sample\nEngineer\nLondon, UK\nSummary\nI build things.\nExperience\nSample Inc.")
  assert.equal(data.name,"Alex Sample")
  assert.equal(data.skills,"CSS, Design")
  assert.equal(data.linkedin,"https://linkedin.com/in/alex")
  assert.equal(data.about,"I build things.")
})

test("Imported jobs become separate entries, with one or two title lines",()=>{
  const one=parseProfile("Alex Sample\nEngineer\nExperience\nEngineer, Harbor\nJan 2023 - Present\n• Built tools\nAnalyst, Northline\n2020 – 2022\n• Wrote reports").experience
  assert.deepEqual(one.split("\n\n").map(e=>e.split("\n")[0]),["Engineer, Harbor","Analyst, Northline"])
  const two=parseProfile("Alex Sample\nEngineer\nExperience\nHarbor\nEngineer\nJanuary 2023 - Present (2 years)\nLed a team.\nNorthline\nAnalyst\nMarch 2020 - May 2022 (2 years)").experience
  assert.deepEqual(two.split("\n\n").map(e=>e.split("\n")[0]),["Harbor","Northline"])
  const inline=parseProfile("Alex Sample\nEngineer\nExperience\nEngineer, Harbor 2023 - Present\n• Built tools\nAnalyst 2020 - 2022").experience
  assert.equal(inline.split("\n\n").length,2)
})

test("A section without clear dates is left as it was",()=>{
  assert.equal(splitEntries("Engineer\nBuilt things in 2021\nMore"),"Engineer\nBuilt things in 2021\nMore")
})

test("Title lines with years, detail labels and http links survive import",()=>{
  const data=parseProfile("Alex Sample\nEngineer\nhttp://www.linkedin.com/in/alex\nCall 98765 43210\nExperience\nSenior Engineer (2021 - 2024)\nAcme Corp\nTools: Go, Docker\nSkills: CSS")
  assert.equal(data.experience,"Senior Engineer (2021 - 2024)\nAcme Corp\nTools: Go, Docker")
  assert.equal(data.skills,"CSS")
  assert.equal(data.linkedin,"https://www.linkedin.com/in/alex")
  assert.ok(!JSON.stringify(data).includes("98765"))
})

test("Skill groups, common headings and contact lines are read correctly",()=>{
  const data=parseProfile("Maya Rao\nMobile Number: 90000\nAddress: 4 Hill Road\nPune - 411001\nLinkedIn: https://www.linkedin.com/in/maya-rao\nCareer Objective\nI build tools.\nEducation Qualification\nPune University\nTechnical Skills\nLanguages: Python, SQL\nVersion Control: Git\nAchievements & Certifications\nFirst prize\nCo-Curricular Activities\nChess")
  assert.equal(data.name,"Maya Rao")
  assert.equal(data.headline,undefined)
  assert.equal(data.about,"I build tools.")
  assert.equal(data.education,"Pune University")
  assert.equal(data.skills,"Python, SQL, Git")
  assert.equal(data.awards,"First prize")
  assert.equal(parseProfile("Skills\nGo\nLanguages: English, Hindi").skills,"Go")
})
