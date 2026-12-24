/** Accepts "octocat", "@octocat" or a github.com link. Returns "" when it is not a valid username. */
export function githubHandle(value: string) {
  const name = value.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0]
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name) ? name : ""
}

/** Accepts a LinkedIn ID or profile link. Returns the full link, or "" when it is not one. */
export function linkedinUrl(value: string) {
  const id = value.trim().replace(/^(https?:\/\/)?([a-z]+\.)?linkedin\.com\//i, "").replace(/^\/?in\//i, "").replace(/^@/, "").split(/[/?#]/)[0]
  return /^[\p{L}\p{N}%_-]{3,100}$/u.test(id) ? "https://www.linkedin.com/in/" + id : ""
}

/** Finds the person's own profile in resume text, so github.com/name counts and github.com/name/repo does not. */
export function githubInText(text: string) {
  const match = text.match(/github\.com\/([a-z\d-]{1,39})(?![a-z\d-]|\/[a-z\d])/i)
  return match ? githubHandle(match[1]) : ""
}
