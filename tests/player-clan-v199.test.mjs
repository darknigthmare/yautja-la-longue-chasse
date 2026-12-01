import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ORIGIN_CLAN_IDS_V199, CLAN_RECOGNITION_RANK_V199, originClanIdV199, progressFromSaveV196,
  validateAssembliesV188, normalizeAssembliesV188, unlockHintV199, MASK_ATTACHMENTS_V188,
} from "../app/game/hunterAssembliesV188.ts";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const codes = (a, p) => validateAssembliesV188(a, p).map(i => i.code);

test("V199 : les 15 clans d'origine sont ceux du classeur V6 (TROPHY_EXCHANGE_CLANS_V147)", () => {
  const source = read("app/game/systems/trophyUsagesV147.ts");
  const ids = [...source.matchAll(/\{ id: "(CL\d+)", name: "[^"]+" \}/g)].map(m => m[1]);
  assert.deepEqual([...ORIGIN_CLAN_IDS_V199], ids);
  assert.equal(ORIGIN_CLAN_IDS_V199.length, 15);
  assert.match(read("docs/campagne/BIBLE_DE_CAMPAGNE.md"), /Le clan d'origine est tiré au hasard parmi les 15 clans/);
});

test("V199 : tirage déterministe, stable pour une même campagne, réparti sur plusieurs clans", () => {
  const a = originClanIdV199("2026-11-30T10:00:00.000Z");
  assert.equal(originClanIdV199("2026-11-30T10:00:00.000Z"), a);
  assert.ok(ORIGIN_CLAN_IDS_V199.includes(a));
  const seen = new Set();
  for (let d = 1; d <= 60; d++) seen.add(originClanIdV199(`2026-10-${String((d % 28) + 1).padStart(2, "0")}T0${d % 10}:00:00.000Z`));
  assert.ok(seen.size >= 8, "au moins 8 clans distincts sur 60 campagnes : " + seen.size);
});

test("V199 : le clan n'est transmis à la forge qu'après le rite Blooded", () => {
  const base = { createdAt: "2026-11-30T10:00:00.000Z", trophies: [] };
  assert.equal(CLAN_RECOGNITION_RANK_V199, 2);
  assert.equal(progressFromSaveV196({ ...base, profile: { rankId: "young-blood" } }).clanId, undefined);
  assert.equal(progressFromSaveV196({ ...base, profile: { rankId: "blooded" } }).clanId, originClanIdV199(base.createdAt));
  assert.equal(progressFromSaveV196({ ...base, profile: { rankId: "blooded", acquiredRankIdV166: "elder" } }).clanId, originClanIdV199(base.createdAt));
  assert.equal(progressFromSaveV196({ trophies: [], profile: { rankId: "elite" } }).clanId, undefined, "sans date de création, aucun clan inventé");
});

test("V199 : le bandeau de crête du clan se débloque au rite Blooded et ne masque pas le tri-laser", () => {
  const band = MASK_ATTACHMENTS_V188.find(d => d.id === "clan-crest-band");
  assert.ok(band && band.blocksLaser === false && band.sockets.includes("crest"));
  const choice = { maskAttachments: [{ attachmentId: "clan-crest-band", socket: "crest" }] };
  const young = progressFromSaveV196({ createdAt: "2026-11-30T10:00:00.000Z", trophies: [], profile: { rankId: "young-blood" } });
  const blooded = progressFromSaveV196({ createdAt: "2026-11-30T10:00:00.000Z", trophies: [], profile: { rankId: "blooded" } });
  assert.ok(codes(choice, young).includes("mask-locked"));
  assert.deepEqual(codes(choice, blooded), []);
  assert.deepEqual(normalizeAssembliesV188(choice, blooded), choice);
  // La plaque pleine reste refusée par la règle V188 §5 (elle masquerait le tri-laser).
  assert.ok(codes({ maskAttachments: [{ attachmentId: "crest-plate", socket: "crest" }] }, blooded).includes("mask-blocks-laser"));
});

test("V199 : la forge explique la condition d'une accroche verrouillée", () => {
  assert.equal(unlockHintV199({ type: "clan", clanId: "any" }), "reconnaissance par ton clan d'origine (rite Blooded)");
  assert.equal(unlockHintV199({ type: "rank-at-least", rank: 3 }), "rang requis : Elite");
  assert.equal(unlockHintV199({ type: "trophy-of", species: "xenomorph", count: 1 }), "1 trophée(s) : Xénomorphe");
  assert.match(read("app/game/HunterAssembliesForgeV188.tsx"), /title=\{locked \? unlockHintV199\(d\.unlock\) : undefined\}/);
});
