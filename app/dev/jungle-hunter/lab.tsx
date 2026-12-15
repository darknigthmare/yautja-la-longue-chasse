"use client";

import { useState } from "react";
import HunterAppearanceSyncPreviewV3 from "../../game/HunterAppearanceSyncPreviewV3";
import HunterRigPreview from "../../game/HunterRigPreview";
import HunterWeaponSkinControlsV5 from "../../game/HunterWeaponSkinControlsV5";
import { inheritHunterWeaponSkinV5, selectHunterWeaponSkinV5 } from "../../game/hunterWeaponSkinsV5";
import { appearanceForPreset } from "../../game/hunterLore";
import { normalizeHunterChromaticsV113 } from "../../game/hunterChromaticsV113";
import { normalizePieceColorsV146, type HunterPieceIdV146, type PieceZoneV146 } from "../../game/hunterPiecesV146";
import { createHunterAppearanceIdentityV3 } from "../../game/systems/hunterAppearanceIdentityV3";
import type { HunterAppearance, Loadout } from "../../game/types";
import styles from "./lab.module.css";

// Reproducible sandbox identity; it never replaces the campaign's persisted ID.
const LAB_IDENTITY = createHunterAppearanceIdentityV3("jh87-independent-views-lab-v3");
const INITIAL_LOADOUT: Loadout = { armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: ["motion-sensor", "audio-decoy"] };
const LAB_PIECES = [
  ["chest", "Plastron"], ["biomask", "Biomasque"], ["skin", "Peau et tête"],
  ["caster", "Plasmacaster"], ["gauntlet", "Ordinateur de poignet"], ["wristblades", "Lames de poignet"],
] as const satisfies readonly (readonly [HunterPieceIdV146, string])[];
type LabPiece = (typeof LAB_PIECES)[number][0];
const LAB_ZONES = [
  ["primary", "Principale", "#376d88"], ["secondary", "Secondaire", "#383c35"], ["accent", "Détails", "#d2b56c"],
] as const satisfies readonly (readonly [PieceZoneV146, string, string])[];

export default function JungleHunterLabV3() {
  const [appearance, setAppearance] = useState<HunterAppearance>(() => appearanceForPreset("jungle-hunter"));
  const [loadout, setLoadout] = useState<Loadout>(() => structuredClone(INITIAL_LOADOUT));
  const [colorPiece, setColorPiece] = useState<LabPiece>("chest");
  const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  const pieceColors = normalizePieceColorsV146(appearance.piecesV146)[colorPiece];
  const inheritedPrimary = {
    skin: chromatics.skinHex, biomask: chromatics.maskHex, chest: chromatics.armorHex,
    caster: chromatics.armorHex, wristblades: chromatics.armorHex, gauntlet: null,
  }[colorPiece];
  const setColor = (channel: "skinHex" | "armorHex" | "maskHex", value: string) => {
    setAppearance(current => ({ ...current, presetId: "custom", chromaticsV113: {
      ...normalizeHunterChromaticsV113(current.chromaticsV113), [channel]: value,
    } }));
  };
  const setPieceColor = (zone: PieceZoneV146, value: string) => {
    setAppearance(current => {
      const pieces = normalizePieceColorsV146(current.piecesV146);
      return { ...current, presetId: "custom", piecesV146: { ...pieces, [colorPiece]: {
        primary: null, secondary: null, accent: null, light: null, ...pieces[colorPiece], [zone]: value,
      } } };
    });
  };
  const inheritPieceColors = () => setAppearance(current => {
    const pieces = { ...normalizePieceColorsV146(current.piecesV146) };
    delete pieces[colorPiece];
    return { ...current, piecesV146: pieces };
  });
  return <main className={styles.lab} data-jh87-lab>
    <header className={styles.header}>
      <a href="/dev">← Atelier du jeu</a>
      <p className={styles.eyebrow}>La Longue Chasse · étalon Jungle Hunter</p>
      <h1>Le même chasseur, sous tous les angles.</h1>
      <p>Un personnage d’essai, une apparence commune, des images indépendantes.
        Modifie ses couleurs ou son emport, puis compare les cadrages.</p>
    </header>
    <div className={styles.weaponSkins}>
      <HunterWeaponSkinControlsV5 appearance={appearance} weaponIds={loadout.weaponIds} gearIds={loadout.gearIds}
        onSelect={(equipmentId, choice) => setAppearance(current => choice === "inherit"
          ? inheritHunterWeaponSkinV5(current, equipmentId) : selectHunterWeaponSkinV5(current, equipmentId, choice))} />
    </div>
    <section className={styles.live} aria-label="Essai du rendu modulaire existant">
      <div className={styles.controls}>
        <h2>Personnalisation partagée</h2>
        <p>Ces commandes utilisent le rendu modulaire actuel du jeu. L’essai reste séparé de ta campagne.</p>
        <label>Peau<input type="color" aria-label="Couleur de peau" value={chromatics.skinHex ?? "#9b7247"}
          onChange={event => setColor("skinHex", event.target.value)} /></label>
        <label>Armure<input type="color" aria-label="Couleur d’armure" value={chromatics.armorHex ?? "#777d79"}
          onChange={event => setColor("armorHex", event.target.value)} /></label>
        <label>Biomasque<input type="color" aria-label="Couleur du biomasque" value={chromatics.maskHex ?? "#8d9695"}
          onChange={event => setColor("maskHex", event.target.value)} /></label>
        <fieldset className={styles.pieceControls}>
          <legend>Couleurs propres à une pièce</legend>
          <label>Pièce<select aria-label="Pièce à personnaliser" value={colorPiece}
            onChange={event => {
              const next = LAB_PIECES.find(([piece]) => piece === event.target.value)?.[0];
              if (next) setColorPiece(next);
            }}>{LAB_PIECES.map(([piece, label]) => <option key={piece} value={piece}>{label}</option>)}</select></label>
          {LAB_ZONES.map(([zone, label, initial]) => {
            const inherited = zone === "primary" ? inheritedPrimary : null;
            const proposed = pieceColors?.[zone] ?? inherited ?? initial;
            return <div key={zone} className={styles.zoneRow}>
              <label>{label}<input type="color" aria-label={`Couleur ${label.toLocaleLowerCase("fr")} de la pièce`}
                value={proposed} onChange={event => setPieceColor(zone, event.target.value)}
                title={!pieceColors?.[zone] && !inherited ? "Couleur proposée ; elle sera appliquée seulement après ton choix" : undefined} /></label>
              <small data-jh87-zone-state={zone}>{pieceColors?.[zone] ?? "Héritée"}</small>
              {!pieceColors?.[zone] && <button type="button" aria-label={`Appliquer la couleur ${label.toLocaleLowerCase("fr")} proposée`}
                onClick={() => setPieceColor(zone, proposed)}>Appliquer</button>}
            </div>;
          })}
          <button type="button" onClick={inheritPieceColors}>Reprendre les couleurs communes</button>
          <p>Les teintes propres suivent la pièce dans toutes les vues. La peau et la tête partagent le même réglage.</p>
        </fieldset>
        <label className={styles.toggle}>Arme secondaire<select aria-label="Arme secondaire" value={loadout.weaponIds[1]}
          onChange={event => {
            const next = event.target.value;
            if (next !== "plasma-caster" && next !== "combistick") return;
            setLoadout(current => ({ ...current, weaponIds: [current.weaponIds[0], next] }));
          }}><option value="plasma-caster">Plasmacaster</option><option value="combistick">Combistick</option></select></label>
        <button type="button" onClick={() => {
          setAppearance(appearanceForPreset("jungle-hunter")); setLoadout(structuredClone(INITIAL_LOADOUT)); setColorPiece("chest");
        }}>Réinitialiser cet essai</button>
        <p className={styles.limit}>Les deux aperçus montrent les orientations du rig existant.
          Leur fidélité au nouveau Jungle Hunter n’est pas encore validée.</p>
      </div>
      <div className={styles.rigs}>
        {([1, -1] as const).map(facing => <figure key={facing} data-jh87-live-facing={facing}
          data-appearance-actor-id={LAB_IDENTITY.actorInstanceId}>
          <div className={styles.rigStage}>
            <HunterRigPreview appearance={appearance} armorId={loadout.armorId} weaponIds={loadout.weaponIds}
              gearIds={loadout.gearIds} facing={facing} size="100%" framing="contain" maskWorn bladesExtended={false} />
          </div>
          <figcaption>{facing === 1 ? "Orientation droite" : "Orientation gauche"} · même profil</figcaption>
        </figure>)}
      </div>
    </section>
    <HunterAppearanceSyncPreviewV3 identity={LAB_IDENTITY} appearance={appearance} loadout={loadout}
      profileLabel="Personnage d’essai : les mêmes choix sont transmis aux 17 cadrages" />
  </main>;
}
