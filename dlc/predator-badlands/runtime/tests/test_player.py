"""Smoke-test all three campaigns, offline art and hunter/campaign save isolation.

Run from any directory with Python, Playwright and its Chromium installed.
CHROMIUM_PATH can point to an existing Chromium executable.
Build runtime/build.py first so this exercises the current distributed HTML.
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
CAMPAIGNS = ("weyland", "predator", "expedition")


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_player():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=PUBLIC)) as server, \
            TemporaryDirectory() as profile, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/{PLAYER.as_posix()}"
        owners = ("2026-11-01T00:00:00.000Z", "2026-11-02T00:00:00.000Z", None)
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
            # Keep one decoded atlas/render surface alive between cases while
            # retaining the same browser profile and its real on-disk slots.
            context = page.context
            page.close()
            page = context.new_page()
            assert page.goto(base + "?" + urlencode(params)).ok
            page.locator('body[data-runtime="ready"]').wait_for()
            return page

        def snapshot(page):
            return page.evaluate("BADLANDS_DEBUG.snapshot()")

        try:
            with open_browser() as context:
                page = context.pages[0]
                page.goto((PUBLIC / PLAYER).as_uri())
                page.locator('body[data-runtime="ready"]').wait_for()
                for attribute in ("data-new", "data-resume"):
                    available = page.locator(f'[{attribute}]').evaluate_all(
                        "(buttons, attribute) => buttons.map(button => button.getAttribute(attribute))",
                        attribute,
                    )
                    assert sorted(available) == sorted(CAMPAIGNS), available
                assert not http_requests, "The offline player fetched a remote asset"
                saved = {}
                for owner_index, owner in enumerate(owners):
                    # A different hunter and the direct player must not discover
                    # any of the campaigns already saved by another owner.
                    if owner_index:
                        for campaign in CAMPAIGNS:
                            page = load(page, owner)
                            page.locator(f'[data-resume="{campaign}"]').click()
                            assert snapshot(page) is None, (owner, campaign)
                            assert "Aucune sauvegarde valide" in page.locator("#storage").inner_text()
                    for campaign_index, campaign in enumerate(CAMPAIGNS):
                        page = load(page, owner)
                        page.locator(f'[data-new="{campaign}"]').click()
                        page.locator("#confirm").click()
                        initial_depth = snapshot(page)["player"]["depth"]
                        # Vary the marker across hunters and campaigns through
                        # real controls, without writing the game state.
                        steps = 1 + (campaign_index + owner_index) % 3
                        for step in range(steps):
                            page.keyboard.press("q")
                            assert snapshot(page)["player"]["depth"] == (initial_depth + step + 1) % 4
                        current = snapshot(page)
                        assert current["campaign"] == campaign
                        saved[(owner, campaign)] = {
                            "scene": current["scene"], "depth": current["player"]["depth"],
                        }
                        page.locator("#save").click()
                        assert "Sauvegarde manuelle" in page.locator("#storage").inner_text()

            # Opening the same browser profile again reads persisted on-disk storage.
            with open_browser() as context:
                page = context.pages[0]
                for owner in owners:
                    for campaign in CAMPAIGNS:
                        page = load(page, owner)
                        page.locator(f'[data-resume="{campaign}"]').click()
                        restored = snapshot(page)
                        assert restored is not None, (owner, campaign)
                        assert restored["campaign"] == campaign
                        assert restored["scene"] == saved[(owner, campaign)]["scene"]
                        assert restored["player"]["depth"] == saved[(owner, campaign)]["depth"], (owner, campaign)
                page.locator("#codex").click()
                illustrations = page.locator("#codexPanel details").filter(has=page.locator("#artGrid"))
                assert illustrations.count() == 1
                assert not illustrations.evaluate("details => details.open"), "Illustrations must start collapsed"
                assert page.locator("#artGrid").is_hidden()
                illustrations.locator("summary").click()
                assert illustrations.evaluate("details => details.open")
                assert page.locator("#artGrid").is_visible()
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
    print("OK · jeu hors ligne, trois campagnes, neuf sauvegardes reprises sur disque, "
          "profils/campagnes isolés et illustrations repliées puis ouvertes")
