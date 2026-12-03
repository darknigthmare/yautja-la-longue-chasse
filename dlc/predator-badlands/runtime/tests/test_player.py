"""Smoke-test the distributed player, its offline assets and hunter-specific save slots.

Run from any directory with Python, Playwright and its Chromium installed.
CHROMIUM_PATH can point to an existing Chromium executable.
"""
import os
import shlex
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[4]
PUBLIC = REPO / "public"
PLAYER = Path("game/dlc/predator-badlands/index.html")


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_player():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=PUBLIC)) as server, \
            TemporaryDirectory() as profile, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/{PLAYER.as_posix()}"
        first = "2026-11-01T00:00:00.000Z"
        second = "2026-11-02T00:00:00.000Z"
        errors, http_requests = [], []

        def open_browser():
            context = playwright.chromium.launch_persistent_context(
                profile, executable_path=os.getenv("CHROMIUM_PATH") or None,
                args=shlex.split(os.getenv("CHROMIUM_ARGS", "")),
            )
            context.on("page", track)
            page = context.pages[0]
            track(page)
            return context

        def track(page):
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda request: http_requests.append(request.url)
                    if request.url.startswith(("http://", "https://")) else None)

        def load(page, owner=None):
            params = {"qa": "1"}
            if owner is not None:
                params["owner"] = owner
            assert page.goto(base + "?" + urlencode(params)).ok
            page.locator('body[data-runtime="ready"]').wait_for()

        def snapshot(page):
            return page.evaluate("BADLANDS_DEBUG.snapshot()")

        try:
            with open_browser() as context:
                page = context.pages[0]
                page.goto((PUBLIC / PLAYER).as_uri())
                page.locator('body[data-runtime="ready"]').wait_for()
                assert page.locator('[data-new]').count() == 2
                assert not http_requests, "The offline player fetched a remote asset"
                saved_depths = {}
                for campaign in ("weyland", "predator"):
                    load(page, first)
                    page.locator(f'[data-new="{campaign}"]').click()
                    page.locator("#confirm").click()
                    initial_depth = snapshot(page)["player"]["depth"]
                    page.keyboard.press("q")
                    assert snapshot(page)["player"]["depth"] == (initial_depth + 1) % 4
                    saved_depths[campaign] = snapshot(page)["player"]["depth"]
                    page.locator("#save").click()
                    assert snapshot(page)["campaign"] == campaign

            # Opening the same browser profile again reads persisted on-disk storage.
            with open_browser() as context:
                page = context.pages[0]
                for outsider in (second, None):
                    load(page, outsider)
                    page.locator('[data-resume="weyland"]').click()
                    assert snapshot(page) is None
                for campaign in ("weyland", "predator"):
                    load(page, first)
                    page.locator(f'[data-resume="{campaign}"]').click()
                    restored = snapshot(page)
                    assert restored["campaign"] == campaign
                    assert restored["player"]["depth"] == saved_depths[campaign]
                page.locator("#codex").click()
                assert page.evaluate("""() => {
                  const count = BADLANDS_PICTURES.reduce((n, sheet) => n + Object.keys(sheet.frames).length, 0);
                  const entries = [...document.querySelectorAll('#artGrid figure')];
                  return entries.length === count && entries.every(entry => {
                    const image = entry.querySelector('canvas.codex-thumb');
                    if (!image || !image.getBoundingClientRect().width) return false;
                    const pixels = image.getContext('2d').getImageData(0, 0, image.width, image.height).data;
                    return pixels.some((alpha, i) => i % 4 === 3 && alpha > 180);
                  });
                }""")
                assert not errors, errors
                assert all(url.split("?")[0] == base for url in http_requests), http_requests
        finally:
            server.shutdown()


if __name__ == "__main__":
    test_player()
    print("OK · jeu hors ligne, deux campagnes, sauvegardes sur disque, profils isolés et codex")
