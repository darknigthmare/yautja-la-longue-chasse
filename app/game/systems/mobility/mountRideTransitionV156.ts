/** Presentation only: no course ticks or saved progression are advanced here. */
export const MOUNT_RIDE_TRANSITION_MS_V156 = 1100;
export type MountRideFinishV156 = "return" | "dismount";
export type MountRideRiderPhaseV156 = "grounded" | "mounting" | "seated" | "dismounting" | "ready-to-finish" | "finished";

export class MountRideTransitionV156 {
  readonly animated: boolean;
  phase: MountRideRiderPhaseV156;
  elapsedMs = 0;
  blocked = false;
  seatAmount: number;
  finish: MountRideFinishV156 | null = null;

  constructor(animated: boolean, savedTick: number) {
    this.animated = animated;
    // An existing journey resumes in the saddle. A fresh departure first mounts.
    this.phase = animated && savedTick === 0 ? "grounded" : "seated";
    this.seatAmount = this.phase === "grounded" ? 0 : 1;
  }

  get moving(): boolean { return this.phase === "mounting" || this.phase === "dismounting"; }
  get canRide(): boolean { return this.phase === "seated" && !this.blocked; }
  get snapshot() {
    return { phase: this.phase, seatAmount: this.seatAmount, finish: this.finish, moving: this.moving, blocked: this.blocked };
  }

  mount(): void {
    if (this.blocked || this.phase !== "grounded") return;
    this.phase = "mounting";
    this.elapsedMs = 0;
  }

  beginFinish(finish: MountRideFinishV156): boolean {
    if (this.blocked || (this.phase !== "seated" && this.phase !== "grounded")) return false;
    this.finish = finish;
    this.elapsedMs = 0;
    this.phase = this.animated && this.seatAmount > 0 ? "dismounting" : "ready-to-finish";
    if (this.phase === "ready-to-finish") this.seatAmount = 0;
    return true;
  }

  advance(elapsedMs: number, reducedMotion = false): void {
    if (this.blocked || !this.moving) return;
    const delta = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
    this.elapsedMs = reducedMotion ? MOUNT_RIDE_TRANSITION_MS_V156
      : Math.min(MOUNT_RIDE_TRANSITION_MS_V156, this.elapsedMs + delta);
    const progress = this.elapsedMs / MOUNT_RIDE_TRANSITION_MS_V156;
    const eased = progress * progress * (3 - 2 * progress);
    this.seatAmount = this.phase === "mounting" ? eased : 1 - eased;
    if (progress === 1) this.phase = this.phase === "mounting" ? "seated" : "ready-to-finish";
  }

  /** Claim before writing, so another frame/click cannot submit a second finish. */
  claimFinish(): MountRideFinishV156 | null {
    if (this.blocked || this.phase !== "ready-to-finish" || !this.finish) return null;
    this.phase = "finished";
    return this.finish;
  }

  /** Failed writes and an explicit cancellation leave the still-active journey usable. */
  stayMounted(): void {
    if (!this.finish) return;
    this.phase = "seated";
    this.finish = null;
    this.elapsedMs = 0;
    this.seatAmount = 1;
  }

  block(): void {
    this.stayMounted();
    this.blocked = true;
  }
}
