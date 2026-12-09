"""Check six props in five playable chapters and write qa/ACCESSOIRES_EN_JEU.jpg.

Run with Python Playwright, Pillow, DejaVu Sans and Chromium installed. PREY_CHROMIUM
may specify an existing browser. Chapter positioning uses the game’s QA API; all
captured pixels come from the live game canvas.
"""
import base64
import io
import os
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
DLC = ROOT / "dlc/prey-2022"
INIT = """
const proto = CanvasRenderingContext2D.prototype;
const originalDraw = proto.drawImage, originalClear = proto.clearRect;
window.drawnProps = new Set();
proto.clearRect = function(...args) { if(this.canvas.id==='game') drawnProps.clear(); return originalClear.apply(this,args); };
proto.drawImage = function(image,...args) {
  if(this.canvas.id==='game' && image.src?.includes('/assets/props/')) {
    const [x,y,w,h]=args, m=this.getTransform(), pt=(a,b)=>new DOMPoint(a,b).matrixTransform(m);
    const points=[pt(x,y),pt(x+w,y),pt(x,y+h),pt(x+w,y+h)];
    if(points.every(p=>p.x>=0 && p.x<1280 && p.y>=0 && p.y<720))
      drawnProps.add(image.src.split('/').pop().split('.')[0]);
  }
  return originalDraw.call(this,image,...args);
};
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def read_canvas(page):
    raw = page.locator("#game").evaluate("c=>c.toDataURL('image/png').split(',')[1]")
    return Image.open(io.BytesIO(base64.b64decode(raw))).convert("RGB")


def run():
    subprocess.run(["node", "dlc/prey-2022/tools/prepare-runtime.mjs"], cwd=ROOT, check=True)
    panels = []
    errors = []
    # The chapter selector and the existing QA positioning API use isolated local saves.
    views = [
        ("H05", 1, 1, -90, ["hide-lodge"], (280, 345, 990, 700), "H05   Allée des tipis", "Loge comanche"),
        ("H11", 3, 1, -95, ["wood-cage", "canvas-tent"], (210, 345, 920, 700), "H11   Camp des voyageurs", "Tente de toile et cages"),
        ("H12", 1, 1, -105, ["iron-trap"], (270, 345, 980, 700), "H12   Clairière des trappeurs", "Piège de fer"),
        ("H16", 1, 1, -100, ["orange-flower"], (240, 345, 950, 700), "H16   Froid comme la pierre", "Fleur orange au premier objectif"),
    ]
    handler = partial(QuietHandler, directory=str(ROOT / "public"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw, pw.chromium.launch(executable_path=os.environ.get("PREY_CHROMIUM"),
                args=["--disable-gpu","--disable-software-rasterizer","--num-raster-threads=1"]) as browser:
                page = browser.new_page(viewport={"width":1280,"height":900})
                page.add_init_script(INIT)
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("response",lambda r:errors.append(str(r.status)+" "+r.url) if r.status>=400 and "/assets/" in r.url else None)
                origin = f"http://127.0.0.1:{server.server_port}/game/dlc/prey-1719/index.html"
                for chapter,zone,lane,offset,props,crop,title,caption in views:
                    page.goto(origin + f"?campaign=human&chapter={chapter}#slot=prop-review")
                    page.wait_for_function("(id)=>window.__PREY_QA__?.get().chapter===id",arg=chapter)
                    page.evaluate("([z,l,offset])=>{__PREY_QA__.teleport(z,l);__PREY_QA__.position(__PREY_QA__.get().x+offset,l);}",[zone,lane,offset])
                    page.wait_for_function("(ids)=>ids.every(id=>drawnProps.has(id))",arg=props)
                    page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
                    assert page.evaluate("(ids)=>ids.every(id=>drawnProps.has(id))",props)
                    panels.append((title,caption,read_canvas(page).crop(crop)))
                    print("PASS",chapter,props,flush=True)
                page.goto(origin + "?campaign=feral&chapter=F02#slot=prop-review")
                page.wait_for_function("window.__PREY_QA__?.get().chapter==='F02'")
                page.wait_for_load_state("networkidle")
                page.evaluate("()=>{__PREY_QA__.weapon(1);__PREY_QA__.ranged()}")
                page.wait_for_function("drawnProps.has('crossbolt')",timeout=2500)
                assert "crossbolt" in page.evaluate("__PREY_QA__.get().weaponUses")
                assert not errors, errors
                print("PASS F02 crossbolt and no script/asset errors",flush=True)
        finally:
            server.shutdown()

    output = Image.new("RGB",(1444,846),"#141713")
    draw = ImageDraw.Draw(output)
    titlefont=ImageFont.truetype("DejaVuSans-Bold.ttf",20)
    subfont=ImageFont.truetype("DejaVuSans.ttf",17)
    for i,(title,caption,photo) in enumerate(panels):
        x=8+(i%2)*718
        y=8+(i//2)*415
        output.paste(photo,(x,y))
        draw.text((x+3,y+362),title,font=titlefont, fill="#efe9db")
        draw.text((x+3,y+388),caption,font=subfont, fill="#c3bcaa")
    output.save(DLC / "qa/ACCESSOIRES_EN_JEU.jpg",quality=92,subsampling=0)

if __name__ == "__main__":
    run()
