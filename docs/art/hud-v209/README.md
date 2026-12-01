# HUD et interfaces de La Longue Chasse

La suite de la PR 235 raccorde les dix-huit ressources du premier lot restées en réserve. Elle complète aussi les dialogues de la cohorte, les cartes, trois ateliers, les rôles de la triade, la préparation au départ, les compagnons et les signaux de chasse.

[Planche des graphismes](planche.jpg) · [Captures dans les écrans du jeu](en-jeu.jpg) · [Inventaire avec dimensions et empreintes](../hud-v208/inventaire.json)

L’inventaire compte 117 visuels raccordés aux états ou aux commandes du jeu et quatre ressources de prévisualisation dans le bestiaire de l’Hydre. Sur les 32 ajouts de cette suite, six sont des reprises à l’octet de dessins déjà présents dans les sources. Les deux nouvelles cartes utilisent la géométrie et les itinéraires du projet.

## Entrées et conditions d’affichage

| Entrée en jeu | Ce qui est affiché | État qui commande l’affichage |
| --- | --- | --- |
| M002 · Cour de la cohorte | Saar, Harek, Yena ou Tov dans la fenêtre de dialogue | Dernière rencontre ou retour facultatif auprès de Harek ou de Yena |
| M003 · Minicarte de la cité | Chenil, archive et foyer sur le plan | Position du lieu et découverte enregistrée |
| M004 · Ateliers des trois gestes | Bannières de l’anneau, de la poutre et de la cible, repère d’entrée, cercle au sol et éclat de la cible | Atelier choisi, reprise à l’entrée et geste réellement consigné |
| M016 · Galerie de la triade | Plaques d’approche ambre, d’ouverture cyan et de frappe rouge | Postes de répétition, progression des trois signaux, rôle du joueur et plan accepté pour la paire présente |
| M024.2 · Nivalis | Givre aux bords de la vue | Entrée dans la zone de whiteout pendant sa phase active |
| M024.3 · Cinder | Onde du sanctuaire et pictogrammes de l’armement | Impulsion de verrouillage du sanctuaire. Les icônes du Plasmacaster et du Smart Disc s’éteignent pendant le verrouillage énergétique |
| M024.4 · Bestiaire, Hydre de Naraka-Delta | Trois plaques de tête et leur remplissage transparent, consultables en aperçu | Le lecteur règle les valeurs de démonstration. Le boss actuel utilise une vie commune en combat |
| M034 · Quai, sas et journal | Routes et segments communs sous forme de carte | Option consultée et route enregistrée, y compris une destination locale |
| M041 · Râtelier de la chasse solitaire | Voyant vert sur la pièce ou l’étape confirmée | Vérification des lames, reconnaissance de la route et choix entre soin et mobilité |
| M046 · Préparation de l’escorte | Postes occupés ou libres sur 7, 13 ou 19 places, signal de départ au hangar | Rôle du joueur, affectation réelle des spécialistes, contrôles de l’escorte |
| Compagnons · Accords et quartiers | Appel découvert, recrutement, affectation, membre en poste, mission et réserve | État du contact, affectation et déploiement individuels |

## Modes et commandes

- **The PIT.** Depuis la sélection, ouvrir *Chasse coordonnée*. Les profils Assistance, Tag et Hybride proposent Tracker et Falconer ou Scar et Celtic. Le HUD suit les deux combattants, la Traque personnelle, la jauge d’équipe et les transitions du partenaire. Les valeurs initiales, coûts et délais appartiennent à cette recette d’exhibition. [Règles et commandes](../../../docs/pit/CHASSE_COORDONNEE_V209.md)
- **Clan Ship.** Au conseil, la table de charte distingue vivres et matériaux dans les réserves et indique l’état de la coque, le moral collectif et la fatigue du membre consulté. Le hangar et les soins permettent de modifier ces valeurs. Les départs de mission et leurs résultats influent sur le registre sauvegardé. Les valeurs initiales et les coûts constituent des choix d’équilibrage du projet. [Table de charte](../../../production/hud-modes-v208/cadrans-charte.md)
- **Guerre des clans.** Dans les opérations multi-escouades, les pictogrammes indiquent la navigation et la validation avec la configuration enregistrée. Une pression directionnelle engage un pas sur le terrain. La pause, la reprise et la reconnexion demandent un retour des commandes au neutre. [Vérification du profil tactique](../../../production/qa/evidence/rts-manette-v209/controle-manette.json)

## Références visuelles

Les quatre portraits reprennent les acteurs de la nurserie V47 et l’instructeur V72, avec le cadrage des portraits de dialogue du projet. Les teintes et les rôles du trio suivent la fiche R2-M016. Les six pictogrammes des compagnons reproduisent à l’octet les PNG des candidats du 6 novembre. Les armes du HUD de Cinder utilisent les silhouettes des modèles du jeu. Pour les créations originales, la bible décrit les personnages, les signes et les conditions d’affichage. Une comparaison pixel à pixel avec les films ou *Predator: Hunting Grounds* reste à établir.

## Vérifications

Les captures emploient les composants du jeu et des progressions préparées avec les systèmes de campagne. Les contrôles portent sur les états affichés, les actions, les changements de rôle ou de réserve et, selon le parcours, leur restauration. Les recettes de manette utilisent une Gamepad API simulée. Les essais de cette suite couvrent des parcours ciblés.

[Dialogues, triades et résidence](../../../production/qa/evidence/campagne-interface-v209/dialogues-triades-compagnons.json) · [Ateliers des trois gestes](../../../production/qa/evidence/campagne-interface-v209/M004-checks.json) · [Râtelier et escorte](../../../production/qa/evidence/campagne-interface-v209/r2-m041-m046.json) · [Charte](../../../production/qa/evidence/clan-charter-v209/verification.json) · [The PIT](../../../production/qa/evidence/pit-team-v209/browser.json) · [Nivalis et Cinder](../../../production/qa/evidence/meteo-sanctuaire-v209/controle-climat.json)

[Minicarte de la cité](../../../production/qa/evidence/city-map-m003-v209/verification.json) · [Carte des routes](../../../production/qa/evidence/route-m034/browser.json)

[Synthèse des contrôles du lot](../../../production/qa/evidence/campagne-interface-v209/synthese.json) · [Aperçu des trois plaques de l’Hydre](../../../production/qa/evidence/hydre-v209/hydre-bestiaire.png)
