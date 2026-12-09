/** Isolated campaign using production selection, persistence, rig and traversal renderers. */
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { equipProducedArsenal } from "../../app/game/producedArsenal";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { selectUserHunterVariant, retargetUserHunterRigFrame } from "../../app/game/userHunterVariants";
import { drawTraversalAvatarV246 } from "../../app/game/homeworldTraversalAvatarV246";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { GOLDEN_ANGEL_SCABBARD_V252, goldenAngelScabbardV252, goldenAngelScabbardAssetsV252,
  selectGoldenAngelScabbardV252, drawGoldenAngelScabbardLayerV252 } from "../../app/game/hunterGoldenAngelScabbardV252";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const KEY = "yautja-golden-angel-v252-fixture", spec = GOLDEN_ANGEL_SCABBARD_V252;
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
  const save = defaultSave("2026-12-08T00:00:00.000Z");
  save.appearance = { ...applyHunterMorphologyProfileV185(save.appearance, "elder-greyback-screen"),
    producedArsenalSelections: { sword: "hornhead-champion-sword-neca" } };
  if (url.searchParams.get("scenario") === "other-active") {
    // The usual equip action chooses wristblades + one secondary weapon. This
    // separate fixture covers a valid owned legacy/imported two-hand loadout
    // that the real save normalizer preserves when its capacity is sufficient.
    save.inventory.unlockedWeaponIds = [...new Set([...save.inventory.unlockedWeaponIds, "rifle" as const, "sword" as const])];
    save.inventory.unlockedArmorIds = [...new Set([...save.inventory.unlockedArmorIds, "berserker" as const])];
    save.loadout = { ...save.loadout, armorId: "berserker", weaponIds: ["rifle", "sword"] };
    save.appearance = selectGoldenAngelScabbardV252(save.appearance, spec.referenceId);
    save.appearance.producedArsenalSelections = { ...save.appearance.producedArsenalSelections, rifle: "broken-tusk-rifle-neca" };
    return normalizeSave(save);
  }
  save.loadout.weaponIds = ["wristblades", "combistick"];
  return normalizeSave(save);
}
function canvas(id: string) { return document.getElementById(id) as HTMLCanvasElement; }
function pixelEvidence() {
  const actual = canvas("traversal").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const body = canvas("body-only").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  const dorsal = canvas("dorsal-only").getContext("2d")!.getImageData(0, 0, 256, 384).data;
  let occluded = 0, exposed = 0, largestOccludedDifference = 0, largestExposedDifference = 0;
  for (let i = 0; i < actual.length; i += 4) {
    if (dorsal[i+3] < 180) continue;
    if (body[i+3] >= 253) {
      occluded++; for (let k = 0; k < 3; k++) largestOccludedDifference = Math.max(largestOccludedDifference, Math.abs(actual[i+k] - body[i+k]));
    } else if (body[i+3] === 0) {
      exposed++; for (let k = 0; k < 4; k++) largestExposedDifference = Math.max(largestExposedDifference, Math.abs(actual[i+k] - dorsal[i+k]));
    }
  }
  return { occluded, exposed, largestOccludedDifference, largestExposedDifference };
}

function Fixture() {
  const [save, setSave] = useState(initialSave), [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [pose, setPose] = useState<HunterRigPose>("idle"), [facing, setFacing] = useState<1 | -1>(1);
  const [mode, setMode] = useState<"drawn" | "stowed" | "other">(() =>
    new URL(location.href).searchParams.get("scenario") === "other-active" ? "other" : "stowed");
  const [readyState, setReadyState] = useState<object | null>(null);
  const [message, setMessage] = useState("");
  const current = useRef(save);
  const appearance = draft ?? save.appearance;
  const frame = useMemo(() => retargetUserHunterRigFrame(appearance,
    solveHunterRig({ pose, facing, phase: .37, speed: pose === "run" ? 180 : 0, extractionProgress: .4 })), [appearance, pose, facing]);
  const drawState = useMemo(() => ({ appearance, loadout: save.loadout, frame }), [appearance, save.loadout, frame]);
  const ready = readyState === drawState;
  const assembly = goldenAngelScabbardV252(appearance, save.loadout.weaponIds, frame,
    { activeWeaponId: mode === "drawn" ? "sword" : mode === "other" ? "rifle" : null, handsOccupied: mode === "stowed" });
  const persist = (next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (result.persisted) { const restored = loadSave(localStorage, KEY); current.current = restored; setSave(restored); setDraft(null); }
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
  };

  useEffect(() => {
    let active = true, request = 0;
    const { appearance, loadout, frame } = drawState;
    void (async () => {
      const assets = new Map(await Promise.all(goldenAngelScabbardAssetsV252(appearance, loadout.weaponIds)
        .map(async visual => [visual.id, await sourceImage(visual.src)] as const)));
      const draw = () => {
        if (!active) return;
        const visual = { appearance, armorId: loadout.armorId, weaponIds: loadout.weaponIds, gearIds: [] };
        const g = canvas("traversal").getContext("2d")!, b = canvas("body-only").getContext("2d")!, d = canvas("dorsal-only").getContext("2d")!;
        for (const context of [g, b, d]) context.clearRect(0, 0, 256, 384);
        const all = drawTraversalAvatarV246(g, visual, frame);
        const base = drawTraversalAvatarV246(b, { ...visual, weaponIds: loadout.weaponIds.filter(id => id !== "sword") }, frame);
        const stowed = goldenAngelScabbardV252(appearance, loadout.weaponIds, frame, { handsOccupied: true });
        for (const layer of stowed?.layers ?? []) drawGoldenAngelScabbardLayerV252(d, layer, assets.get(layer.visual.id));
        if (all.ready === all.selected && base.ready === base.selected) setReadyState(drawState);
        else request = requestAnimationFrame(draw);
      };
      draw();
    })().catch(error => { if (active) setMessage(String(error)); });
    return () => { active = false; cancelAnimationFrame(request); };
  }, [drawState]);

  useEffect(() => { Object.assign(window, { scabbardQA: { pixelEvidence } }); }, []);
  return <>
    <h1>Golden Angel · fourreau dorsal V252</h1>
    <p>Campagne isolée ; PNG historiques et composants de production. Les contrôles de pose ne changent pas la campagne.</p>
    <section aria-label="Sélection et progression de contrôle">
      <button data-select onClick={() => setDraft(selectGoldenAngelScabbardV252(current.current.appearance, spec.referenceId))}>Choisir le fourreau Golden Angel</button>
      <button data-cancel onClick={() => setDraft(null)}>Annuler</button>
      <button data-save disabled={!draft} onClick={() => draft && persist({ ...current.current, appearance: draft })}>Confirmer</button>
      <button data-equip onClick={() => { const result = equipProducedArsenal(current.current, spec.entryId);
        if (result.ok) persist(result.save); else setMessage(`Équipement refusé : ${result.failure}`); }}>Équiper l’épée par le chemin normal</button>
      <button data-fixture-remove-sword onClick={() => {
        // Sword is a starter weapon and the save normalizer restores it. Test
        // the equipment reducer's defensive ownership check only in memory;
        // never describe this deliberately incomplete input as a normal save.
        const next = { ...current.current, inventory: { ...current.current.inventory,
          unlockedWeaponIds: current.current.inventory.unlockedWeaponIds.filter(id => id !== "sword") } };
        current.current = next; setSave(next); setDraft(null);
        setMessage("Entrée d’inventaire amputée pour tester le refus, uniquement en mémoire");
      }}>Tester un inventaire sans sword en mémoire</button>
      <button data-fixture-unlock onClick={() => persist({ ...current.current, inventory: { ...current.current.inventory,
        unlockedWeaponIds: [...new Set([...current.current.inventory.unlockedWeaponIds, "sword" as const])] } })}>Restaurer sword dans cette fixture</button>
    </section>
    <section aria-label="Pose de contrôle">
      <button data-draw onClick={() => setMode("drawn")}>Dégainer</button>
      <button data-stow onClick={() => setMode("stowed")}>Ranger</button>
      <button data-turn onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
      <label>Pose <select data-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
        {(["idle", "run", "climb", "extract"] as const).map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Corps <select data-body value={appearance.userVariant?.variantId ?? "native"} onChange={event => {
        const next = event.target.value === "native" ? applyHunterMorphologyProfileV185(current.current.appearance, "elder-greyback-screen")
          : selectUserHunterVariant(current.current.appearance, event.target.value);
        persist({ ...current.current, appearance: next });
      }}>
        <option value="native">Elder natif</option><option value="observations-spiked-tail">Spiked Tail</option>
        <option value="observations-bone-crown">Couronne osseuse</option>
      </select></label>
    </section>
    <main data-proof>
      <figure><figcaption>Rig DOM · {assembly?.state ?? "sans fourreau"}</figcaption><div data-live-rig>
        <HunterRigPreview appearance={appearance} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
          gearIds={[]} rigFrame={frame} rigFrameSource="locomotion" pose={pose} facing={facing} phase={.37}
          mountedCarry={mode === "stowed"} size={256} maskWorn={false} />
      </div></figure>
      <figure><figcaption>Homeworld Canvas · mains libres, épée rangée</figcaption><canvas id="traversal" width={256} height={384} /></figure>
      <figure><figcaption>Montage dorsal isolé · contrôle du clip</figcaption><canvas id="dorsal-only" width={256} height={384} /></figure>
    </main>
    <canvas hidden id="body-only" width={256} height={384} />
    <p role="status">{message}</p>
    <output hidden data-state>{JSON.stringify({ ready, appearance: save.appearance, preview: appearance,
      inventory: save.inventory, loadout: save.loadout, pose, facing, mode, assembly })}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
