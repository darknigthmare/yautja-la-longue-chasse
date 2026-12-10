import catalogue from "../data/archiveDlcCatalogue.json";
import type { MausoleumDlcAdapter } from "./mausoleum";

/** These recovered prototypes have independent engines; installation never means campaign completion. */
export const ARCHIVE_DLC_PACKS = catalogue.map(({ id, chronicleId, version }) => ({ id, chronicleId, version }));
export type ArchiveDlcPack = (typeof ARCHIVE_DLC_PACKS)[number];
export const ARCHIVE_DLC_RETURN_MESSAGE = "yautja:archive-dlc:return";
export const ARCHIVE_DLC_ERROR_MESSAGE = "yautja:archive-dlc:error";
export const archiveDlcRoot = (pack: ArchiveDlcPack) => `/game/dlc/${pack.id}/`;
export const archiveDlcForChronicle = (id: string) => ARCHIVE_DLC_PACKS.find(pack => pack.chronicleId === id);

export interface ArchiveDlcInstallation {
  schema: 1;
  id: string;
  version: string;
  entry: "index.html";
  bridge: "yautja-archive-v1";
  fileCount: number;
  sourceSha256: string;
}

export function hasArchiveDlcInstallation(pack: ArchiveDlcPack, value: unknown): value is ArchiveDlcInstallation {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Partial<ArchiveDlcInstallation>;
  return record.schema === 1 && record.id === pack.id && record.version === pack.version &&
    record.entry === "index.html" && record.bridge === "yautja-archive-v1" &&
    typeof record.fileCount === "number" && Number.isSafeInteger(record.fileCount) && record.fileCount >= 3 &&
    typeof record.sourceSha256 === "string" && /^[a-f0-9]{64}$/.test(record.sourceSha256);
}

export async function inspectArchiveDlcInstallation(pack: ArchiveDlcPack, signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(archiveDlcRoot(pack) + "installed.json", { cache: "no-store", signal });
    return response.ok && hasArchiveDlcInstallation(pack, await response.json());
  } catch { return false; }
}

export function archiveDlcAdapter(
  pack: ArchiveDlcPack,
  inspect: (pack: ArchiveDlcPack) => Promise<boolean> = inspectArchiveDlcInstallation,
): MausoleumDlcAdapter {
  return {
    chronicleId: pack.chronicleId, installed: true, owned: true, campaignVersion: pack.version, status: "ready",
    async start(ticket) {
      if (ticket.chronicleId !== pack.chronicleId || !ticket.ownerCreatedAt.trim() || ticket.ownerCreatedAt.length > 128 ||
          !await inspect(pack)) {
        return { started: false, reason: "Ce pack est absent ou son installation a changé. Reviens au piédestal après son installation." };
      }
      const query = new URLSearchParams({ owner: ticket.ownerCreatedAt, host: "mausoleum" });
      return { started: true, playerUrl: archiveDlcRoot(pack) + "index.html?" + query };
    },
  };
}

export function isArchiveDlcMessage(value: unknown, type: string, pack: ArchiveDlcPack, owner: string | undefined): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const message = value as Record<string, unknown>;
  return !!owner && message.type === type && message.id === pack.id && message.owner === owner;
}
