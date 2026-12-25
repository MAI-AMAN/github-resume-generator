// The exported document contains only rendered profile content and a fixed carousel script.
async function dataUrl(url:string) {
  const response=await fetch(url)
  if(!response.ok) throw Error("Could not load "+url)
  const blob=await response.blob()
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// Embed the page font so the file looks the same offline and on any host.
async function pageFonts(family:string) {
  const first=family.split(",")[0].replace(/["']/g,"").trim()
  const faces=Array.from(document.styleSheets).flatMap(sheet=>{
    try{return Array.from(sheet.cssRules).filter(rule=>rule instanceof CSSFontFaceRule).map(rule=>({rule,base:sheet.href||location.href}))}
    catch{return []}
  }).filter(({rule})=>rule.style.getPropertyValue("font-family").replace(/["']/g,"").trim()===first)
  const css=await Promise.all(faces.map(async({rule,base})=>{
    const src=rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/)?.[1]
    // Latin subsets only: the others triple the file size.
    if(!src||!/U\+0{0,4}(-|,|$)|U\+0?100-/i.test(rule.style.getPropertyValue("unicode-range")||"U+0")) return ""
    return rule.cssText.replace(/src:[^;]+;/,`src: url(${await dataUrl(new URL(src,base).href)}) format("woff2");`)
  }))
  return css.join("\n")
}

export async function downloadDeck(user:string) {
  const page=document.querySelector<HTMLElement>("main.deck")!.cloneNode(true) as HTMLElement
  page.querySelectorAll(".deck-actions,.deck-baseline a[href='/'],dialog,script,link").forEach(el=>el.remove())
  page.querySelectorAll("img").forEach(el=>el.loading="eager")
  const styles=Array.from(document.styleSheets).flatMap(sheet=>{
    try{return Array.from(sheet.cssRules).map(rule=>rule.cssText).filter(text=>!text.startsWith("@font-face"))}
    catch{return []}
  }).join("\n")
  const family=getComputedStyle(document.querySelector("main.deck")!).fontFamily
  const fonts=await pageFonts(family).catch(()=>"")
  const doc=document.implementation.createHTMLDocument(user+" — Portfolio")
  doc.documentElement.lang="en"
  doc.head.insertAdjacentHTML("afterbegin",'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
  const style=doc.createElement("style")
  style.textContent=fonts+styles+"\nbody,main.deck{font-family:"+family+",Arial,sans-serif}body{margin:0}.deck [hidden]{display:none!important}"
  doc.head.append(style)
  doc.body.append(page)
  const script=doc.createElement("script")
  script.textContent=`
  const cards=[...document.querySelectorAll('.deck-stack article')]
  const buttons=[...document.querySelectorAll('.deck-list button')]
  let index=cards.findIndex(card=>!card.hidden)
  function show(i){
    index=(i+cards.length)%cards.length
    cards.forEach((card,j)=>{card.hidden=index!==j;buttons[j].setAttribute('aria-pressed',String(index===j))})
    const counter=document.querySelector('.deck-turn span')
    if(counter)counter.textContent=(index+1)+' / '+cards.length
  }
  buttons.forEach((button,i)=>button.onclick=()=>{show(i);if(innerWidth<=820)document.querySelector('.deck-stage').scrollIntoView()})
  document.querySelectorAll('.deck-turn button').forEach((button,i)=>button.onclick=()=>show(index+(i?1:-1)))
  const stage=document.querySelector('.deck-stage')
  if(stage){
    stage.onkeydown=e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)}
    let start
    stage.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
    stage.ontouchcancel=()=>{start=null}
    stage.ontouchend=e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX;if(Math.abs(dx)>Math.max(52,Math.abs(e.changedTouches[0].clientY-start.clientY)))show(index+(dx<0?1:-1))}
  }`
  doc.body.append(script)
  const link=document.createElement("a")
  link.href=URL.createObjectURL(new Blob(["<!doctype html>",doc.documentElement.outerHTML],{type:"text/html;charset=utf-8"}))
  link.download="index.html"
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
