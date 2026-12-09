export const HYDRA_HEADS = ["morsure", "feinte", "bile"] as const;
export type HydraHead = typeof HYDRA_HEADS[number];
export type HydraVitals = Record<HydraHead, number> & { target: HydraHead };

const ATTACK_BY_HEAD = {
  morsure: "hydra-lunge",
  feinte: "hydra-tail",
  bile: "hydra-spit",
} as const;

export function hydraHeadForAttack(attackId: string | null): HydraHead | undefined {
  return HYDRA_HEADS.find(head => ATTACK_BY_HEAD[head] === attackId);
}

export function hydraAttackAvailable(vitals: HydraVitals, attackId: string): boolean {
  const head = hydraHeadForAttack(attackId);
  return head !== undefined && vitals[head] > 0;
}

export function disabledHydraAttacks(vitals: HydraVitals): string[] {
  return HYDRA_HEADS.filter(head => vitals[head] === 0).map(head => ATTACK_BY_HEAD[head]);
}

export function initialHydraVitals(health: number): HydraVitals {
  const share = Math.max(0, health) / 3;
  return { morsure: share, feinte: share, bile: share, target: "morsure" };
}

export function validHydraVitals(value: unknown, health: number, maximum: number): value is HydraVitals {
  if (!value || typeof value !== "object" || !Number.isFinite(health) || !Number.isFinite(maximum) || maximum <= 0) return false;
  const data = value as HydraVitals;
  return HYDRA_HEADS.includes(data.target) &&
    HYDRA_HEADS.every(head => Number.isFinite(data[head]) && data[head] >= 0 && data[head] <= maximum / 3 + 1e-6) &&
    Math.abs(data.morsure + data.feinte + data.bile - health) < 1e-6 &&
    (health === 0 || data[data.target] > 0);
}

export function strikeHydraHead(vitals: HydraVitals, damage: number): HydraVitals {
  const next = { ...vitals };
  next[next.target] = Math.max(0, next[next.target] - damage);
  if (!next[next.target]) next.target = HYDRA_HEADS.find(head => next[head] > 0) ?? next.target;
  return next;
}
