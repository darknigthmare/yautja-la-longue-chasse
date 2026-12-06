/**
 * Fenced localStorage slot for one clan war battle campaign (one key per enemy
 * clan). Same protocol as the free fronts (clanWarSessionV85): the observed LS
 * bytes are compared before each write (a stale tab never overwrites another),
 * and in the browser an IndexedDB write-ahead fence (clanWarFenceV94) commits
 * the intent before the LS mirror. The main SaveGame is never touched.
 */
import { WarFenceErrorV94, type WarFencePortV94 } from "./clanWarFenceV94";
import { conquestStorageKeyV1, readConquestCampaignV1, type ConquestCampaignV1 } from "./clanWarConquestV1";

export interface ConquestStorageV1 { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void }
export type ConquestLoadStatusV1 = "empty" | "ready" | "incompatible" | "unreadable" | "conflict" | "recovered";
export interface ConquestLoadV1 { status: ConquestLoadStatusV1; campaign: ConquestCampaignV1 | null; message: string }
export interface ConquestSaveV1 { ok: boolean; reason: "saved" | "conflict" | "invalid" | "write" | "unavailable"; message: string }

/** Serializes a campaign; throws if the campaign would not pass the validator. */
export function serializeConquestCampaignV1(campaign: ConquestCampaignV1): string {
  const raw = JSON.stringify(campaign);
  if (!readConquestCampaignV1(JSON.parse(raw), campaign.clanId)) throw new RangeError("Campagne invalide.");
  return raw;
}

/** Store for one clan slot. Storage, fence and lock are injected (tests pass memory fakes). */
export function createConquestStoreV1(clanId: string, getStorage: () => ConquestStorageV1 | null,
  fence: WarFencePortV94 | null = null) {
  const key = conquestStorageKeyV1(clanId);
  let observed: string | null | undefined;
  let fenceRecord: Awaited<ReturnType<WarFencePortV94["read"]>> = null;
  let blocked: ConquestLoadStatusV1 | null = null;

  async function load(): Promise<ConquestLoadV1> {
    let storage: ConquestStorageV1 | null;
    let raw: string | null;
    try { storage = getStorage(); if (!storage) throw new Error("no storage"); raw = storage.getItem(key); }
    catch { blocked = "unreadable"; return { status: "unreadable", campaign: null, message: "Stockage local indisponible : la campagne reste en mémoire." }; }
    observed = raw;
    if (fence) {
      try {
        fenceRecord = await fence.read(key);
        if (fenceRecord && raw !== fenceRecord.before && raw !== fenceRecord.after) {
          blocked = "conflict"; return { status: "conflict", campaign: null, message: "Archive de campagne modifiée ailleurs : aucune écriture. Rouvrez la table de guerre." };
        }
        if (fenceRecord && (raw !== fenceRecord.after || fenceRecord.phase !== "confirmed")) {
          const campaign = readConquestCampaignV1(JSON.parse(fenceRecord.after), clanId);
          if (!campaign) { blocked = "incompatible"; return { status: "incompatible", campaign: null, message: "Registre transactionnel incompatible, conservé sans modification." }; }
          return { status: "recovered", campaign, message: "Écriture interrompue retrouvée : enregistrez à nouveau pour la confirmer." };
        }
      } catch { blocked = "unreadable"; return { status: "unreadable", campaign: null, message: "Vérification transactionnelle indisponible : archives conservées, campagne en lecture seule." }; }
    }
    if (raw === null) { blocked = null; return { status: "empty", campaign: null, message: "" }; }
    try {
      const campaign = readConquestCampaignV1(JSON.parse(raw), clanId);
      if (!campaign) throw new Error("invalid");
      blocked = null; return { status: "ready", campaign, message: "" };
    } catch { blocked = "incompatible"; return { status: "incompatible", campaign: null, message: "Archive de campagne illisible ou incompatible, conservée sans modification." }; }
  }

  /** Compare-and-swap write; `replaceIncompatible` is the explicit "new campaign" override. */
  async function save(campaign: ConquestCampaignV1, replaceIncompatible = false): Promise<ConquestSaveV1> {
    if (observed === undefined) return { ok: false, reason: "unavailable", message: "Archive non relue : chargez la campagne avant d’écrire." };
    if (blocked === "conflict" || blocked === "unreadable" || (blocked === "incompatible" && !replaceIncompatible)) {
      return { ok: false, reason: blocked === "conflict" ? "conflict" : "unavailable", message: "Écriture refusée : archive verrouillée en lecture seule." };
    }
    let raw: string;
    try { raw = serializeConquestCampaignV1(campaign); } catch { return { ok: false, reason: "invalid", message: "État de campagne invalide refusé." }; }
    const storage = getStorage();
    if (!storage) return { ok: false, reason: "unavailable", message: "Stockage local indisponible." };
    try {
      const current = storage.getItem(key);
      if (current !== observed) { blocked = "conflict"; return { ok: false, reason: "conflict", message: "Campagne modifiée dans un autre onglet : aucune écriture." }; }
      let reserved = fenceRecord;
      if (fence) reserved = await fence.reserve(key, fenceRecord, current, raw);
      try { storage.setItem(key, raw); } catch { /* verify below */ }
      if (storage.getItem(key) !== raw) return { ok: false, reason: "write", message: "Sauvegarde non confirmée : la campagne continue en mémoire." };
      if (fence && reserved) fenceRecord = await fence.confirm(key, reserved);
      observed = raw; blocked = null;
      return { ok: true, reason: "saved", message: "Campagne archivée." };
    } catch (error) {
      if (error instanceof WarFenceErrorV94 && error.reason === "conflict") { blocked = "conflict"; return { ok: false, reason: "conflict", message: "Campagne modifiée dans un autre onglet : aucune écriture." }; }
      return { ok: false, reason: "write", message: "Sauvegarde non confirmée : la campagne continue en mémoire." };
    }
  }
  return { key, load, save };
}
export type ConquestStoreV1 = ReturnType<typeof createConquestStoreV1>;
