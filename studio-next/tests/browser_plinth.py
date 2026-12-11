"""Render the reported straight kitchen and verify integrated/freestanding overrides."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/studio-next/"

def download(page, selector):
    with page.expect_download() as e:
        page.locator(selector).click()
    return Path(e.value.path())

def snapshot(page):
    return json.loads(download(page, "#export").read_text())

def load(page, snap):
    page.locator("#loadFile").set_input_files({
        "name":"project.json","mimeType":"application/json","buffer":json.dumps(snap).encode()
    })
    page.wait_for_function("document.querySelector('#status').textContent.includes('Proiect încărcat.')")

with sync_playwright() as p:
    browser=p.chromium.launch(
        executable_path=os.getenv("BROWSER_BINARY") or None,
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"],
    )
    mirror=os.getenv("THREE_NPM_PACKAGE")
    def mirror_three(route):
        path=urlparse(route.request.url).path.split("three@0.180.0/",1)[-1]
        package=Path(mirror).resolve()
        source=(package/path).resolve()
        assert source.is_relative_to(package) and source.is_file()
        route.fulfill(body=source.read_bytes(),content_type="text/javascript",headers={"Access-Control-Allow-Origin":"*"})
    page=browser.new_page(viewport={"width":1550,"height":920},accept_downloads=True)
    if mirror: page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    assert page.goto(url).ok
    canvas=page.locator("#stage canvas").first
    canvas.wait_for()
    assert canvas.get_attribute("data-view")!="software-plan"
    page.locator("#language").select_option("ro")
    page.locator("#starterPreset").select_option("straight")
    page.locator("#starterApply").click()
    old=snapshot(page)
    assert len(old["items"])==7 and all("plinthSupport" not in a for a in old["items"])
    assert old["items"][0]["type"]=="fridge60" and old["items"][1]["type"]=="dish60"
    load(page,old)   # same old-file shape, no override fields or forced reload of template
    assert snapshot(page)==old
    page.locator("#front").click()
    png=download(page,"#shot")
    original=png.read_bytes()
    assert original.startswith(b"\x89PNG")
    if os.getenv("PLINTH_CAPTURE"):
        Path(os.getenv("PLINTH_CAPTURE")).write_bytes(original)
    for i in [0,1]:
        page.locator("#list .item").nth(i).click()
        assert page.locator("#appliancePlinth").is_checked()
        page.locator("#appliancePlinth").uncheck()
        assert snapshot(page)["items"][i]["plinthSupport"] is False
    # Reproduce the reported gap with both appliances in freestanding mode.
    gap_png=download(page,"#shot").read_bytes()
    assert original!=gap_png
    if os.getenv("PLINTH_CAPTURE"):
        Path(os.getenv("PLINTH_CAPTURE")).with_name("plinth-gap.png").write_bytes(gap_png)
    modified=snapshot(page)
    page.locator("#save").click()
    page.reload()
    assert snapshot(page)==modified
    page.locator("#list .item").first.click()
    assert not page.locator("#appliancePlinth").is_checked()
    # Test the actual washing machine as well, distinct from the dishwasher.
    washer=dict(old["items"][1],type="washer60",z=-old["d"]/2+.58/2)
    load(page,dict(old,items=[washer]))
    page.locator("#list .item").first.click()
    assert not page.locator("#appliancePlinth").is_checked()
    page.locator("#appliancePlinth").check()
    assert snapshot(page)["items"][0]["plinthSupport"] is True
    page.locator("#language").select_option("nl")
    assert "Plint bij inbouwapparaat" in page.locator("#appliancePlinthField").inner_text()
    page.locator("#save").click()
    page.reload()
    page.locator("#list .item").first.click()
    assert page.locator("#appliancePlinth").is_checked()
    assert not errors,errors
    print("PASS: straight kitchen front export, unchanged legacy project, opt-out on fridge/dishwasher, washer opt-in and saved RO/NL state.")
    browser.close()
server.shutdown()
