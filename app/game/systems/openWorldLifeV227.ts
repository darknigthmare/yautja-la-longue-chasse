/**
 * V227 · Zones vivantes du monde ouvert : lieux (POI), habitants et voyageurs, prédateurs et menaces,
 * pensés par région (écologie et clans de la bible, « Les 10 régions du monde natal » ; faune des
 * régions V68). Règle de conception : peu d'ennemis, chacun lisible et à sa place (ex. le Désert de Verre
 * n'aligne pas des dizaines d'ennemis mais deux ou trois grands fouisseurs qui jaillissent du sable après
 * un tremblement). Noms, nombres, comportements et valeurs : « proposé ».
 */
import type { HomeworldRegionIdV68 } from "./homeworldRegionsV68";

export type LifeBehaviorV227 = "burrow" | "ambush" | "pack" | "dive" | "submerged" | "camp" | "surge" | "herd-guard";
export interface LifeEnemyV227 {
  id: string; region: HomeworldRegionIdV68; label: string; behavior: LifeBehaviorV227;
  /** Position relative à la porte de région, vers la capitale (f = 0 porte, 1 capitale) et décalage latéral. */
  at: { f: number; side: number }; count: number; hp: number; damage: number; speed: number; aggro: number;
  warning: string; tell: number;
}
export interface LifePoiV227 { id: string; region: HomeworldRegionIdV68; kind: "camp" | "sanctuaire" | "cache" | "village" | "vigie"; label: string; at: { f: number; side: number }; line: string }
export interface LifeNpcV227 { id: string; region: HomeworldRegionIdV68; label: string; line: string }

const E = (id: string, region: HomeworldRegionIdV68, label: string, behavior: LifeBehaviorV227, f: number, side: number, count: number, hp: number, damage: number, speed: number, aggro: number, warning: string, tell = 90): LifeEnemyV227 =>
  ({ id, region, label, behavior, at: { f, side }, count, hp, damage, speed, aggro, warning, tell });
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
  E("rivage-houle", "leviathan-coast", "Houle du léviathan", "surge", .06, -300, 1, 9999, 22, 0, 500, "La mer se retire d’un coup.", 150),
  E("givre-meute", "cold-crown", "Meute de pisteurs des neiges", "pack", .25, 400, 3, 70, 8, 220, 520, "Des hurlements dans le blizzard."),
  E("thermes-ver", "thermal-caves", "Ver thermique", "burrow", .08, 300, 1, 180, 16, 140, 360, "Un geyser fuse hors de son rythme."),
  E("ruines-badbloods", "first-city-ruins", "Camp de Bad Bloods", "camp", .5, 450, 2, 120, 15, 200, 480, "Des trophées volés pendent aux colonnes : un camp de renégats."),
  E("reserve-echappe", "forbidden-reserve", "Spécimen échappé du confinement", "ambush", .25, 0, 1, 260, 24, 240, 360, "Les balises du confinement clignotent en rouge."),
]);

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
