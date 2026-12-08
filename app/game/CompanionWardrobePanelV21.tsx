"use client";

import { useState } from "react";
import HunterRigPreview from "./HunterRigPreview";
import type { HunterRigPose } from "./hunterRig";
import type { HunterAppearance, Loadout } from "./types";
import { COMPANION_ARMOR_DYE_PIECES_V22 } from "./systems/companionArmorDyesV22";
import {
  WARDROBE_DREAD_STYLES_V21, WARDROBE_DREAD_TINTS_V21,
  WARDROBE_ARMOR_TINTS_V21, WARDROBE_LASER_TINTS_V21, COMPANION_WARDROBE_PRESETS_V21,
  companionWardrobeAppearanceV21, companionWardrobeBaseV21, companionWardrobeEqualV21,
  type CompanionWardrobeStyleV21,
} from "./systems/companionWardrobeV21";
import styles from "./CompanionWardrobePanelV21.module.css";

const RIG_POSES_V22: readonly {id:HunterRigPose;label:string}[] = [
  {id:"idle",label:"Repos"}, {id:"run",label:"Course"}, {id:"jump",label:"Saut"},
  {id:"fall",label:"Chute"}, {id:"climb",label:"Escalade"}, {id:"extract",label:"Extraction"},
];
const dreadNames: Record<CompanionWardrobeStyleV21["dreadStyleId"], string> = {
  classic:"Classiques", ringed:"Cerclées", braided:"Tressées", veteran:"Vétéran",
  elder:"Anciennes", temple:"Temple", feral:"Feral", huntress:"Chasseuse",
};
const tintNames: Record<CompanionWardrobeStyleV21["dreadTintId"], string> = {
  obsidian:"Obsidienne", umber:"Terre sombre", ashen:"Cendres",
};
const armorNames: Record<CompanionWardrobeStyleV21["armorTintId"], string> = {
  bronze:"Bronze", gunmetal:"Acier sombre", obsidian:"Obsidienne",
};
const laserNames: Record<CompanionWardrobeStyleV21["laserColorId"], string> = {
  amber:"Ambre", cyan:"Cyan", crimson:"Rouge", violet:"Violet", electric:"Électrique",
};

export default function CompanionWardrobePanelV21({
  id, name, appearance, loadout, saved, canCommit, onApply, onNavigate,
}: {
  id:string; name:string; appearance:HunterAppearance; loadout:Loadout;
  saved:CompanionWardrobeStyleV21 | null;
  canCommit:boolean; onApply(style:CompanionWardrobeStyleV21,
    expectedStyle:CompanionWardrobeStyleV21|null):void; onNavigate():void;
}) {
  const [open,setOpen]=useState(false);
  const [unmaskedPreview,setUnmaskedPreview]=useState(false);
  const [rigPose,setRigPose]=useState<HunterRigPose>("idle");
  const [rigPhase,setRigPhase]=useState(0);
  const [pending,setPending]=useState<CompanionWardrobeStyleV21 | null>(null);
  const original=companionWardrobeBaseV21(appearance);
  const retained=saved??original;
  const draft=pending??retained;
  const hasChanges=!companionWardrobeEqualV21(draft,retained);
  const preview=companionWardrobeAppearanceV21(appearance,draft);
  // A wardrobe is the original chasseur's pigment and dread arrangement:
  // no new gear, biological race, paid biomask or plot-era character.
  return <details className={styles.panel} data-companion-wardrobe-v21={id}
    onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Atelier personnel · dreadlocks et palette de {name}</summary>
    {open&&<div className={styles.content}>
      <p>Cette tenue concerne uniquement les variations déjà reconnues par le rig Yautja :
        dreadlocks, leurs pigments, la teinte de l’armure, les peintures des plaques
        d’armure déjà présentes et la couleur du laser.
        Le masque, les armes, le gabarit biologique, l’ADN, le rang et les statistiques restent inchangés.
        Les personnages historiques gardent leur apparence originale.</p>
      <label className={styles.maskSwitch}>
        <input type="checkbox" checked={unmaskedPreview}
          onChange={event=>setUnmaskedPreview(event.target.checked)}
          data-acolyte-face-preview={id}/>
        Examiner le visage original sans biomask (aperçu seulement, masque équipé inchangé)
      </label>
      <div className={styles.rigControls} data-acolyte-pose-preview={id}>
        <label>Posture du rig
          <select value={rigPose} onChange={event=>{
            const next=RIG_POSES_V22.find(item=>item.id===event.target.value);
            if(next)setRigPose(next.id);
          }}>
            {RIG_POSES_V22.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>Phase de mouvement · {Math.round(rigPhase*100)} %
          <input type="range" min={0} max={1} step={0.05} value={rigPhase}
            onChange={event=>setRigPhase(Number(event.target.value))}/>
        </label>
      </div>
      <div className={styles.previews} aria-label="Aperçu de la tenue en deux directions">
        <figure><HunterRigPreview appearance={preview} {...loadout} size={160} pose={rigPose} phase={rigPhase} speed={0} maskWorn={!unmaskedPreview}
          facing={1} label={name}/><figcaption>Vue vers la droite</figcaption></figure>
        <figure><HunterRigPreview appearance={preview} {...loadout} size={160} pose={rigPose} phase={rigPhase} speed={0} maskWorn={!unmaskedPreview}
          facing={-1} label={name}/><figcaption>Vue vers la gauche</figcaption></figure>
      </div>
      <div className={styles.presets} role="group" aria-label="Ensembles du clan">
        <strong>Ensembles cosmétiques des clans</strong>
        <div className={styles.actions}>
          {COMPANION_WARDROBE_PRESETS_V21.map(preset=><button type="button" key={preset.id}
            data-acolyte-wardrobe-preset={preset.id}
            aria-pressed={companionWardrobeEqualV21(draft,preset.style)}
            onClick={()=>setPending({...preset.style,
              ...(draft.plateColorsV22 ? {plateColorsV22:{...draft.plateColorsV22}} : {}),
            })}>{preset.label}</button>)}
        </div>
      </div>
      <div className={styles.fields}>
        <label>Coiffure de dreadlocks
          <select value={draft.dreadStyleId} onChange={event=>{
            const choice=WARDROBE_DREAD_STYLES_V21.find(item=>item===event.target.value);
            if(choice)setPending({...draft,dreadStyleId:choice});
          }}>
            {WARDROBE_DREAD_STYLES_V21.map(x=><option key={x} value={x}>{dreadNames[x]}</option>)}
          </select>
        </label>
        <label>Teinte dreadlocks
          <select value={draft.dreadTintId} onChange={event=>{
            const choice=WARDROBE_DREAD_TINTS_V21.find(item=>item===event.target.value);
            if(choice)setPending({...draft,dreadTintId:choice});
          }}>
            {WARDROBE_DREAD_TINTS_V21.map(x=><option key={x} value={x}>{tintNames[x]}</option>)}
          </select>
        </label>
        <label>Pigment d’armure
          <select value={draft.armorTintId} onChange={event=>{
            const choice=WARDROBE_ARMOR_TINTS_V21.find(item=>item===event.target.value);
            if(choice)setPending({...draft,armorTintId:choice});
          }}>
            {WARDROBE_ARMOR_TINTS_V21.map(x=><option key={x} value={x}>{armorNames[x]}</option>)}
          </select>
        </label>
        <label>Couleur du laser de visée
          <select value={draft.laserColorId} onChange={event=>{
            const choice=WARDROBE_LASER_TINTS_V21.find(item=>item===event.target.value);
            if(choice)setPending({...draft,laserColorId:choice});
          }}>
            {WARDROBE_LASER_TINTS_V21.map(x=><option key={x} value={x}>{laserNames[x]}</option>)}
          </select>
        </label>
      </div>
      <section className={styles.platePanel} data-companion-plate-dyes-v22>
        <h4>Peintures par plaque d’armure</h4>
        <p>Les huit plaques utilisent les zones déjà dessinées sur le rig.
          Activer une couleur ne fabrique pas une plaque absente et n’ajoute aucune protection.
          Les finitions en os, or, masques et armes restent soumises à leurs propres preuves.</p>
        <div className={styles.plateGrid}>
          {COMPANION_ARMOR_DYE_PIECES_V22.map(piece=>{
            const dye=draft.plateColorsV22?.[piece.id];
            const baseColor="#687F7B";
            return <div key={piece.id} className={styles.plateItem} data-acolyte-plate-dye={piece.id}>
              <label>
                <input type="checkbox" checked={dye!==undefined}
                  onChange={event=>{
                    const next={...(draft.plateColorsV22??{})};
                    if(event.target.checked)next[piece.id]=baseColor;
                    else delete next[piece.id];
                    setPending({...draft,plateColorsV22:next});
                  }} />
                {piece.label}
              </label>
              <input type="color" aria-label={"Teinte du " + piece.label} value={dye??baseColor}
                disabled={dye===undefined} onChange={event=>setPending({
                  ...draft,plateColorsV22:{...(draft.plateColorsV22??{}),
                    [piece.id]:event.target.value.toUpperCase()},
                })} />
            </div>;
          })}
        </div>
      </section>
      <div className={styles.actions}>
        <button type="button" disabled={!canCommit||!hasChanges}
          data-wardrobe-confirm={id} onClick={()=>onApply({...draft},saved)}>
          Enregistrer sur ce compagnon
        </button>
        <button type="button" onClick={()=>setPending({...original})}>Rétablir sa palette de départ</button>
        {!canCommit&&<button type="button" onClick={onNavigate}>Rejoindre la forge d’apparence</button>}
      </div>
      {!canCommit&&<p className={styles.notice}>Enregistrement uniquement à la forge d’apparence du vaisseau
        ou à l’armurerie du Clan Ship, après accord, installation du quartier et retour de mission.</p>}
      <p className={styles.note}>Le changement d’une couleur de laser n’accorde aucun mandat Enforcer,
        statut Bad Blood ou technologie non possédée. Cette palette est cosmétique.</p>
    </div>}
  </details>;
}
