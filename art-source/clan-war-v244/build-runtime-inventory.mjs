import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const root = 'art-source/clan-war-v244';
const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatArtV235';export * from './app/game/systems/clanWarDirectionalArtV236';export * from './app/game/systems/clanWarCombatPresentationV237';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const art = api.CLAN_WAR_COMBAT_ART_V235, fixedDirections = api.CLAN_WAR_DIRECTIONAL_ART_V236;
const directionalMotions = api.CLAN_WAR_DIRECTIONAL_MOTION_V244 ?? [];
const hash = data => createHash('sha256').update(data).digest('hex');
const unique = values => [...new Set(values)].sort();
const unitFiles = unique(art.entries.flatMap(entry => entry.frames.map(frame => frame.src)));
const fixedDirectionFiles = unique(fixedDirections.flatMap(entry => entry.frames.map(frame => frame.src)));
const directionalMotionFiles = unique(directionalMotions.flatMap(entry => entry.frames.map(frame => frame.src)));
const effectFiles = unique(art.effects.flatMap(entry => entry.frames.map(frame => frame.src)));
const terrainFiles = unique(art.terrain.map(entry => entry.src));
const fauna = api.CLAN_WAR_FAUNA_ART_V239, travelers = api.CLAN_WAR_TRAVELER_ART_V242, casualties = api.CLAN_WAR_CASUALTY_ART_V243;
const faunaFiles = unique(fauna.flatMap(entry => entry.frames.map(frame => frame.src)));
const travelerFiles = unique(travelers.flatMap(entry => entry.frames.map(frame => frame.src)));
const casualtyFiles = unique(casualties.map(entry => entry.frame.src));
const allFiles = unique([...unitFiles, ...fixedDirectionFiles, ...directionalMotionFiles, ...effectFiles, ...terrainFiles, ...faunaFiles, ...travelerFiles, ...casualtyFiles]);
const added = files => files.filter(file => file.startsWith('/game/clan-war/v244/'));
const files = [];
for (const src of allFiles) { const bytes = await fs.readFile(path.join('public', src)); files.push({ src, bytes: bytes.length, sha256: hash(bytes) }); }
const directions = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const roles = unique(art.entries.map(entry => entry.unitId)).map(unitId => {
  const rtsMotions = directionalMotions.filter(entry => entry.unitId === unitId);
  return {
    unitId,
    actions: Object.fromEntries(['left', 'right'].map(facing => [facing, Object.fromEntries(['idle', 'walk', 'attack', 'carry', 'stabilize', 'work'].map(motion => {
      const requestedSemantic = motion === 'attack' ? api.combatShotSemanticV237(unitId) : undefined;
      const resolved = api.resolveCombatArtV235(unitId, facing, motion, requestedSemantic);
      return [motion, { availableAnimation: resolved.motion === motion && resolved.frames.length > 1, requestedSemantic: requestedSemantic ?? null,
        resolvedMotion: resolved.motion, frames: resolved.frames.length, derivedStill: !!resolved.derivedStill, provenance: resolved.provenance,
        identityFamily: resolved.identityFamily ?? resolved.provenance, actionSemantic: resolved.actionSemantic ?? null, paths: resolved.frames.map(frame => frame.src) }];
    }))])),
    fixedRtsDirections: fixedDirections.filter(entry => entry.unitId === unitId).map(entry => ({ direction: entry.direction, src: entry.frames[0].src })),
    animatedRtsMotions: rtsMotions.map(entry => ({ direction: entry.direction, motion: entry.motion, frames: entry.frames.length, strideWorld: entry.strideWorld, paths: entry.frames.map(frame => frame.src) })),
    missingRtsWalkingDirections: directions.filter(direction => !rtsMotions.some(entry => entry.direction === direction && entry.motion === 'walk' && entry.frames.length > 1)),
    injuryAnimation: false,
    deathAnimation: false,
  };
});
const semanticKeys = unique(art.entries.filter(entry => entry.actionSemantic).map(entry => `${entry.unitId}:${entry.facing}:${entry.motion}:${entry.actionSemantic}`));
const explicitActions = semanticKeys.map(key => {
  const source = art.entries.find(entry => `${entry.unitId}:${entry.facing}:${entry.motion}:${entry.actionSemantic}` === key);
  const resolved = api.resolveCombatArtV235(source.unitId, source.facing, source.motion, source.actionSemantic);
  return { unitId: source.unitId, facing: source.facing, motion: source.motion, actionSemantic: source.actionSemantic,
    availableAnimation: resolved.motion === source.motion && resolved.actionSemantic === source.actionSemantic && resolved.frames.length > 1,
    frames: resolved.frames.length, provenance: resolved.provenance, paths: resolved.frames.map(frame => frame.src) };
});
const sourceFiles = [];
const extractionAudits = await Promise.all(['art-extraction-audit.json', 'directional-extraction-audit.json'].map(async name => JSON.parse(await fs.readFile(`${root}/${name}`, 'utf8'))));
const selectedSourceHashes = new Set(extractionAudits.flatMap(audit => audit.sources.map(source => source.sha256)));
for (const name of (await fs.readdir(root, { recursive: true })).filter(name => name.endsWith('.png') && (name.startsWith('sources/') || name.startsWith('rejected/'))).sort()) {
  const bytes = await fs.readFile(path.join(root, name)), sha256 = hash(bytes);
  sourceFiles.push({ src: `${root}/${name}`, bytes: bytes.length, sha256, selectedForRuntime: selectedSourceHashes.has(sha256) });
}
const missingLateral = roles.flatMap(role => ['left', 'right'].flatMap(facing => ['idle', 'walk', 'attack'].filter(motion => !role.actions[facing][motion].availableAnimation).map(motion => ({ unitId: role.unitId, facing, motion, requestedSemantic: role.actions[facing][motion].requestedSemantic }))));
const knownMissingSupportActions = ['left', 'right'].map(facing => {
  const resolved = api.resolveCombatArtV235('W3-U05', facing, 'work', 'track-read');
  return { unitId: 'W3-U05', facing, motion: 'work', requestedSemantic: 'track-read',
    requestedBy: 'app/game/ClanWarAssaultStageV234.tsx',
    availableAnimation: resolved.motion === 'work' && resolved.actionSemantic === 'track-read' && resolved.frames.length > 1,
    resolvedMotion: resolved.motion, paths: resolved.frames.map(frame => frame.src) };
}).filter(action => !action.availableAnimation);
const inventory = {
  schema: 'yautja.clan-war-runtime-inventory.v244', sourceCommit: '70b4e090de362eb6f095ec24734d670243bc932e',
  humanArtValidated: false, canonCertified: false, mirrored: false,
  scope: 'Independent registered runtime PNGs. Default attack bindings use their actual shot semantics; dedicated net-launch actions are counted separately.',
  runtimePngCount: files.length, previousWaveRuntimePngCount: files.length - added(allFiles).length, addedRuntimePngCount: added(allFiles).length,
  added: { lateralUnitFrames: added(unitFiles).length, fixedRtsViews: added(fixedDirectionFiles).length, animatedRtsFrames: added(directionalMotionFiles).length,
    effectFrames: added(effectFiles).length, environmentAndStructureStates: added(terrainFiles).length, faunaFrames: added(faunaFiles).length,
    travelerFrames: added(travelerFiles).length, casualtyPoses: added(casualtyFiles).length },
  total: { lateralUnitFrames: unitFiles.length, fixedRtsViews: fixedDirectionFiles.length, animatedRtsFrames: directionalMotionFiles.length,
    effectSequences: art.effects.length, effectFrames: effectFiles.length, terrainStructuresAndMaterials: terrainFiles.length, faunaFrames: faunaFiles.length,
    travelerFrames: travelerFiles.length, casualtyPoses: casualtyFiles.length },
  walkingRolesBothDirections: roles.filter(role => role.actions.left.walk.availableAnimation && role.actions.right.walk.availableAnimation).length,
  generalAttackBindings: roles.reduce((sum, role) => sum + Number(role.actions.left.attack.availableAnimation) + Number(role.actions.right.attack.availableAnimation), 0),
  dedicatedNetLaunchBindings: explicitActions.filter(entry => entry.actionSemantic === 'net-launch' && entry.availableAnimation).length,
  directionalWalkBindings: directionalMotions.filter(entry => entry.motion === 'walk' && entry.frames.length > 1).length,
  sourcePngCountThisWave: new Set(sourceFiles.map(source => source.sha256)).size,
  retainedSourcePngFiles: sourceFiles.length,
  acceptedSourcePngCount: selectedSourceHashes.size,
  runtimeBytes: files.reduce((sum, record) => sum + record.bytes, 0),
  limits: [
    'These are original project role identities derived from existing generated references, not official film-character replicas.',
    'The dedicated U15 net-launch is available only for a committed net action; its default ranged shot still has no authored cycle.',
    'Directional walking availability is listed per role and direction; fixed turnarounds are not counted as animation.',
    'All injury and death transitions remain missing. Four historical U19 casualty poses are static states.',
    'Remaining default-attack and idle cycles are listed explicitly; support gestures are not substitutes for weapon attacks.',
    'The U01 grip transition is not included in this wave.',
    'No independent mount or hound animation is added by the handler sprites.',
    'Exact RGBA crops prove extraction fidelity, not canonical or human-approved 1:1 visual fidelity.',
    'Generated four-frame cycles require visual review for gait, hand continuity and proportions at the actual game scale.',
  ],
  missingLateralAnimations: missingLateral,
  knownMissingSupportActions,
  missingInjuryRoles: roles.filter(role => !role.injuryAnimation).map(role => role.unitId),
  missingDeathRoles: roles.filter(role => !role.deathAnimation).map(role => role.unitId),
  explicitWeaponActions: explicitActions.filter(entry => entry.motion === 'attack'),
  explicitSupportActions: explicitActions.filter(entry => ['carry', 'work', 'stabilize'].includes(entry.motion)),
  roles,
  effects: art.effects.map(effect => ({ id: effect.id, fps: effect.fps, loop: effect.loop, paths: effect.frames.map(frame => frame.src) })),
  terrain: art.terrain.map(item => ({ id: item.id, src: item.src, referenceHeight: item.referenceHeight ?? null })),
  fauna: fauna.map(entry => ({ id: entry.id, facing: entry.facing, motion: entry.motion, paths: entry.frames.map(frame => frame.src) })),
  travelers: travelers.map(entry => ({ id: entry.id, facing: entry.facing, motion: entry.motion, paths: entry.frames.map(frame => frame.src) })),
  casualties: casualties.map(entry => ({ unitId: entry.unitId, facing: entry.facing, state: entry.state, src: entry.frame.src })),
  sourceFiles, files,
};
await fs.writeFile(`${root}/runtime-inventory.json`, JSON.stringify(inventory, null, 2) + '\n');
console.log(JSON.stringify({ total: inventory.runtimePngCount, added: inventory.addedRuntimePngCount, categories: inventory.added,
  generalAttackBindings: inventory.generalAttackBindings, dedicatedNetLaunchBindings: inventory.dedicatedNetLaunchBindings,
  directionalWalkBindings: inventory.directionalWalkBindings, missingLateralAnimations: missingLateral.length }));
