/** Actual Forge draft/apply/remove callbacks, durable save, production DOM and traversal Canvas. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { equipProducedArsenal } from "../../app/game/producedArsenal";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { selectUserHunterVariant, selectUserHunterPart, retargetUserHunterRigFrame } from "../../app/game/userHunterVariants";
import { drawTraversalAvatarV246 } from "../../app/game/homeworldTraversalAvatarV246";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { hunterWorldMorphologyV1 } from "../../app/game/hunterWorldMorphologyV1";
import { GOLDEN_ANGEL_SCABBARD_V252, selectGoldenAngelScabbardV252 } from "../../app/game/hunterGoldenAngelScabbardV252";
import { FERAL_BACKPACK_V253, feralBackpackV253, feralBackpackAssetsV253,
  clearFeralBackpackV253, drawFeralBackpackLayerV253 } from "../../app/game/hunterFeralBackpackV253";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const KEY = "yautja-feral-backpack-v253-fixture";
const images = new Map<string, Promise<HTMLImageElement>>();
function sourceImage(src: string) {
  let pending = images.get(src);
  if (!pending) {
    pending = (async () => { const image = new Image(); image.src = src; await image.decode(); return image; })();
    images.set(src, pending);
  }
  return pending;
}
function initialSave() {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) { localStorage.removeItem(KEY); url.searchParams.delete("reset"); history.replaceState(null, "", url); }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-09T00:00:00.000Z");
  save.appearance = { ...applyHunterMorphologyProfileV185(save.appearance, "feral-prey-screen"),
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } } };
  save.loadout.weaponIds = ["wristblades", "combistick"];
  return normalizeSave(save);
}
function canvas(id: string) { return document.getElementById(id) as HTMLCanvasElement; }
function pixelEvidence() {
  const actual = canvas("traversal").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const body = canvas("body-only").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const dorsal = canvas("dorsal-only").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const opaque = canvas("dorsal-opaque").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const expectedCanvas = document.createElement("canvas"); expectedCanvas.width = 256; expectedCanvas.height = 384;
  const expectedContext = expectedCanvas.getContext("2d")!;
  expectedContext.drawImage(canvas("dorsal-only"), 0, 0); expectedContext.drawImage(canvas("body-only"), 0, 0);
  const expected = expectedContext.getImageData(0, 0, 256, 384).data;
  let occluded = 0, exposed = 0, largestOccludedDifference = 0, largestExposedDifference = 0;
  let largestOwnerAlphaDifference = 0, maximumDorsalAlpha = 0;
  let retainedPixels = 0, largestCompositePremultipliedDifference = 0;
  const alpha = Number(document.querySelector<HTMLSelectElement>("[data-alpha]")!.value);
  for (let i = 0; i < actual.length; i += 4) {
    maximumDorsalAlpha = Math.max(maximumDorsalAlpha, dorsal[i+3]);
    if (opaque[i+3] < 180) continue;
    retainedPixels++;
    // Compare premultiplied channels so nearly transparent edge quantization
    // does not amplify a one-unit alpha rounding difference into a colour error.
    largestCompositePremultipliedDifference = Math.max(largestCompositePremultipliedDifference, Math.abs(actual[i+3] - expected[i+3]));
    for (let k = 0; k < 3; k++) largestCompositePremultipliedDifference = Math.max(largestCompositePremultipliedDifference,
      Math.abs(actual[i+k] * actual[i+3] / 255 - expected[i+k] * expected[i+3] / 255));
    largestOwnerAlphaDifference = Math.max(largestOwnerAlphaDifference, Math.abs(dorsal[i+3] - Math.round(opaque[i+3] * alpha)));
    if (body[i+3] >= 253) {
      occluded++; for (let k = 0; k < 3; k++) largestOccludedDifference = Math.max(largestOccludedDifference, Math.abs(actual[i+k] - body[i+k]));
    } else if (body[i+3] === 0) {
      exposed++; for (let k = 0; k < 4; k++) largestExposedDifference = Math.max(largestExposedDifference, Math.abs(actual[i+k] - dorsal[i+k]));
    }
  }
  return { occluded, exposed, largestOccludedDifference, largestExposedDifference,
    largestOwnerAlphaDifference, maximumDorsalAlpha, retainedPixels, largestCompositePremultipliedDifference };
}

function Fixture() {
  const [save, setSave] = useState(initialSave), [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [editor, setEditor] = useState(true), [pose, setPose] = useState<HunterRigPose>("idle");
  const [facing, setFacing] = useState<1 | -1>(1), [alpha, setAlpha] = useState(1);
  const [readyState, setReadyState] = useState<object | null>(null), [message, setMessage] = useState("");
  const current = useRef(save), appearance = draft ?? save.appearance;
  const loadDiagnostics = useRef<object>({ phase: "initial" });
  const preview = useCallback((value: HunterAppearance | null) => setDraft(value), []);
  const persist = useCallback((next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (result.persisted) { const restored = loadSave(localStorage, KEY); current.current = restored; setSave(restored); }
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
    return result.persisted;
  }, []);
  const frame = useMemo(() => retargetUserHunterRigFrame(appearance,
    solveHunterRig({ pose, facing, phase: .37, speed: pose === "run" ? 180 : 0, extractionProgress: .4 })), [appearance, pose, facing]);
  const drawState = useMemo(() => ({ appearance, loadout: save.loadout, frame, alpha }), [appearance, save.loadout, frame, alpha]);
  const ready = readyState === drawState;
  const assembly = feralBackpackV253(appearance, frame);
  useEffect(() => {
    let active = true, request = 0;
    const { appearance, loadout, frame, alpha } = drawState;
    void (async () => {
      const assets = new Map(await Promise.all(feralBackpackAssetsV253(appearance)
        .map(async visual => [visual.id, await sourceImage(visual.src)] as const)));
      const draw = () => {
        if (!active) return;
        const visual = { appearance, armorId: loadout.armorId, weaponIds: loadout.weaponIds, gearIds: [] };
        // Removing the replacement normally reveals the previous backpack. For
        // this difference image only, hide that old part to isolate Feral pixels.
        let bodyAppearance = clearFeralBackpackV253(appearance);
        if (bodyAppearance.userVariant) bodyAppearance = { ...bodyAppearance,
          userVariant: { ...bodyAppearance.userVariant,
            partOverrides: { ...bodyAppearance.userVariant.partOverrides, backpack: null } } };
        const contexts = ["traversal", "body-only", "dorsal-only", "dorsal-opaque"].map(id => canvas(id).getContext("2d")!);
        contexts.forEach(context => { context.clearRect(0, 0, 256, 384); context.globalAlpha = alpha; });
        const [g, b, d, opaque] = contexts;
        const all = drawTraversalAvatarV246(g, visual, frame);
        const base = drawTraversalAvatarV246(b, { ...visual, appearance: bodyAppearance }, frame);
        loadDiagnostics.current = { all, base, userVariant: appearance.userVariant?.variantId ?? null,
          selectedFeral: Boolean(feralBackpackV253(appearance, frame)) };
        const backpack = feralBackpackV253(appearance, frame);
        if (backpack) {
          const image = assets.get(backpack.visual.id);
          drawFeralBackpackLayerV253(d, backpack, image);
          opaque.globalAlpha = 1; drawFeralBackpackLayerV253(opaque, backpack, image);
        }
        if (all.ready === all.selected && base.ready === base.selected) setReadyState(drawState);
        else request = requestAnimationFrame(draw);
      };
      draw();
    })().catch(error => { if (active) setMessage(String(error)); });
    return () => { active = false; cancelAnimationFrame(request); };
  }, [drawState]);
  useEffect(() => { Object.assign(window, { feralBackpackQA: { pixelEvidence, diagnostics: () => loadDiagnostics.current } }); }, []);
  return <>
    <h1>Feral Camo Reveal · backpack V253</h1>
    <p>Source conservée ; raccord dorsal de travail. Fidélité 1:1 non certifiée.</p>
    <section aria-label="Campagne de contrôle">
      <button data-editor onClick={() => setEditor(value => !value)}>{editor ? "Fermer la forge" : "Ouvrir la forge"}</button>
      <button data-equip-golden onClick={() => {
        const selected = selectGoldenAngelScabbardV252(current.current.appearance, GOLDEN_ANGEL_SCABBARD_V252.referenceId);
        const result = equipProducedArsenal({ ...current.current, appearance: selected }, GOLDEN_ANGEL_SCABBARD_V252.entryId);
        if (result.ok) persist(result.save); else setMessage(`Équipement refusé : ${result.failure}`);
      }}>Équiper Golden Angel par le chemin normal</button>
      <button data-restore-backpack onClick={() => persist({ ...current.current,
        appearance: selectUserHunterPart(current.current.appearance, "backpack", undefined) })}>Rétablir le backpack modulaire</button>
    </section>
    <section aria-label="Pose de contrôle">
      <button data-turn onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
      <label>Pose <select data-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
        {(["idle", "run", "climb", "extract"] as const).map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Corps <select data-body value={appearance.userVariant?.variantId ?? "native"} onChange={event => {
        const next = event.target.value === "native" ? applyHunterMorphologyProfileV185(current.current.appearance, "feral-prey-screen")
          : selectUserHunterVariant(current.current.appearance, event.target.value);
        persist({ ...current.current, appearance: next });
      }}>
        <option value="native">Feral natif</option><option value="observations-spiked-tail">Spiked Tail</option>
        <option value="observations-hornhead">Hornhead</option>
      </select></label>
      <label>Opacité du propriétaire <select data-alpha value={alpha} onChange={event => setAlpha(Number(event.target.value))}>
        <option value="1">Visible</option><option value="0.27">Camouflage : alpha 0,27</option>
      </select></label>
    </section>
    <main data-proof>
      <figure><figcaption>Rig DOM · accessoires rangés</figcaption><div data-live-rig style={{ opacity: alpha }}>
        <HunterRigPreview appearance={appearance} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
          gearIds={[]} rigFrame={frame} rigFrameSource="locomotion" pose={pose} facing={facing} phase={.37}
          mountedCarry size={256} maskWorn={false} />
      </div></figure>
      <figure><figcaption>Homeworld Canvas · torse propriétaire</figcaption><canvas id="traversal" width={256} height={384} /></figure>
      <figure><figcaption>Backpack isolé · contrôle du détourage</figcaption><canvas id="dorsal-only" width={256} height={384} /></figure>
    </main>
    <canvas hidden id="body-only" width={256} height={384} /><canvas hidden id="dorsal-opaque" width={256} height={384} />
    {editor && <section data-real-forge><HunterPieceForgeV146 save={save} onPreview={preview}
      onCommit={apply => { const next = apply(current.current); return next ? persist(next) : false; }} /></section>}
    <p data-fixture-message>{message}</p>
    <output hidden data-state>{JSON.stringify({ ready, editor, appearance: save.appearance, preview: appearance,
      inventory: save.inventory, loadout: save.loadout, pose, facing, alpha, assembly,
      worldMorphology: hunterWorldMorphologyV1(appearance), sourceId: FERAL_BACKPACK_V253.source.assetId })}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
