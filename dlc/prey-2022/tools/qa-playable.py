"""Exercise the real Mausoleum, the 37 chapter openings, and the downloadable offline edition."""
import os
import subprocess
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic, sleep
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
DLC = ROOT / "dlc/prey-2022"
CSS_HTML = '<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/host.css"><div id="root"></div><script src="/host.js"></script></html>'
BUNDLE = """
require('esbuild').buildSync({
  entryPoints: ['tests/browser/mausoleum-v94.fixture.tsx'],
  outfile: process.argv[1], bundle: true, format: 'iife',
  jsx: 'automatic', external: ['/game/*'], define: {'process.env.NODE_ENV':'"production"'}
})
"""


def wait_for(condition):
    end = monotonic() + 15
    while not condition():
        if monotonic() > end:
            raise AssertionError("Browser state did not reach the expected value")
        sleep(0.075)


def move(page, frame):
    initial = frame.evaluate("window.__PREY_QA__.get().x")
    page.keyboard.down("d")
    try:
        wait_for(lambda: frame.evaluate("window.__PREY_QA__.get().x") > initial + 10)
    finally:
        page.keyboard.up("d")


def exercise_museum(page, origin):
    def approach(key):
        page.locator("[data-mausoleum-pedestal=prey]").click()
        scene = page.locator("[data-mausoleum-x]")
        wait_for(lambda: scene.get_attribute("data-mausoleum-x") == "180")
        scene.focus()
        page.keyboard.press(key)

    page.goto(origin)
    page.evaluate("window.__mausoleumAuditV94.reset(false,true)")
    pedestal = page.locator("[data-mausoleum-pedestal=prey]")
    wait_for(lambda: pedestal.get_attribute("data-dlc-state") == "ready")
    approach("f")
    page.get_by_role("button", name="Lancer la chronique", exact=True).click()
    frame = page.locator('iframe[title="Campagnes de PREY 1719"]').element_handle().content_frame()
    frame.locator("[data-start=human]").click()
    move(page, frame)
    page.evaluate("window.__mausoleumAuditV94.suspend(true)")
    wait_for(lambda: frame.evaluate("window.PreyInput.paused()"))
    before = frame.evaluate("window.__PREY_QA__.get().x")
    page.keyboard.down("d")
    sleep(0.2)
    page.keyboard.up("d")
    assert frame.evaluate("window.__PREY_QA__.get().x") == before
    page.evaluate("window.__mausoleumAuditV94.suspend(false)")
    wait_for(lambda: not frame.evaluate("window.PreyInput.paused()"))
    frame.locator("#btnMenu").click()
    frame.locator("[data-start=feral]").click()
    move(page, frame)
    page.get_by_role("button", name="Revenir au piédestal").click()
    wait_for(lambda: page.locator("iframe").count() == 0)
    assert page.locator("[data-mausoleum-x]").get_attribute("data-mausoleum-x") == "180"
    assert len(page.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("yautja.prey.2022.dlc.v06:"))')) == 1
    page.evaluate("window.__mausoleumAuditV94.reset(true)")
    approach("Enter")
    assert page.get_by_role("button", name="Lancer la chronique", exact=True).is_disabled()
    print("PASS · Mausolée, pause, sauvegarde par chasseur, retour et aperçu", flush=True)


def exercise_campaigns(page, origin):
    # Grant chapter selection only in this isolated QA profile.
    page.add_init_script("""
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.preyFrames = new Set();
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (image instanceof HTMLImageElement && image.src.includes('/assets/sprites/')) window.preyFrames.add(image.src);
        return draw.call(this, image, ...args);
      };
    """)
    page.goto(origin + "/game/dlc/prey-1719/index.html?unlock=1")
    for campaign, prefix, count in [("human", "H", 22), ("feral", "F", 15)]:
        page.locator(f"[data-start={campaign}]").click()
        chapters = page.locator("#chapterList .chapterBtn")
        assert chapters.count() == count
        for i in range(count):
            chapters.nth(i).click()
            id_ = f"{prefix}{i + 1:02d}"
            page.evaluate("window.preyFrames.clear()")
            wait_for(lambda: page.evaluate("id => window.__PREY_QA__.get().chapter === id && window.preyFrames.size > 0", id_))
        page.locator("#btnMenu").click()
        print(f"PASS · {count} ouvertures et rendus Canvas ({campaign})", flush=True)


def exercise_portable(page, portable):
    page.context.set_offline(True)
    network = []
    page.on("request", lambda r: network.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.goto(portable.as_uri())
    for campaign in ["human", "feral"]:
        page.locator(f"[data-start={campaign}]").click()
        move(page, page)
        page.locator("#btnMenu").click()
    expected = {}
    portraits = []
    for source, folder in ((DLC / "runtime", "assets"), (DLC / "v0.6.0", "assets/icons")):
        for image in (source / folder).rglob("*"):
            if image.suffix not in {".webp", ".png", ".svg"}:
                continue
            digest = sha256(image.read_bytes()).hexdigest()
            if image.parent.name == "portraits":
                portraits.append(digest)
            else:
                expected[image.relative_to(source).as_posix()] = digest

    packed = page.evaluate("""async () => {
      async function decodeAndHash(url) {
        if (!url.startsWith("data:image/")) throw Error("Image non embarquée");
        const image = new Image(); image.src = url; await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw Error("Image vide");
        const bytes = await (await fetch(url)).arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        return Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
      }
      const files = {};
      for (const [path, url] of Object.entries(window.PREY_SPRITE_DATA)) files[path] = await decodeAndHash(url);
      for (const [name, url] of Object.entries(window.PREY_ICON_DATA)) files["assets/icons/" + name] = await decodeAndHash(url);
      const portraits = [];
      for (const image of document.querySelectorAll(".preyPortraits img")) portraits.push(await decodeAndHash(image.src));
      return {files, portraits};
    }""")
    assert packed["files"] == expected, "Le contenu graphique du portable diffère des sources du DLC"
    assert sorted(packed["portraits"]) == sorted(portraits), "Les portraits du menu diffèrent des sources"
    assert not network, network
    print(f"PASS · deux campagnes et {len(expected) + len(portraits)} images vérifiées hors ligne", flush=True)


def main():
    subprocess.run(["node", "dlc/prey-2022/tools/export-portable.mjs"], check=True, cwd=ROOT)
    with TemporaryDirectory() as folder:
        tmp = Path(folder)
        with ZipFile(DLC / "distribution/PREY_1719_JOUABLE.zip") as bundle:
            portable = tmp / "PREY_1719_PORTABLE.html"
            portable.write_bytes(bundle.read(portable.name))
        assert portable.read_bytes() == (DLC / ".generated" / portable.name).read_bytes()
        (tmp / "index.html").write_text(CSS_HTML, encoding="utf-8")
        subprocess.run(["node", "-e", BUNDLE, str(tmp / "host.js")], cwd=ROOT, check=True)

        class Handler(SimpleHTTPRequestHandler):
            def translate_path(self, url):
                fixed = {"/": "index.html", "/host.css": "host.css", "/host.js": "host.js"}
                if url in fixed:
                    return str(tmp / fixed[url])
                return super().translate_path(url)

            def log_message(self, *args):
                pass

        with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT / "public"))) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            origin = f"http://127.0.0.1:{server.server_port}"
            try:
                with sync_playwright() as pw:
                    executable = os.environ.get("PREY_CHROMIUM")
                    args = ["--disable-gpu", "--renderer-process-limit=1", "--disable-accelerated-2d-canvas",
                            "--disable-software-rasterizer", "--num-raster-threads=1"] if executable else []
                    for action, argument in [(exercise_museum, origin), (exercise_campaigns, origin), (exercise_portable, portable)]:
                        with pw.chromium.launch(executable_path=executable, args=args) as browser:
                            page = browser.new_page(viewport={"width": 1280, "height": 900})
                            errors = []
                            page.on("pageerror", lambda e: errors.append(str(e)))
                            action(page, argument)
                            assert not errors, errors
            finally:
                server.shutdown()


if __name__ == "__main__":
    main()
