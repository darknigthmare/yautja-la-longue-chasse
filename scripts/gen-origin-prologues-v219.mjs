// V219 — extrait du classeur V6 (dialogues) les scènes Ox-M01 → Ox-M06 des voies O1 à O5.
// Usage : node scripts/gen-origin-prologues-v219.mjs  → app/game/data/originProloguesV219.json
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const dir = "app/game/data";
const scenes = new Map(), lines = [], choices = [];
for (const f of readdirSync(dir).filter(f => /^dialoguesV6-.*\.json$/.test(f))) {
  const d = JSON.parse(readFileSync(dir + "/" + f, "utf8"));
  for (const s of d.scenes ?? []) if (s && s.id) scenes.set(s.id, { ...scenes.get(s.id), ...s, ...(scenes.get(s.id)?.situation && !s.situation ? { situation: scenes.get(s.id).situation, participants: scenes.get(s.id).participants } : {}) });
  lines.push(...(d.lines ?? []));
  choices.push(...(d.choices ?? []));
}
const out = {};
for (const o of ["O1", "O2", "O3", "O4", "O5"]) for (let n = 1; n <= 6; n++) {
  const id = "D6-" + o + "-M0" + n, s = scenes.get(id);
  if (!s) throw new Error("scène absente " + id);
  out[o + "-M0" + n] = {
    title: s.title, participants: s.participants, situation: s.situation,
    lines: lines.filter(l => l.scene === id).sort((a, b) => a.order - b.order)
      .map(l => ({ phase: l.phase, choice: l.choice, speaker: l.speaker, text: l.text })),
    choices: choices.filter(c => c.scene === id).map(c => ({ id: c.choice, action: c.action, consequence: c.consequence })),
  };
}
writeFileSync(dir + "/originProloguesV219.json", JSON.stringify({ source: "classeur V6 · dialogues D6-Ox-M01..M06", scenes: out }, null, 1) + "\n");
console.log(Object.keys(out).length + " scènes");
