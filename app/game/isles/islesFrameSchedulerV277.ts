/** A slow synchronous draw must leave a task boundary for input and socket
 * arrivals before the next animation frame. Ordinary frames keep native RAF
 * scheduling; no simulation clock, render quality or packet age is changed. */
export const ISLES_LONG_FRAME_MS_V277 = 50;

export interface IslesFrameDriverV277 {
  requestFrame(callback: FrameRequestCallback): number;
  cancelFrame(handle: number): void;
  defer(callback: () => void): number;
  cancelDeferred(handle: number): void;
}

export function createIslesFrameSchedulerV277(driver: IslesFrameDriverV277 = {
  requestFrame: callback => window.requestAnimationFrame(callback),
  cancelFrame: handle => window.cancelAnimationFrame(handle),
  defer: callback => window.setTimeout(callback, 0),
  cancelDeferred: handle => window.clearTimeout(handle),
}) {
  let closed = false, generation = 0;
  let frameHandle: number | null = null, taskHandle: number | null = null;
  const clear = () => {
    generation++;
    if (frameHandle !== null) driver.cancelFrame(frameHandle);
    if (taskHandle !== null) driver.cancelDeferred(taskHandle);
    frameHandle = null; taskHandle = null;
  };
  return {
    schedule(callback: FrameRequestCallback, previousWorkMs = 0) {
      if (closed) return;
      clear();
      const owner = generation;
      const enqueue = () => {
        if (closed || owner !== generation) return;
        taskHandle = null;
        frameHandle = driver.requestFrame(timestamp => {
          if (closed || owner !== generation) return;
          frameHandle = null;
          callback(timestamp);
        });
      };
      if (Number.isFinite(previousWorkMs) && previousWorkMs > ISLES_LONG_FRAME_MS_V277) taskHandle = driver.defer(enqueue);
      else enqueue();
    },
    dispose() { if (closed) return; closed = true; clear(); },
  };
}
