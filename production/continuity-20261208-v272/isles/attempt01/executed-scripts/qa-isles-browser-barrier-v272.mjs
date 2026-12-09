/** QA only: a completed production update after a slow capture, not a rewrite
 * of any product clock, packet age, admission limit or gameplay state. */
export async function awaitRecentIslesUpdateV272(pages) {
  return Promise.all(pages.map(async page=>{
    const barrierAt=await page.evaluate(()=>performance.now());
    await page.waitForFunction(barrierAt=>{
      const observed=window.__islesRuntimeTraceV272?.lastObservedUpdate(),game=window.__islesV1;
      if(!observed||!game)return false;
      const current=game.remoteAudio().lastUpdateMs,age=performance.now()-observed.callbackFinishedAt;
      return current===observed.audio.lastUpdateMs&&current>barrierAt&&age>=0&&age<=250;
    },barrierAt,{timeout:15000});
    return page.evaluate(barrierAt=>{
      const observed=window.__islesRuntimeTraceV272.lastObservedUpdate();
      return{barrierAt,observedUpdateMs:observed.audio.lastUpdateMs,completedAt:observed.callbackFinishedAt,checkedAt:performance.now(),simulationSeconds:observed.simulationSeconds,paused:observed.paused,hidden:observed.hidden};
    },barrierAt);
  }));
}

/** Record PNG cost explicitly. Never called by the pulse observer or its RAF. */
export async function captureIslesPNGWithCostV272(page,nativeId) {
  const wallStartedAt=Date.now();
  const result=await page.evaluate(id=>{
    const before=performance.now(),game=window.__islesV1;
    const sampledAt={nowMs:before,simulationSeconds:game.seconds(),lastUpdateMs:game.remoteAudio().lastUpdateMs};
    const image=id?game.nativeCapture(id):document.querySelector('[data-isles-play-v1] > canvas').toDataURL('image/png');
    return{image,pngMs:performance.now()-before,sampledAt,finishedAtMs:performance.now()};
  },nativeId??null);
  return{...result,wallStartedAt,wallFinishedAt:Date.now(),wallCostMs:Date.now()-wallStartedAt};
}
