#!/usr/bin/env node
/* Reproducible generator for the V179 PHG production prompt packs.
 * Reads the machine-readable manifest only; never creates images or changes
 * existing sprites, rig registrations, save state, or atlas validation.
 *
 * node scripts/build-phg-sprite-prompt-pack-v179.mjs --check
 * node scripts/build-phg-sprite-prompt-pack-v179.mjs --write
 * node scripts/build-phg-sprite-prompt-pack-v179.mjs --id phg-body-scout-f
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)),"..");
const docsRoot = join(root,"docs/customization/phg-v179");
const manifestPath = join(docsRoot,"PHG_SPRITE_PROMPT_MANIFEST_V179.json");
const filenameByKind = {
  body:"PROMPTS_CORPS_V179.md",
  slot:"PROMPTS_PIECES_V179.md",
  cosmetic:"PROMPTS_COSMETIQUES_V179.md",
  effect:"PROMPTS_ARMES_VFX_V179.md",
};

function renderDocument(kind, manifest) {
  const names={
    body:{title:"Corps et personnages PHG",subtitle:"Morphologie, tête nue, équipements et animations par classe"},
    slot:{title:"Pièces modulaires et personnalisation",subtitle:"Masques, gauntlets, Medicomp, prothèses, armures et segments de rig"},
    cosmetic:{title:"Variantes cosmétiques officielles PHG",subtitle:"Formes, teintes, peintures et différences de catégorie"},
    effect:{title:"Armes, équipements et VFX détachés",subtitle:"Armes, projectiles, déploiements et effets indépendants"},
  };
  const group=names[kind];
  if(!group)throw new Error("Unknown production prompt kind "+kind);
  const items=manifest.records.filter(record=>record.kind===kind);
  const root="docs/customization/phg-v179";
  const heading=[
    "# V179 — "+group.title,
    "",
    "> "+group.subtitle+" — **prompts, pas sprites livrés**. Les références visuelles multi-angles ne sont pas encore capturées. La fidélité 1:1 est l'objectif de contrôle, **pas une validation actuelle**.",
    "",
    "**Généré depuis :** ["+manifest.sourceRegistry+"](../../../app/game/phgCustomizationReferencesV177.ts) et [`PHG_SPRITE_PROMPT_MANIFEST_V179.json`](PHG_SPRITE_PROMPT_MANIFEST_V179.json). **Date :** "+manifest.generatedDate+".",
    "",
    "## Contrat commun",
    "",
    "Les prompts incluent un cahier des charges partagé (master PNG transparent 1024×1536 quand le personnage tient dans un rig 256×384, pièces mobiles/masques de zone séparés, VUES réelles, SHA-256, pivots, validation humaine). Chaque prompt doit être utilisé avec captures officielles classées par ID et sans inventer de détails si une vue manque.",
    "",
    "Un fichier = un sprite / calque / vue / pose / frame. Les sorties master ne sont jamais assimilées aux assets originaux du jeu PHG. Les sprites ne sont installés qu'après contrôle alpha, proportions, rig, classes, vues et identités visuelles.",
    "",
    "## Index des "+items.length+" fiches",
    "",
    ...items.map((x,i)=>`${String(i+1).padStart(2,"0")}. **${x.name}** — \`${x.id}\` · ${x.priority} · ${x.sourceBasis}`),
    "",
    "---",
  ];
  for(const [i,item] of items.entries()){
    const fileBase=`art-source/phg-v179/${item.kind}/${item.subjectId}/{view}/{pose}/{part}-{frame}.png`;
    heading.push(
      "",
      `## ${String(i+1).padStart(2,"0")} — ${item.name} (\`${item.id}\`)`,
      "",
      `**Priorité :** ${item.priority}. **Statut art :** \`${item.artStatus}\`. **Fidélité certifiée :** non. **Visuels de référence multi-angles :** à capturer.`,
      "",
      `**Source officielle / de départ :** ${item.sourceUrl}`,
      "",
      `**Couverture visée :** ${item.views.join(" · ")}. ${item.sourceBasis}.`,
      "",
      `**Calques distincts :** ${(item.layers??[]).join(" · ")}.`,
      "",
      `**Chemin de production suggéré :** \`${fileBase}\``,
      "",
      `**Commentaire d'audit :** ${item.sourceNote}`,
      "",
      "### Prompt principal à copier",
      "",
      "```text",
      item.prompt,
      "```",
      "",
      "### Vérifications pour admettre le sprite",
      "",
      ...(item.qa??[]).map(q=>`- ${q}`),
      "- Captures des vues sources enregistrées et vérifiées. Les rendus non examinés gardent le statut `draft`.",
    );
  }
  heading.push("","\n---\n","**Fermeture du lot :** attester chaque asset avec source, angle, pivot, alpha, hash SHA-256 et preuve de rendu effectif en Forge, Homeworld, HuntCanvas et The PIT. Un prompt créé n'implique aucune livraison graphique.","");
  return heading.join("\n").replace(/\n{4,}/g,"\n\n\n");
}

function renderJsonl(manifest) {
  return manifest.records.map(r=>JSON.stringify({
    id:r.id,name:r.name,priority:r.priority,kind:r.kind,subjectId:r.subjectId,sourceUrl:r.sourceUrl,
    requiredViews:r.views,requiredLayers:r.layers,prompt:r.prompt,
    outputTemplate:`art-source/phg-v179/${r.kind}/${r.subjectId}/{view}/{pose}/{part}-{frame}.png`,
    screenshotEvidence:"required",status:"draft",visualCertification1to1:false
  })).join("\\n")+"\\n";
}

async function main() {
  const mode = process.argv.includes("--write") ? "write" : "check";
  const manifest = JSON.parse(await readFile(manifestPath,"utf8"));
  if (manifest.schemaVersion !== 1 || manifest.edition !== "V179" || !Array.isArray(manifest.records)) throw new Error("Unexpected manifest schema");
  const idIndex = process.argv.indexOf("--id");
  if(idIndex!==-1){
    const id = process.argv[idIndex+1];
    const item = manifest.records.find(x=>x.id===id);
    if(!item) throw new Error("Unknown prompt id: "+id);
    process.stdout.write(item.prompt+"\\n");
    return;
  }
  if(process.argv.includes("--list")){
    for(const item of manifest.records) process.stdout.write(item.id+" | "+item.priority+" | "+item.name+"\\n");
    return;
  }
  const unique = new Set(manifest.records.map(x=>x.id));
  if (unique.size!==manifest.records.length || manifest.counts.total!==manifest.records.length) throw new Error("Bad/duplicated prompt IDs");
  const queuePath=join(docsRoot,"PHG_SPRITE_PROMPTS_V179.jsonl");
  const queue=renderJsonl(manifest);
  if(mode==="write") await writeFile(queuePath,queue,"utf8");
  else if((await readFile(queuePath,"utf8"))!==queue)throw new Error("JSONL output is out of sync");
  for(const [kind,file] of Object.entries(filenameByKind)) {
    const count=manifest.records.filter(x=>x.kind===kind).length;
    if(count!==manifest.counts[kind])throw new Error(kind+" count mismatch");
    const expected=renderDocument(kind,manifest);
    const target=join(docsRoot,file);
    if(mode==="write"){
      await writeFile(target,expected,"utf8");
      process.stdout.write("WROTE "+file+" ("+count+" prompts)\n");
    }else{
      const actual=await readFile(target,"utf8");
      if(actual!==expected)throw new Error("Generated prompt markdown is out of sync: "+file);
      process.stdout.write("OK "+file+" ("+count+" prompts)\n");
    }
  }
}
main().catch(error=>{console.error(error); process.exitCode=1;});
