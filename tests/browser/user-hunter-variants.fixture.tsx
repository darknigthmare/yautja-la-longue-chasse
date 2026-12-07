/** Isolated review of the production editor, serializer and both shared render paths. */
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import UserHunterVariantEditor from "../../app/game/UserHunterVariantEditor";
import HomeworldModularHunter from "../../app/game/HomeworldModularHunter";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { USER_HUNTER_VARIANTS, USER_HUNTER_ACCESSORY_COLLECTIONS, drawUserHunterVariantLayer, selectUserHunterVariant,
  userHunterVariantLayers, userHunterVariantParts, userHunterVariantGroundPlacement } from "../../app/game/userHunterVariants";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { containHunterPreview, HUNTER_PREVIEW_CANVAS_BOUNDS, transformHunterPreviewBounds,
  unionHunterPreviewBounds } from "../../app/game/hunterRigPreviewFraming";
import { applyHunterLookChoice } from "../../app/game/hunterLookAppearance";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { producedArsenalById, equipProducedArsenal } from "../../app/game/producedArsenal";
import { WEAPONS, GEAR } from "../../app/game/data";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const KEY = "yautja-user-variant-review";
// Review camera only. Production HuntCanvas paints directly into the scene;
// it does not clip each actor to this fixture's local 256 × 384 rectangle.
const CONTAIN_ACCESSORY_REVIEW = new URLSearchParams(location.search).has("accessory-fit");
function initialSave(): SaveGame {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) { localStorage.removeItem(KEY); url.searchParams.delete("reset"); history.replaceState(null, "", url); }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-05T00:00:00.000Z");
  save.inventory.unlockedWeaponIds = WEAPONS.map(weapon => weapon.id);
  save.inventory.unlockedGearIds = GEAR.map(gear => gear.id);
  const requestedVariant = USER_HUNTER_VARIANTS.find(variant => variant.id === url.searchParams.get("variant"));
  const initialVariant = requestedVariant ?? USER_HUNTER_VARIANTS[0];
  if (initialVariant) save.appearance = selectUserHunterVariant(save.appearance, initialVariant.id);
  return save;
}

function CanvasParts({ appearance, pose, facing, maskWorn }: {
  appearance: HunterAppearance; pose: HunterRigPose; facing: -1 | 1; maskWorn: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = pose === "idle" ? 0 : .34;
  const extractionProgress = pose === "extract" ? .5 : 0;
  const renderKey = JSON.stringify({ selection: appearance.userVariant, pose, phase, facing, maskWorn });
  const [rendered, setRendered] = useState({ key: "", status: "loading" });
  const status = rendered.key === renderKey ? rendered.status : "loading";
  useEffect(() => {
    let active = true;
    const parts = userHunterVariantParts(appearance, maskWorn);
    const requests = parts.map(part => new Promise<[string, HTMLImageElement | null]>(resolve => {
      const image = new Image();
      image.onload = () => resolve([part.id, image]);
      image.onerror = () => resolve([part.id, null]);
      image.src = part.src;
    }));
    Promise.all(requests).then(results => {
      if (!active || !canvas.current) return;
      const context = canvas.current.getContext("2d")!;
      context.clearRect(0, 0, 512, 768);
      if (results.some(([, image]) => !image)) { setRendered({ key: renderKey, status: "asset-error" }); return; }
      const images = new Map(results);
      const frame = solveHunterRig({ pose, facing, phase, speed: 240, verticalVelocity: 0, extractionProgress, recoil: 0 });
      const layers = userHunterVariantLayers(appearance, frame, maskWorn);
      const camera = CONTAIN_ACCESSORY_REVIEW ? containHunterPreview(unionHunterPreviewBounds([
        HUNTER_PREVIEW_CANVAS_BOUNDS, ...layers.map(layer => transformHunterPreviewBounds(layer.part.placement, layer.matrix)),
      ]), { width: 512, height: 768 }, 16) : null;
      context.save();
      if (camera) context.transform(camera.a, camera.b, camera.c, camera.d, camera.e, camera.f);
      else context.scale(2, 2);
      for (const layer of layers) {
        drawUserHunterVariantLayer(context, images.get(layer.part.id), layer);
      }
      context.restore();
      setRendered({ key: renderKey, status: parts.length ? "ready" : "legacy-no-custom-parts" });
    });
    return () => { active = false; };
  }, [appearance, pose, phase, extractionProgress, facing, maskWorn, renderKey]);
  return <section><h2>Pièces seules · Canvas</h2><canvas ref={canvas} width={512} height={768}
    style={{ display: "block", width: "100%", maxWidth: 384, background: "#11261c" }} data-user-canvas-status={status}
    data-user-canvas-framing={CONTAIN_ACCESSORY_REVIEW ? "contain" : "raw"} />
    <output data-user-canvas-parts>{userHunterVariantParts(appearance, maskWorn).length} pièces</output></section>;
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const current = useRef(save);
  const [pose, setPose] = useState<HunterRigPose>("idle");
  const [facing, setFacing] = useState<-1 | 1>(1);
  const [maskWorn, setMaskWorn] = useState(true);
  const [message, setMessage] = useState("");
  const [showWeapons, setShowWeapons] = useState(false);
  const persist = (next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
    if (result.persisted) { const restored = loadSave(localStorage, KEY); current.current = restored; setSave(restored); }
    return result.persisted;
  };
  const variant = USER_HUNTER_VARIANTS.find(item => item.id === save.appearance.userVariant?.variantId);
  const availableWeaponIds = [...new Set([...(variant?.weaponEntryIds ?? []),
    ...USER_HUNTER_ACCESSORY_COLLECTIONS.flatMap(collection => collection.weaponEntryIds ?? [])])];
  return <main data-user-variants-fixture>
    <h1>Variantes Yautja · vérification des composants de production</h1>
    <p>Comparaison de composition, démontage, sauvegarde et transformations. Les images restent à valider artistiquement.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 350px), 1fr))", gap: 24 }}>
      <section><UserHunterVariantEditor appearance={save.appearance} onChange={appearance => persist({ ...current.current,
        appearance: applyHunterLookChoice(current.current.appearance, "userVariant", appearance.userVariant) })} /></section>
      <section>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <label>Pose <select aria-label="Pose" value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
            {["idle", "run", "jump", "fall", "climb", "extract"].map(value => <option key={value}>{value}</option>)}</select></label>
          <button type="button" data-user-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
          <label><input type="checkbox" checked={maskWorn} onChange={event => setMaskWorn(event.target.checked)} /> Biomask porté</label>
          <label><input type="checkbox" checked={showWeapons} onChange={event => setShowWeapons(event.target.checked)} /> Montrer les armes équipées</label>
        </div>
        <h2>{showWeapons ? "Chasseur équipé · DOM" : "Pièces seules · DOM"}</h2>
        <div style={{ width: 384, height: 576, maxWidth: "100%", background: "#11261c" }} data-user-fixture-rig>
          <HunterRigPreview appearance={save.appearance} armorId={save.loadout.armorId}
            framing="contain"
            weaponIds={showWeapons ? save.loadout.weaponIds : []} gearIds={showWeapons ? save.loadout.gearIds : []}
            pose={pose} phase={pose === "idle" ? 0 : .34} extractionProgress={pose === "extract" ? .5 : 0}
            speed={240} facing={facing} maskWorn={maskWorn} bladesExtended size="100%" />
        </div>
        <CanvasParts appearance={save.appearance} pose={pose} facing={facing} maskWorn={maskWorn} />
        <section><h2>Personnage dans le monde natal</h2>
          <div data-user-homeworld-rig style={{ position: "relative", width: 384, height: 440, maxWidth: "100%", background: "#11261c" }}>
            <span data-user-homeworld-ground style={{ position: "absolute", left: "50%", top: 410, transform: `scaleX(${facing})` }}>
              <HomeworldModularHunter appearance={save.appearance} morphId={save.appearance.bodyMorphId}
                dreadStyleId={save.appearance.dreadStyleId} showArmor armorId={save.loadout.armorId}
                weaponIds={showWeapons ? save.loadout.weaponIds : []} gearIds={showWeapons ? save.loadout.gearIds : []}
                motionPhase={pose === "idle" ? 0 : .34} speed={pose === "idle" ? 0 : 240}
                style={{ position: "absolute", ...(userHunterVariantGroundPlacement(save.appearance, 300) ?? { left: -100, top: -300, width: 200, height: 300 }) }} />
            </span>
          </div>
        </section>
        {!!availableWeaponIds.length && <section><h2>Armes de la collection</h2>
          {availableWeaponIds.map(id => {
            const weapon = producedArsenalById(id);
            return weapon ? <button type="button" key={id} data-user-weapon={id} onClick={() => {
              const next = equipProducedArsenal(current.current, id);
              if (next.ok) { persist(next.save); setShowWeapons(true); }
            }}>Équiper {weapon.label}</button> : null;
          })}
        </section>}
      </section>
    </div>
    <p role="status" data-user-save-status>{message}</p>
    <output hidden data-user-fixture-state>{JSON.stringify({ appearance: save.appearance, loadout: save.loadout, pose, facing, maskWorn })}</output>
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
