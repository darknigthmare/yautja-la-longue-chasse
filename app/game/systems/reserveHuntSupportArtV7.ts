import type { SaveGame } from '../types';
import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
import { mobilitySourceArt } from './mobility/sourceArt';
import companions from '../data/companionCatalogueV56.json';
import { COMPANION_PILOT_ART } from '../companionPilotArt';

/** Exact individual/catalogue binding shared by preparation, field and return.
 * Acolytes keep their real modular rig; no family-name substitute or save write. */
export function reserveHuntSupportArtV7(actor: { id: string; kind: string }, save: SaveGame): ReserveArtV1 | null {
  if (actor.kind === 'mount') {
    const art = mobilitySourceArt(actor.id);
    return art ? { src: art.src, kind: 'image' } : null;
  }
  if (actor.kind !== 'hound') return null;
  const hound = save.houndsV147?.hounds.find(item => item.id === actor.id);
  const nativeId = hound?.catalogueId ?? actor.id;
  const original = Object.hasOwn(COMPANION_PILOT_ART, nativeId)
    ? COMPANION_PILOT_ART[nativeId as keyof typeof COMPANION_PILOT_ART] : null;
  const entry = companions.entries.find(item => item.id === hound?.catalogueId);
  return original ? { src: original.src, kind: 'image' }
    : entry ? { src: entry.imagePath, kind: 'image' } : null;
}
