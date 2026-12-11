#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { renderWorkbook } from "./lib/workbook-ooxml.mjs";
const args = process.argv.slice(2);
assert.ok(args.length === 0 || (args.length === 1 && args[0] === "--check"), "Usage: node scripts/build-bible-continuation-20261210.mjs [--check]");
const prefix = new URL("../production/BIBLE_CONTINUATION_20261210", import.meta.url);
const input = JSON.parse(await readFile(new URL(prefix + ".json"), "utf8"));
assert.equal(input.schemaVersion, 1);
assert.ok(input.lots.length > 0 && input.lots.length <= 10);
function parseBibleRegistry(source) {
  const rows = []; let row = [], field = "", quoted = false;
  source = source.replace(/^\uFEFF/, "");
  const finish = () => { row.push(field); if (row.some(value => value !== "")) rows.push(row); row = []; field = ""; };
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (char === '"') {
      if (quoted && source[index + 1] === '"') { field += '"'; index++; }
      else quoted = !quoted;
    } else if (!quoted && char === ",") { row.push(field); field = ""; }
    else if (!quoted && (char === "\n" || char === "\r")) { finish(); if (char === "\r" && source[index + 1] === "\n") index++; }
    else field += char;
  }
  if (quoted) throw new Error("Unclosed Bible CSV field");
  if (field !== "" || row.length) finish();
  const expected = ["task_id","system_id","priority","work","dependencies","acceptance","implementation_status","source_document"];
  if (JSON.stringify(rows.shift()) !== JSON.stringify(expected)) throw new Error("Unexpected Bible CSV headers");
  const seen = new Set();
  return rows.map(values => {
    if (values.length !== expected.length || !values[0] || seen.has(values[0])) throw new Error("Invalid or duplicate Bible CSV row");
    seen.add(values[0]);
    return Object.fromEntries(expected.map((key, index) => [key, values[index]]));
  });
}
const bibleRows = parseBibleRegistry(await readFile(new URL("../docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv", import.meta.url), "utf8"));
const columns = definitions => definitions.map(([key,label,width]) => ({key,label,width}));
const sheets = [
 {name:"Lots",title:"Lots de continuation",columns:columns([["id","Point",26],["priority","Priorité",10],["title","Lot",36],["state","État borné",29],["delivered","Livré",70],["verification","Vérification réelle",65],["remaining","Reste ouvert",75],["evidence","Preuve",64]]),rows:input.lots},
 {name:"Branches et PR",title:"Têtes GitHub examinées",columns:columns([["id","PR",10],["title","Chantier",65],["head","Tête observée",45],["state","État GitHub",15],["composition","Couverture de la composition",85]]),rows:input.sourcePRs},
 {name:"Portée",title:"Limites et sources",columns:columns([["id","Référence",26],["detail","Lecture du suivi",120]]),rows:[{id:"main",detail:input.mainCommit},{id:"Base d'intégration",detail:input.integrationBase},{id:"Portée",detail:input.scope},...input.limits.map((detail,i)=>({id:"Limite "+(i+1),detail}))]},
];
sheets.push({
 name:"Bible R7", title:"Registre cumulatif R7 de la Bible",
 columns:columns([["task_id","Point",25],["system_id","Système",14],["priority","Priorité",10],["work","Travail prévu",72],["dependencies","Dépendances",58],["acceptance","Acceptation",90],["implementation_status","État d’implémentation",29],["source_document","Document source",78]]),
 rows:bibleRows
});
const bytes = renderWorkbook({title:"Yautja · Continuation de la Bible",scope:input.scope,asOf:input.asOf,release:"Suite Bible 20261210",sheets},{
 applicationName:"Yautja · Suivi des lots",subtitle:"État au "+input.asOf+" · base "+input.integrationBase.slice(0,8),
 displayRow:(_sheet,row)=>row,styleValue:(_value,alternate)=>alternate?4:0,
 rowLinks:row=>row.url?[{key:"id",url:row.url,tooltip:"Ouvrir la PR"}]:[],
 maxRowHeight:300,fitToPage:true,compactInlineText:true
});
const output = new URL(prefix + ".xlsx");
if(args.includes("--check")) assert.deepEqual(await readFile(output), Buffer.from(bytes), "Le classeur diffère de son JSON");
else await writeFile(output,bytes);
console.log(JSON.stringify({result:args.includes("--check")?"PASS_REPRODUCIBLE_BYTES":"GENERATED",bytes:bytes.length,lots:input.lots.length,sourcePRs:input.sourcePRs.length,bibleTasks:bibleRows.length,sheets:sheets.length,sha256:createHash("sha256").update(bytes).digest("hex")}));
