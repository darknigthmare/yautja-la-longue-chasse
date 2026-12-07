import type { MausoleumDlcAdapter } from "./mausoleum";

export const PREY_ROOT = "/game/dlc/prey-1719/";
const chapterIds = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0"));

export function hasPreyCampaigns(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const installation = value as Record<string, unknown>;
  return installation.id === "prey-1719" && installation.version === "0.6.0" &&
    installation.saveSchema === 6 && installation.entry === "index.html";
}

export function preyCompleted(raw: string | null): boolean {
  try {
    const save = JSON.parse(raw ?? "null");
    const done = (ids: string[], values: unknown) => Array.isArray(values) && ids.every(id => values.includes(id));
    return save?.version === 6 && done(chapterIds("H", 22), save.completed?.human) &&
      done(chapterIds("F", 15), save.completed?.feral);
  } catch { return false; }
}

export function preySaveKey(owner: string) {
  return "yautja.prey.2022.dlc.v06:" + encodeURIComponent(owner);
}

export function preyAdapter(completed: boolean): MausoleumDlcAdapter {
  return {
    chronicleId: "prey", installed: true, owned: true, campaignVersion: "0.6.0",
    status: completed ? "completed" : "ready",
    player: {
      label: "PREY 1719", frameTitle: "Campagnes de PREY 1719",
      hint: "LT / L2 · rappeler le tomahawk · RT / R2 · Sarii ou bouclier · Vue / Select · retour",
      pauseEvent: "prey-1719:pause", returnMessage: "prey-1719:return", readySelector: "#game", readyGlobal: "__PREY_QA__",
    },
    async start(ticket) {
      return { started: true, playerUrl: PREY_ROOT + "index.html#slot=" + encodeURIComponent(ticket.ownerCreatedAt) };
    },
  };
}
