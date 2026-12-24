import test from "node:test"
import assert from "node:assert/strict"
import {githubHandle,githubInText,linkedinUrl} from "../lib/utils/handles.ts"

test("GitHub IDs work as a name, a handle or a link",()=>{
  for(const value of ["octocat"," @octocat ","github.com/octocat","https://www.github.com/octocat/?tab=repositories"]) assert.equal(githubHandle(value),"octocat")
  for(const value of ["","-bad","two words","a--b","https://example.com/octocat"]) assert.equal(githubHandle(value),"")
})

test("LinkedIn IDs work as an ID or a link",()=>{
  for(const value of ["maya-sample","in/maya-sample","linkedin.com/in/maya-sample/","https://in.linkedin.com/in/maya-sample?trk=x"]) assert.equal(linkedinUrl(value),"https://www.linkedin.com/in/maya-sample")
  for(const value of ["","a","https://example.com/in/maya","two words"]) assert.equal(linkedinUrl(value),"")
})

test("Resume text gives a profile, not a project link",()=>{
  assert.equal(githubInText("Code: github.com/other/project\nhttps://github.com/maya-sample | Pune"),"maya-sample")
  assert.equal(githubInText("github.com/other/project"),"")
})
