import type { MausoleumDlcAdapter, MausoleumReturnTicket } from "./mausoleum";

export const KILLER_OF_KILLERS_ID = "killer-of-killers";
const PLAYER_PATH = "/game/dlc/killer-of-killers/index.html";
export const KILLER_OF_KILLERS_URL = PLAYER_PATH + "?host=yautja";
export const KILLER_OF_KILLERS_RETURN_HASH = "#killer-of-killers";
export const KILLER_OF_KILLERS_RETURN_MESSAGE = "yautja:killer-of-killers:return";

export const killerOfKillersAdapter: MausoleumDlcAdapter = {
  chronicleId: KILLER_OF_KILLERS_ID, installed: true, owned: true, campaignVersion: "0.5.0", status: "ready",
  player: {
    label: "Killer of Killers", frameTitle: "Killer of Killers · campagnes humaine et yautja",
    returnMessage: KILLER_OF_KILLERS_RETURN_MESSAGE,
  },
  async start(ticket) {
    const query = new URLSearchParams({ host: "mausoleum", owner: ticket.ownerCreatedAt });
    return { started: true, playerUrl: PLAYER_PATH + "?" + query };
  },
};

export function killerOfKillersTicketKey(owner: string) {
  return "yautja:killer-of-killers:return:" + owner;
}

export function readKillerOfKillersReturn(raw: string | null, owner: string, source: MausoleumReturnTicket["source"]): MausoleumReturnTicket | null {
  if (!raw) return null;
  try {
    const ticket = JSON.parse(raw);
    if (ticket?.chronicleId === KILLER_OF_KILLERS_ID && ticket.ownerCreatedAt === owner && ticket.source === source
      && ticket.galleryId === "great" && Number.isFinite(ticket.actorX) && ticket.actorX >= 40 && ticket.actorX <= 860) return ticket;
  } catch { /* A damaged optional return marker must never prevent a museum visit. */ }
  return null;
}
