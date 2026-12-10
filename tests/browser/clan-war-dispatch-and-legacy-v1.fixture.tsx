import React, { useMemo } from "react";
import { createRoot } from "react-dom/client";
import ClanWarConquestV1 from "../../app/game/ClanWarConquestV1";
import ClanWarMissionsV114 from "../../app/game/ClanWarMissionsV114";
import ClanWarOperationsV115 from "../../app/game/ClanWarOperationsV115";
import { defaultSave } from "../../app/game/save";
import { CONQUEST_CLANS_V1, CHIEF_DUEL_MODE_ID_V1, conquestPointLaunchIssueV1, createConquestCampaignV1 } from "../../app/game/systems/clanWarConquestV1";
import { createConquestStoreV1 } from "../../app/game/systems/clanWarConquestStoreV1";
import { createWarFencePortV94 } from "../../app/game/systems/clanWarFenceV94";
import { createWarSimulationV85 } from "../../app/game/systems/clanWarV85";
import { DEFAULT_WAR_RULES_V6 } from "../../app/game/systems/clanWarBibleV6";

/** QA fixture (2026-12-06): ?scene=conquest seeds a campaign whose first launchable point is a detached operation
 * (v114-dispatch) and renders the real Conquest table; ?scene=v114 the standalone V114 panel; ?scene=v115 the V115 console. */
declare global { interface Window { __dispatchPointId?: string; __clanId?: string } }
const query = new URLSearchParams(location.search);
const scene = query.get("scene") ?? "conquest";
const save = defaultSave("2026-12-06T08:00:00.000Z");

async function seedConquest() {
  const clan = CONQUEST_CLANS_V1[0];
  const campaign = createConquestCampaignV1(clan.id, 0x1234abcd, Date.parse("2026-12-06T08:00:00.000Z"));
  const point = campaign.regions.flatMap(region => region.points)
    .find(item => item.modeId !== CHIEF_DUEL_MODE_ID_V1 && conquestPointLaunchIssueV1(campaign, item.id) === null)!;
  const seeded = { ...campaign, regions: campaign.regions.map(region => ({ ...region, points: region.points.map(item => item.id === point.id ? { ...item, modeId: "v114-dispatch" } : item) })) };
  const store = createConquestStoreV1(clan.id, () => window.localStorage, createWarFencePortV94());
  await store.load();
  const result = await store.save(seeded, true);
  if (!result.ok) throw new Error("seed failed: " + result.message);
  window.__dispatchPointId = point.id; window.__clanId = clan.id;
}
function Legacy() {
  const simulation = useMemo(() => createWarSimulationV85(7), []);
  if (scene === "v114") return <ClanWarMissionsV114 simulation={simulation} planetName="Korthas" active save={save} onPrepareSite={() => {}}/>;
  return <ClanWarOperationsV115 rules={DEFAULT_WAR_RULES_V6} active persist={false} fieldSave={save}/>;
}
(async () => {
  if (scene === "conquest") { window.localStorage.clear(); await seedConquest(); }
  createRoot(document.getElementById("root")!).render(scene === "conquest" ? <ClanWarConquestV1 save={save} active/> : <Legacy/>);
})();
