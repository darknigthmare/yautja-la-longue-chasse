/** Portable pigments: source character and paint destination are independent. */
import measured from "./data/yautjaColorLibrary.json" with { type: "json" };
import arsenal from "./data/yautjaArsenalColorPalettesV285.json" with { type: "json" };
import historical from "./data/yautjaArchiveColorPalettes.json" with { type: "json" };
import extended from "./data/yautjaExtendedPigments.json" with { type: "json" };
import phgContinuation from "./data/yautjaPhgColorContinuation.json" with { type: "json" };
import expandedUniverseContinuation from "./data/yautjaExpandedUniverseColorContinuation.json" with { type: "json" };
import sources from "./data/yautjaColorSources.json" with { type: "json" };
import referenceLinks from "./data/yautjaColorReferenceLinks.json" with { type: "json" };
import { CHROMATIC_PALETTE_PRESETS_V115, maskOriginForCustomizationV135, normalizeHunterChromaticsV113,
  type ChromaticChannelV113 } from "./hunterChromaticsV113.ts";
import { HUNTER_PIECES_V146, normalizeHexV146, normalizePieceColorsV146,
  type HunterPieceIdV146, type PieceColorsV146, type PieceZoneV146 } from "./hunterPiecesV146.ts";
import { HUNTER_PRESETS } from "./hunterLore.ts";
import { HUNTER_SKIN_TONES } from "./hunterSkinTones.ts";
import { USER_HUNTER_COLOR_BINDINGS, userHunterColorBinding } from "./userHunterColors.ts";
import { USER_HUNTER_VARIANTS, userHunterVariantParts } from "./userHunterVariants.ts";
import type { UserHunterSlot } from "./userHunterVariants";
import type { HunterAppearance } from "./types";

export type HunterPigments = Readonly<Pick<PieceColorsV146, "primary" | "secondary" | "accent">>;
export type HunterColorSourceChannel = ChromaticChannelV113 | "reference";
export interface HunterColorSample {
  readonly id: string;
  readonly label: string;
  readonly channel: HunterColorSourceChannel;
  readonly colors: HunterPigments;
  readonly partId?: string;
  readonly pigments?: readonly { readonly hex: string; readonly sampledShare: number }[];
}
export interface HunterColorPalette {
  readonly id: string;
  readonly label: string;
  readonly origin: string;
  readonly family: string;
  readonly evidence: "sampled-game-art" | "sampled-reconstruction" | "sampled-reference-art" | "project-preset" | "project-original";
  readonly note: string;
  readonly channels: Readonly<Partial<Record<ChromaticChannelV113, HunterPigments>>>;
  readonly samples: readonly HunterColorSample[];
  readonly materialId?: string;
  readonly archiveAssetId?: string;
  readonly variantId?: string;
  readonly sourceUrls?: readonly string[];
  readonly referenceIds?: readonly string[];
}
export const HUNTER_COLOR_CHANNELS = ["skin", "dreads", "outfit", "armor", "biomask"] as const;
export const HUNTER_COLOR_CHANNEL_LABELS: Readonly<Record<ChromaticChannelV113, string>> = {
  skin: "Peau", dreads: "Dreads", outfit: "Étoffes et filets", armor: "Armure et équipement", biomask: "Biomask",
};
export const HUNTER_COLOR_ORIGINS: Readonly<Record<string, string>> = {
  "user-reference": "Nos personnages", phg: "Predator: Hunting Grounds", film: "Films",
  "animated-film": "Films d’animation", comic: "Comics", "video-game": "Autres jeux",
  "licensed-figure": "Figurines sous licence", novel: "Romans · interprétations", clan: "Créations du clan",
  "licensed-fan-film": "Dead End · figurines sous licence",
  "licensed-game": "Autres jeux sous licence",
  "project-archive": "Planches des chasseurs", "produced-arsenal": "Arsenal produit",
};
const COLOR_FIELDS = { skin: "skinHex", dreads: "dreadHex", outfit: "outfitHex", armor: "armorHex", biomask: "maskHex" } as const;
const MATERIAL_FIELDS = { skin: "skinMaterialId", dreads: "dreadMaterialId", outfit: "outfitMaterialId", armor: "armorMaterialId", biomask: "maskMaterialId" } as const;
/** Includes equipment with its own renderer, even where the old channel was null. */
export const HUNTER_COLOR_PIECES: Readonly<Record<ChromaticChannelV113, readonly HunterPieceIdV146[]>> = {
  skin: ["skin", "mandibles"], dreads: ["dreads"], outfit: ["fishnet", "cape"], biomask: ["biomask"],
  armor: ["chest", "shoulder", "belt", "thigh", "knee", "shin", "shin-far", "bracer", "gauntlet", "wristblades", "caster", "jewelry", "trophies", "weapons", "gear"],
};
const triple = (primary: string, secondary: string | null = null, accent: string | null = null): HunterPigments => ({ primary, secondary, accent });
const armorBase = { gunmetal: "#797e80", bronze: "#98704b", obsidian: "#343536" } as const;
const dreadBase = { obsidian: "#242321", umber: "#544034", ashen: "#8c8b83" } as const;

const original: HunterColorPalette[] = CHROMATIC_PALETTE_PRESETS_V115.map((sample, index) => ({
  id: `clan-${sample.channel}-${index}`, label: sample.label, origin: "clan", family: "Nuancier du clan",
  evidence: "project-original", note: "Pigment original du jeu, librement réutilisable sur chaque pièce.",
  channels: { [sample.channel]: triple(sample.hex) },
  samples: [{ id: sample.channel, channel: sample.channel, label: HUNTER_COLOR_CHANNEL_LABELS[sample.channel], colors: triple(sample.hex) }],
}));
const presets: HunterColorPalette[] = HUNTER_PRESETS.map(preset => {
  const skin = HUNTER_SKIN_TONES.find(tone => tone.id === preset.skinId)!.swatch;
  const channels = {
    skin: triple(skin), dreads: triple(dreadBase[preset.dreadTintId]),
    armor: triple(armorBase[preset.armorTintId]), biomask: triple(armorBase[preset.armorTintId]),
  };
  return {
    id: `preset-${preset.id}`, label: preset.name, origin: preset.work === "Predator: Hunting Grounds" ? "phg" : preset.media, family: preset.work,
    evidence: "project-preset", sourceUrls: preset.sourceUrls,
    note: "Palette du préréglage existant de notre jeu ; interprétation chromatique, sans certification des couleurs de l’œuvre.",
    channels, samples: Object.entries(channels).map(([channel, colors]) => ({ id: channel, channel: channel as ChromaticChannelV113,
      label: HUNTER_COLOR_CHANNEL_LABELS[channel as ChromaticChannelV113], colors })),
  };
});

const extraSamples = new Map<string, HunterColorSample[]>();
for (const entry of extended.additionalSamples as readonly { readonly paletteId: string; readonly sample: HunterColorSample }[]) {
  if (!extraSamples.has(entry.paletteId)) extraSamples.set(entry.paletteId, []);
  extraSamples.get(entry.paletteId)!.push(entry.sample);
}
const extraPigments = new Map(extended.entries.map(entry => [`${entry.paletteId}/${entry.sampleId}`, entry.pigments]));
interface HunterColorContinuation {
  readonly palettes: readonly HunterColorPalette[];
  readonly records?: readonly HunterColorReference[];
  readonly links?: readonly { readonly paletteId: string; readonly referenceIds: readonly string[] }[];
  readonly sources?: readonly { readonly id: string; readonly [key: string]: unknown }[];
  readonly resolutions?: readonly HunterColorReferenceResolution[];
}
const continuations = [phgContinuation, expandedUniverseContinuation] as unknown as readonly HunterColorContinuation[];

/** Additional opaque colours are independent swatches; the saved three zones stay unchanged. */
export function hunterSampleAdditionalPigments(paletteId: string, sampleId: string): readonly { readonly hex: string; readonly sampledShare: number }[] {
  return extraPigments.get(`${paletteId}/${sampleId}`) ?? byId.get(paletteId)?.samples.find(sample => sample.id === sampleId)?.pigments ?? [];
}

export const HUNTER_COLOR_PALETTES: readonly HunterColorPalette[] = Object.freeze([
  ...(measured.palettes as readonly HunterColorPalette[]).map(palette => extraSamples.has(palette.id)
    ? { ...palette, samples: [...palette.samples, ...extraSamples.get(palette.id)!] } : palette), ...presets, ...original,
  ...(arsenal.palettes as readonly HunterColorPalette[]),
  ...(historical.palettes as readonly HunterColorPalette[]),
  ...continuations.flatMap(catalogue => catalogue.palettes),
]);
const byId = new Map(HUNTER_COLOR_PALETTES.map(palette => [palette.id, palette]));

export interface HunterColorReference {
  readonly id: string; readonly name: string; readonly family: string; readonly origin: string; readonly channel: string;
  readonly sourceUrl: string; readonly sourceKind: string; readonly evidence: string;
  readonly sourceId?: string;
  readonly variantId?: string; readonly variantNames: readonly string[]; readonly existingMaterialIds: readonly string[];
  readonly notes?: string;
  readonly nameMapping?: { readonly menuLabel?: string };
  readonly assetRefs: readonly { readonly sourceAssetId?: string; readonly materialId: string; readonly path: string; readonly status: string; readonly officialPixels?: boolean }[];
}
const referenceById = new Map((sources.records as readonly HunterColorReference[]).map(record => [record.id, record]));
for (const record of continuations.flatMap(catalogue => catalogue.records ?? [])) {
  referenceById.set(record.id, { ...referenceById.get(record.id), ...record });
}
// Newly installed user variants keep their actual reference and reconstruction
// limits. The historical registry remains authoritative for existing notices.
const missingUserReferences = USER_HUNTER_VARIANTS.filter(variant =>
  !referenceById.has("user-palette-" + variant.id) &&
  ![...referenceById.values()].some(record => record.variantId === variant.id));
for (const variant of missingUserReferences) {
  const materialId = "user-full-" + variant.id;
  referenceById.set("user-palette-" + variant.id, {
    id: "user-palette-" + variant.id, name: variant.name, family: "Existing user variant", origin: "user-reference", channel: "palette",
    sourceId: "user-" + variant.referenceId, sourceUrl: variant.referenceSrc ?? variant.fullBodySrc,
    sourceKind: variant.referenceSrc ? "user-reference" : "project-art", evidence: "authored-asset-not-certified",
    variantId: variant.id, variantNames: [variant.id, variant.name], existingMaterialIds: [materialId],
    assetRefs: [{ materialId, path: variant.fullBodySrc, status: variant.artStatus, officialPixels: false, sourceAssetId: variant.id }],
    notes: variant.fidelityNote,
  });
}
export const HUNTER_COLOR_REFERENCES: readonly HunterColorReference[] = Object.freeze([...referenceById.values()]);
export interface HunterColorReferenceResolution {
  readonly referenceId: string;
  readonly status: string;
  readonly reason: string;
  readonly scope?: string;
  readonly coveredChannels?: readonly string[];
  readonly paletteIds?: readonly string[];
}
export const HUNTER_COLOR_RESOLUTIONS: readonly HunterColorReferenceResolution[] = Object.freeze(continuations.flatMap(catalogue => catalogue.resolutions ?? []));
const sourceById = new Map([
  ...sources.sources, ...continuations.flatMap(catalogue => catalogue.sources ?? []),
].map(source => [source.id, source]));
for (const variant of missingUserReferences) {
  const sourceId = "user-" + variant.referenceId;
  if (!sourceById.has(sourceId)) sourceById.set(sourceId, {
    id: sourceId, title: variant.referenceSrc ? "Référence utilisateur " + variant.referenceId : "Illustration du projet " + variant.id,
    url: variant.referenceSrc ?? variant.fullBodySrc, kind: variant.referenceSrc ? "user-reference" : "project-art", checkedOn: null,
  });
}
export const HUNTER_COLOR_SOURCE_RECORDS = Object.freeze([...sourceById.values()]);
const explicitLinks = new Map<string, Set<string>>();
for (const link of [...referenceLinks.links, ...continuations.flatMap(catalogue => catalogue.links ?? [])]) {
  if (!explicitLinks.has(link.paletteId)) explicitLinks.set(link.paletteId, new Set());
  for (const id of link.referenceIds) explicitLinks.get(link.paletteId)!.add(id);
}

export function hunterColorPalette(id: unknown): HunterColorPalette | null {
  return typeof id === "string" ? byId.get(id) ?? null : null;
}
export function hunterPaletteReferences(palette: HunterColorPalette): readonly HunterColorReference[] {
  const explicit = explicitLinks.get(palette.id);
  return HUNTER_COLOR_REFERENCES.filter(record =>
    explicit?.has(record.id) || palette.referenceIds?.includes(record.id) || (palette.variantId && record.variantId === palette.variantId)
    || (palette.materialId && record.existingMaterialIds.includes(palette.materialId))
    || (palette.archiveAssetId && record.assetRefs.some(ref => ref.sourceAssetId === palette.archiveAssetId
      || ref.materialId === "phg-drive-" + palette.archiveAssetId)));
}
const searchable = (value: string): string => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
const searchIndex = new Map(HUNTER_COLOR_PALETTES.map(palette => [palette.id,
  searchable([palette.label, palette.family, palette.origin, palette.id, ...palette.samples.flatMap(sample => [sample.label, sample.id]),
    ...hunterPaletteReferences(palette).flatMap(ref => [ref.name, ref.family, ...ref.variantNames, ref.nameMapping?.menuLabel ?? ""])].join(" "))]));

/** Origin/channel only filter the catalogue; they never restrict the destination of a pigment. */
export function searchHunterColorPalettes(query = "", origin = "all", channel: HunterColorSourceChannel | "all" = "all") {
  const words = searchable(query.trim()).split(/\s+/).filter(Boolean);
  return HUNTER_COLOR_PALETTES.filter(palette => (origin === "all" || palette.origin === origin)
    && (channel === "all" || palette.samples.some(sample => sample.channel === channel))
    && words.every(word => searchIndex.get(palette.id)!.includes(word)));
}

function clearAssemblyPigments(appearance: HunterAppearance, touched: ReadonlySet<HunterPieceIdV146>) {
  const prior = appearance.assembliesV188;
  if (!prior) return prior;
  const next = { ...prior };
  if (touched.has("caster") && next.caster) next.caster = { ...next.caster,
    colors: next.caster.colors?.energy ? { energy: next.caster.colors.energy } : undefined };
  if (touched.has("wristblades") && next.wristblades) next.wristblades = next.wristblades.map(part => ({ ...part, colors: undefined }));
  if (touched.has("gear") && next.backpack) next.backpack = { ...next.backpack, colors: undefined };
  if (touched.has("dreads")) delete next.dreadColors;
  if (touched.has("biomask") && next.maskAttachments) next.maskAttachments = next.maskAttachments.map(part => ({ ...part, color: undefined }));
  if (touched.has("belt") && next.belt) next.belt = { ...next.belt, colors: undefined };
  if (touched.has("gear") && next.belt) next.belt = { ...next.belt, items: next.belt.items.map(item => ({ ...item, color: undefined })) };
  return next;
}
function clearLocalPigments(appearance: HunterAppearance, touched: ReadonlySet<HunterPieceIdV146>, channels: readonly ChromaticChannelV113[]) {
  if (!appearance.userVariant?.slotColors) return appearance.userVariant;
  const slotColors = { ...appearance.userVariant.slotColors };
  const selectedParts = new Map(userHunterVariantParts(appearance).map(part => [part.slot, part]));
  for (const slot of Object.keys(slotColors) as UserHunterSlot[]) {
    const part = selectedParts.get(slot);
    const binding = part ? userHunterColorBinding(part) : USER_HUNTER_COLOR_BINDINGS[slot];
    if (binding && (touched.has(binding.piece) || channels.includes(binding.channel))) delete slotColors[slot];
  }
  return { ...appearance.userVariant, slotColors: Object.keys(slotColors).length ? slotColors : undefined };
}

/** Only pigment fields change. Morphology, source parts, weapons, unlocks and lights remain owner-bound. */
export function applyHunterColorPalette(appearance: HunterAppearance, paletteId: unknown,
  options: { readonly replaceLocal?: boolean; readonly keepMaterials?: boolean } = {}): HunterAppearance {
  const palette = hunterColorPalette(paletteId);
  if (!palette || !Object.keys(palette.channels).length) return appearance;
  const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  const pieces = normalizePieceColorsV146(appearance.piecesV146);
  const touched = new Set<HunterPieceIdV146>();
  const channels = HUNTER_COLOR_CHANNELS.filter(channel => palette.channels[channel]);
  for (const channel of channels) {
    const colors = palette.channels[channel]!;
    chromatics[COLOR_FIELDS[channel]] = colors.primary;
    if (options.keepMaterials === false) chromatics[MATERIAL_FIELDS[channel]] = null;
    for (const piece of HUNTER_COLOR_PIECES[channel]) {
      pieces[piece] = { light: null, ...pieces[piece], ...colors };
      touched.add(piece);
    }
  }
  chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
  const replaceLocal = options.replaceLocal !== false;
  return { ...appearance, presetId: "custom", chromaticsV113: chromatics, piecesV146: normalizePieceColorsV146(pieces),
    ...(replaceLocal ? { userVariant: clearLocalPigments(appearance, touched, channels),
      assembliesV188: clearAssemblyPigments(appearance, touched) } : {}) };
}

export function applyHunterPigmentToPiece(appearance: HunterAppearance, pieceId: HunterPieceIdV146,
  zone: PieceZoneV146, pigment: unknown, replaceLocal = true): HunterAppearance {
  const hex = normalizeHexV146(pigment);
  const definition = HUNTER_PIECES_V146.find(piece => piece.id === pieceId);
  if (!hex || !definition?.zones[zone]) return appearance;
  const current = normalizePieceColorsV146(appearance.piecesV146)[pieceId];
  return applyHunterPigmentsToPiece(appearance, pieceId, {
    primary: current?.primary ?? null, secondary: current?.secondary ?? null, accent: current?.accent ?? null, [zone]: hex,
  }, replaceLocal);
}

/** Copy a complete swatch, including its intentionally empty secondary/accent zones. */
export function applyHunterPigmentsToPiece(appearance: HunterAppearance, pieceId: HunterPieceIdV146,
  pigments: HunterPigments, replaceLocal = true): HunterAppearance {
  const definition = HUNTER_PIECES_V146.find(piece => piece.id === pieceId);
  if (!definition) return appearance;
  const pieces = normalizePieceColorsV146(appearance.piecesV146);
  pieces[pieceId] = { light: null, ...pieces[pieceId],
    primary: normalizeHexV146(pigments.primary),
    secondary: definition.zones.secondary ? normalizeHexV146(pigments.secondary) : null,
    accent: definition.zones.accent ? normalizeHexV146(pigments.accent) : null };
  const touched = new Set([pieceId]);
  const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
  return { ...appearance, presetId: "custom", chromaticsV113: chromatics, piecesV146: normalizePieceColorsV146(pieces),
    ...(replaceLocal ? { userVariant: clearLocalPigments(appearance, touched, []),
      assembliesV188: clearAssemblyPigments(appearance, touched) } : {}) };
}

/** Reset pigment only; selected textures, finishes, lights and earned marks remain selected. */
export function resetHunterPigments(appearance: HunterAppearance): HunterAppearance {
  const chromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
  chromatics.maskOriginId = maskOriginForCustomizationV135(appearance);
  for (const channel of HUNTER_COLOR_CHANNELS) chromatics[COLOR_FIELDS[channel]] = null;
  const pieces = normalizePieceColorsV146(appearance.piecesV146);
  for (const piece of Object.keys(pieces) as HunterPieceIdV146[]) pieces[piece] = { ...pieces[piece]!, primary: null, secondary: null, accent: null };
  const touched = new Set(HUNTER_PIECES_V146.map(piece => piece.id));
  return { ...appearance, presetId: "custom", chromaticsV113: chromatics, piecesV146: normalizePieceColorsV146(pieces),
    userVariant: clearLocalPigments(appearance, touched, HUNTER_COLOR_CHANNELS), assembliesV188: clearAssemblyPigments(appearance, touched) };
}
