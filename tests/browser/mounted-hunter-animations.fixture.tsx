/** Isolated UI exercising production animation, cosmetics, save and real V156 riding. No personal campaign is read. */
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import UserMountedAnimationWorkbench from "../../app/game/UserMountedAnimationWorkbench";
import UserHunterVariantEditor from "../../app/game/UserHunterVariantEditor";
import MountRidingYardV156 from "../../app/game/MountRidingYardV156";
import MobilityMountsV153 from "../../app/game/MobilityMountsV153";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { selectUserHunterPart, selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { actMountsV153, type MountCommandV153 } from "../../app/game/systems/mobility/mountsV153";
import { actMountRideV156, type MountRideCommandV156 } from "../../app/game/systems/mobility/mountRidingV156";
import type { SaveGame, WeaponId } from "../../app/game/types";

const KEY = "yautja-mounted-animations-review-20261206";
function seed(): SaveGame {
  let save = defaultSave("2026-12-06T00:00:00.000Z");
  save.profile.rankId = "blooded";
  save.profile.honor = 300;
  save.profile.clanMarks = 10000;
  save.appearance = selectUserHunterVariant(save.appearance, "series02-rhino-rider");
  const act = (command: Omit<MountCommandV153, "ownerCreatedAt" | "expectedRevision">) => {
    const result = actMountsV153(save, { ...command, ownerCreatedAt: save.createdAt, expectedRevision: save.mountsV153?.revision ?? 0 } as MountCommandV153);
    if (!result.accepted || !result.state) throw new Error(result.message);
    save = { ...save, mountsV153: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
  };
  act({ type: "begin-trial", mountId: "kha_rha" } as MountCommandV153);
  const exercises = { "approach-without-fire": "no-fire", "shared-scent": "scent-first", "short-circuit": "stop-return" };
  for (const [exerciseId, optionId] of Object.entries(exercises)) act({ type: "trust-exercise", trialId: "trial-kha-rha", exerciseId,
    optionId, eventId: `mounted-review-${exerciseId}` } as MountCommandV153);
  act({ type: "recruit", mountId: "kha_rha", trialId: "trial-kha-rha" } as MountCommandV153);
  // Fixture setup only: the production actor still enforces its normal BOND eligibility.
  save.mountsV153!.mounts[0].bond = 50;
  return save;
}
function initial(): SaveGame {
  const params = new URLSearchParams(location.search);
  if (params.has("reset")) {
    localStorage.removeItem(KEY);
    params.delete("reset");
    history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
  }
  return localStorage.getItem(KEY) ? loadSave(localStorage, KEY) : seed();
}
function Fixture() {
  const [save, setSave] = useState(initial);
  const current = useRef(save);
  const [mode, setMode] = useState<"workbench" | "ride" | "editor">("workbench");
  const [message, setMessage] = useState("");
  const [suspended, setSuspended] = useState(false);
  const [rejectFinish, setRejectFinish] = useState(false);
  const [commandLog, setCommandLog] = useState<{ type: string; accepted: boolean }[]>([]);
  const persist = (next: SaveGame): boolean => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (!result.persisted) { setMessage(String(result.failure)); return false; }
    const restored = loadSave(localStorage, KEY);
    current.current = restored;
    setSave(restored);
    return true;
  };
  const mountCommand = (command: MountCommandV153) => {
    const result = actMountsV153(current.current, command);
    const accepted = result.accepted && !!result.state && persist({ ...current.current, mountsV153: result.state,
      profile: { ...current.current.profile, clanMarks: result.clanMarks } });
    setMessage(result.message);
    return { accepted, message: result.message, state: accepted ? current.current.mountsV153 ?? null : null };
  };
  const rideCommand = (command: MountRideCommandV156) => {
    if (rejectFinish && (command.type === "return" || command.type === "dismount")) {
      setRejectFinish(false);
      setCommandLog(log => [...log, { type: command.type, accepted: false }]);
      setMessage("Écriture de fin refusée pour le contrôle de reprise.");
      return { accepted: false, message: "Écriture de fin refusée pour le contrôle de reprise.", state: null };
    }
    const result = actMountRideV156(current.current, command);
    const accepted = result.accepted && !!result.rides && persist({ ...current.current, mountRidesV156: result.rides,
      ...(result.mounts ? { mountsV153: result.mounts } : {}) });
    setMessage(result.message);
    setCommandLog(log => [...log, { type: command.type, accepted }]);
    return { accepted, message: result.message, state: accepted ? current.current.mountRidesV156 ?? null : null };
  };
  const equip = (weaponIds: [WeaponId, WeaponId], selections: NonNullable<SaveGame["appearance"]["producedArsenalSelections"]> = {}) =>
    persist({ ...save, inventory: { ...save.inventory,
      unlockedWeaponIds: [...new Set([...save.inventory.unlockedWeaponIds, ...weaponIds])],
      unlockedArmorIds: [...new Set([...save.inventory.unlockedArmorIds, "berserker" as const])],
    }, loadout: { ...save.loadout, armorId: weaponIds.includes("energy-rifle") ? "berserker" : "hunter", weaponIds }, appearance: { ...save.appearance,
      producedArsenalSelections: { ...save.appearance.producedArsenalSelections, ...selections } } });
  const gripOverride = (borrow: boolean) => {
    let appearance = save.appearance;
    for (const side of ["back", "front"] as const) {
      appearance = selectUserHunterPart(appearance, `glove-${side}`, null);
      if (borrow) appearance = selectUserHunterPart(appearance, `hand-${side}`, `series02-biomech-rider-hand-${side}`);
    }
    persist({ ...save, appearance });
  };
  const mount = save.mountsV153!.mounts.find(entry => entry.id === "kha_rha")!;
  return <main style={{ maxWidth: 820, margin: "0 auto" }}>
    <h1>Contrôle des montures et cavaliers modulaires</h1>
    <nav style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
      <button type="button" data-qa-view="workbench" onClick={() => setMode("workbench")}>Atelier monté</button>
      <button type="button" data-qa-view="ride" onClick={() => setMode("ride")}>Chevauchée de contrôle</button>
      <button type="button" data-qa-view="editor" onClick={() => setMode("editor")}>Éditeur de collection</button>
      <button type="button" data-qa-native-rider onClick={() => persist({ ...save, appearance: { ...save.appearance,
        bodyMorphId: "feral", userVariant: undefined } })}>Gabarit natif Feral</button>
      <button type="button" data-qa-remove-mask onClick={() => persist({ ...save, appearance: selectUserHunterPart(save.appearance, "mask", null) })}>Retirer le biomask du cavalier</button>
      <button type="button" data-qa-rider="rhino" onClick={() => persist({ ...save, appearance: selectUserHunterVariant(save.appearance, "series02-rhino-rider") })}>Cavalier rhino</button>
      <button type="button" data-qa-rider="biomech" onClick={() => persist({ ...save, appearance: selectUserHunterVariant(save.appearance, "series02-biomech-rider") })}>Cavalier biomécanique</button>
      <button type="button" data-qa-grip="remove-gloves" onClick={() => gripOverride(false)}>Retirer les gants pour contrôle</button>
      <button type="button" data-qa-grip="borrow-hands" onClick={() => gripOverride(true)}>Essayer les mains biomécaniques</button>
      <button type="button" data-qa-carry="stick-disc" onClick={() => equip(["combistick", "smart-disc"], { combistick: "city-combistick", "smart-disc": "city-smart-disc" })}>Bâton City et disque</button>
      <button type="button" data-qa-carry="feral-disc" onClick={() => equip(["combistick", "smart-disc"], { combistick: "feral-combistick", "smart-disc": "city-smart-disc" })}>Bâton Feral et disque</button>
      <button type="button" data-qa-carry="bow-whip" onClick={() => equip(["yautja-bow", "whip"], { "yautja-bow": "yautja-bow-phg", whip: "dek-whip-neca" })}>Arc et fouet</button>
      <button type="button" data-qa-carry="rifles" onClick={() => equip(["rifle", "energy-rifle"])}>Deux armes longues</button>
      <button type="button" data-qa-carry="none" onClick={() => equip(["wristblades", "plasma-caster"])}>Équipement de poignet et d’épaule</button>
      <button type="button" data-qa-reject-finish onClick={() => setRejectFinish(true)}>Refuser la prochaine écriture de fin</button>
      <button type="button" data-qa-suspend onClick={() => setSuspended(value => !value)}>Basculer la suspension</button>
    </nav>
    {mode === "workbench" ? <UserMountedAnimationWorkbench appearance={save.appearance} loadout={save.loadout} />
      : mode === "editor" ? <UserHunterVariantEditor appearance={save.appearance} loadout={save.loadout}
        onChange={appearance => persist({ ...save, appearance })} />
      : save.mountRidesV156?.active ? <MountRidingYardV156 key={save.mountRidesV156.active.id} state={save.mountRidesV156}
        appearance={mount.appearance} riderAppearance={save.appearance} riderArmorId={save.loadout.armorId} riderWeaponIds={save.loadout.weaponIds} riderGearIds={save.loadout.gearIds}
        bindings={save.settings.controlBindings} suspended={suspended} onCommand={rideCommand} />
        : <MobilityMountsV153 save={save} mountId="kha_rha" allowed onCommand={mountCommand} onRideCommand={rideCommand} onMessage={setMessage} />}
    <p role="status" data-qa-message>{message}</p>
    <output data-mounted-review-state hidden>{JSON.stringify({ appearance: save.appearance, loadout: save.loadout, mount, rides: save.mountRidesV156, revision: save.mountsV153?.revision, suspended, commandLog })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
