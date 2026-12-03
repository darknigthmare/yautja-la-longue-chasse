"use client";

/**
 * V188/V196 — Atelier des pièces composées : plasmacaster, wristblades, backpack,
 * accroches du biomask, ceinture, tri-laser et couleurs des dreads.
 * Les identifiants de pièces sont des emplacements génériques tant qu'aucun sprite
 * n'est validé (voir hunterPartViewsV187 : repli sur la pièce par défaut).
 */
import { useState } from "react";
import {
  BACKPACK_MODELS_V188, BELT_COMPAT_V188, BELT_ITEM_KINDS_V188, MASK_ATTACHMENTS_V188, MASK_ATTACHMENT_MAX_V188,
  TRI_LASER_DEFAULT_V188, isUnlockedV188, unlockHintV199, validateAssembliesV188,
  type BeltMountV188, type BeltItemKindV188, type HunterAssembliesV188, type MaskSocketV188, type PlayerProgressV188, type HexColorV188,
} from "./hunterAssembliesV188";
import styles from "./HunterLookBasics.module.css";

interface Props {
  assemblies: HunterAssembliesV188 | undefined;
  onChange: (next: HunterAssembliesV188 | undefined) => void;
  disabled?: boolean;
  /** Progression du joueur ; absente = accroches affichées sans contrôle de déblocage. */
  progress?: PlayerProgressV188;
}

const SOCKETS: { id: MaskSocketV188; label: string }[] = [
  { id: "brow", label: "Front" }, { id: "crest", label: "Crête" }, { id: "cheek-left", label: "Joue gauche" },
  { id: "cheek-right", label: "Joue droite" }, { id: "chin", label: "Menton" }, { id: "temple-left", label: "Tempe gauche" },
  { id: "temple-right", label: "Tempe droite" },
];
const MOUNTS: { id: BeltMountV188; label: string }[] = [
  { id: "front", label: "Ceinture avant" }, { id: "hip-left", label: "Hanche gauche" }, { id: "hip-right", label: "Hanche droite" },
  { id: "back", label: "Dos" }, { id: "back-hanging", label: "Trophée suspendu dans le dos" },
  { id: "thigh-left", label: "Cuisse gauche" }, { id: "thigh-right", label: "Cuisse droite" },
];
const KIND_LABEL: Record<BeltItemKindV188, string> = {
  medicomp: "Medicomp", "smart-disc": "Smart disc", combistick: "Combistick replié", "net-launcher": "Lance-filet",
  pouch: "Poche", "trophy-small": "Petit trophée", "trophy-skull": "Crâne-trophée", knife: "Couteau", cell: "Cellule d'énergie",
  injector: "Injecteur", trap: "Piège", mine: "Mine",
};

const STUDY_LABELS: Readonly<Record<string, string>> = {
  "mask-small-skull": "Petit crâne de proie", "belt-smart-disc": "Smart disc",
  "belt-combistick": "Combistick replié", "caster-base": "Socle du canon",
  "caster-articulation": "Articulation", "caster-segment-barrel": "Fût du canon",
  "caster-segment-muzzle": "Émetteur", "wristblade-housing": "Boîtier de lames",
  "wristblade-blade": "Lame individuelle",
};

function AssemblyStudies({ parts }: { parts: readonly string[] }) {
  const available = [...new Set(parts)].filter(id => Object.prototype.hasOwnProperty.call(STUDY_LABELS, id));
  return <>{available.map(id => <figure key={id} style={{ margin: ".5rem 0" }}>
    <figcaption>{STUDY_LABELS[id]}</figcaption>
    <img src={`/game/assets/v187/actors/yautja/hunter/assemblies/${id}/turnaround.webp`}
      width={800} height={150} style={{ maxWidth: "100%", height: "auto" }}
      alt={`${STUDY_LABELS[id]} de profil à droite et à gauche, de face, de dos et en détail`} />
  </figure>)}</>;
}

function clean(a: HunterAssembliesV188): HunterAssembliesV188 | undefined {
  const out = Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)));
  return Object.keys(out).length ? out as HunterAssembliesV188 : undefined;
}
const range = (n: number, from = 1) => Array.from({ length: n - from + 1 }, (_, i) => i + from);

export default function HunterAssembliesForgeV188({ assemblies, onChange, disabled = false, progress }: Props) {
  const [section, setSection] = useState<"laser" | "caster" | "blades" | "pack" | "mask" | "belt" | "dreads">("laser");
  const a: HunterAssembliesV188 = assemblies ?? {};
  const set = (patch: Partial<HunterAssembliesV188>) => onChange(clean({ ...a, ...patch }));
  const issues = validateAssembliesV188(a, progress);

  const laser = a.triLaser ?? TRI_LASER_DEFAULT_V188;
  const caster = a.caster;
  const blades = (side: "left" | "right") => a.wristblades?.find(w => w.side === side);
  const setBlades = (side: "left" | "right", count: number) => {
    const others = (a.wristblades ?? []).filter(w => w.side !== side);
    const next = count === 0 ? others : [...others, { side, housingId: `housing-${side}`, bladeIds: range(count).map(i => `blade-${side}-${i}`) }];
    set({ wristblades: next });
  };
  const pack = a.backpack;
  const packModel = BACKPACK_MODELS_V188.find(m => m.id === pack?.modelId);
  const attachments = a.maskAttachments ?? [];
  const setAttachment = (socket: MaskSocketV188, id: string) => {
    const others = attachments.filter(m => m.socket !== socket);
    set({ maskAttachments: id ? [...others, { attachmentId: id, socket }].slice(0, MASK_ATTACHMENT_MAX_V188) : others });
  };
  const beltItems = a.belt?.items ?? [];
  const setBelt = (mount: BeltMountV188, kind: string) => {
    const others = beltItems.filter(i => i.mount !== mount);
    const items = kind ? [...others, { mount, kind: kind as BeltItemKindV188, itemId: `${kind}-${mount}` }] : others;
    set({ belt: items.length || a.belt?.colors ? { beltId: a.belt?.beltId ?? "standard", items, colors: a.belt?.colors } : undefined });
  };
  const dreads = a.dreadColors;

  const SECTIONS = [["laser", "Tri-laser"], ["caster", "Canon"], ["blades", "Lames"], ["pack", "Sac"], ["mask", "Masque"], ["belt", "Ceinture"], ["dreads", "Dreads"]] as const;
  return <>
    <div className={styles.segments} role="group" aria-label="Pièce à régler">
      {SECTIONS.map(([id, label]) => <button key={id} type="button" className={styles.segment}
        aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>)}
    </div>
    {section === "laser" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Tri-laser</legend>
      <div className={styles.swatchRow}><label className={styles.swatch}>Les trois points <input type="color" value={laser.color}
        onChange={e => set({ triLaser: { ...laser, color: e.target.value as HexColorV188 } })} /></label>
      {[0, 1, 2].map(i => <label className={styles.swatch} key={i}>Point {i + 1} <input type="color"
        value={laser.dotColors?.[i] ?? laser.color}
        onChange={e => { const d = [...(laser.dotColors ?? [null, null, null])] as [HexColorV188 | null, HexColorV188 | null, HexColorV188 | null];
          d[i] = e.target.value as HexColorV188; set({ triLaser: { ...laser, dotColors: d } }); }} /></label>)}</div>
    </fieldset>}

    {section === "caster" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Plasmacaster en sous-pièces</legend>
      <label className={styles.control}>Montage <select value={caster ? caster.mountSide : ""} onChange={e => set({ caster: e.target.value
        ? { baseId: "caster-base", articulationIds: caster?.articulationIds ?? ["caster-articulation-1"],
            cannonSegmentIds: caster?.cannonSegmentIds ?? ["caster-cannon-1"], mountSide: e.target.value as "left" | "right", colors: caster?.colors }
        : undefined })}>
        <option value="">Canon par défaut</option><option value="left">Épaule gauche</option><option value="right">Épaule droite</option>
      </select></label>
      {caster && <>
        <label className={styles.control}>Articulations <select value={caster.articulationIds.length}
          onChange={e => set({ caster: { ...caster, articulationIds: range(Number(e.target.value)).map(i => `caster-articulation-${i}`) } })}>
          {range(3).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        <label className={styles.control}>Segments de canon <select value={caster.cannonSegmentIds.length}
          onChange={e => set({ caster: { ...caster, cannonSegmentIds: range(Number(e.target.value)).map(i => `caster-cannon-${i}`) } })}>
          {range(4).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        {(["base", "articulation", "cannon", "energy"] as const).map(k => <label className={styles.control} key={k}>Couleur {k === "base" ? "du socle" : k === "articulation" ? "des articulations" : k === "cannon" ? "du canon" : "de l'énergie"}
          <input type="color" value={caster.colors?.[k] ?? "#7a7f73"}
            onChange={e => set({ caster: { ...caster, colors: { ...caster.colors, [k]: e.target.value as HexColorV188 } } })} /></label>)}
        <AssemblyStudies parts={["caster-base", "caster-articulation", "caster-segment-barrel", "caster-segment-muzzle"]} />
      </>}
    </fieldset>}

    {section === "blades" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Wristblades : boîtier et lames</legend>
      {(["left", "right"] as const).map(side => <label className={styles.control} key={side}>{side === "left" ? "Avant-bras gauche" : "Avant-bras droit"}
        <select value={blades(side)?.bladeIds.length ?? 0} onChange={e => setBlades(side, Number(e.target.value))}>
          <option value={0}>Par défaut</option>{range(4).map(n => <option key={n} value={n}>{n} lame{n > 1 ? "s" : ""}</option>)}
        </select></label>)}
      {!!a.wristblades?.length && <AssemblyStudies parts={["wristblade-housing", "wristblade-blade"]} />}
    </fieldset>}

    {section === "pack" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Backpack</legend>
      <label className={styles.control}>Modèle <select value={pack?.modelId ?? "none"} onChange={e => set({ backpack: e.target.value === "none" ? undefined
        : { modelId: e.target.value, state: "closed", contents: {} } })}>
        {BACKPACK_MODELS_V188.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}</select></label>
      {pack && packModel?.openable && <label className={styles.toggle}><input type="checkbox" checked={pack.state === "open"}
        onChange={e => set({ backpack: { ...pack, state: e.target.checked ? "open" : "closed" } })} /> Ouvert (matériel visible)</label>}
    </fieldset>}

    {section === "mask" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Accroches du biomask ({attachments.length}/{MASK_ATTACHMENT_MAX_V188})</legend>
      {SOCKETS.map(s => <label className={styles.control} key={s.id}>{s.label} <select value={attachments.find(m => m.socket === s.id)?.attachmentId ?? ""}
        onChange={e => setAttachment(s.id, e.target.value)}>
        <option value="">Aucune</option>
        {MASK_ATTACHMENTS_V188.filter(d => d.sockets.includes(s.id) && !d.blocksLaser).map(d => {
          const locked = progress ? !isUnlockedV188(d.unlock, progress) : false;
          return <option key={d.id} value={d.id} disabled={locked} title={locked ? unlockHintV199(d.unlock) : undefined}>{d.id}{locked ? " (verrouillé)" : ""}</option>;
        })}
      </select></label>)}
      <AssemblyStudies parts={attachments.map(item => `mask-${item.attachmentId}`)} />
    </fieldset>}

    {section === "belt" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Ceinture et équipement porté</legend>
      {MOUNTS.map(m => <label className={styles.control} key={m.id}>{m.label} <select value={beltItems.find(i => i.mount === m.id)?.kind ?? ""}
        onChange={e => setBelt(m.id, e.target.value)}>
        <option value="">Rien</option>
        {BELT_ITEM_KINDS_V188.filter(k => BELT_COMPAT_V188[k].includes(m.id)).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
      </select></label>)}
      <AssemblyStudies parts={beltItems.map(item => `belt-${item.kind}`)} />
    </fieldset>}

    {section === "dreads" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Couleurs des dreads</legend>
      <div className={styles.swatchRow}><label className={styles.swatch}>Mèches <input type="color" value={dreads?.hair ?? "#2b2118"}
        onChange={e => set({ dreadColors: { ornament: dreads?.ornament ?? "#b08d3c", ...dreads, hair: e.target.value as HexColorV188 } })} /></label>
      <label className={styles.swatch}>Ornements <input type="color" value={dreads?.ornament ?? "#b08d3c"}
        onChange={e => set({ dreadColors: { hair: dreads?.hair ?? "#2b2118", ...dreads, ornament: e.target.value as HexColorV188 } })} /></label></div>
    </fieldset>}

    {issues.length > 0 && <p className={styles.issues} role="status">À corriger : {issues.map(i => i.code).join(", ")}</p>}
  </>;
}
