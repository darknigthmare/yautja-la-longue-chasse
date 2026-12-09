/** Actual workshop draft/confirm/remove paths and production DOM/traversal render. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { selectUserHunterVariant, selectUserHunterPart, retargetUserHunterRigFrame } from "../../app/game/userHunterVariants";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { drawTraversalAvatarV246, traversalAvatarLayersV246 } from "../../app/game/homeworldTraversalAvatarV246";
import { hunterEquipmentJointRotationsV254, hunterEquipmentLayersV254 } from "../../app/game/hunterEquipmentV254";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { boarChestSelectedV258 } from "../../app/game/hunterBoarChestV258";
import { feralMedicalSelectedV257, feralMedicalCompatibleV257 } from "../../app/game/hunterFeralMedicalV257";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const KEY = "yautja-modular-workshop-v258-fixture";
function initialSave() {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) { localStorage.removeItem(KEY); url.searchParams.delete("reset"); history.replaceState(null, "", url); }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-09T00:00:00.000Z");
  save.appearance = selectUserHunterVariant(save.appearance, "observations-hornhead");
  save.loadout.weaponIds = ["wristblades", "combistick"];
  return normalizeSave(save);
}
function Fixture() {
  const [save, setSave] = useState(initialSave), [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [editor, setEditor] = useState(true), [pose, setPose] = useState<HunterRigPose>("idle");
  const [facing, setFacing] = useState<1 | -1>(1), [mountedGrip, setMountedGrip] = useState(false);
  const [gauntletOpen, setGauntletOpen] = useState(false), [shieldOpen, setShieldOpen] = useState(false);
  const [showArmor, setShowArmor] = useState(true);
  const [alpha, setAlpha] = useState(1), [readyState, setReadyState] = useState<object | null>(null);
  const [message, setMessage] = useState("");
  const current = useRef(save), canvas = useRef<HTMLCanvasElement>(null), diagnostics = useRef<object>({ phase: "initial" });
  const appearance = draft ?? save.appearance;
  const preview = useCallback((value: HunterAppearance | null) => setDraft(value), []);
  const persist = useCallback((next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (result.persisted) { const restored = loadSave(localStorage, KEY); current.current = restored; setSave(restored); }
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
    return result.persisted;
  }, []);
  const use = useMemo(() => ({ gauntletOpen, mountedGrip, handsOccupied: mountedGrip,
    shieldInspectionState: shieldOpen ? "deployed" as const : "folded" as const }), [gauntletOpen, mountedGrip, shieldOpen]);
  const frame = useMemo(() => retargetUserHunterRigFrame(appearance, solveHunterRig({ pose, facing, phase: .37,
    speed: pose === "run" ? 180 : 0, extractionProgress: .4, jointRotations: hunterEquipmentJointRotationsV254(appearance, use) })),
  [appearance, pose, facing, use]);
  const drawing = useMemo(() => ({ appearance, frame, loadout: save.loadout, mountedGrip, alpha }),
    [appearance, frame, save.loadout, mountedGrip, alpha]);
  const equipment = hunterEquipmentLayersV254(appearance, frame, use);
  useEffect(() => {
    let active = true, request = 0;
    const draw = () => {
      const context = canvas.current?.getContext("2d"); if (!active || !context) return;
      context.clearRect(0, 0, 256, 384); context.globalAlpha = drawing.alpha;
      const status = drawTraversalAvatarV246(context, { appearance: drawing.appearance, armorId: drawing.loadout.armorId,
        weaponIds: drawing.loadout.weaponIds, gearIds: [] }, drawing.frame, drawing.mountedGrip);
      diagnostics.current = status;
      if (status.selected === status.ready) setReadyState(drawing); else request = requestAnimationFrame(draw);
    };
    draw();
    return () => { active = false; cancelAnimationFrame(request); };
  }, [drawing]);
  useEffect(() => { Object.assign(window, { hunterEquipmentQA: { diagnostics: () => diagnostics.current } }); }, []);
  return <>
    <h1>Atelier modulaire V258 · cartes réelles</h1>
    <p>Recette des cartes Boar, Feral et des deux alias exacts. Sources générées à valider.</p>
    <section aria-label="Campagne de contrôle">
      <button data-editor onClick={() => setEditor(value => !value)}>{editor ? "Fermer la forge" : "Ouvrir la forge"}</button>
      <button data-restore-front-gauntlet onClick={() => persist({ ...current.current,
        appearance: selectUserHunterPart(current.current.appearance, "gauntlet-front", undefined) })}>Rétablir le gantelet modulaire avant</button>
      <button data-restore-back-gauntlet onClick={() => persist({ ...current.current,
        appearance: selectUserHunterPart(current.current.appearance, "gauntlet-back", undefined) })}>Rétablir le gantelet modulaire arrière</button>
      <button data-restore-back-hand onClick={() => persist({ ...current.current,
        appearance: selectUserHunterPart(current.current.appearance, "hand-back", undefined) })}>Rétablir la main modulaire arrière</button>
    </section>
    <section aria-label="Pose de contrôle">
      <button data-turn onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
      <label>Corps <select data-body value={save.appearance.userVariant?.variantId ?? "native"} onChange={event => {
        const next = event.target.value === "native" ? applyHunterMorphologyProfileV185(current.current.appearance, "classic-jungle-screen")
          : selectUserHunterVariant(current.current.appearance, event.target.value);
        persist({ ...current.current, appearance: next });
      }}>
        <option value="native">Natif classique</option><option value="observations-spiked-tail">Spiked Tail</option>
        <option value="observations-hornhead">Hornhead</option>
      </select></label>
      <label>Pose <select data-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
        {(["idle", "run", "climb", "extract"] as const).map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label><input data-gauntlet-open type="checkbox" checked={gauntletOpen} onChange={event => setGauntletOpen(event.target.checked)} />Couvercle ouvert (inspection)</label>
      <label><input data-shield-open type="checkbox" checked={shieldOpen} onChange={event => setShieldOpen(event.target.checked)} />Bouclier déployé (inspection)</label>
      <label><input data-mounted-grip type="checkbox" checked={mountedGrip} onChange={event => setMountedGrip(event.target.checked)} />Prise des commandes (inspection)</label>
      <label><input data-show-armor type="checkbox" checked={showArmor} onChange={event => setShowArmor(event.target.checked)} />Armure visible dans le rig DOM</label>
      <label>Opacité <select data-alpha value={alpha} onChange={event => setAlpha(Number(event.target.value))}>
        <option value="1">Visible</option><option value="0.27">Camouflage : alpha 0,27</option></select></label>
    </section>
    <main data-proof>
      <figure><figcaption>Rig DOM · inspection</figcaption><div data-live-rig style={{ opacity: alpha }}>
        <HunterRigPreview appearance={appearance} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds} gearIds={[]}
          rigFrame={frame} rigFrameSource={mountedGrip ? "mounted" : "locomotion"} pose={pose} facing={facing} phase={.37}
          gauntletOpen={gauntletOpen} shieldInspectionStateV254={shieldOpen ? "deployed" : "folded"}
          mountedGripHands={mountedGrip} mountedCarry={mountedGrip} showArmor={showArmor} size={256} maskWorn={false} />
      </div></figure>
      <figure><figcaption>Traversal Canvas · état de déplacement</figcaption><canvas ref={canvas} data-traversal width={256} height={384} /></figure>
    </main>
    {editor && <section data-real-forge><HunterPieceForgeV146 save={save} onPreview={preview}
      onCommit={apply => { const next = apply(current.current); return next ? persist(next) : false; }} /></section>}
    <p data-fixture-message>{message}</p>
    <output hidden data-state>{JSON.stringify({ ready: readyState === drawing, editor, appearance: save.appearance, preview: appearance,
      inventory: save.inventory, loadout: save.loadout, gauntletV134: save.gauntletV134, pose, facing, alpha,
      mountedGrip, gauntletOpen, shieldOpen, showArmor,
      boarSelected: boarChestSelectedV258(appearance), medicalSelected: feralMedicalSelectedV257(appearance),
      medicalCompatible: feralMedicalCompatibleV257(appearance),
      traversalLayers: traversalAvatarLayersV246({ appearance, armorId: save.loadout.armorId, weaponIds: save.loadout.weaponIds, gearIds: [] }, frame, mountedGrip)
        .map(layer => ({ id: layer.id, src: layer.src, userPartSlot: layer.userPartSlot, kind: layer.equipmentV254?.kind })),
      equipment: equipment.map(item => ({ kind: item.kind, source: item.visual.id })) })}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
