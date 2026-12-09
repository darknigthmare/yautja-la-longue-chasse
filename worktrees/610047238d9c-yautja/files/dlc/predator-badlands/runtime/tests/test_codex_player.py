"""Exercise the distributed Badlands player through real browser controls.

CHROMIUM_PATH=/path/to/chromium python runtime/tests/test_codex_player.py
Optional BADLANDS_QA_OUTPUT chooses the report/capture directory.
Optional CHROMIUM_ARGS supplies additional launch flags recorded in the report.

The scene query string is an explicit QA starting-point fixture. This test never
assigns game state or calls the game reducers from browser evaluation. Progress
after a starting point comes from keyboard, pointer, panel and save controls.
Mobile coverage is a 390x844 Chromium viewport, not a physical phone.
"""
import hashlib
import json
import os
import shlex
from datetime import datetime, timezone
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
OUTPUT = Path(os.getenv("BADLANDS_QA_OUTPUT", "/tmp/badlands-browser-qa"))


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_codex_player():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    checks, captures, errors, requests, responses = [], [], [], [], []
    report = {
        "startedAt": datetime.now(timezone.utc).isoformat(),
        "playerSha256": hashlib.sha256((PUBLIC / PLAYER).read_bytes()).hexdigest(),
        "chromiumExecutable": os.getenv("CHROMIUM_PATH") or "Playwright default",
        "chromiumArgs": shlex.split(os.getenv("CHROMIUM_ARGS", "")),
        "fixtures": "Real G.create via documented ?qa=1&campaign=expedition&scene=... only; no state writes",
        "viewports": [[1440, 960], [390, 844]],
        "checks": checks, "captures": captures, "pageErrors": errors,
        "limits": ["No physical controller or mobile device", "No artistic 1:1 certification", "No complete film campaign playthrough"],
    }
    owner = "2026-12-09T01:00:00.000Z"

    def check(label, condition):
        checks.append({"label": label, "passed": bool(condition)})
        assert condition, label

    def snap(page):
        return page.evaluate("BADLANDS_DEBUG.snapshot()")

    def capture(page, name, clip=None):
        path = OUTPUT / f"{name}.png"
        page.screenshot(path=str(path), full_page=False, clip=clip)
        captures.append({"name": name, "path": str(path), "bytes": path.stat().st_size})

    def coast_actor_pixels(page):
        # Read only the actual rendered torso. The actor is still at the coast spawn.
        return page.locator("#game").evaluate("c => Array.from(c.getContext('2d').getImageData(95,452,50,62).data)")

    def capture_coast_actor(page, name):
        bounds = page.locator("#game").bounding_box()
        capture(page, name, {"x": bounds["x"] + 55 * bounds["width"] / 1280,
            "y": bounds["y"] + 390 * bounds["height"] / 720,
            "width": 180 * bounds["width"] / 1280, "height": 175 * bounds["height"] / 720})

    def until(page, expression, timeout=10000):
        page.wait_for_function("() => { const s = BADLANDS_DEBUG.snapshot(); return s && (" + expression + "); }", timeout=timeout)

    def walk(page, x):
        start = snap(page)["player"]["x"]
        direction = "d" if x > start else "a"
        page.keyboard.down(direction)
        try:
            until(page, f"s.player.x {'>=' if x > start else '<='} {x}", timeout=14000)
        finally:
            page.keyboard.up(direction)

    def lane(page, depth):
        for _ in range(4):
            if snap(page)["player"]["depth"] == depth:
                return
            page.keyboard.press("q")
        raise AssertionError(f"Could not reach plane {depth}")

    def track(page):
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url) if r.url.startswith(("http://", "https://")) else None)
        page.on("response", lambda r: responses.append({"url": r.url, "status": r.status}) if r.status >= 400 else None)
        page.set_default_timeout(10000)

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=PUBLIC)) as server, \
            TemporaryDirectory(prefix="badlands-browser-profile-") as profile, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/{PLAYER.as_posix()}"

        def browser():
            context = pw.chromium.launch_persistent_context(profile,
                executable_path=os.getenv("CHROMIUM_PATH") or None,
                args=shlex.split(os.getenv("CHROMIUM_ARGS", "")), viewport={"width": 1440, "height": 960})
            context.on("page", track)
            track(context.pages[0])
            return context

        def load(page, scene=None, save_owner=owner):
            query = {"qa": "1", "owner": save_owner}
            if scene:
                query.update(campaign="expedition", scene=scene)
            response = page.goto(base + "?" + urlencode(query), wait_until="load")
            check(f"HTTP load {scene or 'menu'}", response.ok)
            page.locator('body[data-runtime="ready"]').wait_for()

        try:
            with browser() as context:
                page = context.pages[0]
                page.goto((PUBLIC / PLAYER).as_uri())
                page.locator('body[data-runtime="ready"]').wait_for()
                check("Standalone loads without remote assets", not requests)
                check("Three campaigns have start controls", page.locator("[data-new]").count() == 3)

                load(page)
                page.locator('[data-new="expedition"]').click()
                check("Expedition starts at coast intro", snap(page)["scene"] == "bl_coast" and snap(page)["phase"] == "intro")
                page.locator("#confirm").click()
                page.keyboard.press("1")
                check("Sword deployment begins with a timed hinge transition", snap(page)["huntKit"]["swordTransition"] is not None)
                until(page, "s.huntKit.sword === 'deployed' && !s.huntKit.swordTransition")
                check("Keyboard unfolds actual plasma sword", snap(page)["huntKit"]["sword"] == "deployed")
                page.keyboard.press("m")
                check("Scanner yields actual nearby targets", bool(snap(page)["huntKit"]["scan"]["targets"]))
                page.locator("#pause").click()
                frozen = snap(page)
                page.wait_for_timeout(250)
                check("Pause freezes simulation and scan/energy timers", snap(page) == frozen)
                # Open directly from pause; do not silently resume before the action.
                page.locator("#kitButton").click()
                frozen = snap(page)
                page.wait_for_timeout(250)
                check("Arsenal panel freezes simulation", snap(page) == frozen)
                page.locator('[data-kit-action="shield-toggle"]').click()
                check("Arsenal action from pause raises shield and folds sword", snap(page)["huntKit"]["shield"] and snap(page)["huntKit"]["sword"] == "folded")
                until(page, f"s.elapsed > {frozen['elapsed'] + .1}")
                check("Arsenal action resumes simulation from pause", page.locator("#event").is_hidden())
                page.keyboard.press("m")
                capture(page, "01_coast_scan_and_shield")

                page.keyboard.press("3")
                # Let scan/shield VFX expire so they cannot masquerade as clothing changes.
                until(page, "s.huntKit.scan.ttl === 0 && s.huntKit.events.every(e => s.elapsed - e.time > .5)")
                page.locator("#pause").click(); page.wait_for_timeout(80)
                on_pixels = coast_actor_pixels(page)
                capture_coast_actor(page, "09_tunic_on_folded_sword")
                page.locator("#kitButton").click()
                check("Tunic customization has a decoded usable sprite", page.locator('[data-kit-action="tunic-toggle"]').is_enabled())
                page.locator('[data-kit-action="tunic-toggle"]').click()
                check("Tunic button changes actual appearance state", snap(page)["expedition"]["tunic"] is False)
                page.locator("#pause").click(); page.wait_for_timeout(80)
                off_pixels = coast_actor_pixels(page)
                check("Removing tunic changes the rendered torso pixels", on_pixels != off_pixels)
                capture_coast_actor(page, "10_tunic_off_folded_sword")
                # Read the production role mapping without invoking any game reducer.
                role = page.evaluate("""() => {
                  const s = BADLANDS_DEBUG.snapshot();
                  const spec = BADLANDS_V2.data.campaigns.find(c => c.id === s.campaign).scenes.find(v => v.id === s.scene);
                  return BADLANDS_ROLES.playerArt(s, spec, false, false);
                }""")
                check("Expedition uses the modular unarmed player art", role == "dek_unarmed")
                page.locator("#confirm").click(); page.keyboard.press("1")
                until(page, "!s.huntKit.swordTransition && s.huntKit.events.every(e => s.elapsed - e.time > .5)")
                page.locator("#pause").click(); page.wait_for_timeout(80)
                visible = snap(page)
                check("Sword deploys with tunic removed and no transient effects",
                    visible["huntKit"]["sword"] == "deployed" and visible["expedition"]["tunic"] is False and
                    not visible["huntKit"]["shield"] and visible["huntKit"]["scan"]["ttl"] == 0)
                capture_coast_actor(page, "12_unarmed_base_sword_deployed")
                page.locator("#confirm").click(); page.keyboard.press("1")
                until(page, "!s.huntKit.swordTransition && s.huntKit.events.every(e => s.elapsed - e.time > .5)")
                page.locator("#pause").click(); page.wait_for_timeout(80)
                visible = snap(page)
                check("Sword folds with tunic removed and no transient effects",
                    visible["huntKit"]["sword"] == "folded" and visible["expedition"]["tunic"] is False and
                    not visible["huntKit"]["shield"] and visible["huntKit"]["scan"]["ttl"] == 0)
                # Inspect these two real captures for residual red blade pixels;
                # avoid a palette threshold that would reject skin/background art.
                capture_coast_actor(page, "13_unarmed_base_sword_folded")
                page.locator("#kitButton").click()
                page.locator('[data-kit-action="tunic-toggle"]').click()
                check("Tunic button restores appearance state", snap(page)["expedition"]["tunic"] is True)
                page.locator("#pause").click(); page.wait_for_timeout(80)
                check("Restoring tunic restores the same rendered torso pixels", coast_actor_pixels(page) == on_pixels)
                page.locator("#confirm").click()

                page.locator("#codex").click()
                count = page.locator("#loreGrid article").count()
                check("Codex has substantive entries", count >= 20)
                page.locator("#codexSearch").fill("Amengi")
                check("Codex search finds corrected statues", page.locator("#loreGrid article").count() >= 1 and "Amengi" in page.locator("#loreGrid").inner_text())
                page.locator("#codexSearch").fill("")
                categories = page.locator("#codexCategory option").evaluate_all("els => els.map(e=>({value:e.value,label:e.textContent}))")
                category = next(c["value"] for c in categories if "Arme" in c["label"])
                page.locator("#codexCategory").select_option(category)
                check("Category filter shows only its category", 0 < page.locator("#loreGrid article").count() < count and
                    all(t == category for t in page.locator("#loreGrid article > small").all_text_contents()))
                page.locator("#codexCategory").select_option("all")
                page.locator("#codexSearch").press_sequentially("grappin", delay=25)
                check("Typing P in search does not open a game overlay", page.locator("#preyPanel").is_hidden())
                check("Text search finds grappling reference", page.locator("#loreGrid article").count() >= 1)
                capture(page, "02_codex_search")
                page.locator("#codexSearch").fill("aucun-element-xxx")
                check("Empty search has zero results", page.locator("#loreGrid article").count() == 0)
                page.locator("#codexSearch").fill("")
                page.get_by_text("Illustrations et variantes", exact=True).click()
                check("Every atlas thumbnail contains visible pixels", page.locator("#artGrid").evaluate("""el => {
                  const nodes=[...el.querySelectorAll('canvas')];
                  return nodes.length>=98 && nodes.every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>180));
                }"""))
                page.locator("#closeCodex").click()

                load(page, "bl_coast")
                page.locator("#confirm").click(); walk(page, 330)
                check("Contextual skiff control appears at the vehicle", page.locator("#vehicleButton").is_visible())
                page.locator("#vehicleButton").click()
                check("Pointer control mounts the actual coastal skiff", snap(page)["huntKit"]["skiff"]["mounted"])
                capture(page, "14_skiff_mounted")
                route = page.evaluate("BADLANDS_HUNT_KIT.layout(BADLANDS_DEBUG.snapshot()).skiff")
                stop_x = route["obstacles"][0]["x"] - route["radius"]
                page.keyboard.down("d")
                try:
                    until(page, f"s.huntKit.skiff.x >= {stop_x-.01}", timeout=6000)
                finally:
                    page.keyboard.up("d")
                check("Coastal stratum stops vehicle at its physical radius", abs(snap(page)["huntKit"]["skiff"]["x"]-stop_x)<.001)
                page.keyboard.press("q")
                check("Skiff changes to a free parallel route", snap(page)["huntKit"]["skiff"]["depth"] == 2)
                page.keyboard.down("d")
                try:
                    until(page, "s.huntKit.skiff.x >= 1460", timeout=4000)
                finally:
                    page.keyboard.up("d")
                until(page, "s.huntKit.skiff.speed === 0")
                page.locator("#pause").click()
                mounted=snap(page);page.wait_for_timeout(250)
                check("Pause freezes the vehicle and its pilot together", snap(page)==mounted)
                capture(page, "15_skiff_parallel_route")
                page.locator("#save").click()
                load(page)
                page.locator('[data-resume="expedition"]').click()
                check("Saved vehicle and mounted pilot restore together", snap(page)["huntKit"]["skiff"]["mounted"] and
                    snap(page)["huntKit"]["skiff"]["x"]==mounted["huntKit"]["skiff"]["x"] and
                    snap(page)["player"]["x"]==snap(page)["huntKit"]["skiff"]["x"])
                page.keyboard.press("y")
                check("Keyboard dismounts onto a distinct ground position", not snap(page)["huntKit"]["skiff"]["mounted"] and
                    abs(snap(page)["player"]["x"]-snap(page)["huntKit"]["skiff"]["x"])>=90)

                load(page, "bl_coast")
                page.locator("#confirm").click(); page.keyboard.press("b")
                check("B attaches the elevated swing route", snap(page)["huntKit"]["grapple"]["mode"] == "swing")
                until(page, "s.huntKit.grapple.phase === 'swing' && Math.abs(s.huntKit.grapple.vx) > 80")
                page.locator("#pause").click(); swinging=snap(page)
                page.wait_for_timeout(200)
                check("Pause freezes pendulum and material inertia", snap(page)==swinging)
                capture(page,"18_grapple_swing")
                page.locator("#save").click(); load(page)
                page.locator('[data-resume="expedition"]').click()
                check("Saved swing resumes attached above ground", snap(page)["huntKit"]["grapple"]["mode"]=="swing" and snap(page)["player"]["z"]>0)
                before=snap(page)["player"]["x"];page.keyboard.press("b")
                until(page,f"s.huntKit.air && Math.abs(s.player.x - {before}) > 2")
                check("Releasing B preserves travel momentum", snap(page)["huntKit"]["grapple"] is None and snap(page)["huntKit"]["air"] is not None)
                page.locator("#pause").click();capture(page,"19_grapple_release")
                page.locator("#confirm").click();until(page,"s.player.z === 0 && !s.huntKit.air")

                load(page,"bl_coast");page.locator("#confirm").click()
                page.keyboard.press("1");until(page,"s.huntKit.sword === 'deployed' && !s.huntKit.swordTransition")
                page.keyboard.press("t")
                check("T begins a timed tonfa grip change", snap(page)["huntKit"]["styleTransition"] is not None)
                until(page,"s.huntKit.swordStyle === 'tonfa' && !s.huntKit.styleTransition")
                page.locator("#pause").click();capture(page,"20_tonfa_grip")
                check("Tonfa label reflects the active grip", "Tonfa" in page.locator("#kitStatus").inner_text())
                page.locator("#confirm").click();page.keyboard.down("d")
                until(page,"s.huntKit.motion.clothAngle < -.06 && s.huntKit.motion.dreadAngle < -.03")
                page.keyboard.up("d");page.locator("#pause").click();capture(page,"21_material_inertia")

                load(page,"bl_serpent");page.locator("#confirm").click();walk(page,340);lane(page,0)
                prey_hp=snap(page)["enemies"][0]["hp"];page.keyboard.press("4")
                until(page,"s.huntKit.traps.some(t => t.phase === 'holding')",timeout=5000)
                page.locator("#pause").click();held=snap(page)
                check("Energy Snare contains the living target without automatic damage", held["enemies"][0]["hp"]==prey_hp and held["huntKit"]["trapCells"]==1)
                capture(page,"22_energy_snare_holding")
                page.wait_for_timeout(200);check("Pause preserves the containment timer",snap(page)==held)
                page.locator("#save").click();load(page);page.locator('[data-resume="expedition"]').click()
                check("A saved restraint resumes on its actual target",snap(page)["huntKit"]["traps"][0]["phase"]=="holding")
                page.keyboard.press("c");check("C releases and disables the field",snap(page)["huntKit"]["traps"][0]["phase"]=="disarmed")
                page.keyboard.press("u");check("U recovers the finite device",snap(page)["huntKit"]["trapCells"]==2 and not snap(page)["huntKit"]["traps"])

                load(page,"bl_ship");page.locator("#confirm").click();walk(page,420)
                page.keyboard.press("i");until(page,"s.huntKit.gesture && s.huntKit.gesture.elapsed > .9")
                page.locator("#pause").click();greeting=snap(page)
                check("Greeting remains an optional non-damaging gesture",greeting["player"]["hp"]==100 and greeting["huntKit"]["gesture"] is not None)
                capture(page,"23_trophy_wall_and_greeting")
                page.wait_for_timeout(150);check("Pause freezes the gesture",snap(page)==greeting)
                page.locator("#confirm").click();page.keyboard.down("d");until(page,"!s.huntKit.gesture");page.keyboard.up("d")
                check("Movement interrupts the optional greeting",snap(page)["huntKit"]["gesture"] is None)

                load(page, "bl_fauna")
                page.locator("#confirm").click(); lane(page, 2); walk(page, 760)
                until(page, "s.huntKit.ecology.phase === 'feeding'", timeout=7000)
                page.locator("#pause").click()
                check("Predation leaves two live actors and the beetle body", sum(a["alive"] for a in snap(page)["huntKit"]["ecology"]["actors"])==2)
                capture(page, "16_scorpion_predation")
                frozen=snap(page);page.wait_for_timeout(250)
                check("Pause preserves animal positions and attack phase", snap(page)==frozen)
                page.locator("#confirm").click()
                until(page, "s.huntKit.ecology.phase === 'complete'", timeout=7000)
                check("Both witnessed predations are recorded", snap(page)["huntKit"]["ecology"]["observedKills"]==2 and
                    sum(a["alive"] for a in snap(page)["huntKit"]["ecology"]["actors"])==1)
                capture(page, "17_lizard_predation")
                page.keyboard.down("d")
                try:
                    until(page, "s.phase === 'outcome'", timeout=5000)
                finally:
                    page.keyboard.up("d")
                check("Fauna objective follows observation and traversal", snap(page)["phase"]=="outcome" and snap(page)["event"]=="food-chain-observed")

                load(page, "bl_cave")
                page.locator("#confirm").click()
                walk(page, 600)
                page.keyboard.press("0")
                check("Crystal responds to first shot", snap(page)["huntKit"]["crystals"][0]["hp"] == 1)
                until(page, "s.player.cooldown === 0")
                page.keyboard.press("0")
                check("Second shot starts warning before damage", snap(page)["huntKit"]["crystals"][0]["phase"] == "warning" and snap(page)["player"]["hp"] == 100)
                page.locator("#pause").click()
                capture(page, "03_cave_crystal_warning")
                frozen = snap(page); page.wait_for_timeout(250)
                check("Pause preserves crystal warning", snap(page) == frozen)
                page.locator("#confirm").click()
                until(page, "s.huntKit.crystals[0].phase === 'spent'", timeout=4000)
                check("Player outside warning area escapes impact", snap(page)["player"]["hp"] == 100)
                walk(page, 820); lane(page, 0)
                page.keyboard.down("d"); page.wait_for_timeout(700); page.keyboard.up("d")
                check("Walking is stopped by physical pillar", abs(snap(page)["player"]["x"] - 884) < .001)
                page.keyboard.press("6")
                check("Wristblade becomes stuck on actual pillar", snap(page)["huntKit"]["blades"]["stuck"] is not None)
                page.keyboard.press("7")
                check("Detachment consumes one blade and leaves recovery object", snap(page)["huntKit"]["blades"]["loaded"] == 1 and len(snap(page)["huntKit"]["blades"]["dropped"]) == 1)
                page.keyboard.press("8")
                check("Recovery restores blade only once", snap(page)["huntKit"]["blades"]["loaded"] == 2 and not snap(page)["huntKit"]["blades"]["dropped"])
                capture(page, "04_cave_pillar")

                load(page, "bl_trial")
                page.locator("#confirm").click(); walk(page, 600)
                for index in range(3):
                    page.locator("#kitButton").click()
                    page.locator('[data-kit-action="toy-start"]').click()
                    until(page, "s.huntKit.toy.phase === 'window'", timeout=3000)
                    page.keyboard.press("l")
                    check(f"Physical keyboard timed parade {index+1}", snap(page)["huntKit"]["toy"]["successes"] == index + 1)
                    if index < 2:
                        until(page, "s.huntKit.toy.phase === 'idle'", timeout=3000)
                check("Three parries complete trial without injury", snap(page)["phase"] == "outcome" and snap(page)["player"]["hp"] == 100)
                capture(page, "05_trial_completed")

                load(page, "bl_cockpit")
                page.locator("#confirm").click()
                page.keyboard.press("p")
                check("Remote hologram cannot launch a hunt", page.locator("#preyGrid button:disabled").count() == 3)
                page.locator("#closePrey").click(); walk(page, 420)
                until(page, "s.expedition.arrivalAnnounced === true", timeout=5000)
                arrival_at = snap(page)["expedition"]["arrivalAt"]
                check("Cockpit announcement occurs after three simulation seconds", 3 <= arrival_at < 3.1)
                # Inspect the visible contact after its fade-in, not its first
                # almost-transparent animation frame.
                until(page, f"s.elapsed >= {arrival_at + 3}")
                capture(page, "11_cockpit_arrival")
                page.locator("#pause").click()
                frozen = snap(page)
                page.locator("#preyButton").click()
                check("Console has three selectable prey routes", page.locator("#preyGrid button:not(:disabled)").count() == 3)
                page.wait_for_timeout(150)
                check("Hologram opened from pause freezes simulation", snap(page) == frozen)
                capture(page, "06_cockpit_hologram")
                page.locator("#preyGrid article").filter(has=page.get_by_role("heading", name="Bone Bison", exact=True)).get_by_role("button").click()
                check("Hologram action from pause changes persistent route choice", snap(page)["expedition"]["prey"] == "bison" and snap(page)["phase"] == "outcome")
                page.locator("#confirm").click()
                check("Hologram selection clears pause before outcome confirmation", snap(page)["phase"] == "exit")
                walk(page, 2450)
                check("Cockpit announcement timestamp is not repeated", snap(page)["expedition"]["arrivalAt"] == arrival_at)
                page.keyboard.press("e")
                check("Real passage enters selected bison encounter", snap(page)["scene"] == "bl_bison" and snap(page)["phase"] == "intro")
                page.locator("#save").click()
                check("Manual save reports success", "Sauvegarde manuelle" in page.locator("#storage").inner_text())

            # Relaunch a persistent browser profile: not merely in-memory restore.
            with browser() as context:
                page = context.pages[0]
                load(page, save_owner="2026-12-09T01:00:01.000Z")
                page.locator('[data-resume="expedition"]').click()
                check("Other hunter cannot resume these expedition slots", snap(page) is None)
                load(page)
                page.locator('[data-resume="expedition"]').click()
                restored = snap(page)
                check("Browser restart restores chosen encounter and prey", restored["scene"] == "bl_bison" and restored["expedition"]["prey"] == "bison")

                page.set_viewport_size({"width": 390, "height": 844})
                load(page, "bl_coast")
                page.locator("#confirm").click()
                page.locator('#touch [data-action="scan"]').click()
                check("390px touch strip scan is functional", snap(page)["huntKit"]["scan"]["ttl"] > 0)
                page.locator("#touchKit").click()
                page.locator('[data-kit-action="sword-toggle"]').click()
                until(page, "s.huntKit.sword === 'deployed' && !s.huntKit.swordTransition")
                check("390px arsenal button operates sword", snap(page)["huntKit"]["sword"] == "deployed")
                check("390px page has no horizontal document overflow", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                capture(page, "07_mobile_coast")
                page.locator("#codex").click(); page.locator("#codexSearch").fill("Amengi")
                check("390px codex search remains operable", page.locator("#loreGrid article").count() >= 1)
                capture(page, "08_mobile_codex")
                check("No browser JavaScript errors", not errors)
                check("No failed HTTP resources", not responses)
                check("Player makes no remote network requests", all(u.split('?')[0] == base for u in requests))
            report["passed"] = True
        except Exception as error:
            report["passed"] = False
            report["failure"] = str(error)
            raise
        finally:
            report["finishedAt"] = datetime.now(timezone.utc).isoformat()
            report["failedResponses"] = responses
            report["requestCount"] = len(requests)
            (OUTPUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
            server.shutdown()
    return report


if __name__ == "__main__":
    result = test_codex_player()
    print(f"OK · {len(result['checks'])} contrôles, {len(result['captures'])} captures · {OUTPUT / 'report.json'}")
