/**
 * V197 — Recheck films / jeux, premier passage COMICS pièce par pièce,
 * designs abandonnés et concepts de fans (inspiration uniquement).
 */
import comicData from "./data/comicYautjaPartsV197.json" with { type: "json" };
import { FAMILY_VIEWS_V187 } from "./hunterPartViewsV187.ts";
import type { FilmPartV190 } from "./filmCharacterPartsV190.ts";

// ------------------------------------------------------------ films / jeux oubliés
export interface RecheckEntryV197 { readonly id: string; readonly kind: "film-add" | "game-rename" | "game-alias" | "verified-absent"; readonly name: string; readonly detail: string; readonly source: string }
export const RECHECK_V197: readonly RecheckEntryV197[] = Object.freeze([
  { id: "film-avp-ancient-warrior", kind: "film-add", name: "Ancient Warrior (flash-back AVP)", detail: "Yautja ancien du flash-back de la pyramide ; figurines NECA Série 15 et Hot Toys « Ancient Predator » (MMS31 : deux masques lumineux, lance avec tête d'Alien)", source: "https://www.avpgalaxy.net/merch/sideshow/ancient-predator/" },
  { id: "film-avp-temple-guard", kind: "film-add", name: "Temple Guard (flash-back AVP)", detail: "Gardien du temple du flash-back ; figurine NECA Série 15", source: "https://www.avpgalaxy.net/merch/neca/predator/series/" },
  { id: "film-avp-youngblood", kind: "film-add", name: "Youngblood (AVP)", detail: "Jeune sang à doubles wristblades et bâton à tête de Xénomorphe ; figurine NECA Série 17", source: "https://www.avpgalaxy.net/merch/neca/predator/series/" },
  { id: "game-2001-avp2-prince", kind: "game-rename", name: "Prince (protagoniste Predator d'AvP2)", detail: "Le Predator jouable d'Aliens versus Predator 2 est nommé « Prince »", source: "https://www.avpcentral.com/predators-from-the-games" },
  { id: "game-2015-mkx-apex", kind: "game-alias", name: "Apex Predator (Mortal Kombat X)", detail: "Nom donné au Predator de MKX dans sa fin (vainqueur de Shinnok)", source: "https://www.avpcentral.com/predators-from-the-games" },
  { id: "game-2010-avp-claw-lore", kind: "game-alias", name: "Claw (Young Blood de BG-386)", detail: "Claw a un profil propre (pas seulement un skin)", source: "https://www.avpcentral.com/predators-from-the-games" },
  { id: "absent-dbd", kind: "verified-absent", name: "Dead by Daylight", detail: "Pas de Predator : « Predator » y est une compétence du Wraith", source: "https://deadbydaylight.fandom.com/wiki/Predator" },
  { id: "absent-afe2", kind: "verified-absent", name: "Aliens: Fireteam Elite 2 (2026)", detail: "Aucun Predator dans les sources consultées", source: "https://www.avpcentral.com/aliens-fireteam-elite-2" },
]);

// ------------------------------------------------------------ comics : pièces
interface RawComic { id: string; title: string; source: string; info: Record<string, string>; parts: Record<string, string>; weapons: string[] }
export interface ComicCharacterV197 {
  readonly id: string; readonly title: string; readonly source: string;
  readonly info: Readonly<Record<string, string>>;
  readonly parts: Readonly<Record<string, FilmPartV190>>;
  readonly weapons: readonly string[];
}
/** « Fiche : » = rubrique Armes/Armure de la fiche ; « Texte (relu) : » = phrase extraite puis filtrée (description d'apparence près du mot-clé de la pièce). */
export const COMIC_CHARACTERS_V197: readonly ComicCharacterV197[] = Object.freeze((comicData as unknown as RawComic[]).map(c => {
  const parts: Record<string, FilmPartV190> = {};
  for (const f of FAMILY_VIEWS_V187) {
    const note = c.parts[f.familyId];
    parts[f.familyId] = note ? { status: "documented", note, source: c.source } : { status: "to-verify", note: "À relever (planches du comic)" };
  }
  return Object.freeze({ id: c.id, title: c.title, source: c.source, info: c.info, parts, weapons: c.weapons });
}));

// ------------------------------------------------------------ designs abandonnés
export interface AbandonedDesignV197 { readonly id: string; readonly work: string; readonly design: string; readonly customization: string; readonly source: string }
export const ABANDONED_DESIGNS_V197: readonly AbandonedDesignV197[] = Object.freeze([
  { id: "ab-1987-original-creature", work: "Predator (1987)", design: "Créature d'origine (costume porté par Van Damme) : grands yeux jaunes, tête de chien, très différente du design Stan Winston", customization: "Tête alternative « prototype 1987 » (hors canon, préréglage rétro)", source: "https://www.avpgalaxy.net/predator/jungle-hunter/" },
  { id: "ab-1987-early-sketches", work: "Predator (1987)", design: "Croquis et masques préliminaires de la galerie de concept art", customization: "Variantes de masque inspirées des premières recherches", source: "https://www.avpgalaxy.net/predator-movies/predator/gallery/concept-art/" },
  { id: "ab-1987-jh-original-mask", work: "Predator (1987)", design: "Masque d'origine plus complexe du Jungle Hunter, remplacé puis réutilisé sur Guardian (Predator 2) et Celtic (AVP)", customization: "Déjà couvert : masque Guardian / Celtic", source: "https://www.avpcentral.com/jungle-hunter-predator-profile" },
  { id: "ab-avp-edge-fx", work: "Alien vs. Predator (2004)", design: "Designs Edge FX de Constantine Sekeris (2001), non retenus au profit d'ADI ; premières idées de Steve Johnson jugées trop éloignées", customization: "Famille de masques et d'armures « Edge FX » (alternatives AVP)", source: "https://www.avpgalaxy.net/avp-movies/avp-movie/gallery/concept-art/" },
  { id: "ab-predators-female", work: "Predators (2010)", design: "Guerrière Yautja dessinée par Michael Broom, non retenue", customization: "Silhouette féminine Super Predator", source: "http://filmsketchr.blogspot.com/2013/12/see-female-predator-youve-never-seen-in.html" },
  { id: "ab-predators-toader", work: "Predators (2010)", design: "Recherches d'Alex Toader pour les Super Predators", customization: "Variantes d'armure osseuse Super Predator", source: "http://filmsketchr.blogspot.com/2013/02/predators-concept-art-by-alex-toader.html" },
  { id: "ab-tp-emissaries", work: "The Predator (2018)", design: "Emissary Predators (sous-intrigue coupée, figurines NECA)", customization: "Déjà couvert (V190) : tenues d'inspiration militaire", source: "https://www.avpgalaxy.net/predator-movies/predator-4/deleted-scenes/" },
  { id: "ab-tp-hybrids", work: "The Predator (2018)", design: "Hybrides coupés : Gekko, Harpee, Bull Predator, Preda-pede (et hybride araignée du script), avec colliers d'autodestruction", customization: "Pièces mutantes optionnelles (peau écailleuse, membres supplémentaires) — hors canon jouable", source: "https://www.avpgalaxy.net/predator-movies/predator-4/deleted-scenes/" },
  { id: "ab-prey-feral-early", work: "Prey (2022)", design: "Premiers croquis du Feral (Michael Vincent) et recherches de masque (Kyle Brown)", customization: "Variantes de masque d'os et de visage démasqué", source: "https://www.avpgalaxy.net/predator-movies/prey/gallery/concept-art/" },
  { id: "ab-badlands-dek-visors", work: "Predator: Badlands (2025)", design: "Visières technologiques pour compenser la vue de Dek (idée abandonnée)", customization: "Accessoire de visière / œil cybernétique pour Dek", source: "https://yautjaclan.com/news/unused-designs-father-predator-njohrr-predator-badlands" },
  { id: "ab-badlands-njohrr", work: "Predator: Badlands (2025)", design: "Costumes et masques non retenus du père (Qin Yi Chow), certains proches du masque Feral ; armure « médiévale » (Farzad Varahramyan)", customization: "Masques et armures alternatives de chef de clan", source: "https://www.avpgalaxy.net/2026/01/21/farzad-varahramyan-shares-trophy-room-load-of-predator-badlands-concept-art/" },
  { id: "ab-badlands-tech-armor", work: "Predator: Badlands (2025)", design: "Armures « high-tech » du futur pour le père et Kwei, armes improvisées de Dek", customization: "Set d'armure futuriste ; armes de fortune (os, carapaces, débris)", source: "https://farzadart.com/badlands/" },
  { id: "ab-kenner-air-attack", work: "Kenner (1990s)", design: "Air Attack Predator : figurine féminine jamais commercialisée", customization: "Chasseuse aérienne (harnais de vol)", source: "https://www.avpcentral.com/female-predator-guide" },
  { id: "ab-kenner-hive-wars-s2", work: "Kenner Aliens: Hive Wars (1998)", design: "Deuxième série prévue puis annulée (figurines inédites des gammes précédentes)", customization: "À relever", source: "https://avp.fandom.com/wiki/Aliens:_Hive_Wars" },
]);

// ------------------------------------------------------------ concepts de fans
/** Inspiration uniquement : ces œuvres appartiennent à leurs auteurs ; aucun design n'est reproduit. */
export interface FanConceptV197 { readonly id: string; readonly name: string; readonly kind: "fan-film" | "fan-art"; readonly idea: string; readonly source: string; readonly rights: "inspiration-only" | "officialised-by-neca" }
export const FAN_CONCEPTS_V197: readonly FanConceptV197[] = Object.freeze([
  { id: "fan-batman-dead-end", name: "Batman: Dead End (2003)", kind: "fan-film", idea: "Wasp et Big Red, devenus figurines NECA (Séries 7 et 11)", source: "https://www.avpgalaxy.net/fan-films/", rights: "officialised-by-neca" },
  { id: "fan-dark-ages", name: "Predator: Dark Ages (2015)", kind: "fan-film", idea: "Predator médiéval face à des croisés : armure et trophées d'époque", source: "https://www.avpgalaxy.net/fan-films/predator-dark-ages/", rights: "inspiration-only" },
  { id: "fan-hunters-match", name: "Predator Hunters Match", kind: "fan-film", idea: "Affrontement de chasseurs : variantes de clan", source: "https://www.avpgalaxy.net/fan-films/", rights: "inspiration-only" },
  { id: "fan-halo", name: "Predator Halo", kind: "fan-film", idea: "Croisement science-fiction : armure à plaques futuristes", source: "https://www.avpgalaxy.net/fan-films/", rights: "inspiration-only" },
  { id: "fan-dark-jungle", name: "Predator Dark Jungle", kind: "fan-film", idea: "Chasseur de jungle : camouflage végétal", source: "https://www.avpgalaxy.net/fan-films/", rights: "inspiration-only" },
  { id: "fan-celtic-days", name: "Predator: Celtic Days", kind: "fan-film", idea: "Thème celtique : ornements et motifs de clan", source: "https://www.avpgalaxy.net/fan-films/predator-dark-ages/", rights: "inspiration-only" },
  { id: "fan-new-enemy", name: "Predator: A New Enemy", kind: "fan-film", idea: "À relever", source: "https://www.avpgalaxy.net/fan-films/predator-dark-ages/", rights: "inspiration-only" },
  { id: "fan-avp-redemption", name: "AvP Redemption", kind: "fan-film", idea: "Prédateur en prise de vue réelle + CGI", source: "https://www.imdb.com/list/ls020700387/", rights: "inspiration-only" },
]);
