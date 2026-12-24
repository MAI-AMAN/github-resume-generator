import test from "node:test"
import assert from "node:assert/strict"
import {fromEntries,toEntries} from "../templates/entries.ts"

test("Jobs split into role, company, dates and joined-up text",()=>{
  const [first,second]=toEntries("Backend Engineer Jun 2023 – Present\nNorthwind Pay\n• Moved settlement jobs to a queue and\ncut failed runs by half.\n• Led two launches.\n\nBlue Harbor\nSoftware Intern\nJan 2022 - May 2023","experience")
  assert.deepEqual(first,{title:"Backend Engineer",place:"Northwind Pay",dates:"Jun 2023 – Present",text:"Moved settlement jobs to a queue and cut failed runs by half.\nLed two launches."})
  assert.deepEqual(second,{title:"Software Intern",place:"Blue Harbor",dates:"Jan 2022 - May 2023",text:""})
})

test("Education puts the degree first",()=>{
  assert.deepEqual(toEntries("Pune University\nB.E. Computer Engineering, 2018 - 2022","education"),[{title:"B.E. Computer Engineering",place:"Pune University",dates:"2018 - 2022",text:""}])
})

test("Projects without dates still separate",()=>{
  const list=toEntries("Ledger Diff | Go, SQL\n• Compares two ledgers and explains each mismatch.\nRoute Kit\n• Plans delivery routes.","projects")
  assert.deepEqual(list.map(entry=>[entry.title,entry.place]),[["Ledger Diff","Go, SQL"],["Route Kit",""]])
  assert.equal(toEntries("Ledger Diff: compares two ledgers for a team.","projects")[0].text,"Compares two ledgers for a team.")
})

test("Each award is its own entry, and nothing gives nothing",()=>{
  assert.equal(toEntries("• First prize, Pune Hackathon (2024)\n• Paper on queue\ndesign","awards").length,2)
  assert.equal(toEntries("• First prize, Pune Hackathon (2024)","awards")[0].dates,"2024")
  assert.deepEqual(toEntries("","awards"),[])
})

test("Plain text keeps one block for each entry",()=>{
  assert.equal(fromEntries([{title:"A",place:"",dates:"2024",text:"One\n\nTwo"},{title:"",place:"",dates:"",text:""},{title:"B",place:"C",dates:"",text:""}]),"A\n2024\nOne\nTwo\n\nB\nC")
})

test("A role and company on one line are separated",()=>{
  const [entry]=toEntries("Backend Engineer, Northwind Pay\nJun 2023 - Present\n\nIntern, Blue Harbor\n2022 - 2023","experience")
  assert.deepEqual([entry.title,entry.place],["Backend Engineer","Northwind Pay"])
})

test("Labels, single years, symbol bullets and dates inside a sentence",()=>{
  assert.deepEqual(toEntries("Company Name: Blue Harbor\nDuration: 3 months\nRole: Developer\nResponsibilities:\n• Wrote reports.","experience"),[{title:"Developer",place:"Blue Harbor",dates:"3 months",text:"Wrote reports."}])
  assert.deepEqual(toEntries("Pune University\nB.E. Design 2019 – 2023\nHill School\nClass XII, 89% 2019","education").map(entry=>[entry.title,entry.place,entry.dates]),[["B.E. Design","Pune University","2019 – 2023"],["Class XII, 89%","Hill School","2019"]])
  for(const mark of ["\uf0b7","\u0088"]) assert.equal(toEntries(mark+" First prize","awards")[0].title,"First prize")
  assert.equal(toEntries("Course A (Mar 2025); Course B (Nov 2025)","awards")[0].title,"Course A (Mar 2025); Course B (Nov 2025)")
})
