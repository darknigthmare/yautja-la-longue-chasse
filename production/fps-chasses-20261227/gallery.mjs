/** Export the verified game frames as a self-contained, script-free gallery.
 * node production/fps-chasses-20261227/gallery.mjs path/to/gallery.html */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";

const output=process.argv[2];
assert.ok(output?.endsWith(".html"),"Indiquer un nouveau fichier .html");
const read=file=>readFileSync(new URL(file,import.meta.url));
const checks=JSON.parse(read("checks.json"));
const groups=[
  ["01  ·  Arsenal",[
    ["Fusil","arsenal/classic-burner-repos.webp","Burner au repos · La main gauche soutient le fût."],
    ["Tir","arsenal/classic-burner-tir.webp","Départ à 54 ms · Reflet sur le métal et recul dans l’axe."],
    ["Retour","arsenal/classic-burner-retour.webp","Retour à 310 ms · La chaleur du corps central persiste."],
    ["Commande","arsenal/classic-computer-action.webp","Canon d’épaule · Charge reportée sur le poignet."],
    ["Lames","arsenal/avp-wristblades-action.webp","À l’affût · Deux glissières au-dessus de la main fermée."],
    ["Soin","arsenal/feral-medicomp-action.webp","Médicomp · Les deux instruments se rejoignent."],
    ["Ahab","arsenal/classic-ahab-action.webp","Fusil d’Ahab · Prise déportée sous la culasse."],
    ["Filet","arsenal/classic-city-net-action.webp","Lance-filet · Retour du mécanisme après la détente."],
    ["Bouclier","arsenal/classic-shield-action.webp","Bouclier déployé · La garde ferme le côté gauche."],
  ]],
  ["02  ·  Prises",[
    ["Ouverture","mains/fusil-ouverture.webp","158 ms · Le poignet quitte la commande du canon."],
    ["Appui","mains/fusil-appui.webp","207 ms · Les doigts s’écartent pour recevoir le fusil."],
    ["Prise","mains/fusil-prise.webp","252 ms · Pouce et doigts longs se rapprochent."],
    ["Fermeture","mains/fusil-fermeture.webp","276 ms · Le poing se ferme avant la remontée du fusil."],
    ["Arc","mains/arc-garde.webp","Arc à l’affût · La corde rejoint la main de traction."],
    ["Capteur","mains/capteur-garde.webp","À l’affût · Le capteur repose dans la paume droite."],
    ["Lancer","mains/capteur-projection.webp","Projection du capteur · La main libre se referme."],
  ]],
  ["03  ·  Adversaires",[
    ["Affût","adversaires/fixe-approche-menace-bond.webp","Poste fixe · Approche, menace et bond."],
    ["Traque","adversaires/mobile-guet-alerte-impact.webp","Poursuite mobile · Guet, alerte et impact."],
    ["Abri","adversaires/iles-abri-decalage-impact.webp","Les Îles · Déplacement latéral et réaction à l’impact."],
    ["Duel","adversaires/iles-garde-esquive-impact.webp","Les Îles · Garde, esquive et déséquilibre."],
  ]],
  ["04  ·  Terrains",[
    ["Galerie","terrain/galerie.webp","Galerie · Piliers et franchissements."],
    ["Forge","terrain/forge.webp","Forge · Le passage entre les piliers demeure libre."],
    ["Jungle","terrain/canopee.webp","Canopée · Profondeur du couvert végétal."],
    ["Givre","terrain/descente.webp","Descente de la Reine · Piliers de glace fracturés."],
    ["Cinder","terrain/cinder.webp","Cinder-12 · Relief des dalles de basalte."],
    ["Grotte","terrain/grotte.webp","Les Îles · Lecture de la sortie sur la paroi."],
    ["Lave","terrain/lave.webp","Les Îles · Galerie volcanique."],
    ["Métro","terrain/metro.webp","Les Îles · Perspective souterraine."],
    ["Intérieur","terrain/interieur.webp","Les Îles · Point de retour dans un bâtiment."],
  ]],
  ["05  ·  Mémoires",[
    ["Appel","memoires/indice1-bureau-1-mobile.jpg","Première marque · Le porteur capte le signal de détresse."],
    ["Balise","memoires/indice3-portrait-1-fixe.jpg","Première marque · La balise émet seule."],
    ["Trois points","memoires/indice2-bureau-2-fixe.jpg","Deuxième marque · Le guetteur se retourne."],
    ["Embuscade","memoires/indice3-portrait-2-mobile.jpg","Deuxième marque · Le tir vient du pont."],
    ["Foyer","memoires/indice1-bureau-mouvement-reduit-3-mobile.jpg","Troisième marque · Premier circuit en mouvements réduits."],
    ["Purge","memoires/indice3-bureau-3-mobile.jpg","Troisième marque · Les trois foyers de la purge."],
  ]],
];
const pictures=[];
const esc=text=>text.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
const menu=groups.map(([group,items])=>{
  const choices=items.map(([label,name,caption])=>{
    const file=name, real=file.startsWith("memoires/");
    const bytes=read(file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),checks.images[file],file);
    const mime=file.endsWith(".webp")?"webp":file.endsWith(".jpg")?"jpeg":"png";
    const id="frame"+pictures.length;
    pictures.push({id,caption:esc(caption),tag:real?"Mission préparée":file.startsWith("terrain/")?"Décor isolé":"Rendu contrôlé",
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
figure{margin:0;display:none}figcaption{padding:0 0 14px}figcaption span{display:inline-block;color:#83dcce;margin-right:15px}img{width:100%;height:auto;display:block;background:#060b0c}
section{align-self:start;z-index:1;position:sticky;top:15px}img{max-height:calc(100vh - 180px);object-fit:contain;object-position:top center}
@media(max-width:800px){main{display:flex;flex-direction:column-reverse;gap:16px;padding:10px 3vw}section{width:100%;background:#090e10;top:0;padding:7px 0}
img{max-height:46vh;object-fit:contain}header{padding:10px 0}nav div{margin-bottom:10px}label{padding:11px 9px}figcaption{font-size:13px;padding:0 0 6px}}
${rules}
</style>
<header><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="5" r="4"/><circle cx="5" cy="23" r="4"/><circle cx="25" cy="23" r="4"/></svg>
<h1>La Longue Chasse</h1><span>FPS · ${pictures.length} vues</span></header>
<main><nav aria-label="Choisir la vue">${menu}</nav><section aria-live="polite">${views}</section></main></html>`;
writeFileSync(output,html,{flag:"wx"});
console.log(pictures.length,"vues dans",output);
