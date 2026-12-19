/** QA only (window.__islesV1.qaYieldDrawAfterFlash). Several browser pages of
 * one QA browser share a single software GPU and draw in turn. The remote
 * mask flash lives 0.56 s of the sender's clock (biomaskStealthEffectsV267),
 * yet the receiving page may only begin its next draw 580-715 ms after the
 * sender published it on a slow CI host. When the harness enables this latch,
 * the sender skips its own draw once, in the frame right after it handed a new
 * flash pulse to the transport, so the receiver's draw takes the GPU while the
 * pulse is still live. Disabled by default and only reachable through the QA
 * hooks: players never set it. The simulation, the packet, its clock and the
 * pulse duration are unchanged; only one image of the sender is not drawn. */
export interface IslesQaFlashYieldV277 {
  /** Arms or disarms the latch; disarming drops a pending skip. Returns the new state. */
  setEnabled(enabled: boolean): boolean;
  /** Whether the harness armed the latch. */
  enabled(): boolean;
  /** Call after a presentation frame was handed to the transport. A pulse
   * sequence not yet yielded for arms one skipped draw; the same pulse sent
   * again by later packets does not. */
  sent(frame: {maskFlash?: {seq: number}}, delivered?: boolean): void;
  /** Call once per frame before drawing. True means: skip this draw. Consumes the request. */
  takeSkip(): boolean;
}

export function createIslesQaFlashYieldV277(): IslesQaFlashYieldV277 {
  let armed = false, pending = false, yieldedSeq: number | null = null;
  return {
    setEnabled(enabled) { armed = enabled; if (!armed) pending = false; return armed; },
    enabled: () => armed,
    sent(frame, delivered = true) {
      const seq = frame.maskFlash?.seq;
      if (!armed || !delivered || seq === undefined || seq === yieldedSeq) return;
      yieldedSeq = seq; pending = true;
    },
    takeSkip() { if (!pending) return false; pending = false; return armed; },
  };
}
