"""Synthetic installer acceptance test. No customer data or external writes."""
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

def load(page, snap):
    page.locator("#loadFile").set_input_files({
        "name":"project.json","mimeType":"application/json","buffer":json.dumps(snap).encode()
    })
    page.wait_for_function("document.querySelector('#status').textContent.includes('Proiect încărcat.')")

def expected_text(page, selector, text):
    page.wait_for_function("([s,t])=>document.querySelector(s).textContent.includes(t)",arg=[selector,text])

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
        page=browser.new_page(viewport={"width":390 if deny_gpu else 1440,"height":920},accept_downloads=True)
        page.add_init_script("""(() => {
            window.print = () => window.testPrint = document.body.classList.contains('print-installer')
              && !document.querySelector('#installerSheet').hidden;
        })();""")
        if deny_gpu:
            page.add_init_script("""(() => {
                const real=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(t,...a){
                    return ['webgl','webgl2','experimental-webgl'].includes(t)?null:real.call(this,t,...a);
                };
            })();""")
        if mirror: page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
        errors=[];confirm=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("dialog",lambda d: (confirm.append(d.message), d.dismiss()))
        assert page.goto(url).ok
        page.locator("#stage canvas").first.wait_for()
        page.locator("#language").select_option("ro")
        page.locator("#installerTool > summary").click()
        assert page.locator("#sheetShow").is_disabled()
        page.locator("#fitExample").click()
        expected_text(page,"#fitStatus","Stânga 50 mm · Șir de corpuri 3000 mm · Dreapta 50 mm.")
        fitted=snapshot(page)
        parts=[a for a in fitted["items"] if a["type"]=="fitFiller"]
        assert fitted["w"]==3.1 and len(parts)==2 and all(a["size"][0]==.05 for a in parts)
        ids=[a["id"] for a in parts]
        page.locator("#installerTool details > summary").click()
        page.locator("[data-check='handles']").select_option("checked")
        page.locator("[data-check='hood']").select_option("na")
        page.locator("#sheetShow").click()
        expected_text(page,"#installerSheet","Mânere: Verificat")
        expected_text(page,"#installerSheet","Etanșarea sub soclu: De verificat")
        assert page.locator("#installerSheet").evaluate("(e)=>e.scrollWidth<=e.clientWidth")
        for id in ids:
            assert f"#{id} · 50 mm" in page.locator("#installerSheet svg").text_content()
            assert "50" in page.locator(f"#installerSheet tr[data-part-id='{id}']").inner_text()
        assert page.locator("#installerSheet tbody tr").count()==7
        with download(page,"#partsCsv").open(encoding="utf-8-sig",newline="") as file:
            csvparts=[r for r in csv.reader(file,delimiter=";") if r[1]=="Panou de completare"]
            assert [(int(r[0]),r[2],r[4]) for r in csvparts]==[(id,"50","") for id in ids]
        page.locator("#sheetPrint").click()
        assert page.evaluate("window.testPrint")
        if not deny_gpu:
            page.evaluate("document.body.classList.add('print-installer')")
            pdfpath=os.getenv("INSTALLER_PDF")
            pdf=page.pdf(path=pdfpath,format="A4",landscape=True,print_background=True)
            assert pdf.startswith(b"%PDF")
            page.evaluate("document.body.classList.remove('print-installer')")
        page.locator("#fitTo").fill("2999")
        page.locator("#fitApply").click()
        expected_text(page,"#fitStatus","Șirul e mai lat decât spațiul liber introdus.")
        assert snapshot(page)["items"]==fitted["items"]
        page.locator("#fitTo").fill("3100")
        page.locator("#fitLeft").fill("30")
        page.locator("#fitApply").click()
        expected_text(page,"#fitStatus","Stânga 30 mm · Șir de corpuri 3000 mm · Dreapta 70 mm.")
        saved=snapshot(page)
        assert [a["id"] for a in saved["items"] if a["type"]=="fitFiller"]==ids
        page.locator("#save").click()
        page.reload()
        page.locator("#installerTool > summary").click()
        assert snapshot(page)==saved
        page.locator("#language").select_option("nl")
        page.locator("#sheetShow").click()
        expected_text(page,"#installerSheet","Afgewerkte vloer")
        expected_text(page,"#installerSheet","Grepen: Gecontroleerd")
        expected_text(page,"#installerSheet","Mdf rond afzuigkap: Niet van toepassing")
        page.locator("#language").select_option("ro")
        # Reject a wider refit that puts the right filler into a real door opening.
        blocked=dict(saved, w=3.5, openings=[dict(id=1,type="door",wall="back",offset=3.3,width=.2,height=2.1,sill=0)],
            items=[dict(a,x=a["x"]-.2) for a in saved["items"]])
        load(page,blocked)
        page.locator("#list .item").first.click()
        page.locator("#fitTo").fill("3500")
        page.locator("#fitLeft").fill("")
        page.locator("#fitApply").click()
        expected_text(page,"#fitStatus","Șirul nu a fost mutat")
        assert snapshot(page)==blocked
        # A manual geometry edit invalidates the fitted sheet.
        page.locator("#positionZ").fill("1000")
        page.locator("#positionApply").click()
        assert page.locator("#sheetShow").is_disabled()
        assert page.locator("#installerSheet").is_hidden()
        page.locator("#fitReset").click()
        assert len(snapshot(page)["items"])==5
        assert not errors,errors
        print("PASS:", "390px no WebGL" if deny_gpu else "Chromium WebGL", "50/50 → CSV IDs → refusal → 30/70 → print → reload → blocked at door → stale protection")
        page.close()
    browser.close()
server.shutdown()
