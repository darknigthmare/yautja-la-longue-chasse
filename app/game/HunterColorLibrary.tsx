"use client";
import { useId, useMemo, useState } from "react";
import type { HunterAppearance } from "./types";
import { HUNTER_PIECES_V146, type HunterPieceIdV146, type PieceZoneV146 } from "./hunterPiecesV146";
import {
  HUNTER_COLOR_CHANNELS, HUNTER_COLOR_CHANNEL_LABELS, HUNTER_COLOR_ORIGINS, HUNTER_COLOR_PALETTES,
  HUNTER_COLOR_REFERENCES, HUNTER_COLOR_RESOLUTIONS, applyHunterColorPalette, applyHunterPigmentToPiece, applyHunterPigmentsToPiece, hunterPaletteReferences,
  resetHunterPigments, searchHunterColorPalettes, hunterSampleAdditionalPigments,
  type HunterColorPalette, type HunterPigments, type HunterColorSourceChannel,
} from "./hunterColorCatalog.ts";
import type { ChromaticChannelV113 } from "./hunterChromaticsV113";
import styles from "./HunterColorLibrary.module.css";

const ZONES: readonly [PieceZoneV146, string][] = [["primary", "Principale"], ["secondary", "Secondaire"], ["accent", "Accent"]];
const PROVENANCE = {
  "sampled-game-art": "Prélevée sur nos sprites", "sampled-reconstruction": "Prélevée sur une matière reconstituée",
  "sampled-reference-art": "Prélevée sur une illustration de référence",
  "project-preset": "Palette du préréglage", "project-original": "Création du clan",
} as const;
type BrowserProps = {
  readonly disabled?: boolean;
  readonly compact?: boolean;
  readonly initialChannel?: ChromaticChannelV113;
  readonly currentHex?: string | null;
  readonly onPick: (hex: string) => void;
  readonly onPickColors?: (colors: HunterPigments) => void;
  readonly onApply?: (palette: HunterColorPalette) => void;
};

/** Search/pagination are local view state. A pigment can always go to any destination. */
function PaletteBrowser({ disabled = false, compact = false, initialChannel, currentHex, onPick, onPickColors, onApply }: BrowserProps) {
  const instance = useId();
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState("all");
  const [channel, setChannel] = useState<HunterColorSourceChannel | "all">("all");
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState(() => HUNTER_COLOR_PALETTES.find(palette =>
    !initialChannel || palette.channels[initialChannel])?.id ?? "");
  const [feedback, setFeedback] = useState("");
  const [sampleQuery, setSampleQuery] = useState("");
  const [sampleLimit, setSampleLimit] = useState(12);
  const filtered = useMemo(() => searchHunterColorPalettes(query, origin, channel), [query, origin, channel]);
  const size = compact ? 6 : 12;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * size, (currentPage + 1) * size);
  const selected = filtered.find(palette => palette.id === selectedId) ?? visible[0];
  const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
  const sampleWords = fold(sampleQuery).trim().split(/\s+/).filter(Boolean);
  const matchingSamples = selected?.samples.filter(sample => sampleWords.every(word =>
    fold(`${sample.label} ${sample.id} ${sample.channel === "reference" ? "référence" : HUNTER_COLOR_CHANNEL_LABELS[sample.channel]}`).includes(word))) ?? [];
  const references = selected ? hunterPaletteReferences(selected) : [];
  const links = [...new Set([...(selected?.sourceUrls ?? []), ...references.map(ref => ref.sourceUrl)])]
    .filter(url => /^https:\/\//.test(url) || url.startsWith("/assets/"));
  const origins = Object.keys(HUNTER_COLOR_ORIGINS).filter(key => HUNTER_COLOR_PALETTES.some(palette => palette.origin === key));
  const pick = (hex: string, label: string) => {
    if (disabled) return;
    onPick(hex); setFeedback(`${label} · ${hex.toUpperCase()} choisi.`);
  };

  return <div className={styles.browser} data-hunter-color-browser={compact ? "compact" : "full"}>
    <div className={styles.filters}>
      <label className={styles.search} htmlFor={`${instance}-search`}>Rechercher une palette
        <input id={`${instance}-search`} type="search" value={query} data-palette-search
          placeholder="Personnage, PHG, Hydra, comic…"
          onChange={event => { setQuery(event.target.value); setPage(0); setSampleQuery(""); setSampleLimit(12); }} />
      </label>
      <label htmlFor={`${instance}-origin`}>Origine
        <select id={`${instance}-origin`} value={origin} data-palette-origin
          onChange={event => { setOrigin(event.target.value); setPage(0); setSampleQuery(""); setSampleLimit(12); }}>
          <option value="all">Toutes les origines</option>
          {origins.map(key => <option value={key} key={key}>{HUNTER_COLOR_ORIGINS[key]}</option>)}
        </select>
      </label>
      <label htmlFor={`${instance}-channel`}>Surface de la référence
        <select id={`${instance}-channel`} value={channel} data-palette-source-channel
          onChange={event => { setChannel(event.target.value as HunterColorSourceChannel | "all"); setPage(0); setSampleQuery(""); setSampleLimit(12); }}>
          <option value="all">Toutes les surfaces</option>
          {HUNTER_COLOR_CHANNELS.map(key => <option value={key} key={key}>{HUNTER_COLOR_CHANNEL_LABELS[key]}</option>)}
          <option value="reference">Palette générale d’une référence</option>
        </select>
      </label>
    </div>
    <p className={styles.count} aria-live="polite" data-palette-count>
      {filtered.length} palette{filtered.length === 1 ? "" : "s"} · les pigments restent utilisables sur chaque pièce.
    </p>
    {!filtered.length && <p className={styles.empty} role="status">Aucune palette ne correspond à ces filtres.
      <button type="button" onClick={() => { setQuery(""); setOrigin("all"); setChannel("all"); setPage(0); setSampleQuery(""); setSampleLimit(12); }}>Voir tout le nuancier</button>
    </p>}
    <div className={styles.cards} data-palette-cards>
      {visible.map(palette => <button type="button" key={palette.id} className={styles.card}
        data-palette-id={palette.id} aria-pressed={selected?.id === palette.id}
        onClick={() => { setSelectedId(palette.id); setSampleQuery(""); setSampleLimit(12); }}>
        <span className={styles.strip} aria-hidden="true">{palette.samples.slice(0, 5).flatMap(sample =>
          Object.entries(sample.colors).filter(([, hex]) => hex).map(([zone, hex]) =>
            <i key={`${sample.id}-${zone}`} style={{ backgroundColor: hex! }} />))}</span>
        <strong>{palette.label}</strong>
        {hunterPaletteReferences(palette).filter(ref => ref.channel !== "palette" && ref.channel !== "character").slice(0, 2).map(ref =>
          <span key={ref.id} className={styles.referenceName}>{ref.name} · {ref.family}</span>)}
        <small>{HUNTER_COLOR_ORIGINS[palette.origin] ?? palette.origin} · {palette.family}</small>
      </button>)}
    </div>
    {pages > 1 && <nav className={styles.pagination} aria-label="Pages du nuancier">
      <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Précédent</button>
      <span>{currentPage + 1} / {pages}</span>
      <button type="button" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Suivant</button>
    </nav>}
    {selected && <section className={styles.selection} aria-label={`Pigments de ${selected.label}`} data-selected-palette={selected.id}>
      <header><h4>{selected.label}</h4><span className={styles.badge}>{PROVENANCE[selected.evidence]}</span></header>
      {selected.samples.length > 12 && <label className={styles.sampleSearch}>Trouver une pièce source
        <input type="search" value={sampleQuery} data-palette-sample-search placeholder="Tête, gantelet, étoffes…"
          onChange={event => { setSampleQuery(event.target.value); setSampleLimit(12); }} />
      </label>}
      {selected.samples.length > 12 && <p className={styles.count} data-palette-sample-count>
        {Math.min(sampleLimit, matchingSamples.length)} / {matchingSamples.length} prélèvements affichés.
      </p>}
      <div className={styles.samples}>
        {matchingSamples.slice(0, sampleLimit).map(sample => <div className={styles.sample} key={sample.id} data-palette-sample={sample.id}>
          <span>{sample.label}</span>
          <div className={styles.swatches}>
            {ZONES.flatMap(([zone, title]) => {
              const hex = sample.colors[zone];
              return hex ? [<button type="button" key={zone} disabled={disabled} data-pigment={hex}
                aria-pressed={currentHex?.toLowerCase() === hex.toLowerCase()}
                title={`${sample.label} · ${title} · ${hex.toUpperCase()}`}
                aria-label={`${selected.label} — ${sample.label} — ${title} ${hex}`}
                onClick={() => pick(hex, `${selected.label} · ${sample.label}`)}>
                <i style={{ backgroundColor: hex }} aria-hidden="true" /><span>{hex.toUpperCase()}</span>
              </button>] : [];
            })}
          </div>
          {!!hunterSampleAdditionalPigments(selected.id, sample.id).length && <details className={styles.extraPigments} data-extra-pigments>
            <summary>{hunterSampleAdditionalPigments(selected.id, sample.id).length} autres nuances de cette source</summary>
            <div className={styles.swatches}>{hunterSampleAdditionalPigments(selected.id, sample.id).map(pigment =>
              <button type="button" key={pigment.hex} disabled={disabled} data-pigment={pigment.hex} data-extra-pigment
                aria-pressed={currentHex?.toLowerCase() === pigment.hex.toLowerCase()}
                aria-label={`${selected.label} — ${sample.label} — pigment supplémentaire ${pigment.hex}`}
                title={`${sample.label} · ${pigment.hex.toUpperCase()}`}
                onClick={() => pick(pigment.hex, `${selected.label} · ${sample.label}`)}>
                <i style={{ backgroundColor: pigment.hex }} aria-hidden="true" /><span>{pigment.hex.toUpperCase()}</span>
              </button>)}</div>
          </details>}
          {onPickColors && <button className={styles.threeColors} type="button" disabled={disabled}
            data-palette-triplet={sample.id} onClick={() => { onPickColors(sample.colors); setFeedback(`Les trois pigments ${sample.label} sont appliqués.`); }}>
            Appliquer les trois couleurs de base
          </button>}
        </div>)}
      </div>
      {!matchingSamples.length && <p className={styles.hint}>Aucune pièce source ne correspond à cette recherche.</p>}
      {matchingSamples.length > sampleLimit && <button type="button" className={styles.moreSamples} data-palette-more-samples
        onClick={() => setSampleLimit(limit => limit + 12)}>Afficher les 12 prélèvements suivants</button>}
      {onApply && Object.keys(selected.channels).length > 0 && <button type="button" className={styles.apply} disabled={disabled} data-apply-hunter-palette
        onClick={() => { onApply(selected); setFeedback(`Palette ${selected.label} appliquée aux surfaces correspondantes.`); }}>
        Appliquer la palette complète
      </button>}
      {!Object.keys(selected.channels).length && <p className={styles.hint}>Palette générale de la référence : choisis une couleur ou ses trois pigments pour la pièce sélectionnée.</p>}
      <details className={styles.provenance}><summary>Origine des couleurs</summary>
        <p>{selected.note}</p>
        {!!references.length && <p>Noms associés : {references.map(ref => `${ref.family} · ${ref.name}`).join(" ; ")}.</p>}
        {links.slice(0, 4).map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer">Référence {index + 1}</a>)}
      </details>
    </section>}
    <p className={styles.feedback} role="status" data-palette-feedback>{feedback}</p>
  </div>;
}

/** Lazy content prevents every closed per-slot picker from mounting hundreds of controls. */
export function HunterPigmentPicker(props: BrowserProps & { readonly label?: string }) {
  const [open, setOpen] = useState(false);
  return <details className={styles.compact} onToggle={event => setOpen(event.currentTarget.open)} data-hunter-pigment-picker>
    <summary>{props.label ?? "Choisir dans le nuancier des chasseurs"}</summary>
    {open && <PaletteBrowser {...props} compact />}
  </details>;
}

export default function HunterColorLibrary({ appearance, disabled = false, onChange }: {
  readonly appearance: HunterAppearance; readonly disabled?: boolean; readonly onChange: (value: HunterAppearance) => void;
}) {
  const [pieceId, setPieceId] = useState<HunterPieceIdV146>("chest");
  const [zone, setZone] = useState<PieceZoneV146>("primary");
  const [replaceLocal, setReplaceLocal] = useState(true);
  const [keepMaterials, setKeepMaterials] = useState(true);
  const definition = HUNTER_PIECES_V146.find(piece => piece.id === pieceId)!;
  const actualZone = definition.zones[zone] ? zone : "primary";
  const active = appearance.piecesV146?.[pieceId]?.[actualZone];
  const pick = (hex: string) => { if (!disabled) onChange(applyHunterPigmentToPiece(appearance, pieceId, actualZone, hex, replaceLocal)); };
  return <section className={styles.library} aria-label="Nuancier universel des chasseurs" data-hunter-color-library>
    <header className={styles.heading}>
      <span>Personnalisation · pigments partagés</span><h3>Nuancier des chasseurs</h3>
      <p>Reprends une palette de peau, de métal ou d’étoffe, puis pose ses pigments sur les pièces de ton choix.
        La palette complète répartit les couleurs entre les surfaces correspondantes.</p>
    </header>
    <fieldset className={styles.destination} disabled={disabled}>
      <legend>Destination du pigment choisi</legend>
      <label>Pièce
        <select data-palette-destination value={pieceId} onChange={event => setPieceId(event.target.value as HunterPieceIdV146)}>
          {HUNTER_PIECES_V146.map(piece => <option key={piece.id} value={piece.id}>{piece.label}</option>)}
        </select>
      </label>
      <label>Zone
        <select data-palette-zone value={actualZone} onChange={event => setZone(event.target.value as PieceZoneV146)}>
          {ZONES.filter(([id]) => definition.zones[id]).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className={styles.checkbox}><input type="checkbox" checked={replaceLocal} data-palette-replace-local
        onChange={event => setReplaceLocal(event.target.checked)} />Remplacer aussi les pigments des pièces modulaires et assemblages</label>
      <label className={styles.checkbox}><input type="checkbox" checked={keepMaterials} data-palette-keep-materials
        onChange={event => setKeepMaterials(event.target.checked)} />Conserver les matières sélectionnées</label>
    </fieldset>
    {!replaceLocal && <p className={styles.hint}>Les pièces dont tu conserves les pigments locaux restent prioritaires sur la palette commune.</p>}
    <PaletteBrowser disabled={disabled} currentHex={active} onPick={pick}
      onPickColors={colors => {
        if (disabled) return;
        onChange(applyHunterPigmentsToPiece(appearance, pieceId, colors, replaceLocal));
      }}
      onApply={palette => { if (!disabled) onChange(applyHunterColorPalette(appearance, palette.id, { replaceLocal, keepMaterials })); }} />
    <div className={styles.footer}><button type="button" disabled={disabled} data-reset-hunter-pigments
      onClick={() => onChange(resetHunterPigments(appearance))}>Rétablir les pigments d’origine</button>
      <p>Le relief et la transparence viennent des sprites. Les trois zones suivent leurs ombres et leurs détails clairs.</p></div>
    <ReferenceRegister />
  </section>;
}

const coveredReferences = new Set(HUNTER_COLOR_PALETTES.flatMap(palette => hunterPaletteReferences(palette).map(ref => ref.id)));
const referenceResolutions = new Map(HUNTER_COLOR_RESOLUTIONS.map(resolution => [resolution.referenceId, resolution]));
function ReferenceRegister() {
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(true);
  const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
  const words = fold(query).trim().split(/\s+/).filter(Boolean);
  const listed = HUNTER_COLOR_REFERENCES.filter(ref => (!onlyMissing || !coveredReferences.has(ref.id))
    && words.every(word => fold(`${ref.name} ${ref.family} ${ref.origin} ${ref.variantNames.join(" ")}`).includes(word)));
  return <details className={styles.provenance} data-palette-reference-register><summary>Références et teintes à compléter</summary>
    <p>{HUNTER_COLOR_REFERENCES.length} références sont documentées ; {coveredReferences.size} ont au moins une palette associée.
      Un nom sans source couleur exploitable reste à compléter. Les pigments prélevés sur nos ressources et les préréglages ne certifient pas les teintes officielles à l’identique.</p>
    <div className={styles.filters}>
      <label>Rechercher une référence<input type="search" value={query} data-palette-reference-search onChange={event => setQuery(event.target.value)} /></label>
      <label className={styles.checkbox}><input type="checkbox" checked={onlyMissing} onChange={event => setOnlyMissing(event.target.checked)} />Afficher les références sans palette</label>
    </div>
    <p>{listed.length} référence{listed.length === 1 ? "" : "s"} affichée{listed.length === 1 ? "" : "s"}.</p>
    <ul>{listed.map(ref => <li key={ref.id}><strong>{ref.family} · {ref.name}</strong>
      {coveredReferences.has(ref.id) ? " · palette associée" : " · couleur à relever"} {/^https:\/\//.test(ref.sourceUrl)
        && <a href={ref.sourceUrl} target="_blank" rel="noreferrer">Référence</a>}
      {referenceResolutions.get(ref.id)?.reason && <p>{referenceResolutions.get(ref.id)!.reason}</p>}
    </li>)}</ul>
  </details>;
}
