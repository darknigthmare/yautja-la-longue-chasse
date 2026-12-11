# Concepts connus des conversations « Old »

Version du 11 décembre 2026. Dépôt : `darknigthmare/yautja-la-longue-chasse`.

**Ce fichier conserve les concepts actuellement identifiés et les relie aux documents sources. Il ne certifie pas l’exhaustivité des conversations anciennes.** Les exigences visibles, les concepts retrouvés dans le dépôt et leurs états de réalisation sont distingués. Le [rapport de contrôle](README.md) et le [registre vérifiable](VERIFICATION.json) décrivent les limites.

## Règles communes

- Conserver les choix de conception, corrections demandées, ressources produites et tâches encore ouvertes avec leur provenance.
- Traiter la fidélité 1:1 comme une exigence à vérifier pour une référence existante. Les créations originales, effets de camouflage et teintes ne deviennent pas automatiquement des variantes de personnage distinctes.
- Distinguer une source conservée, une mécanique raccordée, une scène jouée et une validation artistique.
- Ne pas déclarer un fil complet à partir de son titre, d’une reprise ou de l’existence d’un document sur le même sujet.

## Réserve

### Demandes identifiées dans les extraits disponibles

- Étendre la capture vivante et la stase aux créatures et ennemis admissibles ; conserver les exclusions des personnages uniques, des sujets protégés et des morts imposées par une quête.
- Faire voir le déploiement des unités et des caisses, leur chute, l’ouverture des parachutes, puis l’atterrissage et la préparation du chasseur.
- Conserver les demandes de complément de gameplay, de contenu et de sprites fidèles 1:1, sans déduire leur livraison complète d’un seul document.

### Concepts écrits dans les documents retrouvés

- Console diégétique en six étapes Monde/Stase/Escouade/Équipement/Insertion/Briefing.
- Captifs individuels possédés ou capturés vivants ; exclusions des morts, alliés et personnages protégés.
- Déploiement, parachutage, manifeste et charge ; équipement du chasseur et armement des proies séparés.
- Territoires hybrides, supports, stase, soins et bilan persistant.

### Sources vérifiées

- [docs/gameplay/RESERVE_CONTINUATION_V8_2026-12-10.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d51d165e76fbd6731d8d6d38e4ee7270bc70e909/docs/gameplay/RESERVE_CONTINUATION_V8_2026-12-10.md) — commit `d51d165e76fb`.
- [docs/gameplay/reserve-hunt-command-v1.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/reserve-hunt-command-v1.md) — commit `47e43fe35612`.
- [docs/art/reserve-native-art-audit-v5-20261210.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d51d165e76fbd6731d8d6d38e4ee7270bc70e909/docs/art/reserve-native-art-audit-v5-20261210.md) — commit `d51d165e76fb`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Personnages modulaires

### Demandes identifiées dans les extraits disponibles

- Reprendre les corrections des personnages et les éléments restés ouverts, avec génération des ressources manquantes et exigence de fidélité 1:1.
- Les extraits accessibles des fils 4 à 6 sont surtout des demandes de continuation. Les détails ci-dessous proviennent des documents retrouvés sur GitHub ; ils ne sont pas présentés comme une transcription complète de ces fils.

### Concepts écrits dans les documents retrouvés

- Adaptation du personnage, des pièces et des attaches selon le gabarit et le mode de déplacement.
- Montages exclusifs du même tentacule Clan Leader aux poignets et au haut du plastron.
- Canopy : déploiement, portage, occupation du dos, navigation et reprise.
- Forge et Grand Trophy Hauler : présence, services, acquisition et utilitaires.

### Sources vérifiées

- [docs/freeroam-modular-suite-v265.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d64af65411c8f13e2387e2b73c522072e3abfc6f/docs/freeroam-modular-suite-v265.md) — commit `d64af65411c8`.
- [docs/freeroam-modular-suite-v253.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/freeroam-modular-suite-v253.md) — commit `47e43fe35612`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Vocalisations et PHG

### Demandes identifiées dans les extraits disponibles

- Préparer le mimicry d’un piège lançable avant le lancer, puis le jouer au déclenchement.
- Prévoir un piège sonore posé, avec la scène de Predators autour du cadavre du personnage joué par Danny Trejo comme référence demandée.
- Compléter les armes, objets lançables, animations, sons, sprites et comportements PHG absents ou non fonctionnels.

### Concepts écrits dans les documents retrouvés

- Programmation préalable de voix et du déclenchement des leurres/pièges, lancement ou pose et fixation à un corps réel.
- Propagation sonore aux IA, lecture audio positionnelle, capture Congo acquise, pause et reprise des impulsions.
- Comportements d’armes PHG, récupération, Crossbolt, Oni, brûlures et équipements de soutien.
- V284 relie gantelets, bouclier, bras et drones aux dégâts réels et observations de The Isles.

### Sources vérifiées

- [docs/gameplay/reprise-vocalisations-phg-v284-20261210.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/gameplay/reprise-vocalisations-phg-v284-20261210.md) — commit `e181d65f8fd5`.
- [docs/gameplay/reprise-vocalisations-phg-v275-20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/reprise-vocalisations-phg-v275-20261209.md) — commit `47e43fe35612`.
- [docs/gameplay/phg-art-v280-20261210.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e181d65f8fd5efa44cdf32b3717c72c3d12a31da/docs/gameplay/phg-art-v280-20261210.md) — commit `e181d65f8fd5`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Animations gore

### Demandes identifiées dans les extraits disponibles

- Conserver la continuation des animations et prélèvements. L’extrait direct de 6-Old ne donne pas sa liste complète ; 8-Old est seulement cité par une reprise.
- La reprise accessible demande de varier prélèvements rapides et soignés, préparation différée des trophées, gestes et poses de victoire, pièces et anatomies adaptées aux proies. Ces demandes sont rattachées au domaine sans prétendre identifier chaque message du fil ancien.

### Concepts écrits dans les documents retrouvés

- Méthodes rapide/soignée, nettoyage différé, corps porté ou suspendu, conservation des trophées.
- Anatomies explicites humain/synthétique/xénomorphe/Yautja/faune et petites pièces compatibles.
- Stock anatomique partagé et non-duplication des sous-pièces.
- Gestes et poses de victoire occasionnelles avec rugissement, interruption et persistance.

### Sources vérifiées

- [docs/CHANTIER_GORE_V282.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/f8e21b0206c604a9e4165e7f98dea7a1080e1186/docs/CHANTIER_GORE_V282.md) — commit `f8e21b0206c6`.
- [docs/hunt-feedback-v281.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/hunt-feedback-v281.md) — commit `47e43fe35612`.
- [production/hunt-feedback-v282/README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/f8e21b0206c604a9e4165e7f98dea7a1080e1186/production/hunt-feedback-v282/README.md) — commit `f8e21b0206c6`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Planètes

### Demandes identifiées dans les extraits disponibles

- Compléter de manière cohérente les planètes et les autres astres de la carte.
- Faire évoluer lentement leurs positions pendant le jeu et documenter les conséquences.
- Écrire ces concepts dans la bible, puis suivre séparément leur implémentation et la production des sprites.

### Concepts écrits dans les documents retrouvés

- Carte plus dense avec identités distinctes : corps, contrats, scènes, fronts et directions artistiques.
- Horloge orbitale de campagne et déplacements lents persistants, distincts de l’âge et des ellipses narratives.
- Trajectoires hiérarchiques, point d’approche, ciel, exposition et conséquences bornées.
- Régions, camps, caches, faune, connaissance, revisites et extraction physique.

### Sources vérifiées

- [docs/campagne/planetes-vivantes-20261210/BIBLE_PLANETES_VIVANTES.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/71c55f15722b0b7cad3264535c14950b07da59b7/docs/campagne/planetes-vivantes-20261210/BIBLE_PLANETES_VIVANTES.md) — commit `71c55f15722b`.
- [docs/campagne/planetes-vivantes-20261210/SUIVI_IMPLEMENTATION.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/71c55f15722b0b7cad3264535c14950b07da59b7/docs/campagne/planetes-vivantes-20261210/SUIVI_IMPLEMENTATION.md) — commit `71c55f15722b`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Parcours de vie et code

### Demandes identifiées dans les extraits disponibles

- Suivre une vie Yautja de la naissance à la fin de vie.
- Décrire les Bad Blood comme des individus qui transgressent le code et peuvent s’en prendre à d’autres Yautja.
- Proposer vingt apprentis différenciés : sexe, morphologie/race, origine, spécialités, histoires, mentalités, réactions, statistiques et apparence.
- Différencier les enfances selon les origines choisies, avec clans, lieux et actions propres, et suivre les systèmes transversaux associés.
- Le premier message accessible de la série est tronqué ; ce relevé ne reconstitue pas les passages invisibles.

### Concepts écrits dans les documents retrouvés

- Séparer morphologie, origine, âge, rang, réputation et fonction ; voies Bad Blood, exilé et Enforcer situées.
- Six foyers originaux d’enfance avec lieux, actions et contraintes propres.
- Vingt apprentis individuels avec origines, histoire, mentalité, apparence, statistiques, réactions et accords.
- Parcours de vie, loyauté, mort, mémoire, succession et recherche du prototype à Saal.

### Sources vérifiées

- [docs/gameplay/life-paths-v10-20261210.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/6ca7b965a291f98d40f6da19bf171826146d69cb/docs/gameplay/life-paths-v10-20261210.md) — commit `6ca7b965a291`.
- [docs/gameplay/life-paths-lore-v1.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/life-paths-lore-v1.md) — commit `47e43fe35612`.
- [docs/gameplay/birth-clans-v2-20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/birth-clans-v2-20261209.md) — commit `47e43fe35612`.
- [docs/gameplay/apprentice-mentorship-v2-20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/gameplay/apprentice-mentorship-v2-20261209.md) — commit `47e43fe35612`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Envois, audit et prothèses

### Demandes identifiées dans les extraits disponibles

- Conserver le suivi des PR, leur intégration et les travaux encore ouverts.
- Auditer ensemble le jeu, la bible et les classeurs, avec dix priorités et des statuts explicites.
- Prévoir un lieu dédié aux prothèses, aux soins d’un membre défectueux et à la reconstruction après des dégâts ou pertes persistants.
- Permettre de discuter pose volontaire et réparation, avec conséquences d’honneur à vérifier et traitement des Bad Blood, sans système excessivement punitif. La demande culturelle initiale était interrogative : une règle de campagne ne devient pas un fait canonique universel.

### Concepts écrits dans les documents retrouvés

- Audit croisé jeu, bible et classeurs avec dix priorités et états Conçu/Code/Jouable/Vérifié/Fidélité.
- Lieu physique de soins/reconstruction, blessures persistantes, restauration et prothèses.
- Pose médicale gratuite et transformation volontaire avec devis ; conséquence culturelle locale distincte du rang et du statut Bad Blood.
- Retour de chasse, trajet au soin, reconstruction, rechargement et présence visuelle.

### Sources vérifiées

- [docs/campagne/atelier-reconstruction-v1-20261208.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-reconstruction-v1-20261208.md) — commit `821a91f98015`.
- [docs/audit-global-20261209/REPRISE_ENVOIS_GITHUB_2_20261209.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/audit-global-20261209/REPRISE_ENVOIS_GITHUB_2_20261209.md) — commit `47e43fe35612`.
- [docs/audit-global-20261209/README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/47e43fe35612d761af98f25980b3b424db43290c/docs/audit-global-20261209/README.md) — commit `47e43fe35612`.
- [docs/campagne/atelier-reconstruction-visible-v1-20261210.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-reconstruction-visible-v1-20261210.md) — commit `821a91f98015`.

Les autres chemins de code, manifestes, ressources et limites de réalisation sont conservés dans le registre JSON. La présence de cette documentation ne remplace pas la comparaison au fil complet.

## Synchronisation des fichiers et nettoyage

- Retrouver les fichiers locaux manquants et leurs versions livrées.
- Les conserver sur GitHub avec chemins, tailles, empreintes et méthode de restauration pour les archives.
- Relire les copies distantes avant de nettoyer les sources correspondantes.
- Actualiser les accès de la page développeur pour les travaux récents.
- Garder les fils « Old » tant que leur contenu intégral et leurs concepts ne sont pas tous rapprochés de fichiers conservés.

Le [reçu du complément A](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/bfdd6a760ce9baf447890c15c4cdf336aca91bcf/complements/20261210-095555/REMOTE-READBACK.json) et le [nouveau reçu C1](REMOTE_READBACK_C1_2026-12-11.json) fournissent des preuves de conservation limitées à ces ensembles. Les lots B/D/D2 et les six autres originaux de customisation restent à rapprocher de leur destination distante prévue.

## État de chaque conversation

Les vingt titres directement observés figurent dans [README.md](README.md). Pour chacun, `full_transcript_reviewed` vaut `false`, `all_deliverables_matched` et `all_concepts_matched` restent indéterminés, et `archive_eligible` vaut `false`. Cette valeur traduit une preuve manquante ; elle ne prétend pas que tous les concepts ou fichiers du fil sont absents.
