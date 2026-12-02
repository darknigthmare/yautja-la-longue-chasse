"""Run from the repository root: python3 dlc/prey-2022/tools/qa-opening-chapters.py

Requires Python Playwright and Chromium. Install the browser with
`python3 -m playwright install chromium`, or set PREY_CHROMIUM to an existing executable.
"""
import os
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from time import monotonic

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[3]
SAVE_KEY = "yautja.prey.2022.dlc.v06:opening-chapters"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def play_opening(page, campaign, chapter, next_chapter):
    start = page.locator(f'[data-start="{campaign}"]')
    start.click()
    expect(page.locator("#stageTitle")).to_contain_text(chapter)
    results = page.locator("#result")
    expect(results).to_be_hidden()

    if campaign == "feral":
        page.keyboard.press("v")
    called_sarii = False
    deadline = monotonic() + 90
    page.keyboard.down("d")
    try:
        while not results.is_visible():
            if monotonic() > deadline:
                objective = page.locator("#objective").inner_text()
                raise AssertionError(f"{chapter} timed out at {objective!r}")
            if campaign == "human" and not called_sarii:
                if "Couloir de chasse" in page.locator("#zoneTag").text_content():
                    page.keyboard.press("f")
                    called_sarii = True
            page.keyboard.press("e")
            page.wait_for_timeout(120)
    finally:
        page.keyboard.up("d")

    if campaign == "human":
        assert called_sarii, "Naru never reached the deer trail"
    save = page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", SAVE_KEY)
    assert save["completed"][campaign] == [chapter]
    assert save["current"][campaign] == 1
    page.reload()
    start.click()
    expect(page.locator("#stageTitle")).to_contain_text(next_chapter)
    print(f"PASS · {chapter} terminé au clavier, {next_chapter} ouvert après rechargement", flush=True)


def main():
    subprocess.run(["node", "dlc/prey-2022/tools/prepare-runtime.mjs"], cwd=ROOT, check=True)
    handler = partial(QuietHandler, directory=str(ROOT / "public"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/game/dlc/prey-1719/index.html#slot=opening-chapters"
        try:
            with sync_playwright() as pw:
                executable = os.environ.get("PREY_CHROMIUM")
                args = ["--disable-gpu", "--disable-software-rasterizer", "--num-raster-threads=1"] if executable else []
                with pw.chromium.launch(executable_path=executable, args=args) as browser:
                    page = browser.new_page(viewport={"width": 1000, "height": 720}, reduced_motion="reduce")
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(url)
                    play_opening(page, "human", "H01", "H02")
                    page.locator("#btnMenu").click()
                    play_opening(page, "feral", "F01", "F02")
                    save = page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", SAVE_KEY)
                    assert save["completed"] == {"human": ["H01"], "feral": ["F01"]}
                    assert not errors, errors
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
