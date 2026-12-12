/** QA only: a completed production render after a slow capture, not a rewrite
 * of any product clock, packet age, admission limit or gameplay state. */
export async function awaitRecentIslesUpdateV272(pages) {
  return Promise.all(pages.map(async page=>{
    const barrier=await page.evaluate(()=>{const observed=window.__islesRuntimeTraceV272?.lastObservedUpdate();
      return{barrierAt:performance.now(),renderToken:window.__islesV1?.timing().render??0,renderGeneration:observed?.renderGeneration??0,renderIndex:observed?.renderIndex??0};});
    await page.waitForFunction(barrier=>{
      const observed=window.__islesRuntimeTraceV272?.lastObservedUpdate(),game=window.__islesV1;
      if(!observed||!game)return false;
      const current=game.remoteAudio().lastUpdateMs,age=performance.now()-observed.callbackFinishedAt;
      const newRender=observed.renderIndex>barrier.renderIndex&&
        (observed.renderGeneration!==barrier.renderGeneration||observed.renderToken>barrier.renderToken);
      return newRender&&observed.callbackFinishedAt>barrier.barrierAt&&current>=observed.audio.lastUpdateMs&&age>=0&&age<=250;
    },barrier,{timeout:15000});
    return page.evaluate(barrier=>{
      const observed=window.__islesRuntimeTraceV272.lastObservedUpdate();
      return{...barrier,observedRenderToken:observed.renderToken,observedRenderGeneration:observed.renderGeneration,observedRenderIndex:observed.renderIndex,
        observedUpdateMs:observed.audio.lastUpdateMs,currentUpdateMs:window.__islesV1.remoteAudio().lastUpdateMs,completedAt:observed.callbackFinishedAt,checkedAt:performance.now(),simulationSeconds:observed.simulationSeconds,paused:observed.paused,hidden:observed.hidden};
    },barrier);
  }));
}

/** Record PNG cost explicitly. Never called by the pulse observer or its RAF. */
export async function captureIslesPNGWithCostV272(page,nativeId) {
  const wallStartedAt=Date.now();
  const result=await page.evaluate(id=>{
    const before=performance.now(),game=window.__islesV1;
    const sampledAt={nowMs:before,simulationSeconds:game.seconds(),lastUpdateMs:game.remoteAudio().lastUpdateMs,renderToken:game.timing().render??0};
    const image=id?game.nativeCapture(id):document.querySelector('[data-isles-play-v1] > canvas[tabindex="0"]').toDataURL('image/png');
    return{image,pngMs:performance.now()-before,sampledAt,finishedAtMs:performance.now()};
  },nativeId??null);
  return{...result,wallStartedAt,wallFinishedAt:Date.now(),wallCostMs:Date.now()-wallStartedAt};
}
