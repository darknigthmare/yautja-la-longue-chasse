/** Export the recorded game frames as a self-contained, script-free gallery.
 * Usage: node production/fps-immersion-20261212/gallery.mjs path/to/gallery.html */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";

const output=process.argv[2];
assert.ok(output?.endsWith(".html"),"Indiquer un nouveau fichier .html");
const read=file=>readFileSync(new URL(file,import.meta.url));
const hosts=JSON.parse(read("hosts/report.json"));
const checks=JSON.parse(read("checks.json"));
assert.equal(hosts.passed,true);
const groups=[
  ["Duels",[
    ["Champion","bosses/AME-I08-5.webp","Champion de la cour · Le corps se tourne au début du geste"],
    ["Face","bosses/AME-I08-2.webp","Champion de la cour · Fin de la préparation"],
    ["Dos","bosses/AME-I08-6.webp","Champion de la cour · Vue arrière"],
    ["Galeries","bosses/AME-P08-1.webp","Maître des tunnels · AME-P-M05"],
    ["Carrière","bosses/AME-I07-0.webp","Assaillant de carapace · AME-A-M03"],
    ["Régent","bosses/AME-I10-5.webp","Régent de la fosse · AME-A-M09"],
    ["Cendre","bosses/AME-P10-2.webp","Prétendant de cendre · AME-P-M10"],
    ["Bad Blood","bosses/boss-volcano-bad-blood-1.webp","Forge · Libellé de phase entre les colonnes du biomask"],
    ["Alpha","bosses/boss-ice-cryostalker-0.webp","Descente de la Reine · Alpha du troisième palier"],
    ["Vey","bosses/boss-jungle-vey-5.webp","Vey · Étude de pose sur terrain isolé"],
    ["Kost","isles-boss/kost-oblique.png","Les Îles · Kost de trois quarts"],
    ["Hale","isles-boss/hale-hunter.png","Les Îles · Hale dans sa première phase"],
  ]],
  ["Mains",[
    ["Jungle","hosts/prises.png","AME-P-M01 · Changer de prise, approcher la corniche et se soigner"],
    ["Celtic","hosts/tactile.png","Les Îles · Sélection tactile au poste fixe"],
    ["Ouverture","grips/classic-2-reach.png","Poignets en transition · Première ouverture"],
    ["Fermeture","grips/classic-4-clasp.png","Prise classique · Fermeture des doigts"],
    ["Feral","grips/feral-4-clasp.png","Feral · Reprise avant la remontée"],
  ]],
  ["Passages",[
    ["Seuil","bosses/gate-closed.webp","Galerie basse · Dalle libre et porte fermée"],
    ["Ouverture","bosses/gate-half.webp","Galerie basse · Dalle enfoncée et porte à mi-course"],
    ["Accès","bosses/gate-open.webp","Galerie basse · Passage dégagé"],
    ["Surface","terrain/surface.jpg","Relief de surface · Avant et après"],
    ["Parallaxe","terrain/parallax.jpg","Déplacement du regard et des plans latéraux"],
    ["Sous-sol","terrain/underground.jpg","Les Îles · Grotte, lave, métro et intérieur"],
  ]],
  ["Optiques",[
    ["Masques","masks/comparatif.webp","Guides et jauges selon le biomask · Valeurs de démonstration"],
    ["475 signes","masks/catalogue.webp","Signes et couleurs des 475 biomasks équipables"],
    ["Portrait","hosts/celtic-fixed-switch-controls.png","Celtic · Ordinateur de poignet et visée au poste fixe"],
    ["Commandes","masks/commandes.webp","Zones tactiles réservées · Données de démonstration"],
  ]],
  ["Soins et mémoire",[
    ["Médicomp","hosts/jungle-mobile-care-apply.png","Jungle en campagne · Application après une blessure"],
    ["Glyphe","rites/trophy-cue.png","Prise du drone · Premier signe du rite"],
    ["Réponse","rites/trophy-response-controls.png","Poste fixe · Réponse au geste sans déplacement"],
    ["Stèle","hosts/wolf-mobile-scan.png","Cinder-12 · Marque de clan scannée"],
    ["Souvenir","hosts/wolf-mobile-memory.png","Wolf · Fragment reconstitué pendant la pause"],
    ["Retour","hosts/wolf-mobile-return.png","Retour à la chasse au même endroit"],
  ]],
];
const pictures=[];
const esc=text=>text.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
const menu=groups.map(([group,items])=>{
  const choices=items.map(([label,name,caption])=>{
    const file=name, real=file.startsWith("hosts/");
    const bytes=read(file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),checks.images[file],file);
    const mime=file.endsWith(".webp")?"webp":file.endsWith(".jpg")?"jpeg":"png";
    const id="frame"+pictures.length;
    pictures.push({id,caption:esc(caption),tag:real?"En jeu":file.startsWith("rites/")?"Mission test":"Étude contrôlée",
      data:"data:image/"+mime+";base64,"+bytes.toString("base64")});
    return '<input type="radio" name="frame" id="'+id+'" '+(pictures.length===1?"checked":"")+'><label for="'+id+'">'+esc(label)+'</label>';
  });
  return "<div><b>"+group+"</b>"+choices.join("")+"</div>";
}).join("");
const rules=pictures.map(({id})=>"main:has(#"+id+":checked) #"+id+"-view{display:block}").join("\n");
const views=pictures.map(({id,caption,tag,data})=>'<figure id="'+id+'-view"><figcaption><span>'+tag+'</span>'+caption+
  '</figcaption><img loading="lazy" alt="'+caption+'" src="'+data+'"></figure>').join("");
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>La Longue Chasse · Immersion FPS</title>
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
section{align-self:start;position:sticky;top:15px}img{max-height:calc(100vh - 135px);object-fit:contain;object-position:top center}
@media(max-width:800px){main{display:flex;flex-direction:column-reverse;gap:16px;padding:10px 3vw}section{width:100%;background:#090e10;top:0;padding:7px 0}
img{max-height:46vh;object-fit:contain}header{padding:10px 0}nav div{margin-bottom:10px}label{padding:11px 9px}figcaption{font-size:13px;padding:0 0 6px}}
${rules}
</style>
<header><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="5" r="4"/><circle cx="5" cy="23" r="4"/><circle cx="25" cy="23" r="4"/></svg>
<h1>La Longue Chasse</h1><span>FPS · ${pictures.length} vues</span></header>
<main><nav aria-label="Choisir la vue">${menu}</nav><section aria-live="polite">${views}</section></main></html>`;
writeFileSync(output,html,{flag:"wx"});
console.log(pictures.length,"vues dans",output);
