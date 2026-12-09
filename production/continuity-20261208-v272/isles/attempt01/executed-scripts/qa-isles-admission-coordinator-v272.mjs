/** Browser-only QA arrangement. It never changes an application state, clock,
 * packet or admission limit. Each request asks the actual peer client to send
 * exactly once, after a newly completed observer update. */
export function installIslesAdmissionCoordinatorV272() {
  const trace = {requests: [], publications: [], vocals: [], outgoing: []};
  const push = (list, value) => { list.push(value); if (list.length > 256) list.shift(); };
  const snapshot = () => {
    const game = window.__islesV1;
    if (!game) return null;
    const audio = game.remoteAudio(), view = game.remotePresentation().peers[0]?.view;
    const completed = window.__islesRuntimeTraceV272?.lastObservedUpdate();
    return {now: performance.now(), paused: game.paused(), hidden: document.hidden,
      lastUpdateMs: audio.lastUpdateMs, completedAt: completed?.callbackFinishedAt ?? null, completedUpdateMs: completed?.audio.lastUpdateMs ?? null, audio: {started: audio.started, active: audio.active,
        channels: audio.channels, suppressed: audio.suppressed, expired: audio.expired, peers: audio.peers},
      pose: view ? {session: view.session, revision: view.revision, receivedAt: view.receivedAt,
        ageMs: view.ageMs, fresh: view.fresh, frame: !!view.frame} : null};
  };
  const offsets = new Map(), received = new Map(), NativeSocket = window.WebSocket;
  const onmessage = Object.getOwnPropertyDescriptor(NativeSocket.prototype, "onmessage");
  const decode = message => { try { return JSON.parse(message); } catch { return null; } };
  const observe = (message, at) => {
    const raw = decode(message.data), body = raw?.payload, packet = body?.payload?.packet;
    const from = body?.payload?.from;
    if (raw?.event !== "broadcast" || !packet) return;
    const state = snapshot(), previousOffset = offsets.get(from);
    if (body.event === "presentation" && state?.pose?.session === packet.session &&
      state.pose.receivedAt !== received.get(from)) {
      received.set(from, state.pose.receivedAt);
      offsets.set(from, state.pose.receivedAt - packet.t * 1000);
    }
    if (body.event === "vocal") push(trace.vocals, {at, from, packet,
      offsetMs: previousOffset ?? null,
      mappedAgeMs: Number.isFinite(previousOffset) ? at - packet.t * 1000 - previousOffset : null,
      state});
  };
  window.WebSocket = class extends NativeSocket {
    get onmessage() { return this.__handlerV272 ?? null; }
    set onmessage(handler) {
      this.__handlerV272 = handler;
      onmessage.set.call(this, typeof handler === "function" ? function(message) {
        const at = performance.now();
        try { return handler.call(this, message); } finally { observe(message, at); }
      } : handler);
    }
    send(data) {
      const result = super.send(data), raw = decode(data);
      if (raw?.event === "broadcast" && raw.payload?.event === "vocal") {
        push(trace.outgoing, {at: performance.now(), packet: raw.payload.payload.packet});
      }
      return result;
    }
  };

  const channel = new BroadcastChannel("isles-v272-admission-coordinator");
  let requestSequence = 0, pending = null;
  channel.onmessage = ({data}) => {
    if (data?.kind === "request" && location.pathname === "/peer") {
      const before = performance.now(), sent = window.islesVocalPeerQA.start(data.cue);
      const publication = {id: data.id, sent, before, after: performance.now(),
        packet: sent ? trace.outgoing.at(-1)?.packet ?? null : null};
      push(trace.publications, publication);
      channel.postMessage({kind: "published", ...publication});
    } else if (data?.kind === "published" && pending?.id === data.id) {
      const request = pending; pending = null; clearTimeout(request.timer);
      push(trace.publications, {receivedAt: performance.now(), ...data});
      request.resolve(data);
    }
  };
  window.__islesAdmissionCoordinatorV272 = {
    start(cue) {
      if (pending) return Promise.reject(new Error("An admission request is already in flight"));
      const barrierAt = performance.now(), id = ++requestSequence;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (pending?.id === id) { pending = null; reject(new Error("No current observer update admitted the single QA request")); }
        }, 15000);
        pending = {id, resolve, reject, timer};
        const afterFrame = () => {
          if (pending?.id !== id) return;
          const state = snapshot(), elapsed = state && state.completedAt !== null ? state.now - state.completedAt : Infinity;
          // A remembered `ready` alone is not a barrier: observe an update after
          // this call, after the previous test/capture, while its pose is fresh.
          if (!state || state.paused || state.hidden || !state.audio.peers[0]?.ready ||
            !state.pose?.fresh || !state.pose.frame || state.lastUpdateMs <= barrierAt || state.completedUpdateMs !== state.lastUpdateMs ||
            !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 250) {
            requestAnimationFrame(afterFrame); return;
          }
          push(trace.requests, {id, cue, barrierAt, requestedAt: performance.now(), updateAgeMs: elapsed, state});
          // Exactly one publication request. No retry if the real protocol or
          // audio channel rejects it; the behavioral assertion must still fail.
          channel.postMessage({kind: "request", id, cue});
        };
        requestAnimationFrame(afterFrame);
      });
    },
    report: () => trace,
    close() {
      if (pending) { clearTimeout(pending.timer); pending.reject(new Error("QA coordinator closed")); pending = null; }
      channel.close();
    },
  };
}
