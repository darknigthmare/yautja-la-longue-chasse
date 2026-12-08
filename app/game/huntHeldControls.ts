export type HuntHoldSource = number | "Enter" | " ";

export class HuntHeldControls<Action extends string> {
  private readonly sources = new Map<Action, Set<HuntHoldSource>>();

  has(action: Action): boolean {
    return this.sources.has(action);
  }

  /** Distinguish a live source from a late release or lost-capture event. */
  hasSource(action: Action, source: HuntHoldSource): boolean {
    return this.sources.get(action)?.has(source) ?? false;
  }

  /** Report the moment an action first becomes held. */
  hold(action: Action, source: HuntHoldSource): boolean {
    const held = this.sources.get(action);
    if (held) {
      held.add(source);
      return false;
    }
    this.sources.set(action, new Set([source]));
    return true;
  }

  release(action: Action, source: HuntHoldSource): void {
    const held = this.sources.get(action);
    if (!held) return;
    held.delete(source);
    if (held.size === 0) this.sources.delete(action);
  }

  clear(): void {
    this.sources.clear();
  }

  /** The held actions, as the Set it replaces gave them (audits and fixtures spread it). */
  *[Symbol.iterator](): IterableIterator<Action> {
    yield* this.sources.keys();
  }
}
