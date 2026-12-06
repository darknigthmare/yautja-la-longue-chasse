/** Same component, camera and saved rider on both sides; only the owned profile is toggled. */
import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import MountedHunterPreview from "../../app/game/MountedHunterPreview";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { solveMountedHunterPose } from "../../app/game/hunterMountedPose";
import { USER_HUNTER_MOUNT_ANIMATIONS, sampleUserMountAnimation, type UserMountClipId } from "../../app/game/userHunterMountAnimations";
import { USER_HUNTER_PARTS, selectUserHunterPart, selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import type { SaveGame, WeaponId } from "../../app/game/types";

const KEY = "yautja-mounted-profile-review-20261206";
function initial(): SaveGame {
  if (new URLSearchParams(location.search).has("reset")) {
    localStorage.removeItem(KEY);
    history.replaceState(null, "", location.pathname);
  }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-06T00:00:00.000Z");
  save.appearance = selectUserHunterVariant(save.appearance, "series02-biomech-rider");
  save.loadout.weaponIds = ["wristblades", "plasma-caster"];
  return save;
}
function Fixture() {
  const [save, setSave] = useState(initial);
  const [mountId, setMountId] = useState("series02-biomech-rider");
  const [action, setAction] = useState<UserMountClipId>("idle");
  const [frameIndex, setFrameIndex] = useState(0);
  const [seat, setSeat] = useState(1);
  const [facing, setFacing] = useState<-1 | 1>(1);
  const mount = USER_HUNTER_MOUNT_ANIMATIONS.find(item => item.id === mountId)!;
  const clip = mount.clips.find(item => item.id === action)!;
  const index = Math.min(frameIndex, clip.frames.length - 1);
  const cycleMs = clip.frames.slice(0, index).reduce((sum, frame) => sum + frame.durationMs, 0) + 1;
  const sample = sampleUserMountAnimation(mount, action, cycleMs);
  const hurtAmount = action === "hurt" ? Math.sin(sample.phase * Math.PI) : 0;
  const pose = solveMountedHunterPose({ appearance: save.appearance, anchors: sample.anchors, riderScale: mount.riderScale,
    canvasWidth: mount.frameWidth, action, phase: sample.phase, hurtAmount, seatAmount: seat, facing });
  const persist = (next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (!result.persisted) throw new Error(String(result.failure));
    setSave(loadSave(localStorage, KEY));
  };
  const rider = (id: string | null) => persist({ ...save, appearance: selectUserHunterVariant(save.appearance, id) });
  const equip = (weaponIds: [WeaponId, WeaponId]) => persist({ ...save, inventory: { ...save.inventory,
    unlockedWeaponIds: [...new Set([...save.inventory.unlockedWeaponIds, ...weaponIds])] },
    loadout: { ...save.loadout, weaponIds }, appearance: { ...save.appearance, producedArsenalSelections: {
      ...save.appearance.producedArsenalSelections, combistick: "city-combistick", "smart-disc": "city-smart-disc" } } });
  const falmer = USER_HUNTER_PARTS.find(part => part.slot === "mask" && part.id.includes("falmer"))!;
  const remove = () => {
    let appearance = save.appearance;
    for (const slot of ["chest", "belt", "shoulder-back", "shoulder-front"] as const)
      appearance = selectUserHunterPart(appearance, slot, null);
    persist({ ...save, appearance });
  };
  return <main>
    <h1>Profil monté : comparaison du composant réel</h1>
    <div className="controls">
      <label>Monture <select data-profile-mount value={mountId} onChange={event => setMountId(event.target.value)}>
        {USER_HUNTER_MOUNT_ANIMATIONS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>Action <select data-profile-action value={action} onChange={event => { setAction(event.target.value as UserMountClipId); setFrameIndex(0); }}>
        {mount.clips.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}
      </select></label>
      <label>Image <select data-profile-frame value={index} onChange={event => setFrameIndex(Number(event.target.value))}>
        {clip.frames.map((item, i) => <option key={item.id} value={i}>{i + 1}</option>)}
      </select></label>
      <label>Assise <input data-profile-seat type="number" min="0" max="1" step="0.0000001" value={seat}
        onChange={event => setSeat(Math.max(0, Math.min(1, Number(event.target.value))))} /></label>
      <button data-profile-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Sens {facing}</button>
      <button data-profile-rider="biomech" onClick={() => rider("series02-biomech-rider")}>Biomécanique d’origine</button>
      <button data-profile-rider="rhino" onClick={() => rider("series02-rhino-rider")}>Rhino d’origine</button>
      <button data-profile-rider="native" onClick={() => rider(null)}>Natif</button>
      <button data-profile-remove onClick={remove}>Retirer buste, ceinture et épaulières</button>
      <button data-profile-borrow onClick={() => persist({ ...save,
        appearance: selectUserHunterPart(save.appearance, "chest", "series02-rhino-rider-chest") })}>Plastron rhino</button>
      <button data-profile-falmer onClick={() => persist({ ...save,
        appearance: selectUserHunterPart(save.appearance, "mask", falmer.id) })}>Masque Falmer</button>
      <button data-profile-carry="cannon" onClick={() => equip(["wristblades", "plasma-caster"])}>Canon et lames</button>
      <button data-profile-carry="stowed" onClick={() => equip(["combistick", "smart-disc"])}>Bâton et disque rangés</button>
    </div>
    <div className="comparison" data-profile-comparison>
      {[false, true].map(bodyProfile => <section key={String(bodyProfile)} data-profile-side={bodyProfile ? "after" : "before"}>
        <h2>{bodyProfile ? "Profil monté trois quarts" : "Vue d’origine"}</h2>
        <MountedHunterPreview mount={mount} appearance={save.appearance} armorId={save.loadout.armorId}
          weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds} action={action} cycleMs={cycleMs}
          seatAmount={seat} hurtAmount={hurtAmount} facing={facing} bodyProfile={bodyProfile} />
      </section>)}
    </div>
    <output data-profile-state hidden>{JSON.stringify({ appearance: save.appearance, loadout: save.loadout, mountId, action,
      index, seat, facing, profileId: pose.bodyProfileId, weight: pose.bodyProfileAmount,
      bones: Object.fromEntries(Object.entries(pose.frame.bones).map(([id, matrix]) => [id, { x: matrix.e, y: matrix.f }])),
      contactError: pose.contactError })}</output>
  </main>;
}

/** Pixel probe of the real layer renderer. The solid backdrop is deliberately
 * inside its stacking context, like an already-painted neighboring body part. */
function PixelFixture() {
  const [weight, setWeight] = useState(.5);
  const [background, setBackground] = useState("#000000");
  const appearance = selectUserHunterVariant(defaultSave("2026-12-06T00:00:00.000Z").appearance, "series02-biomech-rider");
  const mount = USER_HUNTER_MOUNT_ANIMATIONS.find(item => item.id === "series02-biomech-rider")!;
  const sample = sampleUserMountAnimation(mount, "idle", 0);
  const pose = solveMountedHunterPose({ appearance, anchors: sample.anchors, riderScale: mount.riderScale, canvasWidth: mount.frameWidth });
  return <main>
    <h1>Contrôle pixel du fondu de torse</h1>
    <label>Poids <select data-pixel-weight value={weight} onChange={event => setWeight(Number(event.target.value))}>
      {[0, .5, 1].map(value => <option key={value} value={value}>{value}</option>)}
    </select></label>
    <label>Fond <select data-pixel-background value={background} onChange={event => setBackground(event.target.value)}>
      <option value="#000000">Sombre</option><option value="#ffffff">Clair</option><option value="#b8368c">Pièce voisine colorée</option>
    </select></label>
    <style>{`
      [data-profile-pixel-stage] [data-mounted-body-layer] { visibility: hidden; }
      [data-profile-pixel-stage] [data-mounted-body-layer^="series02-biomech-rider-torso:"] { visibility: visible; }
      [data-pixel-sample="0"] [data-mounted-body-layer$=":original"],
      [data-pixel-sample="1"] [data-mounted-body-layer$=":mounted-three-quarter"] { opacity: 1 !important; }
      [data-pixel-sample="1"] [data-mounted-body-layer$=":original"],
      [data-pixel-sample="0"] [data-mounted-body-layer$=":mounted-three-quarter"] { opacity: 0 !important; }
      [data-profile-pixel-stage] [data-hunter-rig]::before { content: ""; position: absolute; left: 0; top: 0;
        width: 640px; height: 768px; background: var(--pixel-background); z-index: 0; }
    `}</style>
    <div data-profile-pixel-stage data-pixel-sample={weight} style={{ position: "relative", width: 640, height: 768, overflow: "hidden",
      background, ...({ "--pixel-background": background } as CSSProperties) }}>
      <HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={[]} gearIds={[]} size={256}
        rigFrame={pose.frame} mountedBodyProfileAmount={.5} style={{ position: "absolute", left: 0, top: 0 }} />
    </div>
  </main>;
}
createRoot(document.getElementById("root")!).render(new URLSearchParams(location.search).has("pixels") ? <PixelFixture /> : <Fixture />);
