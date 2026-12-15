import { writeFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const runtime = homeworldSceneSsrV78();
const { createDevSave, resolveDevDestination } = runtime.load("app/dev/destinations.ts");
const save = createDevSave(resolveDevDestination("dev-space-boarding"));
const html = runtime.render("app/game/SpaceBoardingV216.tsx", {
  mission: { kind: "interception", seed: 42, turn: 0, key: "preview" },
  hunter: { loadout: save.loadout, inventory: save.inventory, appearance: save.appearance,
    difficulty: save.settings.difficultyId, controlBindings: save.settings.controlBindings },
  suspended: false, onComplete() {}, onExit() {},
});
writeFileSync(process.argv[2] ?? "/tmp/arena.html", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Briefing du clan</title><body style="color:#dfe8ea;font:16px sans-serif">' + html + '</body></html>');
