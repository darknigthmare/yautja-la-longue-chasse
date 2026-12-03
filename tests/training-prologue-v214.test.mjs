import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { decodePng } from '../art-source/v214/training/motion/png.mjs';
import { build } from 'esbuild';

const entry = [
  'trainingArchetypesV214', 'trainingActorArtV214', 'HomeworldYouthMotionV72',
  'nurseryRendering', 'youthTrainingRendering', 'systems/nurseryPrologue', 'systems/nurseryCohortV172',
  'systems/youthTraining', 'firstTracksSoloV66Rendering', 'systems/firstTracksSoloV66',
].map(path => `export * from './app/game/${path}';`).join('\n');
const bundle = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' },
  bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent' });
const r = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

function imagesFor(paths) {
  return new Map(paths.map(src => [src, { src, width: 2200, height: 1600 }]));
}
function recordingContext() {
  const draws = [];
  const context = new Proxy({ canvas: { width: 960, height: 540 }, globalAlpha: 1,
    createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 10 }),
    drawImage(image, ...args) { draws.push({ src: image.src, rect: args.slice(0,4) }); },
  }, { get(target, key) { return key in target ? target[key] : () => {}; } });
  return { context, draws };
}

test('17 anatomies conservent les cadres, les pivots, le rythme et les partenaires natifs', () => {
  for (const { key } of r.TRAINING_ARCHETYPES_V214) {
    for (const [resolve, sources, validate] of [
      [r.trainingNurseryArtV214, r.nurseryArtSources, r.validateNurseryArt],
      [r.trainingYouthArtV214, r.youthArtSources, r.validateYouthArt],
    ]) {
      const base = resolve(), selected = resolve(key);
      const images = imagesFor(sources(selected));
      for (const side of ['left','right']) {
        const atlas = selected.actors.player[side];
        assert.notEqual(atlas.src, base.actors.player[side].src);
        assert.ok(atlas.src.includes('/'+key+'/'));
        const stage = selected.actorKind === 'youngling' ? 'nursery' : 'youth';
        assert.equal(atlas.src, r.trainingSpritePathV214(key, stage, side));
        for (const [pose, clip] of Object.entries(atlas.clips)) {
          const native = base.actors.player[side].clips[pose];
          assert.equal(clip.loop, native.loop);
          for (const [index, frame] of clip.frames.entries()) {
            assert.equal(frame.rect, native.frames[index].rect);
            assert.equal(frame.pivot, native.frames[index].pivot);
            assert.equal(frame.durationTicks, native.frames[index].durationTicks);
          }
        }
        assert.equal(atlas.bodyHeight, base.actors.player[side].bodyHeight);
        assert.equal(Object.keys(atlas.clips).length, 10);
        assert.equal(Object.values(atlas.clips).reduce((n, clip) => n+clip.frames.length, 0), 20);
        assert.equal(selected.actors.rival[side], base.actors.rival[side]);
      }
      assert.deepEqual(validate(selected, images), []);
    }
  }
});

test('le point de prise touche le dessin de la main sur les deux corpulences extrêmes', () => {
  for (const key of ['young-lean', 'super-colossal']) {
    for (const resolve of [r.trainingNurseryArtV214, r.trainingYouthArtV214]) {
      for (const atlas of Object.values(resolve(key).actors.player)) {
        const image = decodePng(readFileSync('public' + atlas.src), inflateSync);
        for (const [pose, clip] of Object.entries(atlas.clips)) {
          for (const [i, frame] of clip.frames.entries()) {
            const [left, top, w, h] = frame.rect, [x, y] = frame.handAnchor;
            let visible = false;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx, yy = y + dy;
              if (xx >= 0 && yy >= 0 && xx < w && yy < h &&
                image.p[((top + yy) * image.w + left + xx) * 4 + 3] >= 128) visible = true;
            }
            assert.ok(visible, atlas.src + ' ' + pose + ' ' + (i + 1));
          }
        }
      }
    }
  }
});

test('le joueur porte sa tenue des deux côtés du duel, à côté de Tov puis dans le corps Unblooded à l’accueil', () => {
  const key = r.trainingArchetypeV214({ bodyMorphId:'super', bodyBuildIdV180:'colossal' }).key;
  const manifest = r.trainingNurseryArtV214(key), ceremonyPlayer = r.trainingYouthArtV214(key).actors.player;
  const images = imagesFor(r.nurseryArtSources(manifest)), continuity = imagesFor(r.nurseryContinuityArtSourcesV72(ceremonyPlayer));
  const bank = { manifest, images, ceremonyPlayer, continuityImagesV72: continuity,
    continuityCorridorV72: { src:'corridor', width:1600, height:900 } };
  const { context, draws } = recordingContext();
  const state = r.createNurseryPrologue();
  for (const side of ['left','right']) {
    state.player.facing = side === 'left' ? -1 : 1;
    state.player.action = 'blade'; state.phase = 'duel';
    r.drawNurseryScene(context, r.getNurseryPresentation(state), bank, false);
    assert.ok(draws.some(d => d.src === manifest.actors.player[side].src && String(d.rect) === String(manifest.actors.player[side].clips.blade.frames[0].rect)));
    assert.ok(draws.some(d => d.src === manifest.actors.rival.left.src));
    draws.length = 0;
  }
  state.phase = 'cohort'; state.cohortV172 = r.createNurseryCohort();
  r.drawNurseryScene(context, r.getNurseryPresentation(state), bank, false);
  assert.ok(draws.some(d => d.src === manifest.cohortPeer.right.src));
  assert.equal(draws.filter(d => d.src.includes('/'+key+'/')).length, 1, 'le joueur seul porte sa tenue dans le groupe');
  draws.length = 0;
  state.phase = 'clan-entry'; state.phaseTick = 44;
  r.drawNurseryScene(context, r.getNurseryPresentation(state), bank, false);
  assert.ok(draws.some(d => d.src === ceremonyPlayer.right.src));
  assert.ok(draws.every(d => d.src !== manifest.actors.player.right.src));
});

test('le même Unblooded se déplace au dojo, sur les toits et dans la première chasse', () => {
  const key = r.trainingArchetypeV214({ bodyMorphId:'huntress' }).key;
  const manifest = r.trainingYouthArtV214(key), bank = {manifest, images: imagesFor(r.youthArtSources(manifest))};
  const {context,draws} = recordingContext();
  const trainee = r.createYouthTraining();
  for (const side of ['left','right']) {
    const facing = side === 'left' ? -1 : 1, src = manifest.actors.player[side].src;
    trainee.player.facing = facing; trainee.phase = 'dojo-jump';
    r.drawYouthScene(context,trainee,bank,false);
    assert.ok(draws.some(d => d.src === src)); draws.length = 0;
    const rising = r.homeworldYouthFrameV72(0,false,facing,key,'rise');
    const falling = r.homeworldYouthFrameV72(0,false,facing,key,'fall');
    assert.equal(rising.actor.src,src); assert.equal(falling.actor.src,src);
    assert.notDeepEqual(rising.frame.rect,falling.frame.rect);
    const tracks = r.createSoloV66State(); tracks.player.facing=facing;
    r.drawFirstTracksSoloV66(context,tracks,bank,false);
    assert.ok(draws.some(d => d.src === src));
    assert.ok(draws.some(d => d.src === manifest.actors.rival.right.src)); draws.length = 0;
  }
});
