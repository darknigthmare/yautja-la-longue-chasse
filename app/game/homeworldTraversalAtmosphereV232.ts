/** Presentation-only regional weather. Uses the simulation clock, never its own timer.
 * The particle budget is bounded independently of world size and no weather changes physics. */
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';

type WeatherKindV232 = 'snow' | 'rain' | 'spray' | 'pollen' | 'spores' | 'canopy-rain' | 'sand' | 'steam' | 'ash' | 'dust';
export interface TraversalAtmosphereProfileV232 {
  kind: WeatherKindV232; label: string; color: string; tint: string;
  budget: number; wind: number; fall: number;
}
export const TRAVERSAL_ATMOSPHERES_V232: Readonly<Record<HomeworldRegionIdV68, TraversalAtmosphereProfileV232>> = {
  'cold-crown': { kind: 'snow', label: 'Neige de la Couronne', color: '#dcecf2', tint: '#8ebcda0c', budget: 48, wind: 19, fall: 21 },
  'storm-chain': { kind: 'rain', label: 'Pluie des Orages', color: '#b2c5d2', tint: '#5e769212', budget: 64, wind: -58, fall: 290 },
  'leviathan-coast': { kind: 'spray', label: 'Embruns côtiers', color: '#c4e0d9', tint: '#779d9d09', budget: 30, wind: 42, fall: -5 },
  'forbidden-reserve': { kind: 'pollen', label: 'Pollen de la Réserve', color: '#d9d196', tint: '#89964e08', budget: 22, wind: 8, fall: -4 },
  'luminous-marshes': { kind: 'spores', label: 'Spores luminescentes', color: '#85dbc3', tint: '#266d5e0e', budget: 30, wind: 7, fall: -9 },
  'pillar-jungle': { kind: 'canopy-rain', label: 'Pluie sous la canopée', color: '#a1b7a3', tint: '#24432b0d', budget: 38, wind: 8, fall: 156 },
  'glass-desert': { kind: 'sand', label: 'Sable vitrifié', color: '#d7bd89', tint: '#ba91560e', budget: 44, wind: 73, fall: 5 },
  'thermal-caves': { kind: 'steam', label: 'Vapeurs thermiques', color: '#c6b7a2', tint: '#b3996b09', budget: 8, wind: 9, fall: -16 },
  'ash-marches': { kind: 'ash', label: 'Cendres et braises', color: '#c5b4a1', tint: '#ac57200c', budget: 40, wind: 18, fall: 12 },
  'first-city-ruins': { kind: 'dust', label: 'Poussière des anciennes cours', color: '#d4c8ad', tint: '#b7a47908', budget: 20, wind: 14, fall: 3 },
};
export const TRAVERSAL_WEATHER_PARTICLE_LIMIT_V232 = 64;
const fraction = (n: number) => n - Math.floor(n);
const seed = (i: number, salt: number) => {
  let value = Math.imul(i + 1, 374761393) ^ Math.imul(salt, 668265263);
  value = Math.imul(value ^ value >>> 13, 1274126177);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
};

export function drawTraversalAtmosphereV232(
  g: CanvasRenderingContext2D,
  region: HomeworldRegionIdV68 | null,
  tick: number,
  options: { reducedMotion?: boolean; hazardous?: boolean } = {},
): { kind: WeatherKindV232 | 'none'; particles: number } {
  if (!region) return { kind: 'none', particles: 0 };
  const weather = TRAVERSAL_ATMOSPHERES_V232[region], w = g.canvas.width, h = g.canvas.height;
  if (w <= 0 || h <= 0) return { kind: weather.kind, particles: 0 };
  g.save(); g.fillStyle = weather.tint; g.fillRect(0, 0, w, h);
  // Reduced motion keeps the regional color grade but removes decorative drift completely.
  if (options.reducedMotion) { g.restore(); return { kind: weather.kind, particles: 0 }; }
  const density = Math.max(.45, Math.min(1, w * h / 900000));
  const count = Math.min(TRAVERSAL_WEATHER_PARTICLE_LIMIT_V232, Math.round(weather.budget * density));
  const t = Math.max(0, tick) / 60, gust = options.hazardous ? 1.35 : 1;
  g.lineCap = 'round'; g.strokeStyle = weather.color; g.fillStyle = weather.color;
  for (let i = 0; i < count; i++) {
    const depth = .45 + seed(i, 11) * .75;
    const x = fraction(seed(i, 17) + t * weather.wind * depth * gust / (w + 120)) * (w + 120) - 60;
    const y = fraction(seed(i, 29) + t * weather.fall * depth / (h + 140)) * (h + 140) - 70;
    const drift = Math.sin(t * .6 + i * 2.4) * 8 * depth;
    g.globalAlpha = (.18 + seed(i, 41) * .25) * (weather.kind === 'snow' ? 1 : .65);
    if (weather.kind === 'rain' || weather.kind === 'canopy-rain') {
      const length = (weather.kind === 'rain' ? 16 : 9) * depth;
      g.lineWidth = Math.max(.65, depth); g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + weather.wind / weather.fall * length, y + length); g.stroke();
    } else if (weather.kind === 'steam') {
      // Eight soft wisps maximum; the center of the playfield remains readable.
      const radius = (36 + seed(i, 53) * 32) * depth;
      const halo = g.createRadialGradient(x, y, 0, x, y, radius);
      halo.addColorStop(0, '#d7c6ad38'); halo.addColorStop(1, '#d7c6ad00');
      g.globalAlpha = .32; g.fillStyle = halo; g.beginPath();
      g.ellipse(x + drift, y, radius, radius * 1.45, -.25, 0, Math.PI * 2); g.fill();
      g.fillStyle = weather.color;
    } else if (weather.kind === 'sand' || weather.kind === 'spray') {
      g.lineWidth = .75 + depth * .4; g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + (weather.kind === 'sand' ? 7 : 12) * depth, y - depth * 2); g.stroke();
    } else {
      const ember = weather.kind === 'ash' && i % 6 === 0;
      const radius = weather.kind === 'snow' ? .9 + depth : weather.kind === 'spores' ? 1.3 + depth * .5 : .6 + depth * .65;
      if (weather.kind === 'spores' || ember) {
        g.globalAlpha *= .36; g.fillStyle = ember ? '#f5ae67' : weather.color;
        g.beginPath(); g.arc(x + drift, y, radius * 3, 0, Math.PI * 2); g.fill(); g.globalAlpha /= .36;
      }
      g.fillStyle = ember ? '#e5a464' : weather.color; g.beginPath();
      g.ellipse(x + drift, y, radius, weather.kind === 'ash' ? radius * .55 : radius, .3, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore(); return { kind: weather.kind, particles: count };
}
