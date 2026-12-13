// ISLES-HUD-AAA browser fixture: the production Isles mode, full screen, with an
// in-memory profile store. Used by scripts/qa-isles-hud-aaa-20261213.mjs.
import React from "react";
import { createRoot } from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";

const campaign = defaultSave("2026-12-13T12:00:00Z");
const hunter = islesHunterLoadoutV268(campaign), memory = new Map<string, string>();
const storage = {getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); }};
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={hunter} initialSeed={61330} readProfileStorage={() => storage} onExit={() => {}}/>);
