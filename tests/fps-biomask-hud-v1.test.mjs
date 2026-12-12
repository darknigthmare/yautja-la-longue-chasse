import assert from "node:assert/strict";
import test from "node:test";
import {
  drawFpsBiomaskHudV1, fpsBiomaskHudFamilyV1, fpsBiomaskHudReadoutBottomV1, fpsBiomaskHudChargeBarV1, FPS_BIOMASK_HUD_PROVENANCE_V1,
} from "../app/game/fps/fpsBiomaskHudV1.ts";
import { resolveFpsTargetingPresentationV1 } from "../app/game/fps/fpsTargetingPresentationV1.ts";
import { REFERENCE_BIOMASKS_V62 } from "../app/game/biomaskCatalogueV62.ts";

const base = (patch = {}) => ({
  width: 1278, height: 640, maskId: "jungle", worn: true, jammed: false,
  vision: "Thermique", zoom: 2, fixed: false, reticle: { x: 639, y: 326 },
  health: 81, maxHealth: 160, energy: 49, maxEnergy: 100,
  stamina: 62, maxStamina: 90, weaponName: "Combistick", ammo: 3,
  charge: .6, heat: .88, cloaked: true, targetDistance: 8.25, ...patch,
});

/** Record the actual painter without a browser, including Canvas state isolation. */
function recorder() {
  const calls = [], stack = [];
  let path = [];
  const keys = ["globalAlpha", "globalCompositeOperation", "lineWidth", "lineCap", "textAlign", "textBaseline", "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY", "font", "fillStyle", "strokeStyle"];
  const ctx = {
    globalAlpha: .73, globalCompositeOperation: "multiply", lineWidth: 3, lineCap: "round",
    textAlign: "center", textBaseline: "alphabetic", shadowColor: "pink", shadowBlur: 0,
    shadowOffsetX: 2, shadowOffsetY: 3, font: "14px serif", fillStyle: "purple", strokeStyle: "teal",
    save() { stack.push(Object.fromEntries(keys.map(key => [key, this[key]]))); },
    restore() { Object.assign(this, stack.pop()); },
    beginPath() { path = []; },
    rect(...values) { path.push(["rect", ...values]); },
    clip() { calls.push({ kind: "clip", path: structuredClone(path) }); },
    moveTo(...values) { path.push(["move", ...values]); },
    lineTo(...values) { path.push(["line", ...values]); },
    stroke() { calls.push({ kind: "stroke", path: structuredClone(path), ink: this.strokeStyle, alpha: this.globalAlpha, width: this.lineWidth, blur: this.shadowBlur, shadowY: this.shadowOffsetY }); },
    fillRect(x, y, width, height) { calls.push({ kind: "rect", x, y, width, height, alpha: this.globalAlpha, ink: this.fillStyle }); },
    measureText(text) { return { width: text.length * Number(this.font.match(/([\d.]+)px/)?.[1] ?? 10) * .6 }; },
    fillText(text, x, y, maxWidth) { calls.push({ kind: "text", text, x, y, maxWidth, font: this.font, ink: this.fillStyle, measured: this.measureText(text).width, blur: this.shadowBlur, shadowY: this.shadowOffsetY }); },
  };
  const initial = Object.fromEntries(keys.map(key => [key, ctx[key]]));
  return { ctx, calls, state: () => Object.fromEntries(keys.map(key => [key, ctx[key]])), initial, stack };
}
const paint = frame => { const r = recorder(); drawFpsBiomaskHudV1(r.ctx, frame); return r; };
const labels = r => r.calls.filter(call => call.kind === "text").map(call => call.text);

function sideStrokes(r, frame, left) {
  const gutter = 39 * Math.min(frame.width / 390, frame.height / 520);
  return r.calls.filter(c => c.kind === "stroke" && c.path.length > 0 &&
    c.path.every(([, x]) => left ? x < gutter : x > frame.width - gutter));
}

test("Les glyphes latéraux suivent séparément les valeurs natives, y compris les niveaux partiels, nuls et inconnus", () => {
  const frame = base({ width: 390, height: 844, reticle: { x: 195, y: 380 }, health: 100, maxHealth: 100, energy: 100 });
  const left = patch => sideStrokes(paint({ ...frame, ...patch }), frame, true);
  const right = patch => sideStrokes(paint({ ...frame, ...patch }), frame, false);
  for (const [read, key, max, ink] of [[left, "health", "maxHealth", "#ff2236"], [right, "energy", "maxEnergy", "#00ecfa"]]) {
    const full = read({});
    const glow = rows => rows.find(c => c.ink === ink && c.alpha === 1 && c.blur > 0);
    assert.ok(glow(full));
    assert.deepEqual(read({ [key]: 240 }), full);
    assert.deepEqual(read({ [key]: NaN }), []);
    assert.deepEqual(read({ [max]: 0 }), []);
    const empty = read({ [key]: 0 });
    assert.ok(empty.some(c => c.ink === ink && c.alpha < 1));
    assert.equal(glow(empty), undefined);
    assert.deepEqual(read({ [key]: -2 }), empty);
    const half = glow(read({ [key]: 50 }));
    assert.equal(half.path.length * 2, glow(full).path.length);
    const partial = glow(read({ [key]: 52 }));
    assert.ok(partial.path.length > half.path.length);
    assert.ok(Math.abs(Math.max(...partial.path.map(p => p[2])) - (9 + .52 * 8 * 38)) < .001);
  }
  assert.deepEqual(left({ energy: 2, maxEnergy: 80, charge: 1 }), left({}));
  assert.deepEqual(right({ health: 1, stamina: 0, heat: 1 }), right({}));
  assert.ok(labels(paint({ ...frame, health: NaN, energy: 0 })).includes("VITAL —"));
  assert.ok(labels(paint({ ...frame, health: NaN, energy: 0 })).includes("ÉNERGIE 0/100"));
});

test("Les masques natifs ont des motifs distincts, sans changer les mesures ni reconnaître de faux identifiants", () => {
  const normal = base({ health: 100, maxHealth: 100, energy: 100 });
  const signature = maskId => sideStrokes(paint({ ...normal, maskId }), normal, true)[0].path;
  const shapes = new Set();
  for (const { id } of REFERENCE_BIOMASKS_V62) {
    shapes.add(JSON.stringify(signature(id)));
    assert.deepEqual(labels(paint({ ...normal, maskId: id })), labels(paint(normal)));
  }
  assert.equal(shapes.size, REFERENCE_BIOMASKS_V62.length);
  for (const id of ["custom-wolf", "not-scar", "__proto__", null]) assert.deepEqual(signature(id), signature("jungle"));
});

test("Le portrait tactile réserve les commandes sans recouvrir les textes, les mains ni le rail de charge", () => {
  for (const density of [1, 2]) for (const maskId of ["jungle", "scar", "feral"]) {
    const frame = base({ width: 390 * density, height: 844 * density, insetTop: 120 * density,
      insetBottom: 190 * density, reticle: { x: 195 * density, y: 380 * density },
      chargeWeapon: "plasma-caster", laser: { active: true }, maskId });
    const r = paint(frame), bar = fpsBiomaskHudChargeBarV1(frame);
    const rows = r.calls.filter(c => c.kind === "text");
    const left = Math.min(...rows.map(c => c.x)), right = Math.max(...rows.map(c => c.x + c.maxWidth));
    for (const side of [true, false]) {
      const tracks = sideStrokes(r, frame, side);
      assert.ok(tracks.length > 0);
      for (const line of tracks) for (const [, x, y] of line.path) {
        const pad = line.width / 2 + line.blur;
        assert.ok(x - pad >= 0 && x + pad < frame.width);
        assert.ok(side ? x + pad < left : x - pad > right);
        assert.ok(y - pad >= frame.insetTop && y + pad < frame.height / 2);
      }
    }
    assert.ok(bar && bar.y + bar.height + 8 * density < frame.height - frame.insetBottom);
  }
});

test("En paysage mobile, le texte exploite la largeur entre les commandes et garde la visée libre", () => {
  for (const [width, height] of [[844, 286], [640, 256], [844, 390]]) for (const density of [1, 2]) {
    const frame = base({ width: width * density, height: height * density,
      reticle: { x: width * density / 2, y: height * density / 2 }, laser: { active: true } });
    const rows = paint(frame).calls.filter(c => c.kind === "text");
    const bottom = fpsBiomaskHudReadoutBottomV1(frame);
    for (const row of rows) {
      const size = Number(row.font.match(/([\d.]+)px/)?.[1]);
      assert.ok(size >= 8 * density, row.text);
      if (row.text.startsWith("VITAL")) assert.ok(size >= (width === 844 ? 10 : 9) * density);
      assert.ok(row.y + size + row.blur + row.shadowY <= bottom);
      assert.ok(row.x + row.maxWidth < frame.width * .3 || row.x > frame.width * .7);
    }
    assert.ok(bottom <= frame.height / 2);
  }
});

test("La barre du canon reprend la charge native connue, sans timer, et conserve le Canvas", () => {
  const barRects = r => r.calls.filter(c => c.kind === "rect" && c.ink === "#b3a0ff");
  for (const [width, height] of [[1280, 720], [390, 608], [390, 844], [780, 1688]]) {
    const make = charge => base({ width, height, chargeWeapon: "plasma-caster", charge, reticle: { x: width * .52, y: height * .44 } });
    const empty = make(0), full = make(1), middle = Object.freeze(make(.375));
    const geometry = fpsBiomaskHudChargeBarV1(middle);
    assert.ok(geometry);
    assert.equal(geometry.ratio, .375);
    assert.ok(geometry.x >= 0 && geometry.x + geometry.width <= width);
    assert.ok(geometry.y > height * .9 && geometry.y + geometry.height + 2 * geometry.scale < height);
    const r = paint(middle), repeated = paint(middle);
    assert.deepEqual(r.calls, repeated.calls, "a repeated frame cannot advance the native charge");
    assert.deepEqual(r.state(), r.initial);
    assert.deepEqual(barRects(r).map(c => [c.width, c.alpha]), [[geometry.width, .24], [geometry.width * .375, 1]]);
    assert.equal(barRects(paint(empty)).length, 1, "known zero leaves only the empty charge rail");
    assert.equal(barRects(paint(full))[1].width, geometry.width);
    assert.equal(barRects(paint(make(0))).length, 1, "a host release/cancel immediately clears fill without a HUD fade timer");
    assert.equal(middle.charge, .375);
  }
});

test("Une charge complète ne fabrique ni verrou ni aptitude de canon ; les canaux inconnus disparaissent", () => {
  const cannon = base({ chargeWeapon: "plasma-caster", charge: 1, plasmaLock: null, laser: { active: false } });
  const r = paint(cannon);
  assert.ok(fpsBiomaskHudChargeBarV1(cannon));
  assert.equal(labels(r).some(text => /PRÊT|VERROUILLÉ|ACQUISITION/.test(text)), false);
  for (const patch of [{ chargeWeapon: undefined }, { chargeWeapon: "rifle" }, { charge: null }, { charge: undefined }, { charge: NaN }, { charge: Infinity }, { worn: false }, { jammed: true }, { width: 0 }, { height: NaN }]) {
    const frame = { ...cannon, ...patch };
    assert.equal(fpsBiomaskHudChargeBarV1(frame), null, JSON.stringify(patch));
    assert.equal(paint(frame).calls.some(c => c.kind === "rect" && c.ink === "#b3a0ff"), false);
  }
  assert.equal(fpsBiomaskHudChargeBarV1({ ...cannon, charge: -2 }).ratio, 0);
  assert.equal(fpsBiomaskHudChargeBarV1({ ...cannon, charge: 8 }).ratio, 1);
});

test("La réserve basse dégage le rail du footer sans déplacer les autres informations ni modifier la charge", () => {
  for (const [width, height, insetBottom] of [[1278, 640, 72], [390, 844, 86], [780, 1688, 172], [390, 320, 36]]) {
    const original = base({ width, height, chargeWeapon: "plasma-caster", charge: .625 });
    const frame = Object.freeze({ ...original, insetBottom });
    const before = fpsBiomaskHudChargeBarV1(original), after = fpsBiomaskHudChargeBarV1(frame);
    assert.ok(before && after);
    assert.equal(after.y, before.y - insetBottom);
    for (const key of ["x", "width", "height", "scale", "ratio", "ticks"]) assert.equal(after[key], before[key], key);
    assert.ok(after.y + after.height + 6 * after.scale < height - insetBottom, "ticks and shadow stay above the reserved bottom UI");
    const withoutRail = r => r.calls.filter(c => c.ink !== "#b3a0ff");
    const painted = paint(frame);
    assert.deepEqual(withoutRail(painted), withoutRail(paint(original)), "reticle and all upper readouts retain their positions and values");
    assert.deepEqual(painted.state(), painted.initial);
    assert.equal(frame.charge, .625);
  }
});

test("Réserve basse invalide ou saturée : géométrie bornée et aucune barre dans les informations hautes", () => {
  const original = base({ width: 390, height: 608, chargeWeapon: "plasma-caster", charge: .4 });
  const baseline = fpsBiomaskHudChargeBarV1(original);
  for (const insetBottom of [undefined, 0, -30, NaN, Infinity, -Infinity, "80"]) {
    assert.deepEqual(fpsBiomaskHudChargeBarV1({ ...original, insetBottom }), baseline);
  }
  for (const insetBottom of [original.height * .5, original.height, original.height * 2, Number.MAX_VALUE]) {
    const frame = { ...original, insetBottom };
    assert.equal(fpsBiomaskHudChargeBarV1(frame), null);
    assert.equal(paint(frame).calls.some(c => c.ink === "#b3a0ff"), false);
    assert.deepEqual(labels(paint(frame)), labels(paint(original)), "saturation hides only the rail");
  }
});

test("Le HUD est déterministe, ne modifie pas le frame gelé et restaure le Canvas", () => {
  const frame = Object.freeze({ ...base(), reticle: Object.freeze(base().reticle) });
  const before = structuredClone(frame), a = paint(frame), b = paint(frame);
  assert.deepEqual(frame, before);
  assert.deepEqual(a.calls, b.calls);
  assert.deepEqual(a.state(), a.initial);
  assert.equal(a.stack.length, 0);
  assert.match(FPS_BIOMASK_HUD_PROVENANCE_V1.note, /glyphes abstraits originaux/);
  assert.equal(FPS_BIOMASK_HUD_PROVENANCE_V1.depiction, "original-adaptation");
});

test("Masque retiré : aucun dessin ; brouillage : alerte seule et aucune télémétrie", () => {
  assert.deepEqual(paint(base({ worn: false })).calls, []);
  assert.deepEqual(paint(base({ worn: false, jammed: true })).calls, []);
  const jammed = paint(base({ jammed: true }));
  assert.deepEqual(labels(jammed), ["BIOMASK · SIGNAL BROUILLÉ"]);
  assert.equal(jammed.calls.filter(c => c.kind === "rect" || c.kind === "stroke").length, 0);
  assert.deepEqual(jammed.state(), jammed.initial);
});

test("Les valeurs lisibles proviennent du frame ; aucune analyse de cible n'est fabriquée", () => {
  const rows = labels(paint(base()));
  for (const value of ["Thermique", "OPT. ×2 · MOBILE", "VITAL 81/160", "ÉNERGIE 49/100", "ENDURANCE 62/90", "Combistick", "STOCK 3", "CHALEUR 88 %", "CHARGE 60 %", "CAMOUFLAGE ACTIF", "PORTÉE 8.3 m"]) assert.ok(rows.includes(value), value);
  assert.equal(rows.some(t => /espèce|cardiaque|température|oxygène|verrouill|PV CIBLE/i.test(t)), false);
  const emptyRange = labels(paint(base({ targetDistance: null, charge: 0, ammo: null, fixed: true })));
  assert.ok(emptyRange.includes("STOCK —"));
  assert.ok(emptyRange.includes("OPT. ×2 · AFFÛT"));
  assert.equal(emptyRange.some(t => t.startsWith("PORTÉE") || t.startsWith("CHARGE")), false);
  assert.ok(labels(paint(base({ targetDistance: 0 }))).includes("PORTÉE 0.0 m"));
});

test("Les limites et entrées invalides ne produisent ni NaN ni jauge négative ou débordante", () => {
  const r = paint(base({ health: -20, energy: 800, stamina: NaN, maxStamina: Infinity, ammo: -8, charge: 9, heat: 4, zoom: NaN, targetDistance: Infinity, reticle: { x: NaN, y: 30 } }));
  const rows = labels(r);
  for (const value of ["VITAL 0/160", "ÉNERGIE 100/100", "ENDURANCE —", "STOCK 0", "CHALEUR 100 %", "CHARGE 100 %"]) assert.ok(rows.includes(value), value);
  assert.equal(rows.some(t => /NaN|Infinity|PORTÉE/.test(t)), false);
  for (const c of r.calls) {
    for (const [key, value] of Object.entries(c)) if (typeof value === "number") assert.ok(Number.isFinite(value), key);
    if (c.kind === "rect") { assert.ok(c.width >= 0); assert.ok(c.height >= 0); assert.ok(c.x + c.width <= 1278); }
    if (c.path) for (const point of c.path) assert.ok(point.slice(1).every(Number.isFinite));
  }
  for (const patch of [{ width: 0 }, { height: -1 }, { width: Infinity }, { height: NaN }]) assert.deepEqual(paint(base(patch)).calls, []);
});

test("Les familles suivent les identités attestées et ne reconnaissent pas un faux nom ressemblant", () => {
  for (const id of ["scar", "celtic", "chopper"]) assert.equal(fpsBiomaskHudFamilyV1(id), "avp");
  assert.equal(fpsBiomaskHudFamilyV1("feral"), "feral");
  assert.equal(fpsBiomaskHudFamilyV1("mask-edition-film-film-prey-2022-biomask-feral-masque-en-materiaux-organiques-jeu"), "feral");
  for (const id of [null, undefined, "jungle", "wolf", "dek", "scarface", "custom-scar", "avp", "clan-os-grave", "mask-edition-feral-invente-jeu"]) assert.equal(fpsBiomaskHudFamilyV1(id), "classic", String(id));
  assert.notDeepEqual(paint(base({ maskId: "feral" })).calls, paint(base({ maskId: "jungle" })).calls);
  assert.notDeepEqual(paint(base({ maskId: "scar" })).calls, paint(base({ maskId: "jungle" })).calls);
});

test("Bureau, portrait 390 et densité double : aucune surface de panneau ni texte sur les mains", () => {
  for (const [width, height] of [[1278, 640], [390, 844], [780, 1688], [320, 320]]) {
    for (const maskId of ["jungle", "scar", "feral"]) {
      const frame = base({ width, height, maskId, weaponName: "Une arme dont le nom est extrêmement long et doit rester dans sa colonne", reticle: { x: width * .6, y: height * .74 } });
      const r = paint(frame), scale = Math.min(width / 390, height / 520);
      for (const c of r.calls) {
        if (c.kind === "text") {
          const font = Number(c.font.match(/([\d.]+)px/)?.[1]);
          assert.ok(c.x >= 0 && c.x + c.maxWidth <= width + .001);
          assert.ok(c.y >= 0 && c.y + font < height * .5, `${width}: ${c.text}`);
          assert.ok(c.measured <= c.maxWidth + .001, `${width}: text fits`);
        }
        if (c.kind === "rect") { assert.ok(c.height <= 2 * scale + .001); assert.ok(c.y + c.height < height * .5); }
      }
    }
  }
});

test("Le réticule suit le point réel fourni dans les deux modes, sans recentrage ni acquisition fictive", () => {
  const point = { x: 800, y: 470 }, delta = { x: 17, y: -11 };
  for (const fixed of [true, false]) {
    const a = paint(base({ fixed, reticle: point }));
    const b = paint(base({ fixed, reticle: { x: point.x + delta.x, y: point.y + delta.y } }));
    const aimPaths = r => r.calls.filter(c => c.kind === "stroke" && c.path.every(p => p[2] > 320)).map(c => c.path);
    const paths = aimPaths(a);
    assert.ok(paths.length > 0);
    assert.deepEqual(aimPaths(b), paths.map(path => path.map(([command, x, y]) => [command, x + delta.x, y + delta.y])));
    assert.deepEqual(a.calls.filter(c => c.kind === "text" || c.kind === "rect"), b.calls.filter(c => c.kind === "text" || c.kind === "rect"));
    const offscreen = paint(base({ fixed, reticle: { x: -30, y: 470 } }));
    assert.equal(aimPaths(offscreen).length, 0);
  }
});

test("Le Canvas est restauré même si le contexte refuse une mesure de texte", () => {
  const r = recorder();
  r.ctx.measureText = () => { throw new Error("context unavailable"); };
  assert.throws(() => drawFpsBiomaskHudV1(r.ctx, base()), /context unavailable/);
  assert.deepEqual(r.state(), r.initial);
  assert.equal(r.stack.length, 0);
});

test("La réserve haute laisse commandes et mains libres sans déplacer le réticule ni les ancres X", () => {
  for (const [width, height, insetTop] of [[1278, 640, 120], [390, 844, 120], [780, 1688, 240], [390, 320, 120], [390, 270, 120]]) {
    for (const maskId of ["jungle", "scar", "feral"]) {
      const reticle = Object.freeze({ x: width * .62, y: height * .74 });
      const frame = Object.freeze(base({ width, height, insetTop, maskId, reticle }));
      const a = paint(base({ width, height, maskId, reticle })), b = paint(frame);
      const aim = r => r.calls.filter(c => c.kind === "stroke" && c.path.every(p => p[2] > height * .5));
      assert.deepEqual(aim(a), aim(b), `${width}×${height}: reticle unchanged`);
      for (const c of b.calls) {
        if (c.kind === "text") {
          const font = Number(c.font.match(/([\d.]+)px/)?.[1]);
          assert.ok(c.y >= insetTop, `${width}: ${c.text} below controls`);
          assert.ok(c.y + font + c.blur + c.shadowY < height * .5, `${width}: ${c.text} above hands`);
          const original = a.calls.find(other => other.kind === "text" && other.text === c.text);
          if (original) assert.equal(c.x, original.x, `${width}: ${c.text} stable horizontal anchor`);
        }
        if (c.kind === "rect") assert.ok(c.y >= insetTop && c.y + c.height < height * .5);
        if (c.kind === "stroke" && !aim(b).includes(c)) {
          for (const [, , y] of c.path) assert.ok(y >= insetTop && y + c.width / 2 + c.blur + c.shadowY < height * .5);
        }
      }
      assert.ok(labels(b).includes("ÉTAT DU CHASSEUR"));
      assert.ok(labels(b).includes("ARSENAL"));
      assert.equal(labels(b).some(t => /TÉLÉMÉTRIE DE JEU|ÉTUDE ORIGINALE/.test(t)), false);
      assert.deepEqual(reticle, { x: width * .62, y: height * .74 });
    }
  }
});

test("Réserve saturée ou invalide : pas de débordement ; masque, brouillage et exceptions restent sûrs", () => {
  const frame = base({ insetTop: 400, reticle: { x: 800, y: 470 } });
  const saturated = paint(frame);
  assert.deepEqual(labels(saturated), []);
  assert.equal(saturated.calls.some(c => c.kind === "rect"), false);
  assert.equal(saturated.calls.filter(c => c.kind === "stroke").length, 3, "only the real reticle remains");
  for (const insetTop of [NaN, Infinity, -120]) assert.deepEqual(paint(base({ insetTop })).calls, paint(base()).calls);
  assert.deepEqual(paint(base({ worn: false, insetTop: 120 })).calls, []);
  const jammed = paint(base({ jammed: true, insetTop: 120 }));
  assert.deepEqual(labels(jammed), ["BIOMASK · SIGNAL BROUILLÉ"]);
  assert.ok(jammed.calls.find(c => c.kind === "text").y > 120);
  const r = recorder(), reticle = Object.freeze({ x: 800, y: 470 });
  const frozen = Object.freeze(base({ insetTop: 120, reticle }));
  r.ctx.measureText = () => { throw new Error("context unavailable"); };
  assert.throws(() => drawFpsBiomaskHudV1(r.ctx, frozen), /context unavailable/);
  assert.deepEqual(r.state(), r.initial);
  assert.deepEqual(reticle, { x: 800, y: 470 });
});

test("Le tri-point exige le laser natif actif et respecte ses trois couleurs, intensité et vrai point", () => {
  const reticle = { x: 800, y: 470 };
  const laser = Object.freeze({ active: true, colors: Object.freeze(["#112233", "#445566", "#778899"]), intensity: .35 });
  const targetingPose = resolveFpsTargetingPresentationV1({ width: 1278, height: 640, seconds: 1.2, reticle, worn: true, laserActive: true });
  const frame = Object.freeze(base({ reticle: Object.freeze(reticle), laser, targetingPose }));
  const r = paint(frame), dots = r.calls.filter(c => c.kind === "rect" && c.y > 320);
  assert.equal(dots.length, 3);
  assert.deepEqual(dots.map(c => c.ink), [...laser.colors]);
  assert.ok(dots.every(c => c.alpha === .35 && c.width === c.height));
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(dots[i].x + dots[i].width / 2 - targetingPose.points[i].x) < 1e-8);
    assert.ok(Math.abs(dots[i].y + dots[i].height / 2 - targetingPose.points[i].y) < 1e-8);
  }
  for (const active of [false, undefined]) {
    const absent = paint(base({ reticle, laser: active === undefined ? undefined : { ...laser, active } }));
    assert.equal(absent.calls.filter(c => c.kind === "rect" && c.y > 320).length, 0);
    assert.equal(labels(absent).includes("LASER ACTIF"), false);
  }
  assert.ok(labels(r).includes("LASER ACTIF"));
  assert.ok(labels(paint(base({ laser: { active: false } }))).includes("LASER ÉTEINT"));
  assert.deepEqual(r.state(), r.initial);
});

test("Le triangle et les glyphes reflètent uniquement une acquisition native valide, sans timer", () => {
  for (const maskId of ["jungle", "scar", "feral"]) {
    const point = Object.freeze({ x: 800, y: 470 }), laser = Object.freeze({ active: true });
    const frame = Object.freeze(base({ maskId, laser, plasmaLock: Object.freeze({ point, progress: .37 }) }));
    const acquiring = paint(frame), locked = paint({ ...frame, plasmaLock: { point, progress: 1 } });
    assert.ok(labels(acquiring).includes("ACQUISITION 37 %"));
    assert.ok(labels(locked).includes("VERROUILLÉ"));
    assert.notDeepEqual(acquiring.calls, locked.calls);
    assert.deepEqual(paint(frame).calls, acquiring.calls, "a repeated frame never advances acquisition");
    const edges = r => r.calls.filter(c => c.kind === "stroke" && c.ink === "#ff2a1a");
    assert.equal(edges(acquiring).length, 0, `${maskId}: no connected acquisition triangle`);
    assert.equal(edges(locked).length, 3, `${maskId}: one closed triangle only at native progress1`);
    const vertices = edges(locked).map(c => c.path[0].slice(1));
    for (let i = 0; i < 3; i++) assert.deepEqual(edges(locked)[i].path[1].slice(1), vertices[(i + 1) % 3]);
    assert.deepEqual(point, { x: 800, y: 470 });
  }
  const point = { x: 800, y: 470 };
  for (const plasmaLock of [null, { point, progress: NaN }, { point, progress: -1 }, { point, progress: 1.01 }, { point: { x: Infinity, y: 470 }, progress: 1 }, { point: { x: -1, y: 470 }, progress: .5 }]) {
    const r = paint(base({ laser: { active: true }, plasmaLock }));
    assert.equal(labels(r).some(t => /ACQUISITION|VERROUILLÉ|RECHERCHE/.test(t)), false);
    assert.deepEqual(r.calls, paint(base({ laser: { active: true }, plasmaLock: null })).calls,
      "une acquisition invalide ne déplace ni le viseur, ni les points, ni les jauges latérales");
  }
  const inactive = paint(base({ laser: { active: false }, plasmaLock: { point, progress: 1 } }));
  assert.equal(labels(inactive).some(t => /ACQUISITION|VERROUILLÉ/.test(t)), false);
  assert.ok(labels(paint(base({ laser: { active: true }, plasmaLock: { point, progress: .9999 } }))).includes("ACQUISITION 99 %"), "an incomplete native lock never announces 100%");
});

test("Retrait et brouillage suppriment aussi laser, verrouillage et distance ; Canvas restauré", () => {
  const fields = { laser: { active: true }, plasmaLock: { point: { x: 800, y: 470 }, progress: 1 }, aimDistance: 4.2 };
  assert.deepEqual(paint(base({ ...fields, worn: false })).calls, []);
  const jammed = paint(base({ ...fields, jammed: true, insetTop: 120 }));
  assert.deepEqual(labels(jammed), ["BIOMASK · SIGNAL BROUILLÉ"]);
  assert.equal(jammed.calls.filter(c => c.kind === "rect" || c.kind === "stroke").length, 0);
  assert.deepEqual(jammed.state(), jammed.initial);
});

test("La distance de visée nouvelle prime sur la lecture héritée et null efface une mesure périmée", () => {
  const real = labels(paint(base({ targetDistance: 55, aimDistance: 4.2 })));
  assert.ok(real.includes("VISÉE 4.2 m"));
  assert.equal(real.some(t => /PORTÉE|55/.test(t)), false);
  for (const aimDistance of [null, NaN, Infinity, -1]) {
    assert.equal(labels(paint(base({ targetDistance: 55, aimDistance }))).some(t => /VISÉE|PORTÉE/.test(t)), false);
  }
  const unknown = labels(paint(base({ heat: null, charge: null, targetDistance: null })));
  assert.equal(unknown.some(t => /CHALEUR|CHARGE|ACQUISITION|VERROUILLÉ|RECHERCHE|LASER/.test(t)), false);
  assert.ok(labels(paint(base({ aimDistance: 0 }))).includes("VISÉE 0.0 m"));
});

test("Les nouvelles lectures respectent insetTop et les mains, sans déplacer réticule ou point verrouillé", () => {
  for (const [width, height, insetTop] of [[1278, 640, 120], [390, 844, 120], [780, 1688, 240], [390, 270, 120]]) {
    const frame = base({ width, height, reticle: { x: width * .62, y: height * .74 }, laser: { active: true }, plasmaLock: { point: { x: width * .72, y: height * .74 }, progress: .6 }, aimDistance: 6.7 });
    const normal = paint(frame), reserved = paint({ ...frame, insetTop });
    const geometry = r => r.calls.filter(c => c.kind === "stroke" && c.path.every(p => p[2] > height * .5) || c.kind === "rect" && c.y > height * .5);
    assert.deepEqual(geometry(normal), geometry(reserved));
    for (const c of reserved.calls.filter(c => c.kind === "text")) {
      const font = Number(c.font.match(/([\d.]+)px/)?.[1]);
      assert.ok(c.y >= insetTop && c.y + font + c.blur + c.shadowY < height * .5, c.text);
    }
  }
  const r = recorder(), frame = Object.freeze(base({ laser: Object.freeze({ active: true }), plasmaLock: Object.freeze({ point: Object.freeze({ x: 800, y: 470 }), progress: .5 }), insetTop: 120 }));
  const before = structuredClone(frame);
  r.ctx.measureText = () => { throw new Error("context unavailable"); };
  assert.throws(() => drawFpsBiomaskHudV1(r.ctx, frame), /context unavailable/);
  assert.deepEqual(frame, before);
  assert.deepEqual(r.state(), r.initial);
});

test("Le HUD consomme la même pose figée que le canon sans recalculer centre ou animation", () => {
  const input = { width: 1278, height: 640, seconds: 2, worn: true, laserActive: true,
    reticle: { x: 500, y: 380 }, plasmaLock: { point: { x: 800, y: 470 }, progress: .4 } };
  const pose = resolveFpsTargetingPresentationV1(input);
  const frame = base({ reticle: input.reticle, targetingPose: pose, laser: { active: true } });
  const before = structuredClone(pose), r = paint(frame);
  assert.ok(labels(r).includes("ACQUISITION 40 %"));
  const dots = r.calls.filter(c => c.kind === "rect" && c.y > 320);
  assert.equal(dots.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(dots[i].x + dots[i].width / 2 - pose.points[i].x) < 1e-8);
    assert.ok(Math.abs(dots[i].y + dots[i].height / 2 - pose.points[i].y) < 1e-8);
  }
  const aimPaths = r.calls.filter(c => c.kind === "stroke" && c.path.every(p => p[2] > 320));
  assert.ok(aimPaths.every(c => c.path.every(([, x]) => x > 750)), "HUD reticle follows the shared cannon centre, not the old manual point");
  assert.deepEqual(pose, before);
  assert.deepEqual(paint(frame).calls, r.calls, "a paused host frame paints the exact same points");
  assert.deepEqual(paint({ ...frame, worn: false }).calls, []);
  assert.deepEqual(labels(paint({ ...frame, jammed: true })), ["BIOMASK · SIGNAL BROUILLÉ"]);
  const disabled = paint({ ...frame, laser: { active: false } });
  assert.equal(disabled.calls.some(c => c.kind === "rect" && c.y > 320), false);
  assert.equal(labels(disabled).some(t => /ACQUISITION|VERROUILLÉ/.test(t)), false);
});

test("La frontière de lecture partagée contient les valeurs réelles et laisse empiler les alertes", () => {
  for (const [width, height, insetTop] of [[1278, 640, 0], [390, 480, 0], [390, 844, 120], [780, 1688, 240], [390, 270, 120]]) {
    for (const laser of [undefined, { active: true }]) for (const jammed of [false, true]) {
      const frame = Object.freeze(base({ width, height, insetTop, laser, jammed }));
      const before = structuredClone(frame), bottom = fpsBiomaskHudReadoutBottomV1(frame), r = paint(frame);
      assert.deepEqual(frame, before);
      assert.ok(Number.isFinite(bottom) && bottom > insetTop && bottom <= height * .5);
      for (const c of r.calls) {
        if (c.kind === "text") {
          const font = Number(c.font.match(/([\d.]+)px/)?.[1]);
          assert.ok(c.y + font + c.blur + c.shadowY <= bottom + .001, `${width}: ${c.text} inside shared band`);
        }
        if (c.kind === "rect" && c.width > c.height * 3) assert.ok(c.y + c.height < bottom, "readout gauges exclude moving designation dots");
      }
      if (laser && !jammed) {
        const scale = Math.min(width / 390, height / 520, (height * .5 - insetTop) / 166);
        assert.equal(bottom, insetTop + 166 * scale);
      }
      if (jammed) assert.ok(bottom < fpsBiomaskHudReadoutBottomV1({ ...frame, jammed: false }), "jamming reserves only its real warning");
      const alertFont = Math.max(10, Math.min(width, height) * .023);
      const oldBackgroundTop = height * .31 - alertFont;
      const safeBackgroundTop = Math.max(oldBackgroundTop, bottom + 4);
      assert.ok(safeBackgroundTop > bottom, "host can place its alert background after the exact readout band");
    }
  }
  for (const patch of [{ worn: false }, { width: 0 }, { height: NaN }, { insetTop: 9999 }]) assert.equal(fpsBiomaskHudReadoutBottomV1(base(patch)), null);
});
