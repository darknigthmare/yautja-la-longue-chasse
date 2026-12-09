import source from '../data/clanWarConsoleArt.json';

export const CLAN_WAR_CONSOLE_ART_IDS = [
  'council-room', 'council-table', 'archive-terminal', 'berth-console', 'armory-rack', 'medical-bed',
] as const;
export type ClanWarConsoleArtId = (typeof CLAN_WAR_CONSOLE_ART_IDS)[number];

export interface ClanWarConsoleArtEntry {
  id: ClanWarConsoleArtId;
  label: string;
  contexts: readonly string[];
  src: string;
  path: string;
  width: number;
  height: number;
  bytes: number;
  gitBlob: string;
  sha256: string;
  alpha: boolean;
  alphaThreshold: number | null;
  visibleBounds: readonly number[];
  pivot: readonly number[];
  sourceManifest: string;
  sourceId: string;
  originalSource: string;
  layer: 'background' | 'fixture';
  humanArtValidation: false;
}

/** Existing clan-deck images, reused only as static console illustrations.
 * The source manifests retain their own art review and generation records. */
export const CLAN_WAR_CONSOLE_ART = source.entries as readonly ClanWarConsoleArtEntry[];

export function clanWarConsoleArt(id: ClanWarConsoleArtId): ClanWarConsoleArtEntry | null {
  return CLAN_WAR_CONSOLE_ART.find(entry => entry.id === id) ?? null;
}
