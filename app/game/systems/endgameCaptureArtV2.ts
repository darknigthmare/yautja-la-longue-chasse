import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
/** Preserve the three distinct native assets. Other Endgame encounters already
 * render this procedural body in EarthDuelSceneV208; exporting the same outline
 * does not claim that an individual species sprite exists. */
const nativeOutline = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -90 80 100"><path d="M-20 0 L-16 -60 Q0 -80 16 -60 L20 0 Z" fill="#1f2937" stroke="#c08457" stroke-width="2"/></svg>');
export function endgameCaptureArtV2(captive: string): ReserveArtV1 {
  if (captive === 'cryostalker') return { src: '/game/sprites/cryostalker.webp', kind: 'image' };
  if (captive === 'mercenary') return { src: '/game/sprites/mercenary.webp', kind: 'image' };
  if (captive === 'reef-stalker') return { src: '/game/sprites/v8/ecology/pelagos-m/reef-stalker-sheet.png', kind: 'sheet', columns: 6, rows: 1, frame: 0 };
  return { src: nativeOutline, kind: 'image' };
}
