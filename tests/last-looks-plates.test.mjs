import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import quests from "../app/game/data/lastLooks.json" with { type: "json" };
import originals from "../app/game/data/lastLooksOriginal.json" with { type: "json" };
import workbook from "../app/game/clanWarV85Source.json" with { type: "json" };
import { GAME_RESERVE_GRAND_LAYOUTS } from "../app/game/systems/gameReserveGrandHuntData.ts";
import { lastLookPlate, lastLookDetail } from "../app/game/systems/lastLooksPlates.ts";
import { lastLooksFieldSite } from "../app/game/systems/lastLooksFieldSites.ts";
import { encounterForSave } from "../app/game/systems/lastLooks.ts";

function asset(src) {
  assert.match(src, /^\/game\/[A-Za-z0-9._/-]+\.(?:png|webp)$/);
  assert.ok(!src.includes(".."));
  try {
    return readFileSync(new URL("../public" + src, import.meta.url));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    // Sparse checkouts still need an exact, case-sensitive match in this commit.
    return execFileSync("git", ["show", "HEAD:public" + src], { maxBuffer: 8 * 1024 * 1024 });
  }
}

test("40 current memories, 18 optical stills and 102 contextual readings keep their exact words", () => {
  const sources = new Set(), recorded = new Set();
  let clues = 0;
  for (const q of quests) {
    for (const invalid of [-1, 0.5, 3]) assert.equal(lastLookPlate(q, invalid), undefined);
    for (let frame = 0; frame < 3; frame++) {
      const plate = lastLookPlate(q, frame);
      const detail = lastLookDetail(q, frame);
      assert.ok(plate, q.id);
      if ("src" in plate) sources.add(plate.src);
      if (plate.kind === "recording") {
        assert.equal(plate.src, "/game/last-looks/" + q.id + "-" + (frame + 1) + ".webp");
        assert.equal(detail, undefined);
        recorded.add(plate.src);
      } else {
        assert.ok(plate.legend && detail?.cue, q.id);
        assert.equal(detail.before + detail.cue + detail.after, q.memory[frame]);
        clues++;
      }
    }
  }
  assert.equal(quests.length, 40);
  assert.equal(recorded.size, 18);
  assert.equal(clues, 102);
  for (const src of sources) {
    const bytes = asset(src);
    const signature = src.endsWith(".webp") ? bytes.toString("ascii", 8, 12) : bytes.toString("ascii", 1, 4);
    assert.equal(signature, src.endsWith(".webp") ? "WEBP" : "PNG", src);
  }
});

test("The chart uses the actual walkable lane, reserve, arena or neighboring territories", () => {
  const regions = workbook.entries.filter(entry => entry.sheet === "Territoires de Korthas");
  const column = (id, letter) => regions.find(e => e.id === id).fields.find(f => f.column === letter).value;
  let terrain = 0, reserve = 0, arenas = 0, territories = 0;
  for (const q of quests) {
    const plate = lastLookPlate(q, 0);
    const site = lastLooksFieldSite(q.id);
    if (plate.kind === "recording") continue;
    if (q.sector === "earth") {
      assert.equal(plate.kind, "lanes");
      assert.equal(plate.lane, Number(site.split(":")[1]));
      assert.ok(q.site.includes(plate.legend));
      assert.notEqual(plate.tiles[plate.lane][plate.x], "#");
      assert.equal([...plate.tiles[plate.lane].slice(0, plate.x)].filter(c => c !== "#").length, 3);
      terrain++;
    }
    if (q.sector === "reserve") {
      const layout = Object.values(GAME_RESERVE_GRAND_LAYOUTS).find(l => l.sectors.some(area => area.name === site));
      assert.equal(plate.src, layout.art.background.src);
      assert.ok(q.site.includes(layout.name));
      reserve++;
    }
    if (q.sector === "pit") {
      assert.ok(plate.src.endsWith("/" + site + "/p0-depth.png"));
      arenas++;
    }
    if (q.sector === "clan") {
      assert.equal(plate.kind, "territory");
      assert.equal(plate.legend, column(site, "D"));
      assert.deepEqual(plate.links, column(site, "F").match(/CON-T\d{2}/g).map(id => column(id, "D")));
      territories++;
    }
  }
  assert.deepEqual([terrain, reserve, arenas, territories], [4, 4, 4, 4]);
  const path = lastLookPlate(quests.find(q => q.id === "regard-27"), 1);
  assert.equal(path.kind, "path");
  assert.deepEqual(path.stops.map(stop => stop.position), [0, 4, 12]);
});

test("Original witnesses and endings are still selected by the ledger, without migration", () => {
  const former = new Map(originals.map(q => [q.id, q]));
  assert.equal(former.size, 9);
  for (const q of quests.filter(row => former.has(row.id))) {
    const legacy = { version: 1, records: { [q.id]: "first-ending" } };
    const copy = structuredClone(legacy);
    assert.equal(encounterForSave(q, legacy, former), former.get(q.id));
    const current = { ...legacy, editions: { [q.id]: 2 } };
    assert.equal(encounterForSave(q, current, former), q);
    assert.deepEqual(legacy, copy);
  }
});
