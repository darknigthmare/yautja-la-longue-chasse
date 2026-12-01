import {NEWS_BANDS} from "../data/earthNewsV211";
import {earthFieldContract, type EarthFieldAdmission, type EarthFieldJournal} from "./earthFieldJournal";

const receptionEra = {E1: 0, E3: 1, E4: 2} as const;
export const NEWS_MEDIA = {journal: "Presse locale", radio: "Émission radio", rumeur: "Témoignage oral"};

export function interceptedEarthNews(journal: EarthFieldJournal, era: EarthFieldAdmission["era"]) {
  // Debriefs are inserted in hunt order during journal replay. IDs begin with T-CT.
  const archive = Object.entries(journal.archives);
  return archive.flatMap(([id, report], index) => {
    const contract = earthFieldContract(id, report.argosDuel);
    if (!contract || report.stage !== "archived") return [];
    let seed = 0;
    for (const c of id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    const delay = 1 + seed % 2;
    if (index + delay >= archive.length) return [];
    const band = Math.min(4, Math.floor((report.exitIndice ?? 0) / 20));
    const pool = NEWS_BANDS[band];
    const item = pool[Math.floor(seed / 2) % pool.length];
    return [{id, region: contract.region, medium: item.medium, title: item.title, text: item.editions[receptionEra[era]]}];
  }).reverse();
}
