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

/** Upper bound of the post-draw yield when the host keeps posting tasks. */
export const ISLES_DRAIN_FALLBACK_MS_V277 = ISLES_LONG_FRAME_MS_V277;

/** Host primitives of the default driver; injected in tests. */
export interface IslesFrameHostV277 {
  requestAnimationFrame(callback: FrameRequestCallback): number;
  cancelAnimationFrame(handle: number): void;
  setTimeout(callback: () => void, ms: number): number;
  clearTimeout(handle: number): void;
  /** Prioritized Task Scheduling, when the browser provides it. */
  scheduler?: {postTask?: (callback: () => void, options: {priority: "background"; signal: AbortSignal}) => Promise<unknown>};
}

/** After a slow draw, a 0 ms timer runs in the short window before the next
 * BeginMainFrame, which is prioritized once frames are late. Socket messages
 * are dispatched one task at a time, so a timer posted during the draw lets
 * only the first few run and the rest wait one or two more draws. A
 * background-priority task runs once the normal-priority queue (network,
 * input, timers) is empty, so the next frame is requested after that backlog.
 * A timer bounds this yield if the host keeps posting tasks. */
export function islesFrameDriverV277(host: IslesFrameHostV277): IslesFrameDriverV277 {
  let next = 1;
  const pending = new Map<number, () => void>();
  return {
    requestFrame: callback => host.requestAnimationFrame(callback),
    cancelFrame: handle => host.cancelAnimationFrame(handle),
    defer(callback) {
      const handle = next++;
      const postTask = host.scheduler?.postTask;
      if (typeof postTask !== "function") {
        const timer = host.setTimeout(() => { pending.delete(handle); callback(); }, 0);
        pending.set(handle, () => host.clearTimeout(timer));
        return handle;
      }
      const abort = new AbortController();
      let timer: number | null = null;
      const run = () => {
        if (!pending.delete(handle)) return;
        abort.abort();
        if (timer !== null) host.clearTimeout(timer);
        callback();
      };
      pending.set(handle, () => { abort.abort(); if (timer !== null) host.clearTimeout(timer); });
      try { postTask.call(host.scheduler, run, {priority: "background", signal: abort.signal}).catch(() => {}); }
      catch { /* Unsupported option: the bounding timer still runs the callback. */ }
      if (pending.has(handle)) timer = host.setTimeout(run, ISLES_DRAIN_FALLBACK_MS_V277);
      return handle;
    },
    cancelDeferred(handle) { const cancel = pending.get(handle); pending.delete(handle); cancel?.(); },
  };
}

export function createIslesFrameSchedulerV277(driver: IslesFrameDriverV277 = islesFrameDriverV277(window as unknown as IslesFrameHostV277)) {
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

/** Start the optional local transport only after a completed native draw.
 * Keep that canvas while its hello/welcome exchange owns the event loop; a
 * later draw must not spend the server's unchanged hello budget on GPU work.
 * This is a task boundary, not an added connection delay or retry policy. */
export function createIslesLocalHandshakeV277(
  connect: () => void,
  resume: () => void,
  driver: Pick<IslesFrameDriverV277, "defer" | "cancelDeferred"> = {
    defer: callback => window.setTimeout(callback, 0),
    cancelDeferred: handle => window.clearTimeout(handle),
  },
) {
  let phase: "native" | "deferred" | "connecting" | "finished" | "disposed" = "native";
  let taskHandle: number | null = null;
  return {
    afterNativeRender(readVisuals: () => readonly {id: string; native: boolean; pose: string | null}[]) {
      if (phase === "native" && readVisuals().some(visual => visual.id === "me" && visual.native && visual.pose !== null)) {
        phase = "deferred";
        taskHandle = driver.defer(() => {
          taskHandle = null;
          if (phase !== "deferred") return;
          phase = "connecting";
          try {
            connect();
          } catch (error) {
            // A refused WebSocket constructor still surfaces its original error.
            // Release this gate once unless teardown already owns the scene.
            if (phase === "connecting") {
              phase = "finished";
              resume();
            }
            throw error;
          }
        });
      }
      return phase === "deferred" || phase === "connecting";
    },
    statusChanged(status: "connecting" | "open" | "full" | "closed" | "error" | undefined) {
      if (phase !== "connecting" || status === undefined || status === "connecting") return;
      phase = "finished";
      resume();
    },
    dispose() {
      if (phase === "disposed") return;
      phase = "disposed";
      if (taskHandle !== null) driver.cancelDeferred(taskHandle);
      taskHandle = null;
    },
  };
}
