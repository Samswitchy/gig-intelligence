"""Production panel, serialized reader, worker and overlay. All URLs are intercepted."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

dist = Path(__file__).resolve().parents[1] / "dist"
gig = "https://www.fiverr.com/studio/create-app"
search = "https://www.fiverr.com/search/gigs?query=app"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    panel, detail, results = [browser.new_page() for _ in range(3)]
    panel.set_viewport_size({"width":360,"height":800})
    panel.set_default_timeout(9000)
    results.set_default_timeout(9000)
    detail.route("**/*", lambda r:r.fulfill(content_type="text/html",body="""
    <main><header><h1>Make an app</h1></header>
    <section class="related-tags"><a>flutter</a><a>android</a><a hidden>ignore</a></section>
    <div class="seller-card"><dl><dt>From</dt><dd>India</dd></dl></div>
    <span data-testid="orders-in-queue">0 orders in queue</span>
    <span data-testid="gig-favorites">624</span>
    <aside><span class="collect-count">999</span></aside></main>"""))
    detail.goto(gig)
    results.route("**/*", lambda r:r.fulfill(content_type="text/html",body="""
    <article><a href="/studio/create-app?ref=card">Make an app</a><span>From $40</span></article>
    <article><a href="/studio/create-site">Make a site</a><span>From $50</span></article>"""))
    results.goto(search)
    results.evaluate("""()=>{
      const attach=Element.prototype.attachShadow
      Element.prototype.attachShadow=function(){return attach.call(this,{mode:"open"})}
      window.chips=()=>Array.from(document.querySelectorAll('article div')).filter(e=>e.shadowRoot).map(e=>e.shadowRoot.textContent)
      const event={addListener:()=>{},removeListener:()=>{}}
      window.settings={autoBadges:true}
      chrome.storage={local:{get:async()=>settings,onChanged:{addListener:f=>window.changed=f}}}
      chrome.runtime={id:'test',onConnect:{addListener:f=>window.connected=f},onMessage:{addListener:f=>window.receive=f},
        sendMessage:m=>new Promise(resolve=>receive(m,{id:'test',url:location.href,frameId:0},resolve))}
      chrome.permissions={onRemoved:event};chrome.tabs={onUpdated:event};chrome.sidePanel={setPanelBehavior:()=>{}}
    }""")
    for file in ["background.js","auto.js"]:
        results.add_script_tag(path=str(dist/file))
    panel.route("**/*",lambda r:r.fulfill(path=dist/r.request.url.split("/")[-1]) if r.request.url.endswith("index.html") else r.fulfill(path=dist/"assets"/r.request.url.split("/")[-1]) if "/assets/" in r.request.url else r.abort())
    results.evaluate("""()=>document.querySelector("article").insertAdjacentHTML("beforeend",'<div id="native"><div class="gig-tags"><a>design</a></div><span>9 orders in queue</span><span>1,005 favorites</span><span>Seller country: Canada</span></div>')""")
    results.wait_for_function("chips().length===1")
    native=results.evaluate("chips()[0]")
    assert all(t in native for t in ["#design","Canada","In queue 9","1005 favorites"]),native
    results.evaluate("document.querySelector('#native').remove()")
    results.wait_for_function("chips().length===0")
    panel.add_init_script("""(()=>{
      window.currentUrl="https://www.fiverr.com/studio/create-app"
      window.state={autoBadges:true}
      const event=()=>{const set=new Set();return {addListener:f=>set.add(f),removeListener:f=>set.delete(f),fire:(...args)=>set.forEach(f=>f(...args))}}
      chrome.permissions={contains:async()=>true,onRemoved:event()}
      chrome.tabs={query:async()=>[{id:8,url:currentUrl,active:true,status:'complete'}],onActivated:event(),onUpdated:event(),
        connect:()=>({postMessage:entries=>window.sent=entries,disconnect:()=>window.closedPort=true,onDisconnect:event()})}
      chrome.scripting={executeScript:async({func,args})=>{window.payload=[func.toString(),args];return [{result:window.observation}]}}
      chrome.storage={local:{get:async()=>state,onChanged:event(),set:async data=>{
        Object.assign(state,data); chrome.storage.local.onChanged.fire(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{newValue:v}])))
      }}}
    })()""")
    panel.goto("https://panel.example/index.html")
    toggle=panel.get_by_role("switch",name="Use gig pages I open")
    toggle.check()
    panel.wait_for_function("window.payload?.[1]?.[4]===true")
    fn,args=panel.evaluate("payload")
    item=detail.evaluate("args=>("+fn+")(...args)",args)
    assert item and "999 favorites" not in item["lines"],item
    detail.evaluate("""()=>document.head.insertAdjacentHTML("beforeend",'<link rel="canonical" href="/studio/different-gig">')""")
    assert detail.evaluate("args=>("+fn+")(...args)",args) is None
    panel.evaluate("item=>{window.observation=item;chrome.tabs.onActivated.fire()}",item)
    expect(panel.get_by_text("1 gigs in memory",exact=False)).to_be_visible()
    assert not panel.evaluate("state.gigWorkspaceV1.sessions.length")
    panel.evaluate("url=>{window.currentUrl=url;chrome.tabs.onActivated.fire()}",search)
    panel.wait_for_function("window.sent?.length===1")
    results.evaluate("""entries=>{
      connected({name:"gi-visible-gigs",sender:{id:'test'},onMessage:{addListener:f=>f(entries)},onDisconnect:{addListener:f=>window.drop=f}})
    }""",panel.evaluate("sent"))
    results.wait_for_function("chips().length===1")
    first=results.evaluate("chips()[0]")
    assert all(t in first for t in ["#flutter","#android","India","In queue 0","624 favorites","Visited"]),first
    assert "ignore" not in first
    toggle.uncheck()
    panel.wait_for_function("window.closedPort")
    results.evaluate("drop()")
    results.wait_for_function("chips().length===0")
    panel.get_by_role("switch",name="Include saved gig details").check()
    panel.get_by_text("Import authorized gig details",exact=True).click()
    panel.locator('input[type=file]').first.set_input_files({"name":"authorized.csv","mimeType":"text/csv","buffer":b"url,observedAt,country,queue,favorites,sellerQueue,tags,sellerReviews,listingReviews\nhttps://www.fiverr.com/studio/create-site,2025-01-01T00:00:00Z,Italy,4,0,,web|design,,"})
    panel.get_by_text("Save 1 gig details",exact=True).click()
    panel.wait_for_function("state.gigWorkspaceV1.sessions.length===1")
    results.evaluate("v=>{Object.assign(settings,v);changed({savedOverlay:{newValue:true}})}",panel.evaluate("state"))
    results.wait_for_function("chips().length===1")
    saved=results.evaluate("chips()[0]")
    assert all(t in saved for t in ["#web","#design","Italy","In queue 4","0 favorites","Saved"]),saved
    browser.close()
print("Independent visit and authorized import workflows passed without Quick View")
