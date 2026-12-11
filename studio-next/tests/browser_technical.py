"""Save a kitchen → exact vector views plus live 3D image (when WebGL is available)."""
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
    for deny_gpu in [False,True]:
        page=browser.new_page(viewport={"width":390 if deny_gpu else 1500,"height":920},accept_downloads=True)
        if mirror: page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
        page.add_init_script("""window.print=()=>{
          window.printSawReport=document.body.classList.contains('print-technical')
            && !document.querySelector('#technicalReport').hidden;
        };""")
        if deny_gpu:
            page.add_init_script("""(() => {
                const real=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(t,...a){
                    return ['webgl','webgl2','experimental-webgl'].includes(t)?null:real.call(this,t,...a);
                };
            })();""")
        errors=[];confirm=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("dialog",lambda d: (confirm.append(d.message), d.dismiss()))
        assert page.goto(url).ok
        canvas=page.locator("#stage canvas").first
        canvas.wait_for()
        assert (canvas.get_attribute("data-view")=="software-plan")==deny_gpu
        page.locator("#language").select_option("ro")
        page.locator("#roomW").fill("400")
        page.locator("#roomD").fill("360")
        page.locator("#roomH").fill("260")
        page.locator("#roomApply").click()
        page.locator("#starterPreset").select_option("L-fill-right")
        page.locator("#starterApply").click()
        page.locator("#openingType").select_option("window")
        page.locator("#openingWall").select_option("front")
        page.locator("#openingOffset").fill("60")
        page.locator("#openingApply").click()
        old=snapshot(page)
        assert old["w"]==4 and old["d"]==3.6 and old["height"]==2.6
        assert len(old["items"])==8 and len(old["openings"])==1
        assert page.locator("#technicalReport").is_hidden()
        page.locator("#save").click()
        report=page.locator("#technicalReport")
        assert report.is_visible()
        assert "Din proiectul salvat" in report.inner_text()
        assert "4000 × 3600 × 2600 mm" in report.inner_text()
        assert page.locator(".technical-cover svg [data-part-id]").count()>=8
        back=report.locator('.technical-elevation[data-wall="back"]')
        right=report.locator('.technical-elevation[data-wall="right"]')
        front=report.locator('.technical-elevation[data-wall="front"]')
        assert back.locator('svg [data-part-id="1"]').count()==1
        assert right.locator('svg [data-part-id="1"]').count()==1
        assert back.locator('svg [data-surface-kind="worktop"]').count()>=1
        assert right.locator('svg [data-surface-kind="plinth"]').count()>=1
        assert "4000 mm" in back.locator("svg").text_content()
        assert "2600 mm" in back.locator("svg").text_content()
        report.locator('nav button[data-wall="right"]').click()
        assert right.is_visible() and back.is_hidden()
        report.locator('nav button[data-wall="front"]').click()
        assert front.locator('[data-opening-id="1"]').count()==1
        assert front.is_visible()
        if deny_gpu:
            assert report.locator("img").count()==0 and page.locator("#technicalImage").is_disabled()
            assert "Imaginea 3D nu este disponibilă" in report.inner_text()
        else:
            assert report.locator("img").evaluate("(e)=>e.complete && e.naturalWidth===1264")
            photo=download(page,"#technicalImage").read_bytes()
            assert photo.startswith(b"\xff\xd8") and len(photo)>10000
            if os.getenv("TECHNICAL_JPEG"):
                Path(os.getenv("TECHNICAL_JPEG")).write_bytes(photo)
        page.locator("#technicalPrint").click()
        assert page.evaluate("window.printSawReport")
        if not deny_gpu:
            page.evaluate("document.body.classList.add('print-technical')")
            pdfpath=os.getenv("TECHNICAL_PDF")
            pdf=page.pdf(path=pdfpath,prefer_css_page_size=True,print_background=True)
            assert pdf.startswith(b"%PDF")
            page.evaluate("document.body.classList.remove('print-technical')")
        assert snapshot(page)==old
        page.locator("#technicalClose").click()
        assert report.is_hidden()
        page.reload()
        assert snapshot(page)==old
        assert page.locator("#roomH").input_value()=="260"
        page.locator("#technicalOpen").click()
        assert "Previzualizare din proiectul curent" in report.inner_text()
        page.locator("#language").select_option("nl")
        assert "Technische tekening" in report.inner_text()
        assert "Plattegrond met maten" in report.inner_text()
        assert not errors,errors
        print("PASS:", "390px without WebGL (2D drawings)" if deny_gpu else "Chromium WebGL",
            "Save → dimensioned L, four wall tabs, real JPG / explicit fallback, print, reload and NL/RO")
        page.close()
    browser.close()
server.shutdown()
