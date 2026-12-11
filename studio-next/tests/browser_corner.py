"""Browser acceptance for the mirrored generic L and editable trim, no client data."""
import csv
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
    candidates=[]
    for mode in ["L-fill-left","L-fill-right"]:
        page=browser.new_page(viewport={"width":1550,"height":920},accept_downloads=True)
        if mirror: page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        assert page.goto(url).ok
        canvas=page.locator("#stage canvas").first
        canvas.wait_for()
        assert canvas.get_attribute("data-view")!="software-plan"
        page.locator("#language").select_option("ro")
        page.locator("#starterPreset").select_option(mode)
        page.locator("#starterApply").click()
        a=snapshot(page)
        assert len(a["items"])==8 and a["items"][0]["type"]=="cornerInset90"
        candidates.append(a)
        page.locator("#list .item").first.click()
        assert page.locator("#cornerTrimTool").is_visible()
        assert page.locator("#cornerA").input_value()=="50" and page.locator("#cornerB").input_value()=="50"
        page.locator("#cornerA").fill("1000")
        page.locator("#cornerApply").click()
        assert "nu încap" in page.locator("#status").inner_text()
        assert snapshot(page)==a
        page.locator("#cornerA").fill("70")
        page.locator("#cornerB").fill("90")
        page.locator("#cornerApply").click()
        adjusted=snapshot(page)
        assert adjusted["items"][0]["cornerTrim"]=={"a":70,"b":90}
        assert adjusted["items"][1:]==a["items"][1:]
        with download(page,"#partsCsv").open(encoding="utf-8-sig",newline="") as file:
            fills=[r for r in csv.reader(file,delimiter=";") if r[1].startswith("Panou de colț")]
            assert [(r[0],r[2],r[4]) for r in fills]==[("1-A","70",""),("1-B","90","")]
        page.locator("#front").click()
        rendered=download(page,"#shot").read_bytes()
        assert rendered.startswith(b"\x89PNG")
        if os.getenv("CORNER_CAPTURE_DIR"):
            (Path(os.getenv("CORNER_CAPTURE_DIR"))/(mode+".png")).write_bytes(rendered)
        page.locator("#save").click()
        page.reload()
        assert snapshot(page)==adjusted
        page.locator("#list .item").first.click()
        page.locator("#language").select_option("nl")
        assert "Hoekpasstukken" in page.locator("#cornerTrimTool").inner_text()
        assert page.locator("#cornerB").input_value()=="90"
        assert not errors,errors
        print("PASS:", mode, "editable pair, out-of-range rejection, CSV, 3D render and RO/NL reopen")
        page.close()
    assert abs(candidates[0]["items"][0]["x"]+candidates[1]["items"][0]["x"])<1e-8
    browser.close()
server.shutdown()
