import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

// Run from the repository root. Read the actual runtime resolver so a fallback
// pose cannot be mistaken for an animation that is available in the game.
const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';export * from './app/game/systems/clanWarDirectionalArtV236';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const art = api.CLAN_WAR_COMBAT_ART_V235, directional = api.CLAN_WAR_DIRECTIONAL_ART_V236;
const unique = values => [...new Set(values)].sort();
const unitFiles = unique(art.entries.flatMap(entry => entry.frames.map(frame => frame.src)));
const directionFiles = unique(directional.flatMap(entry => entry.frames.map(frame => frame.src)));
const effectFiles = unique(art.effects.flatMap(entry => entry.frames.map(frame => frame.src)));
const terrainFiles = unique(art.terrain.map(entry => entry.src));
const fauna = api.CLAN_WAR_FAUNA_ART_V239;
const faunaFiles = unique(fauna.flatMap(entry => entry.frames.map(frame => frame.src)));
const travelers = api.CLAN_WAR_TRAVELER_ART_V242;
const travelerFiles = unique(travelers.flatMap(entry => entry.frames.map(frame => frame.src)));
const casualties = api.CLAN_WAR_CASUALTY_ART_V243;
const casualtyFiles = unique(casualties.map(entry => entry.frame.src));
const allFiles = unique([...unitFiles, ...directionFiles, ...effectFiles, ...terrainFiles, ...faunaFiles, ...travelerFiles, ...casualtyFiles]);
const wave = files => files.filter(file => file.startsWith('/game/clan-war/v243/'));
const sha = data => createHash('sha256').update(data).digest('hex');
const records = [];
for (const src of allFiles) {
  const file = await fs.readFile(path.join('public', src));
  records.push({ src, bytes: file.length, sha256: sha(file) });
}
const roles = unique(art.entries.map(entry => entry.unitId)).map(unitId => ({
  unitId,
  actions: Object.fromEntries(['left', 'right'].map(facing => [facing, Object.fromEntries(['idle', 'walk', 'attack', 'carry', 'stabilize', 'work'].map(motion => {
    const resolved = api.resolveCombatArtV235(unitId, facing, motion);
    return [motion, { availableAnimation: resolved.motion === motion && resolved.frames.length > 1, resolvedMotion: resolved.motion, frames: resolved.frames.length, derivedStill: !!resolved.derivedStill, provenance: resolved.provenance, identityFamily: resolved.identityFamily ?? resolved.provenance, actionSemantic: resolved.actionSemantic ?? null, paths: resolved.frames.map(frame => frame.src) }];
  }))])),
  fixedRtsDirections: directional.filter(entry => entry.unitId === unitId).map(entry => ({ direction: entry.direction, src: entry.frames[0].src })),
  injuryAnimation: false,
  deathAnimation: false,
}));
const folder = 'art-source/clan-war-v243';
const generation = JSON.parse(await fs.readFile(`${folder}/generation-prompts.json`, 'utf8'));
const sourceFiles = [];
for (const name of (await fs.readdir(folder, { recursive: true })).filter(name => name.startsWith('sources/') && name.endsWith('.png')).sort()) {
  const file = await fs.readFile(path.join(folder, name));
  sourceFiles.push({ src: `${folder}/${name}`, bytes: file.length, sha256: sha(file) });
}
const inventory = {
  schema: 'yautja.clan-war-runtime-inventory.v243',
  sourceCommit: '009c81d9b7de0b621eb12cb4933600f6e1c44703',
  humanArtValidated: false, canonCertified: false, mirrored: false,
  scope: 'Independent runtime PNG resources registered in the V235 through V243 combat art resolvers; originals and rejected attempts are counted separately.',
  runtimePngCount: allFiles.length,
  previousWaveRuntimePngCount: allFiles.length - wave(allFiles).length,
  addedRuntimePngCount: wave(allFiles).length,
  added: { lateralUnitFrames: wave(unitFiles).length, fixedRtsViews: wave(directionFiles).length, effectFrames: wave(effectFiles).length, environmentAndStructureStates: wave(terrainFiles).length, faunaFrames: wave(faunaFiles).length, travelerFrames: wave(travelerFiles).length, casualtyPoses: wave(casualtyFiles).length },
  total: { lateralUnitFrames: unitFiles.length, fixedRtsViews: directionFiles.length, effectSequences: art.effects.length, effectFrames: effectFiles.length, terrainStructuresAndMaterials: terrainFiles.length, faunaFrames: faunaFiles.length, travelerFrames: travelerFiles.length, casualtyPoses: casualtyFiles.length },
  walkingRolesBothDirections: roles.filter(role => role.actions.left.walk.availableAnimation && role.actions.right.walk.availableAnimation).length,
  attackBindings: roles.reduce((sum, role) => sum + Number(role.actions.left.attack.availableAnimation) + Number(role.actions.right.attack.availableAnimation), 0),
  supportBindings: roles.reduce((sum, role) => sum + ['left', 'right'].reduce((count, side) => count + Number(role.actions[side].carry.availableAnimation) + Number(role.actions[side].stabilize.availableAnimation) + Number(role.actions[side].work.availableAnimation), 0), 0),
  sourcePngCountThisWave: sourceFiles.length,
  retainedOriginals: generation.jobs.filter(job => job.retainedForRuntime).length,
  visuallyRejectedOriginals: generation.jobs.filter(job => job.status.startsWith('rejected')).length,
  serviceRejectedRequestsWithoutRaster: generation.failedGenerations.length,
  runtimeBytes: records.reduce((sum, record) => sum + record.bytes, 0),
  sourceBytesThisWave: sourceFiles.reduce((sum, record) => sum + record.bytes, 0),
  limits: [
    ...(!roles.find(role => role.unitId === 'W3-U01')?.actions.left.walk.availableAnimation || !roles.find(role => role.unitId === 'W3-U01')?.actions.right.walk.availableAnimation ? ['U01 does not yet have both walking directions integrated; consult per-role coverage.'] : []),
    'Eight-angle views for U02/U07/U14 are still images, used at rest; they are not eight-direction animation cycles.',
    'Historical U17 carry-wounded is a two-person team for older lateral contracts. V243 carry-patient is one U17 individual with the actual U19 source patient rendered separately.',
    'U18 stabilization is a support gesture toward the actual patient drawn separately; it is not an attack.',
    'Understory prey is an original unspecified animal; its left profile is available in the gallery, while the current RTS09 crossing uses the right profile.',
    'U19 carries use empty hand supports; cargo and cables are drawn once by the world renderer, never duplicated inside each unit sprite.',
    'U20 work and U19 hauling are support loops that must follow actual progress; waiting for a tide, a guard or a path is not a work event.',
    'U01 tracing and U16 trap work are crouched actions scaled to standing-equivalent height, never enlarged to full standing silhouettes.',
    'U16 unladen walk/idle replaces its active baked-trap walk; historical source PNGs remain registered for traceability.',
    'The one physical trap attaches to per-frame cargoAnchor during carry-trap; the hip reel is fixed equipment and is not that mission object.',
    'Two original human travelers are separate from the thirty combat roles, recruitment and trophies.',
    'U01 grip transition is not included in this wave.',
    'Most attack cycles and all injury/death transitions remain to be authored; four U19 casualty poses are static states, not injury animations.',
    'RGBA crop fidelity verifies extraction, not canonical or human-approved 1:1 visual fidelity.',
    'Generated four-frame walks require further human review for gait continuity and in-game proportions.',
  ],
  explicitSupportActions: [...new Map(art.entries.filter(entry => ['carry', 'work', 'stabilize'].includes(entry.motion) && entry.actionSemantic).map(entry => [`${entry.unitId}:${entry.facing}:${entry.actionSemantic}`, entry])).keys()].map(key => {
    const source = art.entries.find(entry => `${entry.unitId}:${entry.facing}:${entry.actionSemantic}` === key);
    const actual = api.resolveCombatArtV235(source.unitId, source.facing, source.motion, source.actionSemantic);
    return { unitId: source.unitId, facing: source.facing, motion: source.motion, actionSemantic: source.actionSemantic, availableAnimation: actual.actionSemantic === source.actionSemantic && actual.frames.length > 1, frames: actual.frames.length, paths: actual.frames.map(frame => frame.src) };
  }),
  casualties: casualties.map(entry => ({ unitId: entry.unitId, facing: entry.facing, state: entry.state, src: entry.frame.src, referenceBodyHeight: entry.referenceBodyHeight, supportAnchor: entry.supportAnchor ?? null })),
  roles,
  fauna: fauna.map(entry => ({ id: entry.id, facing: entry.facing, motion: entry.motion, semantic: entry.semantic, frames: entry.frames.length, paths: entry.frames.map(frame => frame.src), usedByCurrentRts09Path: entry.facing === 'right' })),
  travelers: travelers.map(entry => ({ id: entry.id, facing: entry.facing, motion: entry.motion, semantic: entry.semantic, frames: entry.frames.length, paths: entry.frames.map(frame => frame.src) })),
  effects: art.effects.map(effect => ({ id: effect.id, fps: effect.fps, loop: effect.loop, paths: effect.frames.map(frame => frame.src) })),
  terrain: art.terrain.map(item => ({ id: item.id, src: item.src, referenceHeight: item.referenceHeight ?? null })),
  sourceFiles,
  files: records,
};
await fs.writeFile(`${folder}/runtime-inventory.json`, JSON.stringify(inventory, null, 2) + '\n');
console.log(JSON.stringify({ runtime: inventory.runtimePngCount, added: inventory.addedRuntimePngCount, categories: inventory.added, walkingRolesBothDirections: inventory.walkingRolesBothDirections, attackBindings: inventory.attackBindings, supportBindings: inventory.supportBindings, sourcePngCountThisWave: inventory.sourcePngCountThisWave }));
