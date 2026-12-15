/** QA only: a completed production render after a slow capture, not a rewrite
 * of any product clock, packet age, admission limit or gameplay state. */
export async function awaitRecentIslesUpdateV272(pages) {
  return Promise.all(pages.map(page=>page.evaluate(timeoutMs=>new Promise((resolve,reject)=>{
    // Evaluated by the runtime observer right after each completed render, in that
    // frame callback. A RAF poll can be ordered before the game's deferred frame
    // request and would then only see the previous image, older on slow frames.
    // Same predicate and 250 ms bound; the promise resolves at the checked instant.
    const trace=window.__islesRuntimeTraceV272,observed=trace?.lastObservedUpdate();
    const barrier={barrierAt:performance.now(),renderToken:window.__islesV1?.timing().render??0,renderGeneration:observed?.renderGeneration??0,renderIndex:observed?.renderIndex??0};
    const met=()=>{
      const observed=trace.lastObservedUpdate(),game=window.__islesV1;
      if(!observed||!game)return null;
      const checkedAt=performance.now(),current=game.remoteAudio().lastUpdateMs,age=checkedAt-observed.callbackFinishedAt;
      const newRender=observed.renderIndex>barrier.renderIndex&&
        (observed.renderGeneration!==barrier.renderGeneration||observed.renderToken>barrier.renderToken);
      if(!(newRender&&observed.callbackFinishedAt>barrier.barrierAt&&current>=observed.audio.lastUpdateMs&&age>=0&&age<=250))return null;
      return{...barrier,observedRenderToken:observed.renderToken,observedRenderGeneration:observed.renderGeneration,observedRenderIndex:observed.renderIndex,
        observedUpdateMs:observed.audio.lastUpdateMs,currentUpdateMs:current,completedAt:observed.callbackFinishedAt,checkedAt,ageMs:age,
        simulationSeconds:observed.simulationSeconds,paused:observed.paused,hidden:observed.hidden};
    };
    let release=null;
    const timer=setTimeout(()=>{release?.();reject(new Error('No completed render satisfied the recent-update barrier within '+timeoutMs+' ms'));},timeoutMs);
    release=trace?.afterRender?.(()=>{const result=met();if(result){release();clearTimeout(timer);resolve(result);}})??null;
    if(!release){clearTimeout(timer);reject(new Error('The runtime observer render hook is unavailable'));}
  }),15000)));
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
