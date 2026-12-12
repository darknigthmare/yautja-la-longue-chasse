/** Export the recorded game frames as a self-contained, script-free gallery.
 * Usage: node production/fps-trails-20261212/gallery.mjs path/to/gallery.html */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";

const output=process.argv[2];
assert.ok(output?.endsWith(".html"),"Indiquer un nouveau fichier .html");
const read=file=>readFileSync(new URL(file,import.meta.url));
const hosts=JSON.parse(read("hosts/report.json"));
const studies=JSON.parse(read("studies/report.json"));
assert.equal(hosts.passed,true);
const groups=[
  ["Traque",[
    ["Corniche","native-wolf-mobile-patrol","Patrouille de la corniche · AME-P-M01 · FPS mobile"],
    ["Wolf","fouets-portrait","Wolf · Les Îles · Poste fixe et commandes tactiles"],
    ["Wolf et Oni","fouets-paysage","Comparaison des gestes de Wolf et d’Oni · Chasse et Îles"],
    ["Oni","native-oni-fixed-peak","Oni · AME-P-M01 · Poste fixe"],
    ["Oni aux Îles","isles-oni-mobile-peak","Oni · Les Îles · FPS mobile"],
  ]],
  ["Épaule",[
    ["Quatre bras","supports-paysage","Jungle, Wolf, Celtic et Chopper · Repos et déploiement"],
    ["Scar","supports-portrait","Scar · Les Îles · Poste fixe et commandes tactiles"],
    ["Wolf aux Îles","isles-arm-wolf-mobile-peak","Bras articulé de Wolf · Les Îles · FPS mobile"],
  ]],
  ["Orientations",[
    ["Éclaireur","AME-P01"],["Sentinelle","AME-P02"],["Récupérateur","AME-P03"],["Guetteur","AME-P06"],
    ["Drone","xeno-drone"],["Prétorien","xeno-praetorian"],["Drone errant","common--wandering-xeno-drone"],
    ["Tique","common--spore-tick"],["Patrouille","common--colonial-patrol"],
  ].map(([label,file])=>[label,file,label+" · Trois quarts à gauche, face au centre, dos à droite"])],
  ["Mains",[
    ["Pluie","pluie"],["Sang réduit","filtre"],["Neige","neige"],["Sable","sable"],["Cendres","cendres"],["Brume","brume"],
  ].map(([label,key])=>[label,"mains-"+key,label+" · Effets de surface sur les mains"])],
];
const pictures=[];
const esc=text=>text.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
const menu=groups.map(([group,items],section)=>{
  const choices=items.map(([label,name,caption])=>{
    const real=section<2,file=name+(real?".png":".webp"),folder=real?"hosts/":"studies/";
    const sample=(real?[...hosts.captures,...hosts.comparison.sheets]:studies.results).find(s=>s.file===file);
    const bytes=read(folder+file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),sample.sha256);
    const id="frame"+pictures.length;
    pictures.push({id,caption:esc(caption),tag:real?"En jeu":"Étude contrôlée",
      data:"data:image/"+(real?"png":"webp")+";base64,"+bytes.toString("base64")});
    return '<input type="radio" name="frame" id="'+id+'" '+(pictures.length===1?"checked":"")+'><label for="'+id+'">'+esc(label)+'</label>';
  });
  return "<div><b>"+group+"</b>"+choices.join("")+"</div>";
}).join("");
const rules=pictures.map(({id})=>"main:has(#"+id+":checked) #"+id+"-view{display:block}").join("\n");
const views=pictures.map(({id,caption,tag,data})=>'<figure id="'+id+'-view"><figcaption><span>'+tag+'</span>'+caption+
  '</figcaption><img loading="lazy" alt="'+caption+'" src="'+data+'"></figure>').join("");
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>La Longue Chasse · Vues FPS</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1640px;background:#090e10;color:#e3e7e5;font:15px/1.45 system-ui,sans-serif}
header{margin:0 3vw;padding:20px 0;border-bottom:1px solid #354442;display:flex;align-items:center;gap:15px}
h1{font-size:clamp(17px,2.4vw,27px);font-weight:550;margin:0}header span{margin-left:auto}
svg{width:29px;height:29px;fill:#ff604c}span,b{color:#d7ac74;font:600 12px/1.5 monospace;text-transform:uppercase;letter-spacing:1px}
main{display:grid;grid-template-columns:246px minmax(0,1fr);gap:24px;padding:20px 3vw}
nav div{margin-bottom:19px}b{display:block;margin-bottom:6px}label{cursor:pointer;display:inline-block;padding:8px 11px;background:#182325;margin:2px;border-radius:4px;font-size:14px}
label:hover{background:#304044}input{position:absolute;opacity:0;width:1px;height:1px}
input:checked+label{background:#dfbf90;color:#121615}input:focus-visible+label{outline:2px solid #74f5ff;outline-offset:2px}
figure{margin:0;display:none}figcaption{padding:0 0 14px}figcaption span{display:inline-block;color:#83dcce;margin-right:15px}img{width:100%;height:auto;display:block}
section{align-self:start;position:sticky;top:15px}
@media(max-width:800px){main{display:flex;flex-direction:column-reverse;gap:16px;padding:10px 3vw}section{width:100%;background:#090e10;top:0;padding:7px 0}
img{max-height:46vh;object-fit:contain}header{padding:10px 0}nav div{margin-bottom:10px}label{padding:11px 9px}figcaption{font-size:13px;padding:0 0 6px}}
${rules}
</style>
<header><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="5" r="4"/><circle cx="5" cy="23" r="4"/><circle cx="25" cy="23" r="4"/></svg>
<h1>La Longue Chasse</h1><span>FPS · ${pictures.length} vues</span></header>
<main><nav aria-label="Choisir la vue">${menu}</nav><section aria-live="polite">${views}</section></main></html>`;
writeFileSync(output,html,{flag:"wx"});
console.log(pictures.length,"vues dans",output);
