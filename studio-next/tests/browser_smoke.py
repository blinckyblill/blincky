"""Run from any directory with Python Playwright and its Chromium installed."""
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
base = {"version":1,"w":4.8,"d":3.6}
def unit(id=1, **overrides):
    return dict(id=id,type="base60",x=0,z=0,r=0,color="#d5c9b6",top="oak",handle="none") | overrides

def upload(page, fixture):
    content = fixture if isinstance(fixture, bytes) else json.dumps(fixture).encode()
    page.locator("#loadFile").set_input_files({"name":"project.json","mimeType":"application/json","buffer":content})
def matches_status(page, fragment):
    page.wait_for_function("(s)=>document.querySelector('#status').textContent.includes(s)", arg=fragment)
def count(page, n):
    page.wait_for_function("(n)=>document.querySelectorAll('#list .item').length===n",arg=n)

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("BROWSER_BINARY") or None,
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"],
    )
    mirror = os.getenv("THREE_NPM_PACKAGE")
    def mirror_three(route):
        path = urlparse(route.request.url).path.split("three@0.180.0/",1)[-1]
        package = Path(mirror).resolve()
        source = (package/path).resolve()
        assert source.is_relative_to(package) and source.is_file()
        route.fulfill(body=source.read_bytes(),content_type="text/javascript",headers={"Access-Control-Allow-Origin":"*"})
    def page_for(width,height):
        page=browser.new_page(viewport={"width":width,"height":height},accept_downloads=True)
        if mirror:
            page.route("https://cdn.jsdelivr.net/npm/three@0.180.0/**",mirror_three)
        page.on("dialog",lambda d:d.accept())
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda e: errors.append(e.text) if e.type=="error" else None)
        assert page.goto(url).ok
        page.locator("#stage canvas").first.wait_for()
        return page,errors
    page,errors=page_for(1550,1000)
    canvas=page.locator("#stage canvas").first
    assert 480<canvas.bounding_box()["height"]<1001
    assert page.locator("#catalog button").count()>=142
    page.locator("#demo").click()
    count(page,10)
    page.locator("#language").select_option("ro")
    assert page.locator("html").get_attribute("lang")=="ro"
    assert "Pornește VR" in page.locator("#vrSlot").inner_text()
    matches_status(page,"încărcată")
    page.evaluate("(p)=>localStorage.setItem('blinckybill-studio-v07',p)",json.dumps(base|{"items":[unit()]}))
    page.locator("#save").click()
    page.reload()
    count(page,10)
    assert page.locator("html").get_attribute("lang")=="ro"
    assert len(page.evaluate("JSON.parse(localStorage.getItem('blinckybill-studio-v07')).items"))==1
    page.locator("#copyLegacy").click()
    count(page,1)
    page.locator("#list .item").first.click()
    assert "Chiuvetă simplă" in page.locator("#fixturePrimary option").all_text_contents()[1]
    page.locator("#fixturePrimary").select_option("sink-single")
    page.locator("#fixtureFaucet").select_option("tap")
    assert page.locator("#fixturePrimary option[value='hob']").is_disabled()
    matches_status(page,"Piesa pentru blat a fost actualizată.")
    assert "Baterie" in page.locator("#extraParts").inner_text()
    page.locator("[data-studio-step='appliances']").click()
    assert page.locator("#categoryFilter").input_value()=="3"
    page.locator("#catalogSearch").fill("aragaz")
    assert page.locator("#catalog button").count()==2
    assert page.locator("#catalog button[data-catalog-id='range90']").count()==1
    page.locator("#catalogSearch").fill("")
    page.locator("#categoryFilter").select_option("all")

    page.locator("#openingType").select_option("window")
    page.locator("#openingWall").select_option("back")
    page.locator("#openingOffset").fill("220")
    page.locator("#openingSill").fill("95")
    page.locator("#openingApply").click()
    matches_status(page,"Golul a fost salvat.")
    page.locator("#openingSelect").select_option("")
    page.locator("#openingType").select_option("door")
    page.locator("#openingWall").select_option("right")
    page.locator("#openingOffset").fill("270")
    page.locator("#openingApply").click()
    matches_status(page,"Golul a fost salvat.")
    assert page.locator("#openingSelect option").count()==3
    page.locator("#top").click()
    assert page.locator("#stage canvas").first.is_visible()

    page.locator("#catalogFilter").select_option("780")
    page.locator("#catalog [data-catalog-id='bz780-base-door-600']").click()
    count(page,2)
    assert page.locator("#sourceProduct").get_attribute("href").endswith("/onderkast-60-cm")
    assert "600 × 780 × 566" in page.locator("#sourceMeasures").inner_text()
    assert page.locator("#ctxSizeApply").is_disabled()
    assert page.locator("#sourcePlinth option").all_text_contents()==["100 mm","130 mm"]
    page.locator("#sourcePlinth").select_option("130")
    matches_status(page,"soclului")
    page.locator("#catalogFilter").select_option("700")
    page.locator("#catalog [data-catalog-id='bz700-sink-door-600']").click()
    count(page,3)
    assert page.locator("#sourcePlinth option").all_text_contents()==["170 mm","220 mm"]
    page.locator("#catalogFilter").select_option("verified")
    assert "VW549M" in page.locator("#catalogInventoryRows").text_content()
    assert page.locator("#catalogInventoryRows a").count()>=26
    with page.expect_download() as e: page.locator("#export").click()
    snapshot=json.loads(Path(e.value.path()).read_text())
    assert len(snapshot["items"])==3 and snapshot["items"][1]["plinth"]==130
    assert snapshot["items"][0]["fixtures"]=={"primary":"sink-single","faucet":"tap"}
    assert [(o["type"],o["wall"]) for o in snapshot["openings"]]==[("window","back"),("door","right")]
    upload(page,snapshot)
    matches_status(page,"Proiect încărcat.")
    count(page,3)
    assert page.locator("#openingSelect option").count()==3
    upload(page,base|{"items":[unit(x=0,z=-1.52)],"openings":[{"id":1,"type":"door","wall":"back","offset":2,"width":1,"height":2.1,"sill":0}]})
    matches_status(page,"Import nereușit")
    count(page,3)
    page.locator("#openingSelect").select_option("2")
    page.locator("#openingDelete").click()
    assert page.locator("#openingSelect option").count()==2

    upload(page,base|{"items":[unit(size=[2.5,.72,.56])]})
    count(page,1)
    page.locator("#roomW").fill("200")
    page.locator("#roomApply").click()
    assert page.locator("#roomW").input_value()=="480"
    upload(page,base|{"items":[unit(1),unit(2,x=.3)]})
    matches_status(page,"Import nereușit")
    count(page,1)
    upload(page,base|{"items":[unit(1),unit(2,x=.6)]})
    matches_status(page,"Proiect încărcat.")
    count(page,2)
    page.locator("#list .item").first.click()
    page.locator("#right").click()
    matches_status(page,"suprapun")
    page.locator("#remove").click()
    count(page,1)
    page.locator("#undoDelete").click()
    count(page,2)
    upload(page,b'{bad}')
    matches_status(page,"Import nereușit")
    count(page,2)
    assert not errors, errors
    page.close()

    page,errors=page_for(1550,1000)
    page.locator("#language").select_option("ro")
    page.locator("#catalogFilter").select_option("700")
    page.locator("[data-catalog-id='bz-tall-combi-600x1900']").click()
    count(page,1)
    assert page.locator("#nicheTools").is_visible()
    assert page.locator("#sourcePlinth option").all_text_contents()==["170 mm","220 mm"]
    assert page.locator("#nicheSlot").input_value()=="fridge"
    assert "1020 mm" in page.locator("#nicheNominal").inner_text()
    assert page.locator("#nicheWidth").input_value()==page.locator("#nicheDepth").input_value()==""
    page.locator("#nicheModel").select_option("KKS5102")
    assert page.locator("#nicheSource").get_attribute("href").endswith("/kks5102/")
    assert page.locator("#nicheResult").get_attribute("data-result")=="missing"
    page.locator("#nicheWidth").fill("559")
    page.locator("#nicheDepth").fill("550")
    page.locator("#nicheBottom").fill("30")
    assert page.locator("#nicheResult").get_attribute("data-result")=="out-of-range"
    page.locator("#nicheWidth").fill("565")
    assert page.locator("#nicheResult").get_attribute("data-result")=="matches"
    assert "nominal" in page.locator("[data-axis='height']").inner_text()
    page.locator("#nicheSave").click()
    matches_status(page,"Cotele nișei au fost salvate.")
    page.locator("#nicheSlot").select_option("combi")
    page.locator("#nicheModel").select_option("CM244RVS")
    page.locator("#nicheHeight").fill("450")
    page.locator("#nicheWidth").fill("560")
    page.locator("#nicheDepth").fill("550")
    page.locator("#nicheBottom").fill("800")
    page.locator("#nicheSave").click()
    matches_status(page,"Cote de nișă nevalide")
    page.locator("#nicheBottom").fill("1100")
    page.locator("#nicheSave").click()
    matches_status(page,"Cotele nișei au fost salvate.")
    page.locator("#save").click()
    page.reload()
    count(page,1)
    page.locator("#list .item").first.click()
    assert page.locator("#nicheModel").input_value()=="KKS5102"
    assert page.locator("#nicheBottom").input_value()=="30"
    page.locator("#nicheSlot").select_option("combi")
    assert page.locator("#nicheBottom").input_value()=="1100"
    assert page.locator("#nicheModel").input_value()=="CM244RVS"
    with page.expect_download() as e: page.locator("#export").click()
    exported=json.loads(Path(e.value.path()).read_text())
    assert exported["items"][0]["nichePlan"]["combi"]["bottom"]==1100
    upload(page,exported)
    matches_status(page,"Proiect încărcat.")
    count(page,1)
    assert not errors, errors
    if os.getenv("NICHE_SCREENSHOT"):
        page.locator("#front").click()
        page.locator("#stage").screenshot(path=os.getenv("NICHE_SCREENSHOT"))
    page.close()

    page,errors=page_for(390,844)
    assert 290<=page.locator("#stage canvas").first.bounding_box()["height"]<660
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("#catalogFilter").select_option("780")
    page.locator("#catalog [data-catalog-id='bz780-base-door-600']").click()
    count(page,1)
    assert not errors,errors
    browser.close()
server.shutdown()
print("Desktop and narrow viewport: canvas, both languages, catalog, legacy copy/save/export, import validation, room limits, fixture/door/window placement and round-trip, opening collisions, niche dimension comparison, invalid overlap rollback, undo passed.")
