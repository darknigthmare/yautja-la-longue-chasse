/**
 * V190 — Lot 1 : inventaire FILMS pièce par pièce (2e passe : personnages secondaires
 * et tertiaires + recoupement multi-sources : AvP Galaxy, AvP Central, fiches NECA,
 * Hot Toys et Hiya Toys décrites par ces sites).
 * Statuts : documented (source citée) · standard · absent (source explicite) · to-verify.
 * « NECA » dans une note = détail tiré de la description d'une figurine, pas du film.
 */
import { FAMILY_VIEWS_V187 } from "./hunterPartViewsV187.ts";

export type FilmPartStatusV190 = "documented" | "standard" | "absent" | "to-verify";
export type FilmRoleV190 = "primary" | "secondary" | "tertiary";
export interface FilmPartV190 { readonly status: FilmPartStatusV190; readonly note: string; readonly source?: string }
export interface FilmCharacterV190 {
  readonly id: string; readonly name: string; readonly aka: readonly string[];
  readonly film: string; readonly year: number; readonly role: FilmRoleV190;
  readonly sources: readonly string[]; readonly nameConfidence: "confirmed" | "fan-name" | "to-verify";
  readonly parts: Readonly<Record<string, FilmPartV190>>;
  readonly weapons: readonly { readonly name: string; readonly note: string }[];
  readonly references: readonly string[];
}

const G = "https://www.avpgalaxy.net/predator/";
const C = "https://www.avpcentral.com/";
const d = (note: string, source?: string): FilmPartV190 => ({ status: "documented", note, source });
const std = (note = "Équipement Yautja standard"): FilmPartV190 => ({ status: "standard", note });
const no = (note: string, source?: string): FilmPartV190 => ({ status: "absent", note, source });

function full(parts: Record<string, FilmPartV190>): Readonly<Record<string, FilmPartV190>> {
  const out: Record<string, FilmPartV190> = {};
  for (const f of FAMILY_VIEWS_V187) out[f.familyId] = parts[f.familyId] ?? { status: "to-verify", note: "À relever sur images du film ou figurine" };
  return Object.freeze(out);
}
interface Opt { aka?: string[]; role?: FilmRoleV190; name?: "confirmed" | "fan-name" | "to-verify"; refs?: string[] }
const ch = (id: string, name: string, film: string, year: number, sources: string[], parts: Record<string, FilmPartV190>,
  weapons: [string, string][], o: Opt = {}): FilmCharacterV190 => Object.freeze({
  id, name, aka: o.aka ?? [], film, year, role: o.role ?? "primary", sources, nameConfidence: o.name ?? "confirmed",
  parts: full(parts), weapons: weapons.map(([n, note]) => ({ name: n, note })), references: o.refs ?? [] });

const P2 = "Predator 2", AVP = "Alien vs. Predator", AVPR = "AVP Requiem", PS = "Predators", TP = "The Predator", KOK = "Predator: Killer of Killers", BL = "Predator: Badlands";
const LT = C + "lost-tribe-predators";

export const FILM_CHARACTERS_V190: readonly FilmCharacterV190[] = Object.freeze([
  // ======================= Predator (1987)
  ch("film-jungle-hunter", "Jungle Hunter", "Predator", 1987, [G + "jungle-hunter/", C + "jungle-hunter-predator-profile"], {
    body: d("Grand gabarit (interprète 2,21 m), costume Stan Winston"),
    face: d("Visage découvert au duel final ; tête « hero » à mandibules articulées (9 servomoteurs)"),
    biomask: d("Masque classique ; masque d'origine plus complexe réemployé par Guardian (Predator 2)"),
    "mask-lenses": d("Tri-laser rouge, vision thermique"),
    plasmacaster: d("Canon d'épaule articulé (Blain, Mac, Dillon, Poncho)"),
    dos: d("Backpack amovible portant le plasmacaster (NECA Ultimate)"),
    wristblades: d("Wristblades extensibles (Dillon ; Hot Toys MMS90)"),
    gauntlet: d("Ordinateur de poignet avec autodestruction"),
    medicomp: d("Medi-kit : soin de la jambe droite"),
    trophees: d("Crâne et colonne de Billy ; crâne humain (accessoires NECA)"),
    filet: d("Combinaison résille (Hot Toys : filet textile)"),
  }, [["Speargun", "Blain"], ["Plasmacaster", "épaule"], ["Wristblades", "Dillon"], ["Self-destruct", "fin"]],
  { refs: ["NECA Ultimate Jungle Hunter (51548)", "Hot Toys MMS90"] }),
  // ======================= Predator 2 (1990) — Lost Tribe (10 Yautja)
  ch("film-city-hunter", "City Hunter", P2, 1990, [G + "city-hunter/", C + "city-hunter-predator-profile"], {
    face: d("Front plus bas et raide, crête circulaire à cornes, mandibules à épines, gencives inférieures, peau plus sombre"),
    skin: d("Teinte de peau plus sombre que le Jungle Hunter"),
    biomask: d("Masque anguleux bronze"),
    plastron: d("Armure à motifs striés, teinte bronze assortie au masque, séparée du costume"),
    plasmacaster: d("Canon d'épaule (désactivé par Harrigan)"),
    trophees: d("Crâne de Willie exposé à bord avec un crâne de Xénomorphe ; crâne et colonne (NECA)"),
  }, [["Smart Disc", "—"], ["Speargun / lances", "—"], ["Combistick", "—"], ["Net Gun", "—"], ["Wristblades", "—"]],
  { aka: ["Ghost Predator"], refs: ["NECA Ultimate City Hunter (2017)", "NECA Ultimate Battle-Damaged City Hunter"] }),
  ch("film-greyback", "Greyback (Elder)", P2, 1990, [C + "greyback-predator-future-and-past-of-predator-2-elder", LT], {
    biomask: no("Ne porte pas de masque à l'écran ; masque doré dans le comic Predator: 1718"),
    plasmacaster: d("Laser de visée intégré au canon lui-même, pas au masque"),
    gauntlet: d("Emblème à tête d'Amérindien porté en trophée près du gauntlet droit"),
    cape: d("Tenue d'Ancien"),
    trophees: d("Pistolet à silex Raphael Adolini 1715 remis à Harrigan"),
  }, [["Pistolet à silex", "trophée offert"], ["Smart disc", "NECA Golden Angel"], ["Épée dorsale", "NECA Golden Angel"]],
  { aka: ["Golden Angel", "Elder Predator"], role: "secondary", refs: ["NECA Ultimate Elder", "NECA Ultimate Elder: The Golden Angel (51573)"] }),
  ch("film-lt-snake", "Snake", P2, 1990, [LT], {
    skin: d("Peau d'aspect serpent sur le visage et le bras"),
    trophees: d("Ornement suspendu (comme Warrior)"),
  }, [["Combistick", "porté"]], { aka: ["Shadow Predator"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Snake"] }),
  ch("film-lt-shaman", "Shaman", P2, 1990, [C + "shaman-predator-yautja-spiritual-leader", LT], {
    dreads: d("Dreads très longues"),
    biomask: d("Masque-crâne (non visible dans le film, NECA)"),
    cape: d("Cape et collier osseux (NECA)"),
    trophees: d("Crâne fendu (NECA)"),
  }, [["Smart disc", "NECA"], ["Hache-crâne", "NECA"]], { aka: ["Hippie Predator"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Shaman"] }),
  ch("film-lt-scout", "Scout", P2, 1990, [C + "scout-predator-lost-hunter-profile", LT], {
    biomask: d("Même masque que le Jungle Hunter (peut-être le même accessoire)"),
    plastron: d("Armure mêlant des pièces du City Hunter"),
  }, [["Fusil plasma", "tireur d'élite selon la bio NECA"]], { aka: ["Lost Hunter"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Scout"] }),
  ch("film-lt-boar", "Boar", P2, 1990, [LT], {
    biomask: d("Masque très proche de celui de son frère Stalker"),
    plasmacaster: d("Canon d'épaule amovible (NECA)"),
    trophees: d("Collier de trophées (NECA)"),
  }, [], { role: "tertiary", name: "fan-name", refs: ["NECA Boar"] }),
  ch("film-lt-warrior", "Warrior", P2, 1990, [LT], {
    skin: d("Teinte de peau bleutée"),
    biomask: d("Un des masques les plus travaillés (surnom Ram)"),
    trophees: d("Ornement suspendu"),
  }, [["Hache de combat", "NECA Ultimate Warrior"]], { aka: ["Ram Predator"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Warrior"] }),
  ch("film-lt-guardian", "Guardian", P2, 1990, [C + "guardian-predator-gort-yautja-profile", LT], {
    biomask: d("Masque d'origine du Jungle Hunter (version abandonnée de 1987)"),
    plasmacaster: d("Gaucher : canon sur l'épaule GAUCHE ; canon lourd intégré à la main en gant (NECA)"),
  }, [["Canon plasma de main", "NECA"]], { aka: ["Gort"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Guardian"] }),
  ch("film-lt-borg", "Borg", P2, 1990, [LT], {
    plastron: d("Armure lourde (surnom Armored Lost)"),
  }, [], { aka: ["Lost Predator", "Armored Lost"], role: "tertiary", name: "fan-name", refs: ["NECA Series 11 Armored Lost"] }),
  ch("film-lt-stalker", "Stalker", P2, 1990, [LT], {
    body: d("Petite taille, jeune"),
    biomask: d("Masque proche de celui de son frère Boar"),
  }, [], { aka: ["Brother Boar"], role: "tertiary", name: "fan-name", refs: ["NECA Ultimate Stalker"] }),
  // ======================= Alien vs. Predator (2004)
  ch("film-scar", "Scar", AVP, 2004, [G + "scar/", C + "scar-predator-profile"], {
    body: d("Silhouette ADI : épaules larges, taille fine, tête plus petite, dreads plus longues"),
    face: d("Marque de sang au front (rite)"),
    "mask-surface": d("Même marque tracée au sang acide sur le bio-masque"),
    plasmacaster: d("Seul à retrouver son canon ; mécanisme de tir différent"),
    wristblades: d("Lames extensibles au double, tirables (contre la Reine)"),
    gauntlet: d("Autodestruction présentée"),
    plastron: d("Armure plus couvrante"),
    trophees: d("Lance taillée dans une queue de Xénomorphe pour Lex"),
  }, [["Combistick", "—"], ["Dague cérémonielle", "—"], ["Shuriken", "—"]], { refs: ["NECA Scar"] }),
  ch("film-celtic", "Celtic", AVP, 2004, [G + "celtic/", C + "celtic-predator-leader-of-yautja-young-bloods"], {
    body: d("Le plus massif des trois"),
    biomask: d("Correspond au casque abandonné du premier film (comme Guardian)"),
    plastron: d("Plaques corporelles plus lourdes que Scar"),
    "mask-lenses": d("Modes de vision humains / Xénomorphes"),
    gauntlet: d("Carte holographique de la pyramide ; autodestruction"),
    medicomp: d("Medicomp"),
    wristblades: d("Lames réversibles"),
    plasmacaster: d("Plasmacaster dans son équipement (canon non récupéré dans la pyramide)"),
  }, [["Combistick", "—"], ["Net Gun", "Stafford, Grid"], ["Dague cérémonielle", "—"], ["Shuriken", "non lancé"]]),
  ch("film-chopper", "Chopper", AVP, 2004, [G + "chopper/", C + "chopper-predator-short-lived-young-blood"], {
    biomask: d("Bio-masque à « branchies »"),
    wristblades: d("Très longues lames de bras"),
    "mask-lenses": d("Vision thermique à dominante orange"),
    trophees: d("Deux crânes humains sur pointes dans le dos"),
    medicomp: d("Medicomp"),
    gauntlet: d("Autodestruction"),
  }, [["Arm blades", "—"], ["Shuriken", "à la ceinture, non utilisé"]]),
  ch("film-avp-elder", "Antarctica Elder", AVP, 2004, [C + "antarctica-elder"], {
    gauntlet: d("Gauntlet, autodestruction"),
    wristblades: d("Wristblades et arm blades"),
    medicomp: d("Medicomp"),
    trophees: d("Donne son combistick à Lex"),
  }, [["Combistick", "offert à Lex"]], { role: "secondary", name: "fan-name" }),
  // ======================= AVP Requiem (2007)
  ch("film-wolf", "Wolf", AVPR, 2007, [G + "wolf/", C + "wolf-predator-yautja-cleaner-profile"], {
    plastron: d("Plaques légères"),
    "mask-surface": d("Inscriptions Yautja sur le bio-masque"),
    plasmacaster: d("Double canon (le second récupéré sur Bull), combinables en arme de poing"),
    gauntlet: d("Power glove perçant les matériaux solides"),
    medicomp: d("Liquide bleu dissolvant"),
    "mask-lenses": d("Modes de traque des Xénomorphes"),
  }, [["Fouet", "—"], ["Mines laser", "—"], ["Combistick", "—"], ["Shuriken", "récupérés sur Bull"]], { refs: ["NECA Wolf (7 pouces)", "Hot Toys Wolf"] }),
  ch("film-avpr-bull", "Bull", AVPR, 2007, [C + "bull-predator"], {
    biomask: d("Bio-masque métallique (variante NECA tachée de sang)"),
    plasmacaster: d("Tir manqué qui perce la coque ; canon récupéré par Wolf"),
    gauntlet: d("Autodestruction"),
  }, [["Shuriken", "récupérés par Wolf"]], { role: "tertiary", name: "fan-name", refs: ["NECA Bull Predator"] }),
  ch("film-avpr-bonegrill", "Bonegrill", AVPR, 2007, [C + "bonegrill-predator"], {
    biomask: d("Bio-masque squelettique très singulier"),
    plastron: d("Armure métallique sombre (Isolated Clan)"),
    plasmacaster: std("Plasmacaster"),
    trophees: d("Outil d'écorchage ; salle des trophées (crâne de Reine, tête de tricératops, Engineer)"),
  }, [["Outil d'écorchage", "trophées"]], { role: "tertiary", name: "fan-name" }),
  // ======================= Predators (2010)
  ch("film-berserker", "Berserker", PS, 2010, [G + "berserker/", C + "berserker-predator-mr-black-profile"], {
    body: d("Super Predator : tête allongée, peau sombre, mandibules plus longues"),
    biomask: d("Masque noir à mâchoire osseuse"),
    plastron: d("Armure Super Predator clairsemée, près du corps, renforcée d'os"),
    dreads: d("Masse de dreads ramenées en arrière"),
    wristblades: d("Une seule griffe amovible au poignet droit, tirable"),
    plasmacaster: d("Canon à charge articulé, plasma bleu"),
    gauntlet: d("Gauntlet gauche lumineux (figurine)"),
  }, [["Wristblade tirée", "Isabelle"], ["Canon à charge", "—"]], { aka: ["Mr. Black"], refs: ["NECA Predators Series 1 Berserker", "Hot Toys Berserker"] }),
  ch("film-tracker", "Tracker", PS, 2010, [G + "tracker/", C + "tracker-predator-yautja-dog-handler"], {
    body: d("Super Predator"),
    biomask: d("Masque à défenses"),
    plastron: d("Armure lourde sombre, torse peu protégé"),
    wristblades: d("Une seule lame, bras droit"),
    plasmacaster: d("Canon sur l'épaule GAUCHE, très puissant"),
    gauntlet: d("Sifflet d'appel des chiens"),
  }, [["Chiens de chasse", "—"]], { refs: ["NECA Predators Series 2 Tracker"] }),
  ch("film-falconer", "Falconer", PS, 2010, [G + "falconer/", C + "falconer-predator-profile"], {
    body: d("Super Predator, armure plus légère et profilée"),
    biomask: d("Grand masque en forme d'oiseau"),
    plastron: d("Armure légère"),
    wristblades: d("Une seule lame très longue"),
    plasmacaster: no("Pas de canon d'épaule"),
    dos: d("Drone faucon de repérage"),
  }, [["Faucon mécanique", "—"]], { refs: ["NECA Predators Series 1 Falconer", "Hiya Toys PX Falconer"] }),
  ch("film-classic-captive", "Crucified (Classic)", PS, 2010, [C + "crucified-predator-profile", G], {
    plastron: d("Armure de style Jungle Hunter"),
    biomask: d("Bio-masque endommagé"),
    wristblades: d("Doubles wristblades"),
    plasmacaster: d("Plasmacaster"),
    dos: d("Backpack amovible portant le canon (NECA Series 1)"),
  }, [], { aka: ["Classic Predator"], role: "secondary", refs: ["NECA Predators Series 1 Classic (51431)", "Hiya Toys PX Crucified"] }),
  // ======================= The Predator (2018)
  ch("film-fugitive", "Fugitive", TP, 2018, [G + "fugitive/", C + "fugitive-predator-rogue-yautja"], {
    body: d("Hybride à ADN humain, silhouette plus mince"),
    plastron: d("Armure d'inspiration samouraï"),
    biomask: d("Masque à mâchoire ouverte avec mini-canon plasma et enregistrements"),
    plasmacaster: d("Canon d'épaule (récupéré sur l'autre Prédateur captif)"),
    gauntlet: d("Projectile explosif, sphère de camouflage, module holographique"),
    wristblades: std("Wristblades"),
  }, [["Shuriken", "—"], ["Fusil SIG SG 552", "humain"]], { refs: ["NECA Ultimate Fugitive (2018)"] }),
  ch("film-upgrade", "Upgrade (Assassin)", TP, 2018, [G + "upgrade/", C + "upgrade-predator-assassin-profile"], {
    body: d("Près de 3,35 m, peau en plaques faisant armure"),
    skin: d("Exopeau blindée (version « armored » / « unarmored »)"),
    biomask: no("Vision thermique sans masque"),
    plasmacaster: d("Canon d'épaule"),
    wristblades: d("Lame amovible, tirable"),
    gauntlet: d("Harpon / canon de poignet"),
  }, [["Harpon", "—"]], { aka: ["Assassin Predator"], refs: ["NECA Deluxe Armored Assassin", "NECA Deluxe Unarmored Assassin"] }),
  ch("film-emissary-1", "Emissary 1 (scènes coupées)", TP, 2018, ["https://www.avpgalaxy.net/predator-movies/predator-4/deleted-scenes/"], {}, [],
    { role: "tertiary", refs: ["NECA Emissary #1"] }),
  ch("film-emissary-2", "Emissary 2 (scènes coupées)", TP, 2018, ["https://www.avpgalaxy.net/predator-movies/predator-4/deleted-scenes/"], {}, [],
    { role: "tertiary", refs: ["NECA Emissary #2"] }),
  // ======================= Prey (2022)
  ch("film-feral", "Feral", "Prey", 2022, [G + "feral/", C + "feral-predator-a-yautja-profile"], {
    body: d("Plus mince, aspect primitif"),
    face: d("Tête plus petite, grands yeux écartés"),
    dreads: d("Dreads fines"),
    biomask: d("Masque d'os (crâne de créature) laissant voir les mandibules inférieures"),
    "mask-lenses": d("Laser à trois cibles"),
    plastron: d("Armure minimale : torse et épaule non protégés"),
    plasmacaster: no("Pas de canon d'épaule"),
    gauntlet: d("Boucliers de gauntlet ; minuterie libérant trois mines"),
    trophees: d("Ceinture-trophée faite d'un serpent"),
    medicomp: d("Medi-kit"),
  }, [["Bolt Gun", "—"], ["Lance scindable", "—"], ["Filet", "—"], ["Cut Clamp", "—"], ["Mines", "—"]],
  { refs: ["NECA Ultimate Feral", "NECA Feral Camo Reveal", "Hot Toys TMS Feral"] }),
  // ======================= Killer of Killers (2025)
  ch("film-kok-viking", "Viking Killer (Grendel)", KOK, 2025, [C + "viking-killer-predator-profile"], {
    plasmacaster: no("Pas de canon d'épaule"),
    gauntlet: no("Pas de gauntlet visible"),
    medicomp: no("Pas de medicomp"),
  }, [], { aka: ["Monster", "Brute"], name: "fan-name" }),
  ch("film-kok-oni", "Samurai Killer (Oni)", KOK, 2025, [C + "samurai-killer-predator-profile"], {
    body: d("Grand, mince et agile"),
    face: d("Mandibules supérieures manquantes ; deux marques frontales"),
    plastron: d("Armure métallique couvrant presque tout le corps"),
    epaules: d("Une seule épaulière lourde"),
    gauntlet: d("Gauntlet spécial lançant la chaîne-fouet"),
  }, [["Fouet à chaîne", "griffe-grappin"], ["Combistick", "—"], ["Wristblades", "—"], ["Mines", "—"]], { aka: ["Oni"], name: "fan-name" }),
  ch("film-kok-pilot", "Pilot (Cyborg)", KOK, 2025, [C + "pilot-predator-profile"], {
    plastron: d("Grande cuirasse thoracique métallique"),
    "mask-lenses": d("Œil cybernétique"),
    protheses: d("Plaques faciales renforcées, cybernétique"),
    face: d("Visage renforcé de plaques"),
  }, [["Vaisseau : harpon, fouet plasma, filet géant", "armes du vaisseau"]], { aka: ["Cyborg Predator"], name: "fan-name" }),
  ch("film-kok-warlord", "Warlord (Grendel King)", KOK, 2025, [C + "warlord-predator-grendel-king-profile"], {
    body: d("Taille massive"),
    biomask: d("Bio-masque en forme de crâne de Yautja"),
    cape: d("Immense cape-trophée d'os, queues, cages thoraciques et colonnes"),
    plastron: d("Armure d'os"),
    gauntlet: std("Wrist gauntlet"),
    wristblades: std("Wristblades"),
  }, [["Combistick", "—"], ["Hache massive", "—"]], { aka: ["Grendel King"] }),
  // ======================= Badlands (2025)
  ch("film-dek", "Dek", BL, 2025, [G + "dek/", C + "dek-predator-badlands-yautja-profile"], {
    body: d("Plus petit, plus mince, plus jeune"),
    skin: d("Peau brun-rouge écailleuse"),
    face: d("Yeux verts, couronne crânienne moins marquée, défense ébréchée"),
    dreads: d("Dreads noires nouées en chignon"),
    plastron: d("Armure légère torse et taille"),
    filet: no("Pas de combinaison résille"),
    biomask: d("Bio-masque puis masque en coquille de Bone Bison"),
    wristblades: d("Lames en verre-rasoir ; gauntlet en bec de vautour"),
    plasmacaster: d("Squirt (Spray Snake) attaché à l'épaule en guise de canon"),
    gauntlet: d("Gauntlets avancés"),
    medicomp: d("Medi-kit perdu"),
    pagne: d("Armure de fourrure de Bone Bison"),
  }, [["Épée plasma", "—"], ["Combistick", "—"], ["Arc plasma", "—"], ["Shuriken", "—"], ["Grappin", "—"], ["Grenades cryo", "—"], ["Fouets d'herbe-rasoir", "—"]],
  { refs: ["NECA Ultimate Dek", "NECA Ultimate Dek Bone Bison"] }),
  ch("film-kwei", "Kwei", BL, 2025, [C + "kwei-predator-profile"], {
    body: d("Plus grand et plus âgé que Dek"),
    plastron: d("Armure proche de celle de Dek"),
    epaules: d("Épaulières en os au lieu de métal"),
    biomask: d("Bio-masque avancé ; plaques faciales interchangeables (NECA)"),
    trophees: d("Mur de crânes dont un T-Rex"),
  }, [["Épée plasma", "repliée / dépliée"], ["Bouclier", "NECA"]], { role: "secondary", refs: ["NECA Ultimate Kwei"] }),
  ch("film-njohrr", "Njohrr", BL, 2025, [C + "njohrr-predator-deks-father-profile"], {
    biomask: d("Casque à cornes en bois de cerf"),
    dreads: d("Dreads blanches"),
    cape: d("Cape noire à chaînes et franges (Hot Toys)"),
    plastron: d("Armure à lignes d'énergie cramoisies et détails dorés"),
    wristblades: std("Wristblades"),
    plasmacaster: std("Plasmacaster"),
  }, [["Épée plasma repliable", "—"], ["Collet énergétique", "Hot Toys"]], { aka: ["Père de Dek"], role: "secondary", refs: ["Hot Toys MMS863", "NECA Ultimate Njohrr (annoncée)"] }),
  ch("film-dek-mother", "Mère de Dek", BL, 2025, [C + "dek-predator-mother"], {
    cape: d("Long drapé noir à motifs dorés sur les jambes"),
    pagne: d("Large ceinture décorée"),
  }, [], { role: "tertiary", name: "to-verify" }),
]);

export function filmCoverageV190() {
  let documented = 0, standard = 0, absent = 0, toVerify = 0;
  for (const c of FILM_CHARACTERS_V190) for (const p of Object.values(c.parts)) {
    if (p.status === "documented") documented++; else if (p.status === "standard") standard++;
    else if (p.status === "absent") absent++; else toVerify++;
  }
  const byRole = { primary: 0, secondary: 0, tertiary: 0 };
  for (const c of FILM_CHARACTERS_V190) byRole[c.role]++;
  return { characters: FILM_CHARACTERS_V190.length, byRole, documented, standard, absent, toVerify,
    weapons: FILM_CHARACTERS_V190.reduce((n, c) => n + c.weapons.length, 0),
    references: FILM_CHARACTERS_V190.reduce((n, c) => n + c.references.length, 0) };
}
