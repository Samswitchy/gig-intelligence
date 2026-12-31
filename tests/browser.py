"""Run with Python Playwright after npm run build. Only synthetic data is used."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright, expect

key = "gigWorkspaceV1"
root = Path(__file__).resolve().parents[1] / "dist"
assert (root / "index.html").exists()
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"


def go(page, name):
    if page.viewport_size["width"] < 1024:
        page.get_by_label("Navigation", exact=True).click()
    page.locator("nav").get_by_text(name, exact=True).click()
    expect(page.locator("h1")).to_have_text(name)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def saved(page):
    expect(page.get_by_text("Saving…", exact=True)).to_have_count(0)
    expect(page.get_by_role("alert")).to_have_count(0)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    context = browser.new_context()
    context.set_default_timeout(8000)
    page = context.new_page()
    page.set_viewport_size({"width": 320, "height": 760})
    page.goto(url)
    expect(page.locator("h1")).to_have_text("Dashboard")
    expect(page.get_by_text("No saved research yet")).to_be_visible()
    expect(page.locator("body")).not_to_contain_text("22,620")
    go(page,"Settings")
    page.get_by_label("Demo dashboard").check()
    go(page,"Dashboard")
    expect(page.get_by_text("Fictional demo",exact=False)).to_be_visible()
    page.reload()
    expect(page.get_by_text("No saved research yet")).to_be_visible()
    page.evaluate("(k)=>localStorage.setItem(k,JSON.stringify({saved:[],gigs:['Legacy'],compact:false,month:false}))", key)
    page.reload()
    go(page, "My Gigs")
    page.get_by_text("Legacy").click()
    page.get_by_label("Gig title").fill("Unfinished title")
    saved(page)
    page.reload()
    go(page, "Gig Optimizer")
    expect(page.get_by_label("Gig title")).to_have_value("Unfinished title")
    other = context.new_page()
    other.goto(url)
    go(other, "Settings")
    other.get_by_label("Compact rows").check()
    saved(other)
    page.get_by_text("Update gig").click()
    saved(page)
    assert page.evaluate("(k)=>JSON.parse(localStorage[k]).compact", key)
    page.get_by_text("Performance · 0 days").click()
    page.get_by_label("Date", exact=True).fill("2026-01-01")
    page.get_by_label("Orders", exact=True).fill("3")
    page.get_by_text("Save day").click()
    expect(page.get_by_text("Unknown impressions", exact=False)).to_be_visible()
    saved(page)
    go(page, "Competitors")
    page.get_by_text("Add competitor").click()
    page.get_by_label("Business label").fill("Example")
    page.get_by_label("Service", exact=True).fill("Art")
    page.get_by_label("Standard price (USD)").fill("25")
    page.get_by_text("Add comparison").click()
    expect(page.get_by_text("Standard · $25.00")).to_be_visible()
    saved(page)
    go(page, "Settings")
    with page.expect_download() as dl:
        page.get_by_text("Export workspace").click()
    backup = dl.value.path().read_bytes()
    page.locator('input[type=file]').set_input_files(dict(name="bad.json", mimeType="application/json", buffer=b"{}"))
    expect(page.get_by_role("alert")).to_be_visible()
    page.evaluate("(k)=>localStorage[k]='{'", key)
    page.reload()
    expect(page.get_by_text("Download raw data")).to_be_visible()
    page.once("dialog", lambda d: d.accept())
    page.locator('input[type=file]').set_input_files(dict(name="restore.json", mimeType="application/json", buffer=backup))
    expect(page.locator("h1")).to_have_text("Dashboard")
    go(page, "My Gigs")
    expect(page.get_by_text("Performance · 1 days")).to_be_visible()
    expect(page.get_by_text("Unfinished title")).to_be_visible()
    # Synthetic fragments only. Never load a marketplace or resources from pasted markup.
    network = []
    context.route("https://**/*", lambda route: (network.append(route.request.url), route.abort()))
    # Corruption in the first tab pauses the second writer until explicitly reloaded.
    expect(other.get_by_role("alert")).to_be_visible()
    other.reload()
    go(other, "Research Workspace")
    go(page, "Research Workspace")
    for name, value in [("Research keyword","Design"), ("Marketplace","Example"), ("Comparable service scope","One logo"), ("Sampling method","First page")]:
        page.get_by_label(name,exact=True).fill(value)
    page.get_by_text("Save session",exact=True).click()
    saved(page)
    expect(other.get_by_label("Saved sessions")).to_be_visible()
    page.get_by_text("Add observation",exact=True).click()
    page.get_by_text("Review a copied listing").click()
    fixtures = Path(__file__).parent / "fixtures"
    paste = page.get_by_label("Listing selection")
    paste.fill((fixtures/"unsupported.html").read_text())
    page.get_by_text("Review fields").click()
    expect(page.get_by_text("Unsupported or ambiguous",exact=False)).to_be_visible()
    paste.fill((fixtures/"listing.html").read_text())
    page.once("dialog",lambda d:d.accept())
    page.get_by_text("Review fields").click()
    expect(page.get_by_label("Seller ID", exact=True)).to_have_value("DemoStudio")
    expect(page.get_by_role("spinbutton",name="Favorites",exact=True)).to_have_value("")
    expect(page.get_by_label("Visible queue",exact=True)).to_have_value("0")
    page.get_by_label("Public HTTPS URL").fill("https://www.fiverr.com/studio/design-art")
    page.get_by_label("Displayed starting price").fill("0")
    page.get_by_text("Basic package",exact=True).click()
    page.get_by_label("Basic scope").fill("One logo")
    page.get_by_label("Basic Price (USD)").fill("85")
    page.get_by_text("Save observation",exact=True).click()
    saved(page)
    expect(page.get_by_text("design · 1",exact=True)).to_be_visible()
    expect(page.get_by_text("85 USD",exact=False).first).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    with page.expect_download() as exported:
        page.get_by_text("Export session",exact=True).click()
    session_data=exported.value.path().read_bytes()
    page.reload()
    go(page,"Research Workspace")
    expect(page.get_by_text("design · 1",exact=True)).to_be_visible()
    page.get_by_text("Import authorized session",exact=True).click()
    page.get_by_label("Session JSON").set_input_files(dict(name="bad.json",mimeType="application/json",buffer=b"{}"))
    expect(page.get_by_role("alert")).to_be_visible()
    expect(page.get_by_text("design · 1",exact=True)).to_be_visible()
    page.once("dialog",lambda d:d.accept())
    page.get_by_text("Delete session").click()
    expect(page.get_by_text("Saving…",exact=True)).to_have_count(0)
    page.once("dialog",lambda d:d.accept())
    page.get_by_label("Session JSON").set_input_files(dict(name="example.json",mimeType="application/json",buffer=session_data))
    expect(page.get_by_text("design · 1",exact=True)).to_be_visible()
    saved(page)
    go(page,"Dashboard")
    expect(page.get_by_text("P25 / median / P75 · 0 / 0 / 0")).to_be_visible()
    expect(page.get_by_text("Displayed freelancers · Unknown")).to_be_visible()
    go(page,"Opportunities")
    page.get_by_text("Optimize",exact=True).first.click()
    expect(page.get_by_label("Target keyword")).to_have_value("logo design")
    saved(page)
    # Simulate the Chrome API and exercise the serialized production function on synthetic markup.
    page.evaluate("""()=>{
      window.fixtureUrl='https://example.org'
      const events={addListener:f=>window.changed=f,removeListener:()=>{}}
      chrome.permissions={contains:async()=>false,request:async()=>true,remove:async()=>true,onRemoved:{addListener:()=>{},removeListener:()=>{}}}
      chrome.tabs={onActivated:events,onUpdated:events,query:async()=>[{id:8,url:window.fixtureUrl}]}
      chrome.scripting={executeScript:async({func,args})=>{window.payload=[func.toString(),args];return [{result:1}]}}
    }""")
    go(page,"Dashboard")
    inspect=page.get_by_text("Review active tab")
    inspect.click()
    expect(page.get_by_text("Unsupported page",exact=False)).to_be_visible()
    target="https://www.fiverr.com/search/gigs?query=design"
    page.evaluate("u=>window.fixtureUrl=u",target)
    inspect.click()
    page.get_by_role("button",name="Show Quick View").click()
    expect(page.get_by_text("Disable Quick View",exact=False)).to_be_visible()
    fixture=browser.new_page()
    fixture.route("**/*",lambda r:r.fulfill(content_type="text/html",body='<article><a href="/studio/design-art">Gig</a><button>Save</button></article>'))
    fixture.goto(target)
    def render():
        fn,args=page.evaluate("payload")
        return fixture.evaluate("args=>("+fn+")(...args)",args)
    assert render()==render()==1
    expect(fixture.locator("article + div")).to_have_count(1)
    fixture.get_by_text("Save").click()
    page.get_by_text("Disable Quick View",exact=False).click()
    assert render()==0
    expect(fixture.locator("article + div")).to_have_count(0)
    inspect.click()
    fixture.set_content('<main><h2>1,234 freelancers available</h2><article><a href="/studio/design-art">Custom icon</a><span>0 orders in queue</span><span hidden>100 favorites</span></article><article><a href="/other/other-art">Other</a></article></main>')
    payload=render()
    assert payload["title"]=="Custom icon" and payload["lines"]==["0 orders in queue"]
    page.evaluate("v=>chrome.scripting.executeScript=async()=>[{result:v}]",payload)
    page.get_by_text("Connect Fiverr",exact=True).click()
    expect(page.get_by_text("Custom icon",exact=True)).to_be_visible()
    expect(page.get_by_text("Optional details · 1234 freelancers")).to_be_visible()
    page.get_by_text("Badge settings").click()
    page.get_by_role("switch",name="Favorites").uncheck()
    page.evaluate("()=>{window.fixtureUrl='https://www.fiverr.com/search/gigs?query=mobile+app+developer';changed(8,{url:window.fixtureUrl})}")
    expect(page.locator('input[name=term]')).to_have_value("mobile app developer")
    page.get_by_text("Disconnect",exact=True).click()
    fixture.close()
    page.evaluate("u=>window.fixtureUrl=u",target)
    inspect.click()
    page.evaluate("changed(8,{url:'https://www.fiverr.com/'})")
    expect(page.get_by_text("Page changed",exact=False)).to_be_visible()
    inspect.click()
    page.get_by_text("Optional details",exact=False).click()
    page.get_by_label("Displayed count").fill("0")
    page.get_by_label("Count unit").select_option("freelancers")
    page.get_by_text("Confirm and save session").click()
    saved(page)
    page.reload()
    expect(page.get_by_text("Displayed freelancers · 0")).to_be_visible()
    page.get_by_text("Badge settings").click()
    expect(page.get_by_role("switch",name="Favorites")).not_to_be_checked()
    assert not network
    browser.close()
server.shutdown()
print("Production preview workflows passed")
