import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
import originalFauna from '../data/reserveEndgameArtV5.json';
/** These six original species used to share one procedural body. Their new
 * individual idle sprites retain explicit provenance; this is not a claim of
 * new animation clips or franchise reference approval. */
const originalArt: Readonly<Record<string, ReserveArtV1>> = Object.freeze(Object.fromEntries(
  originalFauna.entries.map(entry => [entry.id, Object.freeze({
    src: entry.src, kind: 'image' as const, nativeFacing: 1 as const,
    origin: 'generated-original' as const, artisticStatus: entry.artisticStatus,
    nativeFrame: Object.freeze({ sourceWidth: entry.sourceWidth, sourceHeight: entry.sourceHeight,
      rect: Object.freeze([...entry.rect]) as readonly [number, number, number, number] }),
  })]),
));
/** Unknown identities retain the historical outline instead of borrowing the
 * anatomy or the review status of another creature. */
const nativeOutline = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -90 80 100"><path d="M-20 0 L-16 -60 Q0 -80 16 -60 L20 0 Z" fill="#1f2937" stroke="#c08457" stroke-width="2"/></svg>');
export function endgameCaptureArtV2(captive: string): ReserveArtV1 {
  if (captive === 'cryostalker') return { src: '/game/sprites/cryostalker.webp', kind: 'image' };
  if (captive === 'mercenary') return { src: '/game/sprites/mercenary.webp', kind: 'image' };
  if (captive === 'reef-stalker') return { src: '/game/sprites/v8/ecology/pelagos-m/reef-stalker-sheet.png', kind: 'sheet',
    columns: 6, rows: 1, frame: 0, frameWidth: 256, frameHeight: 192 };
  return originalArt[captive] ?? { src: nativeOutline, kind: 'image', origin: 'procedural' };
}
