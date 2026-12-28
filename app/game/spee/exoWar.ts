import field from '../data/clanWarFieldActionV1.json' with {type: 'json'};
import {applyConquestMissionResultV1, conquestClanV1, conquestPlanetRecipeV1, conquestPointLaunchIssueV1, conquestRandomV1, createConquestCampaignV1, readConquestCampaignV1, CONQUEST_CLANS_V1,
  type ConquestCampaignV1, type ConquestOutcomeV1, type ConquestPointV1, type ConquestRegionV1} from '../systems/clanWarConquestV1';
import data from './data/exoWar.json' with {type: 'json'};
import {ARENA, RESERVE_ID} from './exoReserve';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {HOME_ID} from './exoHome';
import {sound, sitePoint, type Site} from './exoMissions';
import {surfaceFrame, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {mul, STAR_SYSTEMS} from './starCatalog';

/** The war of the clans on real worlds. The campaign, its regions, its points and what each result changes stay those of the
 * 2D game (`clanWarConquestV1`): here each point becomes a place where the hunter sets foot. Nothing here gives honour. */
export const CONQUEST_KEY = 'yautja-spee-conquete-v1';
export const warData = data;
export type BattleKind = keyof typeof data.layouts;
export type BattleOutcome = ConquestOutcomeV1;
export const WAR_CLANS = CONQUEST_CLANS_V1.map(c => ({id: c.id, name: warClanName(c.id), chief: c.chief.name, title: c.id === 'super-predators' ? 'Rival de sang, chef du clan rival' : c.chief.title}));
export function warClanName(id: string) { return (data.clanNames as Record<string, string>)[id] ?? conquestClanV1(id)?.name ?? id; }
/** The words of the 2D log, without the name that only the 2D page may write. */
export const warWords = (text: string, clan: string) => text.replaceAll(conquestClanV1(clan)?.name ?? '\u0000', warClanName(clan)).replaceAll('Front 2D · déploiement', data.modeNames['v114-line']).replace(/Guerre totale · RTS|Commandement RTS V115|Assaut de ligne V115|Opérations extérieures V115|Infiltration V115/g, m => ({'Guerre totale · RTS': data.modeNames['v114-rts'], 'Commandement RTS V115': data.modeNames['v115-rts'], 'Assaut de ligne V115': data.modeNames['v115-assault'], 'Opérations extérieures V115': data.modeNames['v115-outer'], 'Infiltration V115': data.modeNames['v115-stealth']})[m]!).replaceAll(' · The Pit', '');
export const warMode = (p: Pick<ConquestPointV1, 'modeId'>) => (data.modeNames as Record<string, string>)[p.modeId] ?? p.modeId;
/** Which battle a point asks for. `siege` has its own field, behind the walls. */
export function battleKind(p: Pick<ConquestPointV1, 'modeId'>): BattleKind | 'siege' {
  if (p.modeId === 'siege') return 'siege';
  return ({...field.modeKinds, ...field.raidModes, ...field.theatreModes, ...data.extraKinds} as Record<string, BattleKind>)[p.modeId];
}

export type ConquestRegister = {version: 1; campaigns: ConquestCampaignV1[]};
export const newConquest = (): ConquestRegister => ({version: 1, campaigns: []});
export const campaignOf = (r: ConquestRegister, clan: string) => r.campaigns.find(c => c.clanId === clan);
/** A war is declared once; a world already won can be fought over again. */
export function declareWar(r: ConquestRegister, clan: string, entropy: number, now: number): ConquestRegister {
  if (!conquestClanV1(clan) || campaignOf(r, clan)?.status === 'active') return r;
  return {version: 1, campaigns: [...r.campaigns.filter(c => c.clanId !== clan), createConquestCampaignV1(clan, entropy >>> 0, now)]};
}
export const pointOf = (c: ConquestCampaignV1, id: string) => c.regions.flatMap(region => region.points.map(point => ({region, point}))).find(q => q.point.id === id);
export const warIssue = (c: ConquestCampaignV1, id: string) => conquestPointLaunchIssueV1(c, id);
export function warResult(r: ConquestRegister, clan: string, pointId: string, outcome: BattleOutcome, now: number) {
  const c = campaignOf(r, clan); if (!c) return {register: r, accepted: false, message: 'Aucune guerre en cours.'};
  const done = applyConquestMissionResultV1(c, {pointId, outcome}, now);
  return {register: done.accepted ? {version: 1 as const, campaigns: r.campaigns.map(o => o === c ? done.campaign : o)} : r, accepted: done.accepted, message: warWords(done.message, clan)};
}
/** Nothing is ever written over a register that this version cannot read. */
export function readConquest(raw: string | null): ConquestRegister | null {
  if (raw === null) return newConquest();
  try {
    const v = JSON.parse(raw) as ConquestRegister;
    if (!v || typeof v !== 'object' || v.version !== 1 || Object.keys(v).length !== 2 || !Array.isArray(v.campaigns) || v.campaigns.length > CONQUEST_CLANS_V1.length) return null;
    const ok = v.campaigns.every(c => !!readConquestCampaignV1(c, c?.clanId));
    return ok && new Set(v.campaigns.map(c => c.clanId)).size === v.campaigns.length ? v : null;
  } catch { return null; }
}

/** The world at stake: a real one, of the land the clan prefers. Never a reserve, the arena or home. */
export function warWorld(c: Pick<ConquestCampaignV1, 'clanId' | 'entropy'>): ExoWorld {
  const key = c.clanId + '/' + c.entropy; let w = drawn.get(key); if (!w) drawn.set(key, w = draw(c)); return w;
}
const drawn = new Map<string, ExoWorld>();
function draw(c: Pick<ConquestCampaignV1, 'clanId' | 'entropy'>): ExoWorld {
  const land = conquestPlanetRecipeV1(conquestClanV1(c.clanId)!, c.entropy).landBiome!, biome = data.biomes[land as keyof typeof data.biomes] ?? 'jungle';
  const free = STAR_SYSTEMS.filter(s => s.id !== RESERVE_ID && s.id !== HOME_ID).flatMap(s => s.bodies.filter(b => b.kind === 'planet' && b.id !== ARENA.body && exoHuntBody({system: s.id, body: b.id})).map(b => ({system: s.id, body: b.id, biome: b.biome})));
  const fit = free.filter(w => w.biome === biome), list = fit.length ? fit : free, {system, body} = list[Math.floor(conquestRandomV1(c.entropy, 901) * list.length)];
  return {system, body};
}
export const pointPlace = (p: Pick<ConquestPointV1, 'longitude' | 'latitude'>): ExoPoint => ({lat: Math.max(-74, Math.min(74, p.latitude)), lon: wrap(p.longitude * Math.PI / 180) * 180 / Math.PI});
/** Firm and nearly level ground near the mark of the map, whose works stand clear of water. The same mark always gives the same place. */
export function warSite(world: ExoWorld, p: Pick<ConquestPointV1, 'longitude' | 'latitude' | 'id'>, kind: BattleKind, t: ExoTerrain): Site {
  const {tries, spreadM, slopeM, levelM, wideM} = data.site, from = pointPlace(p), plan = data.layouts[kind], turn = 2.399963;
  const high = (q: ExoPoint) => t.sample(q), wet = (q: ExoPoint) => { const v = mul(surfaceFrame(q).up, t.radius); return Math.abs(t.stream(v.x, v.y, v.z)) < 1.5; };
  let best: Site | null = null, score = Infinity;
  for (let i = 0; i < tries; i++) {
    const q = i ? travel(from, i * turn, spreadM * Math.sqrt(i) * (1 + i / 40), t.radius) : from, site: Site = {lat: q.lat, lon: q.lon, heading: ((i * 1.7) % (2 * Math.PI)) - Math.PI}, firm = sound(world, site, t, slopeM * (1 + i / 90)), h = high(site);
    if (!firm && best) continue;
    // A slope counts less than a cliff between the camp and the place.
    let worst = 0, water = 0; for (let k = 0; k < 8; k++) worst = Math.max(worst, Math.abs(high(travel(site, k * Math.PI / 4, wideM, t.radius)) - h));
    if (worst > score + 4) continue;
    for (const [, x, z] of plan.works) if (wet(sitePoint(site, [x as number, z as number], t.radius))) water++;
    if (wet(sitePoint(site, plan.drop, t.radius))) water += 3;
    const drop = Math.abs(high(sitePoint(site, plan.drop, t.radius)) - h), s = worst + water * 5 + drop * .4 + (firm ? 0 : 60);
    if (s < score) { score = s; best = site; if (s < levelM) break; }
  }
  return best!;
}
/** Marks of the regions on the globe: where each one rules. */
export const regionMark = (r: ConquestRegionV1) => r.points.map(pointPlace);
