"use client";

import ClanWarRts25dV234 from "../../game/ClanWarRts25dV234";
import { DEFAULT_WAR_RULES_V6 } from "../../game/systems/clanWarBibleV6";

export default function ClanWarRtsPage() {
  return <main style={{ minHeight: "100dvh", padding: 0, background: "#0c1912" }}>
    <ClanWarRts25dV234 rules={DEFAULT_WAR_RULES_V6} standalone onClose={() => { window.location.href = "/"; }} />
  </main>;
}
