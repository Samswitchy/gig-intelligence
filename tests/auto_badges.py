"""Synthetic Chrome APIs and search results. No marketplace requests."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.route("**/*",lambda r:r.fulfill(content_type="text/html",body="""
    <article><a href="/artist/create-logo">Logo</a><span>Gig tags: logo, art</span>
    <strong>Rating: 4.9</strong><span>0 orders in queue</span><span>Seller country: Italy</span>
    <button onclick="window.clicked=true">Save</button></article>
    <article><a href="/studio/create-app">Application</a><span class="rating-score">4.5</span>
    <span>(31)</span><a href="/studio">Example Studio</a>
    <span>Level 2</span><a id="price" href="/studio/create-app">From <strong>$30</strong></a>
    <p>Offers video consultations</p><span hidden>Seller country: Spain</span></article>
    <article><a href="/studio/no-data">Unknown</a><span>42 sales</span></article>
    """))
    page.goto("https://www.fiverr.com/search/gigs?query=art")
    page.evaluate("""()=>{
      const attach=Element.prototype.attachShadow
      Element.prototype.attachShadow=function(opts){return attach.call(this,{mode:'open'})}
      window.listeners=new Set()
      window.enabled=false
      window.chips=()=>Array.from(document.querySelectorAll("article div")).flatMap(e=>e.shadowRoot?[e.shadowRoot.textContent]:[])
      window.saved=false
      const gig={url:"https://www.fiverr.com/studio/create-app?ref=card",tags:["ui","app"],seller:{country:"Italy"},queue:0,favorites:7}
      const source={kind:"imported",observedAt:"2026-06-01T00:00:00Z"}
      const gigWorkspaceV1={sessions:[{market:"Fiverr",observations:[{gig,source}]}]}
      chrome.runtime={id:"test",onMessage:{addListener:f=>window.receive=f},sendMessage:async m=>new Promise(resolve=>receive(m,{id:"test",url:location.href,frameId:0},resolve))}
      chrome.storage={local:{get:async()=>({autoBadges:enabled,savedOverlay:saved,gigWorkspaceV1}),onChanged:{
        addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}}}
      chrome.sidePanel={setPanelBehavior:()=>{}}
      chrome.permissions={contains:async()=>true,onRemoved:{addListener:()=>{}}}
      chrome.tabs={onUpdated:{addListener:f=>window.update=f}}
      chrome.scripting={executeScript:async opts=>{window.injected=opts.files[0]}}
    }""")
    page.add_script_tag(path=str(root/"background.js"))
    page.evaluate("update(1,{status:'complete'},{id:1,url:location.href})")
    assert not page.evaluate("!!window.injected")
    page.evaluate("enabled=true;update(1,{status:'complete'},{id:1,url:'https://www.fiverr.com/inbox'})")
    assert not page.evaluate("!!window.injected")
    page.evaluate("update(1,{status:'complete'},{id:1,url:location.href})")
    page.wait_for_function("window.injected==='auto.js'")
    for _ in range(2):
        page.add_script_tag(path=str(root/"auto.js"))
    page.wait_for_function("chips().length===2")
    first, second = page.evaluate("chips()")
    assert all(t in first for t in ["#logo","#art","★ 4.9","In queue 0","Italy"])
    assert "Spain" not in second and "4.5" in second
    assert all(t in second for t in ["31 reviews","Level 2","Example Studio","From $30"])
    assert "Saved" not in second
    assert page.evaluate("!!document.querySelector('#price').nextElementSibling.shadowRoot")
    page.evaluate("saved=true;listeners.forEach(f=>f({savedOverlay:{newValue:true}}))")
    page.wait_for_function("chips()[1].includes('Saved · 2026-06-01')")
    assert all(t in page.evaluate("chips()[1]") for t in ["#ui","In queue 0","Italy","7 favorites"])
    page.evaluate("document.querySelectorAll('article')[1].insertAdjacentHTML('beforeend','<span>2 orders in queue</span>')")
    page.wait_for_function("chips()[1].includes('In queue 2')&&!chips()[1].includes('In queue 0')")
    page.evaluate("saved=false;listeners.forEach(f=>f({savedOverlay:{newValue:false}}))")
    page.wait_for_function("!chips()[1].includes('Saved')")
    page.get_by_text("Save").click()
    assert page.evaluate("clicked")
    page.evaluate("document.querySelector('strong').textContent='Rating: 4.8'")
    page.wait_for_function("chips()[0].includes('4.8')")
    page.evaluate("document.body.append(document.querySelector('article').cloneNode(true))")
    page.wait_for_timeout(300)
    assert page.evaluate("chips().length")==2
    page.evaluate("listeners.forEach(f=>f({hiddenBadgeFields:{newValue:['country','queue']}}))")
    page.wait_for_function("!chips().join('').includes('Italy')&&!chips().join('').includes('queue')")
    page.evaluate("""()=>{
        const card=document.querySelectorAll('article')[1]
        card.insertAdjacentHTML('beforeend','<a id="another" href="/another/second-gig">Second</a>')
    }""")
    page.wait_for_function("chips().length===1")
    page.evaluate("""()=>{
        document.getElementById('another').remove()
        document.querySelector('#price').innerHTML="From <strong>CA$1,200</strong>"
        document.querySelectorAll('article')[1].insertAdjacentHTML('beforeend','<span>0 favorites</span><span>31 listing reviews</span>')
    }""")
    page.wait_for_function("chips().length===2&&chips()[1].includes('CA$1,200')&&chips()[1].includes('0 favorites')&&chips()[1].includes('31 reviews (listing)')")
    page.evaluate("listeners.forEach(f=>f({autoBadges:{newValue:false}}))")
    assert page.evaluate("chips().length")==0
    browser.close()
print("Synthetic automatic badge checks passed")
