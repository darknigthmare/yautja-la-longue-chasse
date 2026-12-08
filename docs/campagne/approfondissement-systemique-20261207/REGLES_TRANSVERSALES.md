# Règles transversales — contrats systémiques proposés

**Statut : proposition d'architecture de gameplay, NON implémentée.** Les contrats existants dans le code et les décisions de la bible ont priorité ; aucune migration de sauvegarde, API ou machine d'états n'est activée par ce texte.

## 1. Invariants de la simulation

1. **Identité stable :** chaque acteur, objet, pièce, navire, trophée, terrain instancié, mission, rite et événement reçoit un ID permanent ; une apparition écran n'est pas une nouvelle instance.
2. **Propriétaire unique :** à un instant donné, un acteur a une localisation/affectation logique ; objet et véhicule ont un propriétaire et un conteneur, et les transitions ne les dupliquent pas.
3. **Événements prouvés :** détruire un vaisseau, terminer une quête, gagner un combat ou quitter une zone ne produit que les effets réellement justifiés par les preuves/états.
4. **Temps mondial fiable :** l'horloge de campagne avance selon trajets, activités, missions et décisions prévues ; pas sur les variations incontrôlées de temps de navigateur.
5. **Retour réel :** si la mission exige une extraction, le joueur rejoint une sortie, transporte les personnes/objets, embarque et confirme une arrivée ; un clic de victoire ne simule pas cette opération.
6. **Échec possible mais non arbitraire :** annoncer les risques connus et vérifier les issues de secours ; le joueur peut perdre la mission, mais ne doit pas être enfermé par un générateur de portes impossible.
7. **Règles de modes :** campagne, THE PIT, guerre des clans, DLC et reconstitutions sont reliés par identifiants, mais conservent leurs politiques propres de mort, rang, replays et propriétés.
8. **Journal fiable :** toute transaction possède un reçu persistant et idempotent : récompense, dommage, rite, propriété, déplacement et réputation ne se répètent pas au reload.
9. **Dépendances déclarées :** système peut lire l'état stable d'un autre, mais ne peut pas écraser arbitrairement sa progression.
10. **Compatibilité :** anciennes sauvegardes migrées par version connue, champs absents initialisés sans inventer des événements rétrospectifs.

## 2. Contrat générique d'un cycle de gameplay

| Phase | Préconditions | Action réelle | Événement de sortie | Checkpoint |
| --- | --- | --- | --- | --- |
| Découverte | Quête/lieu/époque accessibles | Indice, contact, scan | Source reconnue ou piste rejetée | Découverte sans prime |
| Préparation | Acteur libre, ressources/équipement disponibles | Charger, choisir route, assigner | Ordre préparé, conteneurs vérifiés | Avant départ |
| Insertion | Route utilisable, embarquement réalisé | Trajet, entrée, accostage, descente | Arrivée effective | Entrée instance |
| Action | Objectifs actifs, danger cohérent | Combat, infiltration, chasse, construction, commerce | Preuve/objectifs ou crise | Points sûrs du parcours |
| Choix final | Issue conditionnelle disponible | Sabotage, capture, secours, repli | Issue choisie | Avant engagement irréversible |
| Extraction | Destination atteignable | Portage, traversée, embarquement | Équipe et cargo physiquement transférés | Avant/après transfert |
| Conséquences | Résultat et preuve confirmés | Débrief, rite, réception, archive | Reçu écrit une fois | Après transaction |
| Épilogue | Monde modifié, calendrier avancé | Réactions, nouvelle piste, reprise de monde | Crochets futurs planifiés | Sauvegarde durable |

Les phases peuvent être sautées **si leur absence est justifiée** : infiltration sans combat, mission entièrement à distance ou rituel en salle. Toute variante doit documenter explicitement ce qui est contourné et quelles conséquences restent valables.

## 3. Modèle de données de référence à discuter avant implantation

Champs illustratifs ; ne pas créer un second système de sauvegarde à côté de la logique actuelle :

```ts
// Schéma proposé, pas un type ou un export présent dans le dépôt.
type ProposedWorldEvent = {
  eventId: string;                // UUID ou ID stable dédupliqué
  schemaVersion: number;
  atWorldTime: number;            // unité de temps à confirmer dans le jeu
  sceneId: string;
  actorIds: string[];
  sourceSystemId: string;         // ex. SYS-01
  instanceId: string;             // mission, vaisseau, activité, etc.
  facts: Record<string, unknown>; // faits vérifiés, pas conclusions gratuites
  choiceId?: string;
  continuityId?: string;
  evidenceIds?: string[];
};

type ProposedCycleReceipt = {
  idempotencyKey: string;         // instanceId + étape finale + issue
  beforeHash?: string;
  afterVersion: number;
  state: 'prepared' | 'committed';
  effects: string[];              // IDs des écritures réellement validées
};
```

**Principes transactionnels :** retenir la méthode de sauvegarde actuelle et écrire les effets sous un reçu unique ; une tentative interrompue rejoue seulement l'étape non appliquée. Les inventaires, la réputation et les droits de clan ne doivent pas être mis à jour en trois écritures indépendantes susceptibles de diverger.

**Précision R1 du 8 décembre :** cette atomicité concerne les effets détenus par le même propriétaire de sauvegarde. `SaveGame`, les fronts libres et les campagnes de conquête disposent de stockages distincts dans la base inspectée. Leur [protocole de transfert proposé](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) exige réservation, preuve source, application idempotente et confirmation ; aucune transaction globale déjà implémentée n'est supposée. Un transfert incomplet reste visible comme tel et ne rend pas le même acteur ou stock disponible aux deux extrémités.

## 4. Dictionnaire de statuts obligatoires

| Statut | Définition |
| --- | --- |
| IDÉE | Besoin formulé sans décision jouable |
| CONÇU | Dossier complet et recettes, aucune preuve de code |
| DONNÉES | Catalogue/IDs présents, sans expérience prouvée |
| PARTIEL | Une portion est jouable, les sorties manquantes sont listées |
| INTÉGRÉ | Jeu, état, art et sauvegardes raccordés pour le périmètre exact |
| TESTÉ | Scénarios exécutés sur SHA, machine, navigateur et mode indiqués |
| VALIDÉ ART | Revue visuelle/source/poses/gabarits et admission des assets concernés |
| LIVRÉ | Périmètre accepté, PR fusionnée/déployée selon preuve ; n'implique pas l'achèvement de toute la bible |

Une QA automatisée de données n'est ni une partie jouée, ni une validation artistique. Un sprite conceptuel n'est pas un frame d'animation.

## 5. Règles d'acquisition, de rang et de statistiques

Toute entité acquérable (arme, skin, biomask, gauntlet, plasma, bras articulé, monture, véhicule, navire, habitation, compagnon et propriété) documente :

- **Identité et lore :** source, œuvre/édition, version, période, espèce/clan, statut canon attesté / adaptation / original compatible / alternatif / à confirmer.
- **Disponibilité :** époque, mission/rang/rituel/faction nécessaires, présence géographique, conditions de recrutement ou de capture.
- **Modes d'obtention :** achat, fabrication, récupération, récompense, exploration, quête, chasse, capture, cadeau, héritage, événement ; justifier ce qui est plausible par classe d'objet.
- **Qualité et niveau :** rang recommandé ou requis, rareté, état, capacité, limites, coût d'entretien, poids/volume et compatibilités ; pas d'usage impossible dissimulé.
- **Statistiques :** profil commun quand pertinent et profil dédié (arme portée/dégâts/charge, navire moteur/cargo/capteurs, monture endurance/BOND, compagnon comportement/loyauté, base capacité/défense).
- **Existence physique :** localisation, conteneur, montage/slot, orientation/gabarit, transferts et propriétaire.
- **Perte et après-vente :** usure, casse, blessure, capture, destruction, réparation, revente, donation, legs et résidus récupérables.

Ne pas forcer une teinte de peau à porter une statistique. Les équipements des références officielles restent rattachés à la bonne incarnation et ne sont pas déclarés fidèles sans examen des sources.

## 6. Art, animation modulaire et conformité d'échelle

- Un gabarit de référence par archétype d'origine, montage complet des accessoires **par dessus le corps**, puis découpage de chaque pièce alignée ; sauvegarder pivot, socket, axe, z-order et profondeur.
- Éléments articulés ou télescopiques : segments, pivots, zones occultées, hitbox/collider, états déployés et retrait ; si une pièce tourne, elle ne doit pas être aplatie dans une planche.
- Animations distinctes pour profil gauche, droit, dos et face lorsque la scène le nécessite ; pas d'inversion miroir si elle détruit l'asymétrie de l'arme.
- Volume des navires/intérieurs et échelle d'un adulte de référence restent cohérents avec les guides Homeworld et vaisseaux. Une icône de carte n'est pas une taille physique.
- Émission lumineuse des masques, cliquetis Yautja, styles de camouflage, VFX armes/cinématiques et perspectives font partie des contrats visuels.
- L'acceptation artistique consigne source, capture, orientation, proportions, joints, qualité alpha, frames, exactitude du costume et résultat de comparaison.
- Sans sprite validé : fallback explicite *placeholder*, jamais un asset affirmé 1:1.

## 7. Continuités et droits narratifs

- Conserver les décisions de campagne révisée et les rangs L-01 à L-10 ; distinguer rang de combat, certificat rituel et droit d'accès.
- Un personnage connu est recruté seulement dans sa fenêtre de vie/disponibilité ; l'absence pendant un événement filmique retire son recrutement, sans le tuer à l'avance.
- Un mort canon ne réapparaît pas vivant dans la continuité principale ; héritiers, membres de tribu et vengeurs sont des individus nouveaux et traçables.
- Warp/Chroniques/Reconstitutions gardent leurs propres ressources de session et leurs droits limités de transfert.
- Honorabilité : preuves, rang, coutume et témoins ; la furtivité n'est pas une faute automatique ; une rumeur ne vaut pas jugement Enforcer.
- Les missions mémoires biomask et trophées donnent des récits de chasse, sans attribuer automatiquement la possession d'une tête ou l'innocence d'un suspect.

## 8. Stratégie de validation

Pour chaque SYS : test de phase, repli, success/échec, crash/reprise, sauvegarde ancienne, changement de mode, deux acteurs tentant la même récompense, présence unique d'un compagnon/objet, sortie physique et conséquences une heure plus tard. Test de charge limité aux scènes et matériels effectivement disponibles. Les captures en navigateur, timing et revue humaine doivent être rattachés au commit testé.

**Interdiction d'annoncer « terminé » à partir de la seule présence de ce dossier.**
