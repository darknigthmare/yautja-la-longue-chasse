import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  HUNTER_VIEWS_V187, FAMILY_VIEWS_V187, VIEW_CANVAS_V187, layerOrderForViewV187,
  requiredViewsForFamilyV187, validatePieceManifestV187, resolvePieceForViewV187,
  isViewRenderableV187, pieceAssetPathV187,
} from "../app/game/hunterPartViewsV187.ts";

const full = (status, extra = {}) => ({ poses: ["idle"], layers: ["base", "shadow"], status, hasZoneMask: true, ...extra });

test("V187 : 15 vues, profils sur la toile du rig 256×384", () => {
  assert.equal(HUNTER_VIEWS_V187.length, 15);
  assert.deepEqual(VIEW_CANVAS_V187.SR, { width: 256, height: 384, anchor: "feet" });
  for (const v of HUNTER_VIEWS_V187) assert.ok(VIEW_CANVAS_V187[v], v);
});

test("V187 : 26 familles uniques, identiques à la matrice de la bible", () => {
  const ids = FAMILY_VIEWS_V187.map(f => f.familyId);
  assert.equal(ids.length, 26);
  assert.equal(new Set(ids).size, 26);
  const doc = readFileSync(new URL("../docs/customisation-yautja-v187-vues-interchangeabilite.md", import.meta.url), "utf8");
  const rows = doc.split("## 5. Matrice")[1].split("**Hors V177")[0].split("\n")
    .filter(l => l.startsWith("| ") && !l.startsWith("| Famille"));
  assert.equal(rows.length, 26);
  const groups = ["side", "front", "back", "threeQuarter", "top", "top25", "portrait"];
  rows.forEach((row, i) => {
    const cells = row.split("|").slice(1, -1).map(c => c.trim());
    const fam = FAMILY_VIEWS_V187[i];
    groups.forEach((g, j) => assert.equal(cells[j + 1][0] === "—" ? "-" : cells[j + 1][0], fam.views[g], `${fam.familyId}.${g}`));
    assert.equal(cells.slice(1, 8).some(c => c.includes("A")), fam.asymmetric, `${fam.familyId} asymétrie`);
  });
});

test("V187 : familles asymétriques attendues", () => {
  const asym = FAMILY_VIEWS_V187.filter(f => f.asymmetric).map(f => f.familyId).sort();
  assert.deepEqual(asym, ["brassards", "cuissard", "epaules", "gauntlet", "genou", "jambieres", "plasmacaster", "protheses", "shock-gauntlet", "wristblades"]);
});

test("V187 : vues obligatoires — biomask inclut dessus, 2.5D et gros plan visage", () => {
  const r = requiredViewsForFamilyV187("biomask");
  for (const v of ["SR", "SL", "F", "B", "T", "T25", "PF", "CU-FACE"]) assert.ok(r.includes(v), v);
  assert.ok(!requiredViewsForFamilyV187("medicomp").includes("B"));
});

test("V187 : ordre des calques — le caster passe devant le corps en profil, la cape au fond", () => {
  const side = layerOrderForViewV187("SR");
  assert.ok(side.indexOf("caster") > side.indexOf("body"));
  assert.ok(side.indexOf("cape.far") < side.indexOf("body"));
  const back = layerOrderForViewV187("B");
  assert.ok(back.indexOf("backpack") > back.indexOf("body.back"));
  assert.ok(back.indexOf("dreads") > back.indexOf("backpack"));
});

test("V187 : SL miroir d'une pièce asymétrique refusé", () => {
  const issues = validatePieceManifestV187({ pieceId: "shoulder-x", slot: "epaule-gauche", familyId: "epaules",
    asymmetric: true, mirrorable: false, zones: ["primary"], visualCertified1to1: false,
    views: { SR: full("generated", { baseHash: "abc" }), SL: full("generated", { baseHash: "abc" }) } });
  assert.ok(issues.some(i => i.code === "mirrored-asymmetric"));
});

test("V187 : famille asymétrique déclarée symétrique ou mirrorable refusée", () => {
  const issues = validatePieceManifestV187({ pieceId: "g", slot: "gauntlet", familyId: "gauntlet",
    asymmetric: false, mirrorable: true, zones: [], visualCertified1to1: false, views: {} });
  assert.ok(issues.some(i => i.code === "asymmetry-required"));
});

test("V187 : art-reviewed exige toutes les vues obligatoires et le masque de zones", () => {
  const issues = validatePieceManifestV187({ pieceId: "mask-y", slot: "biomask", familyId: "biomask",
    asymmetric: false, mirrorable: true, zones: ["mask-tint"], visualCertified1to1: false,
    views: { SR: full("art-reviewed"), SL: full("integrated", { hasZoneMask: false }) } });
  assert.ok(issues.some(i => i.code === "missing-required-view" && i.detail === "B"));
  assert.ok(issues.some(i => i.code === "missing-zone-mask" && i.detail === "SL"));
});

test("V187 : pas de certification 1:1 prématurée", () => {
  const issues = validatePieceManifestV187({ pieceId: "c", slot: "cape", familyId: "cape", asymmetric: false,
    mirrorable: true, zones: [], visualCertified1to1: true, views: { SR: full("generated") } });
  assert.ok(issues.some(i => i.code === "premature-1to1"));
});

test("V187 : repli sur la pièce par défaut quand la vue n'est pas prête", () => {
  const piece = { pieceId: "pack-z", slot: "dos", familyId: "dos", asymmetric: false, mirrorable: true,
    zones: [], visualCertified1to1: false, views: { SR: full("tech-tested"), B: full("generated") } };
  assert.ok(isViewRenderableV187(piece, "SR"));
  assert.deepEqual(resolvePieceForViewV187(piece, "none", "SR"), { pieceId: "pack-z", fallback: false });
  const back = resolvePieceForViewV187(piece, "none", "B");
  assert.equal(back.pieceId, "none"); assert.equal(back.fallback, true);
  assert.equal(resolvePieceForViewV187(undefined, "none", "T").fallback, true);
});

test("V187 : chemin d'asset versionné", () => {
  assert.equal(pieceAssetPathV187({ slot: "biomask", pieceId: "mr-black" }, "F34R", "idle", 3, "base"),
    "/game/assets/v187/actors/yautja/hunter/biomask/mr-black/F34R/idle_03_base.png");
});
