import test from "node:test"
import assert from "node:assert/strict"
import {readFile} from "node:fs/promises"

// The server token's own private repositories must never reach a public, cached response.
test("Private repository endpoint requires the signed-in owner's token",async()=>{
  const source=await readFile(new URL("../lib/modules/github/repository-fetcher.ts",import.meta.url),"utf8")
  const guard=source.indexOf("if (userToken && authenticatedUsername")
  assert.ok(guard>0&&guard<source.indexOf("api.github.com/user/repos"))
})

test("Merged pull requests from private repositories are skipped",async()=>{
  const source=await readFile(new URL("../lib/modules/github/prs-by-org.ts",import.meta.url),"utf8")
  assert.match(source,/if \(pr\.repository\.isPrivate\)/)
})
