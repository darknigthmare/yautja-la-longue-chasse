"use client";

/**
 * V188/V196 — Atelier des pièces composées : plasmacaster, wristblades, backpack,
 * accroches du biomask, ceinture, tri-laser et couleurs des dreads.
 * Les identifiants de pièces sont des emplacements génériques tant qu'aucun sprite
 * n'est validé (voir hunterPartViewsV187 : repli sur la pièce par défaut).
 */
import { useState, type ReactNode } from "react";
import {
  BACKPACK_MODELS_V188, BELT_COMPAT_V188, BELT_ITEM_KINDS_V188, MASK_ATTACHMENTS_V188, MASK_ATTACHMENT_MAX_V188,
  TRI_LASER_DEFAULT_V188, isUnlockedV188, setBackpackModelV188, setCasterMountV188, setCasterPartCountV188,
  setWristbladeCountV188, unlockHintV199, validateAssembliesV188,
  type BeltMountV188, type BeltItemKindV188, type HunterAssembliesV188, type MaskSocketV188, type PlayerProgressV188, type HexColorV188,
} from "./hunterAssembliesV188";
import { setBackpackItemV249, setBeltItemV249 } from "./hunterAssemblyEditingV249";
import styles from "./HunterLookBasics.module.css";

interface Props {
  assemblies: HunterAssembliesV188 | undefined;
  onChange: (next: HunterAssembliesV188 | undefined) => void;
  disabled?: boolean;
  /** Progression du joueur ; absente = accroches affichées sans contrôle de déblocage. */
  progress?: PlayerProgressV188;
  casterEditor?: ReactNode;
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
const PACK_KIND_LABEL: Readonly<Record<string, string>> = { ...KIND_LABEL, tool: "Outil", "cable-reel": "Bobine de câble" };
const PACK_LABEL: Readonly<Record<string, string>> = {
  none: "Aucun", "field-pack": "Paquetage de chasse", "survival-pack": "Paquetage d’expédition",
  "trophy-frame": "Râtelier à trophées", "caster-rack": "Support du plasmacaster",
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

export default function HunterAssembliesForgeV188({ assemblies, onChange, disabled = false, progress, casterEditor }: Props) {
  const [section, setSection] = useState<"laser" | "caster" | "blades" | "pack" | "mask" | "belt" | "dreads">("laser");
  const a: HunterAssembliesV188 = assemblies ?? {};
  const set = (patch: Partial<HunterAssembliesV188>) => onChange(clean({ ...a, ...patch }));
  const issues = validateAssembliesV188(a, progress);

  const laser = a.triLaser ?? TRI_LASER_DEFAULT_V188;
  const caster = a.caster;
  const blades = (side: "left" | "right") => a.wristblades?.find(w => w.side === side);
  const setBlades = (side: "left" | "right", count: number) => onChange(setWristbladeCountV188(assemblies, side, count));
  const pack = a.backpack;
  const packModel = BACKPACK_MODELS_V188.find(m => m.id === pack?.modelId);
  const attachments = a.maskAttachments ?? [];
  const setAttachment = (socket: MaskSocketV188, id: string) => {
    const current = attachments.find(m => m.socket === socket);
    if (current?.attachmentId === id || (id && !current && attachments.length >= MASK_ATTACHMENT_MAX_V188)) return;
    const others = attachments.filter(m => m.socket !== socket);
    set({ maskAttachments: id ? [...others, { ...current, attachmentId: id, socket }] : others });
  };
  const beltItems = a.belt?.items ?? [];
  const dreads = a.dreadColors;

  const SECTIONS = [["laser", "Tri-laser"], ["caster", "Canon"], ["blades", "Lames"], ["pack", "Sac"], ["mask", "Masque"], ["belt", "Ceinture"], ["dreads", "Dreads"]] as const;
  return <>
    <p>Les réglages sont conservés dans la tenue. Les études fixes ci-dessous permettent d’examiner les pièces ;
      les formes qui n’ont pas encore de calques articulés restent à réaliser.</p>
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
      <label className={styles.control}>Intensité lumineuse
        <input type="range" min={0.2} max={1} step={0.05} value={laser.intensity ?? 1} data-assembly-laser-intensity
          onChange={event => set({ triLaser: { ...laser, intensity: Number(event.target.value) } })} />
      </label>
      <button type="button" className={styles.restore} onClick={() => set({ triLaser: { ...laser, dotColors: undefined } })}>
        Reprendre la couleur commune sur les trois points
      </button>
    </fieldset>}

    {section === "caster" && (casterEditor ?? <fieldset className={styles.group} disabled={disabled}>
      <legend>Plasmacaster en sous-pièces</legend>
      <label className={styles.control}>Montage <select value={caster ? caster.mountSide : ""}
        onChange={e => onChange(setCasterMountV188(assemblies, e.target.value as "left" | "right" | "reference" | ""))}>
        <option value="">Canon par défaut</option><option value="reference">Fixation du modèle</option><option value="left">Épaule gauche</option><option value="right">Épaule droite</option>
      </select></label>
      {caster && <>
        <label className={styles.control}>Articulations <select value={caster.articulationIds.length}
          onChange={e => onChange(setCasterPartCountV188(assemblies, "articulationIds", Number(e.target.value)))}>
          {range(3).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        <label className={styles.control}>Segments de canon <select value={caster.cannonSegmentIds.length}
          onChange={e => onChange(setCasterPartCountV188(assemblies, "cannonSegmentIds", Number(e.target.value)))}>
          {range(4).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        {(["base", "articulation", "cannon", "energy"] as const).map(k => <label className={styles.control} key={k}>Couleur {k === "base" ? "du socle" : k === "articulation" ? "des articulations" : k === "cannon" ? "du canon" : "de l'énergie"}
          <input type="color" value={caster.colors?.[k] ?? "#7a7f73"}
            onChange={e => set({ caster: { ...caster, colors: { ...caster.colors, [k]: e.target.value as HexColorV188 } } })} /></label>)}
        <AssemblyStudies parts={["caster-base", "caster-articulation", "caster-segment-barrel", "caster-segment-muzzle"]} />
      </>}
    </fieldset>)}

    {section === "blades" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Wristblades : boîtier et lames</legend>
      {(["left", "right"] as const).map(side => <label className={styles.control} key={side}>{side === "left" ? "Avant-bras gauche" : "Avant-bras droit"}
        <select value={blades(side)?.bladeIds.length ?? 0} onChange={e => setBlades(side, Number(e.target.value))}>
          <option value={0}>Par défaut</option>{range(4).map(n => <option key={n} value={n}>{n} lame{n > 1 ? "s" : ""}</option>)}
        </select></label>)}
      {a.wristblades?.map(mount => <details key={mount.side}>
        <summary>Finitions et déploiement — {mount.side === "left" ? "gauche" : "droit"}</summary>
        {([["housing", "Boîtier"], ["blade", "Lames"], ["edge", "Tranchant"]] as const).map(([zone, label]) =>
          <label key={zone} className={styles.control}>{label}<input type="color" value={mount.colors?.[zone] ?? "#7a7f73"}
            onChange={event => set({ wristblades: a.wristblades!.map(item => item.side === mount.side
              ? { ...item, colors: { ...item.colors, [zone]: event.target.value as HexColorV188 } } : item) })} /></label>)}
        {mount.bladeIds.map((id, index) => <label key={id} className={styles.control}>Délai de la lame {index + 1} (ms)
          <input type="number" min={0} max={1000} step={10} value={mount.bladeStaggerMs?.[index] ?? 0}
            onChange={event => {
              const delay = Number(event.target.value);
              if (!Number.isFinite(delay) || delay < 0 || delay > 1000) return;
              set({ wristblades: a.wristblades!.map(item => item.side === mount.side ? {
                ...item, bladeStaggerMs: item.bladeIds.map((_, slot) => slot === index ? delay : item.bladeStaggerMs?.[slot] ?? 0),
              } : item) });
            }} />
        </label>)}
      </details>)}
      {!!a.wristblades?.length && <AssemblyStudies parts={["wristblade-housing", "wristblade-blade"]} />}
    </fieldset>}

    {section === "pack" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Backpack</legend>
      <label className={styles.control}>Modèle <select data-assembly-backpack-model value={pack?.modelId ?? "none"}
        onChange={e => onChange(setBackpackModelV188(assemblies, e.target.value))}>
        {BACKPACK_MODELS_V188.map(m => <option key={m.id} value={m.id}>{PACK_LABEL[m.id] ?? m.id}</option>)}</select></label>
      <p>La finition et le contenu compatible sont conservés. Les compartiments absents, les objets incompatibles
        et le surplus ne sont pas repris dans l’aperçu du nouveau sac.</p>
      {pack && packModel?.openable && <label className={styles.toggle}><input type="checkbox" checked={pack.state === "open"}
        onChange={e => set({ backpack: { ...pack, state: e.target.checked ? "open" : "closed" } })} /> Ouvert (matériel visible)</label>}
      {pack && <>
        <div className={styles.swatchRow}>{([["shell", "Coque"], ["lid", "Couvercle"], ["straps", "Sangles"], ["interior", "Intérieur"]] as const)
          .map(([zone, label]) => <label key={zone} className={styles.swatch}>{label}<input type="color" value={pack.colors?.[zone] ?? "#7a7f73"}
            onChange={event => set({ backpack: { ...pack, colors: { ...pack.colors, [zone]: event.target.value as HexColorV188 } } })} /></label>)}</div>
        {!!packModel?.compartments.length && <p>Contenu visuel du paquetage ; les objets de l’inventaire et les charges de combat restent gérés par l’armurerie.</p>}
        {packModel?.compartments.map(compartment => {
          const contents = pack.contents[compartment.id] ?? [];
          return <fieldset key={compartment.id} className={styles.group}>
            <legend>{compartment.id === "main" ? "Compartiment principal" : compartment.id === "side" ? "Poche latérale" : "Alimentation"} · {contents.length}/{compartment.capacity}</legend>
            {Array.from({ length: Math.min(contents.length + 1, compartment.capacity) }, (_, index) =>
              <label key={index} className={styles.control}>{index < contents.length ? `Objet ${index + 1}` : "Ajouter un objet"}
                <select data-assembly-backpack-compartment={compartment.id} value={contents[index]?.kind ?? ""}
                  onChange={event => onChange(setBackpackItemV249(assemblies, compartment.id, index, event.target.value))}>
                  <option value="">{index < contents.length ? "Retirer" : "Choisir"}</option>
                  {compartment.accepts.map(kind => <option key={kind} value={kind}>{PACK_KIND_LABEL[kind] ?? kind}</option>)}
                </select>
              </label>)}
          </fieldset>;
        })}
      </>}
    </fieldset>}

    {section === "mask" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Accroches du biomask ({attachments.length}/{MASK_ATTACHMENT_MAX_V188})</legend>
      {SOCKETS.map(s => <label className={styles.control} key={s.id}>{s.label} <select value={attachments.find(m => m.socket === s.id)?.attachmentId ?? ""}
        onChange={e => setAttachment(s.id, e.target.value)}>
        <option value="">Aucune</option>
        {MASK_ATTACHMENTS_V188.filter(d => d.sockets.includes(s.id) && !d.blocksLaser).map(d => {
          const locked = progress ? !isUnlockedV188(d.unlock, progress) : false;
          const full = !attachments.some(item => item.socket === s.id) && attachments.length >= MASK_ATTACHMENT_MAX_V188;
          return <option key={d.id} value={d.id} disabled={locked || full} title={locked ? unlockHintV199(d.unlock) : undefined}>{d.id}{locked ? " (verrouillé)" : full ? " (quatre accroches déjà posées)" : ""}</option>;
        })}
      </select></label>)}
      {attachments.map(attachment => <label key={attachment.socket} className={styles.control}>
        Couleur — {SOCKETS.find(socket => socket.id === attachment.socket)?.label}
        <input type="color" value={attachment.color ?? "#b0a080"}
          onChange={event => set({ maskAttachments: attachments.map(item => item.socket === attachment.socket
            ? { ...item, color: event.target.value as HexColorV188 } : item) })} />
      </label>)}
      <AssemblyStudies parts={attachments.map(item => `mask-${item.attachmentId}`)} />
    </fieldset>}

    {section === "belt" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Ceinture et équipement porté</legend>
      {MOUNTS.map(m => {
        const mounted = beltItems.filter(item => item.mount === m.id);
        return <fieldset className={styles.group} key={m.id}><legend>{m.label} · {mounted.length}/2</legend>
          {Array.from({ length: Math.min(mounted.length + 1, 2) }, (_, index) => <label className={styles.control} key={index}>
            {index === 0 ? "Premier objet" : "Second objet"}<select data-assembly-belt-mount={m.id} data-assembly-belt-index={index}
              value={mounted[index]?.kind ?? ""} onChange={event => onChange(setBeltItemV249(assemblies, m.id, index, event.target.value))}>
              <option value="">Rien</option>
              {BELT_ITEM_KINDS_V188.filter(k => BELT_COMPAT_V188[k].includes(m.id)).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
            {mounted[index] && <input type="color" aria-label={`Couleur ${m.label}, objet ${index + 1}`} value={mounted[index].color ?? "#7a7f73"}
              onChange={event => set({ belt: { ...a.belt!, items: beltItems.map(item => item.itemId === mounted[index].itemId
                ? { ...item, color: event.target.value as HexColorV188 } : item) } })} />}
          </label>)}
        </fieldset>;
      })}
      <div className={styles.swatchRow}>{([["strap", "Sangle"], ["buckle", "Boucle"], ["loincloth-front", "Pagne avant"], ["loincloth-back", "Pagne arrière"]] as const)
        .map(([zone, label]) => <label className={styles.swatch} key={zone}>{label}<input type="color" value={a.belt?.colors?.[zone] ?? "#7a7f73"}
          onChange={event => set({ belt: { beltId: a.belt?.beltId ?? "standard", items: beltItems,
            colors: { ...a.belt?.colors, [zone]: event.target.value as HexColorV188 } } })} /></label>)}</div>
      <AssemblyStudies parts={beltItems.map(item => `belt-${item.kind}`)} />
    </fieldset>}

    {section === "dreads" && <fieldset className={styles.group} disabled={disabled}>
      <legend>Couleurs des dreads</legend>
      <div className={styles.swatchRow}><label className={styles.swatch}>Mèches <input type="color" value={dreads?.hair ?? "#2b2118"}
        onChange={e => set({ dreadColors: { ornament: dreads?.ornament ?? "#b08d3c", ...dreads, hair: e.target.value as HexColorV188 } })} /></label>
      <label className={styles.swatch}>Ornements <input type="color" value={dreads?.ornament ?? "#b08d3c"}
        onChange={e => set({ dreadColors: { hair: dreads?.hair ?? "#2b2118", ...dreads, ornament: e.target.value as HexColorV188 } })} /></label></div>
      <label className={styles.control}>Pointes des mèches<input type="color" value={dreads?.tips ?? dreads?.hair ?? "#2b2118"}
        onChange={event => set({ dreadColors: { hair: dreads?.hair ?? "#2b2118", ornament: dreads?.ornament ?? "#b08d3c",
          ...dreads, tips: event.target.value as HexColorV188 } })} /></label>
      <button type="button" className={styles.restore} onClick={() => {
        if (!dreads) return;
        const next = { ...dreads }; delete next.tips; set({ dreadColors: next });
      }}>Reprendre la teinte des mèches sur les pointes</button>
    </fieldset>}

    {issues.length > 0 && <p className={styles.issues} role="status">À corriger : {issues.map(i => i.code).join(", ")}</p>}
  </>;
}
