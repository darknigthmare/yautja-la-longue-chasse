"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import {
  captureHunterAppearanceChoicesV3, HUNTER_APPEARANCE_VIEWS_V3,
  HUNTER_APPEARANCE_VIEW_LABELS_V3, JUNGLE_HUNTER_MASTERS_V3,
  jungleHunterMasterForViewV3, type HunterAppearanceViewV3,
} from "./hunterAppearanceViewsV3";
import {
  hunterAppearanceVisualKeyV3, hunterAppearanceVisualSignatureV3, type HunterAppearanceIdentityV3,
  type HunterAppearanceVisualOptionsV3,
} from "./systems/hunterAppearanceIdentityV3";
import type { HunterAppearance, Loadout } from "./types";
import { normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import {
  projectHunterAppearancePiecePaletteV4, type HunterAppearancePieceBindingV4,
} from "./hunterAppearancePiecePaletteV4";
import { HUNTER_PIECE_FIT_REASON_LABELS_V5 } from "./hunterAppearanceFitV5";
import { hunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import styles from "./hunter-appearance-sync-v3.module.css";

const NATIVE_PALETTE_INSPECTION = [
  { label: "Peau du corps", logicalPieceId: "skin", anatomicalSide: "bilateral", owner: { kind: "native-piece", piece: "skin" } },
  { label: "Peau de la tête", logicalPieceId: "head", anatomicalSide: "center", owner: { kind: "native-piece", piece: "skin" } },
  { label: "Plastron", logicalPieceId: "chest", anatomicalSide: "center", owner: { kind: "native-piece", piece: "chest" } },
  { label: "Biomasque", logicalPieceId: "biomask", anatomicalSide: "center", owner: { kind: "native-piece", piece: "biomask" } },
] as const satisfies readonly (HunterAppearancePieceBindingV4 & { readonly label: string })[];
const CHANNEL_COLOR_FIELDS = { skin: "skinHex", armor: "armorHex", biomask: "maskHex", dreads: "dreadHex", outfit: "outfitHex" } as const;

interface Props extends HunterAppearanceVisualOptionsV3 {
  identity: HunterAppearanceIdentityV3;
  appearance: HunterAppearance;
  loadout: Loadout;
  profileLabel?: string;
}

/** Review of independent masters, never a tint filter over flattened body art. */
export default function HunterAppearanceSyncPreviewV3({
  identity, appearance, loadout, gauntletVariantId, heavyWearV146,
  profileLabel = "Apparence en cours",
}: Props) {
  const [view, setView] = useState<HunterAppearanceViewV3>("F");
  const [nativeSize, setNativeSize] = useState(false);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [fitTarget, setFitTarget] = useState("current");
  const visualSignature = hunterAppearanceVisualSignatureV3(appearance, loadout, { gauntletVariantId, heavyWearV146 });
  const visualKey = hunterAppearanceVisualKeyV3(appearance, loadout, { gauntletVariantId, heavyWearV146 });
  const choices = useMemo(() => captureHunterAppearanceChoicesV3(appearance, loadout, {
    identity, visualSignature, visualKey, gauntletVariantId, heavyWearV146,
  }), [appearance, loadout, identity, visualSignature, visualKey, gauntletVariantId, heavyWearV146]);
  const master = jungleHunterMasterForViewV3(view);
  const targetProfile = hunterMorphologyProfileV185(fitTarget === "current" ? appearance.morphologyProfileIdV185 : fitTarget);
  const targetMorph = targetProfile?.bodyMorphId ?? appearance.bodyMorphId;
  // User variants have their own slot owners. Do not present native descriptors
  // as their actual resolved palette; the complete snapshot below still applies.
  const nativePalettes = appearance.userVariant ? [] : NATIVE_PALETTE_INSPECTION.map(binding => ({
    label: binding.label, ...projectHunterAppearancePiecePaletteV4(choices, binding, view),
  }));
  const availableViews = new Set(JUNGLE_HUNTER_MASTERS_V3.map(item => item.view)).size;
  const colors = [
    ["Peau", appearance.chromaticsV113?.skinHex],
    ["Dreads", appearance.chromaticsV113?.dreadHex],
    ["Vêtement", appearance.chromaticsV113?.outfitHex],
    ["Armure", appearance.chromaticsV113?.armorHex],
    ["Biomasque", appearance.chromaticsV113?.maskHex],
  ] as const;

  return <section className={styles.panel} aria-label="Apparence partagée et vues Jungle Hunter"
    data-jh87-shared-appearance data-appearance-actor-id={identity.actorInstanceId}
    data-appearance-profile-id={identity.appearanceProfileId} data-appearance-signature={visualSignature}
    data-appearance-view={view}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Jungle Hunter · étalon modulaire</p>
        <h3>Une apparence, toutes les vues</h3>
        <p>{profileLabel}. Changer de caméra conserve les couleurs et les équipements sélectionnés.</p></div>
      <span className={styles.counter}>{availableViews} / {HUNTER_APPEARANCE_VIEWS_V3.length} cadrages illustrés<br />
        <small>{JUNGLE_HUNTER_MASTERS_V3.length} images indépendantes · revue artistique requise</small></span>
    </header>
    <div className={styles.palette} aria-label="Teintes globales choisies">
      {colors.map(([label, color]) => <div key={label} className={styles.swatch}>
        <span className={styles.color} style={{ backgroundColor: color ?? "#293730" }} aria-hidden="true" />
        <span>{label}<small data-jh87-color={label}>{color ?? "Couleur du modèle"}</small></span>
      </div>)}
    </div>
    <p className={styles.note}>Les réglages par pièce restent prioritaires sur ces teintes globales.
      L’emport actuel comprend {loadout.weaponIds.length} armes et {loadout.gearIds.length} accessoires.</p>
    <div className={styles.views} role="group" aria-label="Cadrages indépendants du Jungle Hunter">
      {HUNTER_APPEARANCE_VIEWS_V3.map(item => <button type="button" key={item} aria-pressed={view === item}
        data-jh87-view={item} onClick={() => { setView(item); setNativeSize(false); setFailedSource(null); }}>
        <strong>{item}</strong><span>{HUNTER_APPEARANCE_VIEW_LABELS_V3[item]}</span>
        <small>{jungleHunterMasterForViewV3(item) ? "Étude disponible" : "À produire"}</small>
      </button>)}
    </div>
    <div className={styles.study} data-jh87-master-status={master ? "unreviewed" : "missing"}>
      <div className={`${styles.stage} ${nativeSize ? styles.native : ""}`}>
        {master && failedSource !== master.src ? <img key={master.assetId} src={master.src}
          width={master.width} height={master.height} alt={master.label}
          data-jh87-master-image onError={() => setFailedSource(master.src)} /> :
          <div className={styles.missing} role="status">
            <strong>{master ? "Image indisponible" : "Ce cadrage reste à produire"}</strong>
            <p>{HUNTER_APPEARANCE_VIEW_LABELS_V3[view]}</p>
            <p>Les choix du personnage sont conservés. Une autre perspective ne remplace pas cette vue.</p>
          </div>}
      </div>
      <div className={styles.caption}>
        <h4>{master?.label ?? HUNTER_APPEARANCE_VIEW_LABELS_V3[view]}</h4>
        {master ? <>
          <p>{master.width} × {master.height} px · original indépendant · taille native conservée.</p>
          <p>{master.notes}</p>
          <p className={styles.limit}>Étude de référence : ses matériaux ne sont pas encore séparés.
            Les couleurs et les équipements choisis ci-dessus ne sont donc pas appliqués à cette image aplatie.</p>
          <div className={styles.actions}>
            <button type="button" aria-pressed={nativeSize} onClick={() => setNativeSize(current => !current)}>
              {nativeSize ? "Adapter à la fenêtre" : "Inspecter à 100 %"}</button>
            <a href={master.src} download>Ouvrir le PNG individuel</a>
          </div>
        </> : <p className={styles.limit}>Aucun sprite substitué. Cette vue attend son image et ses pièces dessinées dans la bonne perspective.</p>}
      </div>
    </div>
    {!appearance.userVariant && Boolean(appearance.biomaskId) && <section className={styles.fitReview} aria-label="Revue du raccord morphologique"
      data-jh87-fit-review data-fit-status="body-unregistered" data-fit-morph={targetMorph}>
      <div>
        <h4>Le masque suit le gabarit</h4>
        <p>Le même modèle de masque garde ses couleurs. Chaque gabarit et chaque cadrage demandent un dessin compatible.</p>
        <label>Gabarit à vérifier<select aria-label="Gabarit du raccord à vérifier" value={fitTarget}
          onChange={event => setFitTarget(event.target.value)}>
          <option value="current">Gabarit du profil actuel</option>
          <option value="classic-jungle-screen">Classique · Jungle Hunter</option>
          <option value="super-berserker-screen">Super Predator · Berserker</option>
        </select></label>
        <small>Ce contrôle prépare la revue du raccord ; il ne modifie pas ton personnage.</small>
      </div>
      <div>
        <dl><dt>Masque choisi</dt><dd data-jh87-fit-piece>{appearance.biomaskId}</dd>
          <dt>Gabarit cible</dt><dd>{targetProfile?.label ?? targetMorph}</dd>
          <dt>Cadrage</dt><dd>{HUNTER_APPEARANCE_VIEW_LABELS_V3[view]}</dd></dl>
        <p className={styles.limit} role="status">{HUNTER_PIECE_FIT_REASON_LABELS_V5["body-registration-required"]}
          {" "}Les études actuelles n’ont pas encore de corps modulaire enregistré.</p>
        <p>Dessin adapté en priorité. Un sprite existant ne sera repris qu’après validation de son raccord, sans déformation.
          L’ajustement du rig actuel reste un aperçu provisoire.</p>
      </div>
    </section>}
    <details className={styles.diagnostics}>
      <summary>Identité commune et sélections transmises</summary>
      <dl><dt>Personnage</dt><dd>{identity.actorInstanceId}</dd>
        <dt>Profil d’apparence</dt><dd>{identity.appearanceProfileId}</dd>
        <dt>Révision visuelle</dt><dd>{visualSignature}</dd></dl>
      <p>La caméra choisit un fichier de vue. Le personnage, ses modèles d’équipement et ses teintes proviennent du même profil.</p>
      {nativePalettes.length > 0 && <>
        <h4>Couleurs effectives du rig natif</h4>
        <p>La tête et le corps lisent la même couleur de peau. Ces valeurs suivent le profil ; les études indépendantes attendent leurs calques de matière.</p>
        <div className={styles.paletteTable}>
          <table><thead><tr><th>Pièce</th><th>Teinte principale</th></tr></thead><tbody>
            {nativePalettes.map(({ label, resolution }) => {
              const palette = resolution.palette;
              const resolvedChromatics = palette?.chromatics ? normalizeHunterChromaticsV113(palette.chromatics) : null;
              const primary = palette?.colors?.primary ?? (palette?.channel
                ? resolvedChromatics?.[CHANNEL_COLOR_FIELDS[palette.channel]] : null);
              return <tr key={resolution.logicalPieceId} data-jh87-resolved-piece={resolution.logicalPieceId}>
                <th scope="row">{label}</th><td><span className={styles.paletteDot}
                  style={{ backgroundColor: primary ?? "#293730" }} aria-hidden="true" />
                  <span data-jh87-resolved-primary>{primary ?? "Couleur du modèle"}</span></td></tr>;
            })}
          </tbody></table>
        </div>
        <pre data-jh87-palette-snapshot>{JSON.stringify(nativePalettes.map(item => item.resolution), null, 2)}</pre>
      </>}
      <pre data-jh87-choice-snapshot>{JSON.stringify(choices, null, 2)}</pre>
    </details>
  </section>;
}
