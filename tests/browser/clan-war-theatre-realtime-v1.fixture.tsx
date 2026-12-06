import React from "react";
import { createRoot } from "react-dom/client";
import ClanWarConquestV1 from "../../app/game/ClanWarConquestV1";
import { defaultSave } from "../../app/game/save";
import { CONQUEST_CLANS_V1, CHIEF_DUEL_MODE_ID_V1, conquestPointLaunchIssueV1, createConquestCampaignV1 } from "../../app/game/systems/clanWarConquestV1";
import { createConquestStoreV1 } from "../../app/game/systems/clanWarConquestStoreV1";
import { createWarFencePortV94 } from "../../app/game/systems/clanWarFenceV94";

/** QA fixture (2026-12-06): ?mode=<conquest mode id>&clan=<index> seeds that clan's campaign so its first launchable
 * point is `mode` and renders the real Conquest table. ?scene=grid shows four such tables (one per theatre mission,
 * one clan each — separate archives) in iframes, for one screenshot of the four launch choices. */
declare global { interface Window { __pointId?: string; __clanId?: string; __seeded?: Record<string, { pointId: string; clanId: string }> } }
const query = new URLSearchParams(location.search);
const THEATRES = ["assault-v106", "convoy-v105", "evacuation-v100", "canyon-m037"];
const save = defaultSave("2026-12-06T08:00:00.000Z");

async function seed(modeId: string, clanIndex: number) {
  const clan = CONQUEST_CLANS_V1[clanIndex];
  const campaign = createConquestCampaignV1(clan.id, 0x1234abcd + clanIndex, Date.parse("2026-12-06T08:00:00.000Z"));
  const point = campaign.regions.flatMap(region => region.points)
    .find(item => item.modeId !== CHIEF_DUEL_MODE_ID_V1 && conquestPointLaunchIssueV1(campaign, item.id) === null)!;
  const seeded = { ...campaign, regions: campaign.regions.map(region => ({ ...region, points: region.points.map(item => item.id === point.id ? { ...item, modeId } : item) })) };
  const store = createConquestStoreV1(clan.id, () => window.localStorage, createWarFencePortV94());
  await store.load();
  const result = await store.save(seeded, true);
  if (!result.ok) throw new Error("seed failed: " + result.message);
  window.__pointId = point.id; window.__clanId = clan.id;
  return { pointId: point.id, clanId: clan.id };
}
(async () => {
  const root = createRoot(document.getElementById("root")!);
  if (query.get("scene") === "grid") {
    // Seed the four archives one after the other (the fenced store refuses concurrent writers), then frame them.
    const seeded: Record<string, { pointId: string; clanId: string }> = {};
    for (const [index, mode] of THEATRES.entries()) seeded[mode] = await seed(mode, index + 1);
    window.__seeded = seeded;
    root.render(<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 4, height: "100vh", background: "#000" }}>
      {THEATRES.map((mode, index) => <iframe key={mode} title={mode} data-theatre-frame={mode} src={`/?mode=${mode}&clan=${index + 1}&framed=1`}
        style={{ border: 0, width: "100%", height: "100%" }}/>)}
    </div>);
    return;
  }
  const mode = query.get("mode") ?? "v114-dispatch";
  if (query.get("framed")) Object.assign(window, { __pointId: window.parent.__seeded![mode].pointId, __clanId: window.parent.__seeded![mode].clanId });
  else await seed(mode, Number(query.get("clan") ?? 0));
  root.render(<ClanWarConquestV1 save={save} active/>);
})();
