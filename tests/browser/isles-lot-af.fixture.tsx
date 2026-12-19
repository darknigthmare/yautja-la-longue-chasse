// ISLES-LOT-AF browser fixture: the production Isles mode, full screen, with an in-memory profile store, as
// isles-hud-aaa.fixture.tsx; the hunter carries Wolf's two tools (lot AD) as his equipment. Used by
// scripts/qa-isles-lot-af-20261219.mjs.
import React from "react";
import { createRoot } from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";

const campaign = defaultSave("2026-12-19T12:00:00Z");
const base = islesHunterLoadoutV268(campaign), memory = new Map<string, string>();
const hunter = {...base, loadout: {...base.loadout, gearIds: ["wolf-trace-syringe", "wolf-cleaner"]}} as typeof base;
const storage = {getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); }};
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={hunter} initialSeed={61330} readProfileStorage={() => storage} onExit={() => {}}/>);
