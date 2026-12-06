import { readFileSync } from "node:fs";
export const GAME_DATA = JSON.parse(readFileSync(new URL("./game-data.json", import.meta.url), "utf8"));
