/** QA-only, additive source instrumentation. The checked-out application is never
 * changed. Each anchor must occur once, and removing the inserted probes must
 * recover the original bytes. Preserve the actual commands and their order. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const sha256=value=>createHash('sha256').update(value).digest('hex');
const probe='(globalThis as any).__islesRenderProfileV273';

export function instrumentIslesSourceV273(path,original){
  let contents=original;
  const operations=[];
  const around=(name,anchor,before='',after='')=>{
    assert.equal(contents.split(anchor).length-1,1,`${path}: unique ${name} anchor required`);
    const replacement=before+anchor+after;
    contents=contents.replace(anchor,replacement);
    operations.push({name,anchor,before,after,anchorSha256:sha256(anchor),insertedSha256:sha256(before+after)});
  };
  const oneOf=(name,anchors)=>{
    const found=anchors.filter(anchor=>contents.includes(anchor));
    assert.equal(found.length,1,`${path}: one current ${name} anchor required`);
    return found[0];
  };
  if(path==='app/game/IslesModeV1.tsx'){
    // The existing stopped guard runs before the first probe.
    around('production callback entry','    const frame = (now: number) => {\n      if (stopped) return;','',
      `\n      ${probe}.beginFrame(now);`);
    around('entities preparation','      const list = entities();',
      `      ${probe}.beginStage("entities");\n`, `\n      ${probe}.endStage("entities");`);
    around('production render completion','      spent("render", renderFrom);','',
      `\n      ${probe}.renderCompleted(timing.render, pausedNow, document.hidden);`);
    const scheduleAnchor=contents.includes('      frameSchedulerV277.schedule(frame, performance.now() - frameStartedAtV277);')
      ?'      frameSchedulerV277.schedule(frame, performance.now() - frameStartedAtV277);':'      raf = requestAnimationFrame(frame);';
    around('production callback exit',scheduleAnchor,'',
      `\n      ${probe}.endFrame();`);
  }else if(path==='app/game/isles/islesSceneV1.ts'){
    // Keep creation, colour space, filtering and mipmap settings in their order.
    const textureAnchor='const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.minFilter=LinearFilter;texture.generateMipmaps=false;';
    around('observe native texture immediately before return',textureAnchor,'',`${probe}.observeTexture(texture);`);
    around('scene preparation entry','  function render(state: IslesViewStateV1) {\n    if(disposed)return;','',
      `\n    ${probe}.beginStage("scene.prepare");`);
    around('streaming included within preparation','    stream(state.target.x, state.target.z, streamedOnce ? 4 : Infinity);',
      `    ${probe}.beginStage("scene.stream");\n`, `\n    ${probe}.endStage("scene.stream");`);
    around('entity loop entry','    const seen = new Set<string>();',
      `    ${probe}.endStage("scene.prepare");\n    ${probe}.sceneState(state, loaded.size);\n    ${probe}.beginStage("scene.entities");\n`);
    around('native painter call',
      '        painter.render({...entity.hunterFrame,visionMode:vision,mud:entity.signature?.mud,alive:entity.signature?.alive??entity.alive,deadFor:entity.signature?.deadFor??entity.deadFor});',
      `        ${probe}.nativeBegin(entity.id, painter, entity.id==="me"?hunterTexture:slot.texture, slot.opticsTexture);\n`,
      `${probe}.nativePainted();`);
    around('native texture requests completed','      }\n      if(slot.houndSprite)',
      `        ${probe}.nativeEnd(painter, entity.hunterFrame, slot.cloak?.uIslesOpticsEnabled.value);\n`);
    around('entity loop completion','    for (const [id, slot] of pool) if (!seen.has(id)) { removeSlot(slot); pool.delete(id); }',
      `    ${probe}.endStage("scene.entities");\n    ${probe}.beginStage("scene.passPreparation");\n`);
    around('refraction pass',oneOf('refraction pass',['renderer.render(scene,view);','renderer.render(scene,activeView);']),
      `${probe}.endStage("scene.passPreparation");${probe}.beginPass("refraction");`,
      `${probe}.endPass("refraction",renderer.info);${probe}.beginStage("scene.passPreparation");`);
    around('main pass',oneOf('main pass',['    renderer.render(scene, view);','      renderer.render(scene, activeView);']),
      `    ${probe}.endStage("scene.passPreparation");\n    ${probe}.beginPass("main");\n`,
      `\n    ${probe}.endPass("main",renderer.info);`);
  }else return{contents,audit:null};

  let recovered=contents;
  for(const operation of [...operations].reverse()){
    const replacement=operation.before+operation.anchor+operation.after;
    assert.equal(recovered.split(replacement).length-1,1,`${path}: inverse ${operation.name} must be unique`);
    recovered=recovered.replace(replacement,operation.anchor);
  }
  assert.equal(recovered,original,`${path}: instrumentation must recover exact original bytes`);
  return{contents,audit:{path,kind:'additive QA probes at strict unique anchors',originalSha256:sha256(original),
    transformedSha256:sha256(contents),recoveredOriginalSha256:sha256(recovered),originalBytes:Buffer.byteLength(original),
    transformedBytes:Buffer.byteLength(contents),operations}};
}
