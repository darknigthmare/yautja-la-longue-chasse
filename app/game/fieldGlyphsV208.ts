/** Signs are cosmetic; the original scene owns interaction, timing and saves. */
import { campaignInstrument } from './campaignInstrumentsV210';
const root = '/game/hud/v208/field-signs';
export const fieldGlyphsV208 = {
  speak: '/game/interface/v200/actions/parler.webp',
  scanner: '/game/hud/v202/objective-scanner.webp',
  kennel: root + '/civic-kennel.webp',
  archives: root + '/civic-archive.webp',
  hearth: root + '/civic-hearth.webp',
  lastSign: root + '/trail-last-sign.webp',
  ambiguous: root + '/mask-ambiguous.webp',
  water: campaignInstrument.water,
  stones: campaignInstrument.stones,
  leaves: campaignInstrument.leaves,
  groundedTool: root + '/combistick-ground.webp',
  movement: root + '/temple-movement.webp',
  partnerWindow: root + '/quatza-partner.webp',
  soloWindow: root + '/quatza-solo.webp',
  placedSupport: root + '/mentor-support.webp',
} as const;

const cached = new Map<string, HTMLImageElement>();
export function drawFieldGlyphV208(ctx: CanvasRenderingContext2D, id: keyof typeof fieldGlyphsV208, x: number, y: number, size: number) {
  if (typeof Image === 'undefined') return;
  const src = fieldGlyphsV208[id];
  let image = cached.get(src);
  if (!image) {
    image = new Image();
    image.src = src;
    cached.set(src, image);
  }
  if (image.complete && image.naturalWidth) ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
}
