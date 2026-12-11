"""Complete anonymous kitchen workflow, with and without WebGL. No external writes."""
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
server = ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/studio-next/"
def expect_count(page,n): page.wait_for_function("(n)=>document.querySelectorAll('#list .item').length===n",arg=n)
def expect_status(page,text): page.wait_for_function("(s)=>document.querySelector('#status').textContent.includes(s)",arg=text)
def export_json(page):
    with page.expect_download() as e: page.locator("#export").click()
    return json.loads(Path(e.value.path()).read_text())
def csv_rows(page):
    with page.expect_download() as e: page.locator("#partsCsv").click()
    with Path(e.value.path()).open(encoding="utf-8-sig",newline="") as file:
        return list(csv.reader(file,delimiter=";"))
def import_json(page, snap):
    page.locator("#loadFile").set_input_files({"name":"project.json","mimeType":"application/json","buffer":json.dumps(snap).encode()})
def choose_opening(page,kind,wall,offset):
    page.locator("#openingSelect").select_option("")
    page.locator("#openingType").select_option(kind)
    page.locator("#openingWall").select_option(wall)
    page.locator("#openingOffset").fill(str(offset))
    page.locator("#openingApply").click()
    expect_status(page,"Golul a fost salvat.")
def canvas_pick(page,xmm,zmm,width=4200,depth=3200):
    canvas=page.locator("#stage canvas").first
    rect=canvas.bounding_box()
    aspect=rect["width"]/rect["height"]
    halfD=max(depth/2000+.24,(width/2000+.24)/aspect)
    halfW=halfD*aspect
    canvas.click(position={
        "x":round(rect["width"]*((xmm-width/2)/1000+halfW)/(2*halfW)),
        "y":round(rect["height"]*((zmm-depth/2)/1000+halfD)/(2*halfD))
    })
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("BROWSER_BINARY") or None, args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    mirror=os.getenv("THREE_NPM_PACKAGE")
    def mirror_three(route):
        path=urlparse(route.request.url).path.split("three@0.180.0/",1)[-1]
        package=Path(mirror).resolve()
        source=(package/path).resolve()
        assert source.is_relative_to(package) and source.is_file()
        route.fulfill(body=source.read_bytes(),content_type="text/javascript",headers={"Access-Control-Allow-Origin":"*"})
    for deny_gpu in [False,True]:
        page=browser.new_page(viewport={"width":1440,"height":920},accept_downloads=True)
        if mirror: page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
        if deny_gpu: page.add_init_script("""(() => {
            const real=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(t,...a){
                return ['webgl','webgl2','experimental-webgl'].includes(t)?null:real.call(this,t,...a);
            };
        })();""")
        errors=[];confirm=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("dialog",lambda d: (confirm.append(d.message), d.dismiss()))
        assert page.goto(url).ok
        canv=page.locator("#stage canvas").first
        canv.wait_for()
        assert (canv.get_attribute("data-view")=="software-plan")==deny_gpu
        if deny_gpu:
            assert page.locator("#planFallbackNotice").is_visible()
            assert page.locator("#persp").is_disabled()
        else:
            assert page.locator("#persp").is_enabled()
        page.locator("#language").select_option("ro")
        page.locator("#roomW").fill("420")
        page.locator("#roomD").fill("320")
        page.locator("#roomApply").click()
        choose_opening(page,"door","front",55)
        choose_opening(page,"window","right",50)
        expect_count(page,0)
        page.locator("#starterPreset").select_option("L")
        page.locator("#starterApply").click()
        expect_status(page,"Configurația a fost adăugată.")
        expect_count(page,8)
        snap=export_json(page)
        assert sorted(o["type"] for o in snap["openings"])==["door","window"]
        assert {a["type"] for a in snap["items"]}>={"corner90","dish60","oven60","fridge60","hood60"}
        assert sorted(a["fixtures"]["primary"] for a in snap["items"] if a.get("fixtures"))==["hob","sink-single"]
        assert {a["r"] for a in snap["items"]}>={0,1}
        if not deny_gpu:
            page.locator("#persp").click()
            assert "perspectivă" in page.locator("#viewLabel").inner_text()
            page.locator("#top").click()
        fridge=next(a for a in snap["items"] if a["type"]=="fridge60")
        canvas_pick(page,round((fridge["x"]+2.1)*1000),round((fridge["z"]+1.6)*1000))
        assert "Frigider" in page.locator("#selection").inner_text()
        page.locator("#positionX").fill("3350")
        page.locator("#positionZ").fill("2000")
        page.locator("#positionR").select_option("0")
        page.locator("#positionApply").click()
        assert page.locator("#positionX").input_value()=="3350"
        page.locator("#positionWall").select_option("right")
        page.locator("#wallAlign").click()
        assert page.locator("#positionX").input_value()=="3900"
        page.locator("#positionX").fill("0")
        page.locator("#positionApply").click()
        expect_status(page,"Poziția este ocupată sau în afara camerei.")
        assert next(a for a in export_json(page)["items"] if a["id"]==fridge["id"])["r"]==3
        assert any("Baterie" in r[1] for r in csv_rows(page))
        assert any("Fereastră" in r[1] for r in csv_rows(page))
        page.locator("#starterApply").click()   # existing project cannot be replaced silently
        assert confirm and "înlocuiești" in confirm[-1]
        page.locator("#save").click()
        saved=export_json(page)
        page.reload()
        expect_count(page,8)
        assert export_json(page)==saved
        import_json(page,saved)
        expect_status(page,"Proiect încărcat.")
        assert export_json(page)==saved
        assert not errors,errors
        print("PASS:", "2D canvas without WebGL" if deny_gpu else "Chromium 3D + orthographic plan", "room → L → select in canvas → coordinates → align → rejection → CSV → save/reload → JSON import")
        page.close()
    browser.close()
server.shutdown()
