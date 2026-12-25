import assert from "node:assert/strict"
import test from "node:test"
import {covers,facesFor,pick} from "../templates/five/site-css.ts"

const classes=new Set(["page","md:flex"])
test("Only rules that can apply to the page are kept",()=>{
  const {css}=pick(`/* } */:root{--a:url("data:x;{}")}.page{color:red}.page .other{color:blue}.other,.page:not(.gone){margin:0}@media (min-width:1px){.other{top:0}.md\\:flex{display:flex}}@media print{.other{top:0}}@layer a,b;@property --x{syntax:"*"}`,classes)
  assert.equal(css,`:root{--a:url("data:x;{}")}\n.page{color:red}\n.page:not(.gone){margin:0}\n@media (min-width:1px){.md\\:flex{display:flex}}\n@layer a,b;`)
})
test("Animations nobody uses are dropped",()=>{
  const {css}=pick("@keyframes in{to{top:0}}@keyframes in-again{to{top:1px}}.page{animation:in 1s}",classes)
  assert.ok(css.includes("@keyframes in{")&&!css.includes("in-again"))
})
test("One class of :is() is enough, and a used @property stays",()=>{
  const {css}=pick("@property --dot{syntax:\"<length>\"}@property --gone{syntax:\"*\"}.page:is(.page,.print) path{top:var(--dot)}.page:is(.print,.foot){top:0}",classes)
  assert.equal(css,"@property --dot{syntax:\"<length>\"}\n.page:is(.page,.print) path{top:var(--dot)}")
})
test("Font files follow the letters on the page",()=>{
  assert.ok(covers("U+??,U+131","Maya")&&!covers("U+100-2BA","Maya")&&covers("U+100-2BA","Łukasz")&&covers("","x"))
})
test("Two weights in one file are stored once",()=>{
  const face=weight=>`@font-face{font-family:Besley;font-style:normal;font-weight:${weight};src:url(../a.woff2)format("woff2");unicode-range:U+??}`
  const {css,faces}=pick(face(400)+face(700)+`@font-face{font-family:Geist;src:url(b)}.page{--t:"Besley"}`,classes,"http://x/c.css")
  const needed=facesFor(faces,css,"Maya")
  assert.equal(needed.length,1)
  assert.ok(needed[0].text.includes("font-weight:400 700;"))
  assert.equal(needed[0].url,"../a.woff2")
})
