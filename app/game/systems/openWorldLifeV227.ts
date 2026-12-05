/**
 * V227 · Zones vivantes du monde ouvert : lieux (POI), habitants et voyageurs, prédateurs et menaces,
 * pensés par région (écologie et clans de la bible, « Les 10 régions du monde natal » ; faune des
 * régions V68). Règle de conception : peu d'ennemis, chacun lisible et à sa place (ex. le Désert de Verre
 * n'aligne pas des dizaines d'ennemis mais deux ou trois grands fouisseurs qui jaillissent du sable après
 * un tremblement). Noms, nombres, comportements et valeurs : « proposé ».
 */
import type { HomeworldRegionIdV68 } from "./homeworldRegionsV68";

export type LifeBehaviorV227 = "burrow" | "ambush" | "pack" | "dive" | "submerged" | "camp" | "surge" | "herd-guard";
export type LifeTierV229 = "commun" | "meute" | "élite" | "nommé";
export interface LifeEnemyV227 {
  id: string; region: HomeworldRegionIdV68; label: string; behavior: LifeBehaviorV227;
  /** V229 : niveau de zone (plus haut près des portes, loin de la capitale), rang, butin, trophée, capture, réapparition. */
  level?: number; tier?: LifeTierV229; materials?: string[]; capturable?: boolean; respawn?: number;
  /** Position relative à la porte de région, vers la capitale (f = 0 porte, 1 capitale) et décalage latéral. */
  at: { f: number; side: number }; count: number; hp: number; damage: number; speed: number; aggro: number;
  warning: string; tell: number;
}
export interface LifePoiV227 { id: string; region: HomeworldRegionIdV68; kind: "camp" | "sanctuaire" | "cache" | "village" | "vigie"; label: string; at: { f: number; side: number }; line: string }
export interface LifeNpcV227 { id: string; region: HomeworldRegionIdV68; label: string; line: string }

const E = (id: string, region: HomeworldRegionIdV68, label: string, behavior: LifeBehaviorV227, f: number, side: number, count: number, hp: number, damage: number, speed: number, aggro: number, warning: string, tell = 90, capturable = true): LifeEnemyV227 =>
  ({ id, region, label, behavior, at: { f, side }, count, hp, damage, speed, aggro, warning, tell, capturable });
export const LIFE_ENEMIES_V227: readonly LifeEnemyV227[] = Object.freeze([
  E("verre-fouisseur-1", "glass-desert", "Grand fouisseur du verre", "burrow", .18, 600, 1, 220, 18, 150, 420, "Le sable vibre sous toi : quelque chose remonte."),
  E("verre-fouisseur-2", "glass-desert", "Grand fouisseur du verre", "burrow", .32, -700, 1, 220, 18, 150, 420, "Le sable vibre sous toi : quelque chose remonte."),
  E("verre-fouisseur-3", "glass-desert", "Matrone fouisseuse", "burrow", .08, -200, 1, 320, 24, 130, 380, "Une dune entière se soulève.", 120),
  E("cendre-charognards", "ash-marches", "Charognards des cendres", "pack", .1, 300, 3, 60, 7, 210, 520, "Des cris rauques au-dessus des coulées."),
  E("cendre-brouteur", "ash-marches", "Brouteur cuirassé dominant", "herd-guard", .14, -450, 1, 260, 20, 140, 260, "Le mâle dominant gratte le sol et baisse les cornes."),
  E("piliers-traqueur-1", "pillar-jungle", "Traqueur des piliers", "ambush", .2, 400, 1, 140, 16, 230, 300, "Une branche craque juste au-dessus."),
  E("piliers-traqueur-2", "pillar-jungle", "Traqueur des piliers", "ambush", .36, -450, 1, 140, 16, 230, 300, "Une branche craque juste au-dessus."),
  E("marais-carapace", "luminous-marshes", "Grande carapace des marais", "submerged", .2, 300, 1, 240, 20, 110, 320, "Les lueurs de l’eau s’éteignent d’un coup."),
  E("marais-sangsues", "luminous-marshes", "Nuée de sangsues lumineuses", "pack", .34, -400, 4, 25, 4, 160, 380, "L’eau se met à briller autour de toi."),
  E("orages-planeur", "storm-chain", "Planeur des crêtes", "dive", .2, 0, 2, 90, 14, 260, 560, "Une ombre passe entre deux éclairs."),
  E("rivage-carapace", "leviathan-coast", "Carapace du rivage", "herd-guard", .22, 350, 1, 260, 18, 120, 260, "La carapace se dresse et claque des pinces."),
  E("rivage-houle", "leviathan-coast", "Houle du léviathan", "surge", .06, -300, 1, 9999, 22, 0, 500, "La mer se retire d’un coup.", 150, false),
  E("givre-meute", "cold-crown", "Meute de pisteurs des neiges", "pack", .25, 400, 3, 70, 8, 220, 520, "Des hurlements dans le blizzard."),
  E("thermes-ver", "thermal-caves", "Ver thermique", "burrow", .08, 300, 1, 180, 16, 140, 360, "Un geyser fuse hors de son rythme."),
  // Ce filet alimente une réserve de faune : il ne transforme pas les Yautja du camp en spécimens.
  E("ruines-badbloods", "first-city-ruins", "Camp de Bad Bloods", "camp", .3, -700, 2, 120, 15, 200, 480, "Des trophées volés pendent aux colonnes : un camp de renégats.", 90, false),
  E("reserve-echappe", "forbidden-reserve", "Spécimen échappé du confinement", "ambush", .25, 0, 1, 260, 24, 240, 360, "Les balises du confinement clignotent en rouge."),
]);

// ——— V229 · Bestiaire régional et camps de réapparition (densité de monde partagé, côté PNJ) ———
/**
 * Pour chaque région : une espèce commune, une meute, une élite et une bête nommée (rare, unique au
 * registre des trophées). Ce sont des créatures du monde natal (aucune espèce de film) ; tout est proposé.
 * Règle du code : la proie doit pouvoir se défendre — aucune bête inoffensive n'est listée comme ennemie.
 */
interface SpeciesV229 { key: string; label: string; behavior: LifeBehaviorV227; tier: LifeTierV229; count: number; hp: number; damage: number; speed: number; aggro: number; warning: string; materials: string[]; capturable: boolean }
const S = (key: string, label: string, behavior: LifeBehaviorV227, tier: LifeTierV229, count: number, hp: number, damage: number, speed: number, aggro: number, warning: string, materials: string[], capturable = tier !== "nommé"): SpeciesV229 =>
  ({ key, label, behavior, tier, count, hp, damage, speed, aggro, warning, materials, capturable });
export const BESTIARY_V229: Readonly<Record<HomeworldRegionIdV68, SpeciesV229[]>> = Object.freeze({
  "glass-desert": [S("rampeur-verre", "Rampeur de verre", "burrow", "commun", 1, 90, 9, 170, 300, "Une ride court sous le sable.", ["écailles de verre", "os"]),
    S("scorpe-dunes", "Scorpes des dunes", "pack", "meute", 3, 45, 6, 200, 380, "Des cliquetis montent des dunes.", ["chitine", "dard"]),
    S("fouisseur-ancien", "Fouisseur ancien", "burrow", "élite", 1, 360, 22, 140, 420, "Le désert entier gronde.", ["crâne", "mâchoire", "écailles de verre"]),
    S("reine-des-sables", "Vhel-sakh, reine des sables", "burrow", "nommé", 1, 700, 30, 150, 460, "Les citernes se vident d’un coup : elle remonte.", ["crâne", "dents de reine"])],
  "ash-marches": [S("charognard-cendre", "Charognard des cendres", "pack", "meute", 3, 55, 7, 210, 480, "Des cris rauques au-dessus des coulées.", ["plumes de cendre", "os"]),
    S("salamandre-basalte", "Salamandre de basalte", "ambush", "commun", 1, 110, 12, 180, 280, "Une roche se met à respirer.", ["peau ignifuge", "os"]),
    S("brouteur-furieux", "Brouteur cuirassé furieux", "herd-guard", "élite", 1, 320, 22, 150, 300, "Le mâle baisse les cornes.", ["cornes", "plaques dorsales", "crâne"]),
    S("seigneur-coulees", "Ash’gor, seigneur des coulées", "camp", "nommé", 1, 650, 28, 170, 500, "La lave s’ouvre sur une silhouette cornue.", ["crâne", "cornes noires"])],
  "pillar-jungle": [S("traqueur-piliers", "Traqueur des piliers", "ambush", "commun", 1, 140, 16, 230, 300, "Une branche craque juste au-dessus.", ["crocs", "peau tachetée"]),
    S("lianes-vivantes", "Vipères des lianes", "pack", "meute", 3, 40, 6, 190, 300, "Les lianes se mettent à onduler.", ["venin", "écailles"]),
    S("traqueur-alpha", "Traqueur alpha", "ambush", "élite", 1, 340, 24, 250, 340, "Le silence tombe sur la canopée.", ["crâne", "crocs"]),
    S("dhu-saal", "Dhu’saal, l’ombre des piliers", "ambush", "nommé", 1, 620, 30, 260, 380, "Les Gardiens ont gravé son nom sur trois piliers.", ["crâne", "griffes noires"])],
  "luminous-marshes": [S("sangsues", "Nuée de sangsues lumineuses", "pack", "meute", 4, 25, 4, 160, 380, "L’eau se met à briller autour de toi.", ["glande lumineuse"]),
    S("carapace-marais", "Carapace des marais", "submerged", "commun", 1, 200, 16, 110, 300, "Les lueurs de l’eau s’éteignent.", ["carapace", "os"]),
    S("mere-carapace", "Mère-carapace", "submerged", "élite", 1, 420, 22, 100, 340, "Une île de lumière s’éteint et se soulève.", ["crâne", "carapace"]),
    S("neth-yra", "Neth-yra, la lanterne noire", "submerged", "nommé", 1, 640, 28, 120, 380, "Toutes les lanternes de la Confluence s’éteignent.", ["crâne", "glande lumineuse"])],
  "storm-chain": [S("planeur-cretes", "Planeur des crêtes", "dive", "commun", 1, 90, 14, 260, 520, "Une ombre passe entre deux éclairs.", ["membranes", "os creux"]),
    S("griffons-orage", "Griffes d’orage", "pack", "meute", 3, 50, 7, 230, 460, "Des sifflements tournent au-dessus du col.", ["plumes chargées"]),
    S("planeur-roi", "Planeur roi", "dive", "élite", 1, 330, 24, 270, 560, "La foudre semble le suivre.", ["crâne", "membranes"]),
    S("krav-ul", "Krav’ul, le briseur de tours", "dive", "nommé", 1, 600, 30, 280, 600, "Les Tours du Vent sonnent l’alerte.", ["crâne", "aile foudroyée"])],
  "leviathan-coast": [S("crabes-rivage", "Crabes du rivage", "pack", "meute", 3, 60, 6, 150, 300, "Le sable claque de pinces.", ["chitine"]),
    S("carapace-rivage", "Carapace du rivage", "herd-guard", "commun", 1, 240, 16, 120, 260, "La carapace se dresse et claque des pinces.", ["carapace", "pinces"]),
    S("leviathan-juvenile", "Jeune léviathan échoué", "surge", "élite", 1, 9999, 22, 0, 480, "La mer se retire d’un coup.", ["fanons"], false),
    S("thal-meq", "Thal-meq, le dos-de-récif", "herd-guard", "nommé", 1, 700, 30, 110, 320, "Un récif se lève et marche.", ["crâne", "carapace de récif"])],
  "cold-crown": [S("pisteurs-neige", "Pisteurs des neiges", "pack", "meute", 3, 70, 8, 220, 520, "Des hurlements dans le blizzard.", ["fourrure", "crocs"]),
    S("ours-givre", "Fouisseur de givre", "burrow", "commun", 1, 180, 15, 150, 300, "La glace craque en étoile.", ["fourrure", "griffes"]),
    S("meneuse-meute", "Meneuse de meute", "pack", "élite", 1, 300, 20, 240, 560, "Un hurlement plus grave que les autres.", ["crâne", "fourrure blanche"]),
    S("ysk-aru", "Ysk’aru, la dent du givre", "ambush", "nommé", 1, 640, 30, 230, 400, "Les Feux Bas vacillent sans vent.", ["crâne", "croc de givre"])],
  "thermal-caves": [S("vers-thermiques", "Ver thermique", "burrow", "commun", 1, 160, 15, 140, 340, "Un geyser fuse hors de son rythme.", ["peau thermique", "os"]),
    S("rongeurs-soufre", "Rongeurs de soufre", "pack", "meute", 4, 30, 5, 200, 320, "Des yeux jaunes dans la vapeur.", ["dents", "glande de soufre"]),
    S("ver-matriarche", "Ver matriarche", "burrow", "élite", 1, 380, 22, 130, 380, "Toutes les sources bouillonnent ensemble.", ["crâne", "anneaux de chitine"]),
    S("ghur-eth", "Ghur’eth, la gorge de forge", "burrow", "nommé", 1, 660, 30, 140, 420, "Les Artisans ferment leurs portes.", ["crâne", "cœur de braise"])],
  "first-city-ruins": [S("rodeurs-ruines", "Rôdeurs des ruines", "ambush", "commun", 1, 110, 12, 210, 300, "Une pierre roule seule.", ["peau", "griffes"]),
    S("bad-bloods", "Bad Bloods renégats", "camp", "meute", 2, 120, 15, 200, 480, "Des trophées volés pendent aux colonnes.", ["armes volées"], false),
    S("chef-renegat", "Chef renégat", "camp", "élite", 1, 360, 24, 200, 500, "Un renégat porte les masques de trois clans.", ["masque volé"], false),
    S("oth-kesar", "Oth’kesar, le gardien de pierre", "herd-guard", "nommé", 1, 700, 30, 110, 320, "Les Pierres Levées tremblent.", ["crâne", "plaques de pierre"])],
  "forbidden-reserve": [S("specimen", "Spécimen échappé", "ambush", "commun", 1, 220, 22, 240, 340, "Les balises passent au rouge.", ["chitine", "os"], true),
    S("meute-confinement", "Meute du confinement", "pack", "meute", 3, 80, 9, 230, 460, "Plusieurs balises s’éteignent à la suite.", ["chitine"]),
    S("specimen-alpha", "Spécimen alpha", "ambush", "élite", 1, 420, 26, 250, 380, "Les Gardiens sonnent la retraite.", ["crâne", "chitine"]),
    S("zhar-vos", "Zhar’vos, l’ancien captif", "ambush", "nommé", 1, 720, 32, 260, 420, "Le Seuil du Confinement s’est ouvert de l’intérieur.", ["crâne", "griffes anciennes"])],
});
/** Camps : 3 bandes (près de la porte, mi-chemin, vers la capitale), niveau décroissant vers la capitale. */
function spawnCamps(): LifeEnemyV227[] {
  const out: LifeEnemyV227[] = [];
  for (const [region, species] of Object.entries(BESTIARY_V229) as [HomeworldRegionIdV68, SpeciesV229[]][]) {
    // Les Ruines de la Première Cité bordent la capitale : seulement leur camp écrit et leur bête nommée.
    const bands = region === "first-city-ruins" ? [] : [{ f: .06, lvl: 10 }, { f: .2, lvl: 7 }, { f: .36, lvl: 4 }];
    bands.forEach((b, bi) => [-1300, -850, 850, 1300].forEach((side, si) => {
      const sp = species[(bi + si) % 3];  // commun, meute, élite (l'élite seulement loin de la capitale)
      const pick = sp.tier === "élite" && bi === 2 ? species[0] : sp;
      out.push({ id: "camp-" + region + "-" + bi + "-" + si, region, label: pick.label, behavior: pick.behavior, at: { f: b.f + si * .012, side },
        count: pick.count, hp: pick.hp + b.lvl * 8, damage: pick.damage + Math.floor(b.lvl / 2), speed: pick.speed, aggro: pick.aggro,
        warning: pick.warning, tell: 75, level: b.lvl + (pick.tier === "élite" ? 2 : 0), tier: pick.tier, materials: pick.materials,
        capturable: pick.capturable, respawn: pick.tier === "élite" ? 60 * 600 : 60 * 180 });
    }));
    const named = species[3];
    out.push({ id: "nomme-" + named.key, region, label: named.label, behavior: named.behavior, at: { f: .03, side: 1400 }, count: 1, hp: named.hp,
      damage: named.damage, speed: named.speed, aggro: named.aggro, warning: named.warning, tell: 120, level: 14, tier: "nommé",
      materials: named.materials, capturable: false, respawn: 60 * 1800 });
  }
  return out;
}
export const SPAWN_CAMPS_V229: readonly LifeEnemyV227[] = Object.freeze(spawnCamps());
/** Patrouilles de guerriers des clans régionaux : elles chassent les mêmes menaces (alliés PNJ). */
export const CLAN_PATROLS_V229 = Object.freeze((Object.keys(BESTIARY_V229) as HomeworldRegionIdV68[]).map(region => ({ id: "patrouille-" + region, region, label: "Patrouille du clan" })));

const P = (id: string, region: HomeworldRegionIdV68, kind: LifePoiV227["kind"], label: string, f: number, side: number, line: string): LifePoiV227 => ({ id, region, kind, label, at: { f, side }, line });
/** Lieux : un village ou camp du clan régional (repos), un sanctuaire, une cache ou une vigie. */
export const LIFE_POIS_V227: readonly LifePoiV227[] = Object.freeze([
  P("cendre-cour", "ash-marches", "village", "Cour des Fourneaux (Maisons des Braises)", .12, 260, "Les forgerons des Braises t’offrent un abri contre la chaleur."),
  P("cendre-autel", "ash-marches", "sanctuaire", "Autel des crânes calcinés", .08, -350, "Des crânes noircis, chacun avec sa marque de clan."),
  P("verre-citernes", "glass-desert", "village", "Citernes Hautes (Peuple des Citernes)", .1, 300, "On partage l’eau ici, jamais la route."),
  P("verre-epave", "glass-desert", "cache", "Épave vitrifiée", .26, 160, "Une coque à demi fondue dans le verre : du métal récupérable."),
  P("piliers-vigie", "pillar-jungle", "vigie", "Couronne des Vigies", .14, -260, "D’ici, on voit les piliers jusqu’aux marais."),
  P("piliers-branches", "pillar-jungle", "village", "Branches Entrelacées (Gardiens des Hautes Branches)", .28, 250, "Les gardiens te laissent passer sous les ponts de lianes."),
  P("marais-pilotis", "luminous-marshes", "village", "Pilotis Calmes (Veilleurs des Eaux Calmes)", .12, -250, "Les veilleurs signalent les eaux qui s’éteignent."),
  P("marais-lanternes", "luminous-marshes", "sanctuaire", "Confluence des Lanternes", .3, 300, "Des lanternes flottent pour chaque chasseur disparu."),
  P("orages-col", "storm-chain", "village", "Col des Échos (Veilleurs des Crêtes)", .12, 240, "Ici, on compte les secondes entre l’éclair et le tonnerre."),
  P("orages-tour", "storm-chain", "vigie", "Tours du Vent", .3, -300, "Les tours captent la foudre pour les forges."),
  P("rivage-jetee", "leviathan-coast", "village", "Jetée des Ossements (Maisons du Rivage)", .12, 280, "Les os d’un léviathan servent de quai."),
  P("rivage-arches", "leviathan-coast", "cache", "Arches de l’Écume", .3, -260, "La marée a laissé une caisse arrimée."),
  P("thermes-palier", "thermal-caves", "village", "Palier des Sources (Artisans de la Roche Chaude)", .12, 220, "L’eau chaude soigne les muscles et les coques."),
  P("thermes-forges", "thermal-caves", "cache", "Forges Souterraines abandonnées", .14, 380, "Un établi oublié, des lingots encore tièdes."),
  P("givre-feux", "cold-crown", "village", "Cercle des Feux Bas (Maisons du Givre)", .12, 250, "Les feux bas ne s’éteignent jamais pendant le blizzard."),
  P("givre-terrasse", "cold-crown", "sanctuaire", "Terrasse de Glace", .32, -280, "Les masques des anciens sont pris dans la glace."),
  P("ruines-pierres", "first-city-ruins", "sanctuaire", "Pierres Levées", .25, -300, "Les Conservateurs relèvent chaque pierre tombée."),
  P("ruines-cartographes", "first-city-ruins", "village", "Cour des Cartographes", .4, -260, "On y recopie les cartes de la Première Cité."),
  P("reserve-seuil", "forbidden-reserve", "vigie", "Seuil du Confinement", .14, 220, "Les Gardiens du Confinement contrôlent chaque passage."),
  P("reserve-lisiere", "forbidden-reserve", "camp", "Veilles de la Lisière", .3, -250, "Un camp de gardiens, feux couverts."),
]);

/** Voyageurs des routes (circulent entre la capitale et les régions) : quelques-uns, pas une foule. */
export const LIFE_TRAVELLERS_V227: readonly LifeNpcV227[] = Object.freeze([
  { id: "voy-convoi-braises", region: "ash-marches", label: "Convoi des Braises", line: "Les coulées ont bougé cette lune : reste sur la route." },
  { id: "voy-citerniers", region: "glass-desert", label: "Porteurs d’eau des Citernes", line: "Quand le sable vibre, on s’arrête et on attend. Ceux qui accélèrent, on ne les revoit pas." },
  { id: "voy-chasseurs-piliers", region: "pillar-jungle", label: "Chasseurs des Hautes Branches", line: "Les traqueurs frappent d’en haut. Regarde les branches, pas le sol." },
  { id: "voy-veilleurs", region: "luminous-marshes", label: "Patrouille des Eaux Calmes", line: "Là où la lumière s’éteint, la carapace attend." },
  { id: "voy-cretes", region: "storm-chain", label: "Messager des Crêtes", line: "Les planeurs plongent entre deux éclairs." },
  { id: "voy-rivage", region: "leviathan-coast", label: "Pêcheurs du Rivage", line: "Si la mer recule, cours vers les terres." },
  { id: "voy-givre", region: "cold-crown", label: "Traîneau des Maisons du Givre", line: "La meute suit le blizzard. Allume un feu bas et attends." },
  { id: "voy-artisans", region: "thermal-caves", label: "Artisans de la Roche Chaude", line: "Un geyser hors rythme, c’est un ver qui remonte." },
  { id: "voy-conservateurs", region: "first-city-ruins", label: "Conservateurs en tournée", line: "Des renégats campent dans les ruines. Ils volent les trophées des morts." },
  { id: "voy-gardiens", region: "forbidden-reserve", label: "Relève des Gardiens du Confinement", line: "Si les balises passent au rouge, quelque chose est sorti." },
]);
