# Vérification du raccordement THE PIT — 4 décembre 2026

Le contrôle de provenance couvre les 238 entrées du pack de 18 DLC. Les 18
panoramas et les 12 poses du pack de références ont été entièrement décodés :
dimensions conformes ; alpha transparent et pixels visibles pour les poses.
Le relevé est dans `../reference-packs/technical-checks-20261204.json`.

Les 17 tests de récupération et de comportement DLC passent, ainsi que les 71
tests existants choisis pour le combat, les relectures, les extensions d’arènes
et les confirmations de sélection. Les commandes et comptes figurent dans
`verification.json`. Les fichiers PIT modifiés passent aussi le contrôle ESLint
ciblé sans erreur ni avertissement.

## Scénario navigateur reproductible

Commande : `node scripts/qa-pit-dlc-20261204.mjs`, avec Chromium disponible ou
`CHROMIUM_EXECUTABLE` défini. Fixture :
`tests/browser/pit-dlc-20261204.fixture.tsx`.

Le rapport `browser-report-20261204.json` donne sept contrôles réussis, aucune
erreur JavaScript de page et les empreintes des 164 fichiers source/ressources
utilisés. Il contrôle :

- les 18 packs détectés et l’objectif de contre de Tracker signalé indisponible ;
- une victoire issue des ticks du moteur réel, créditée une fois au profil ;
- le choix d’un titre obtenu et l’isolation immédiate quand le propriétaire
  change dans le composant toujours monté ;
- la conservation des défis après rechargement et la séparation des profils ;
- le filtre de 36 arènes, le rendu du deuxième secteur du panorama et sa sélection ;
- la sélection sur écran de 390 × 844 avec confirmation visible et sans
  débordement horizontal du document ;
- les silhouettes et la pagination des packs absents, le lancement désactivé
  et l’absence de requête de panorama pour ces packs.

Les composants de sélection, de rendu panoramique, de catalogue et de
progression sont ceux de production. Une suite d’entrées publiques pilote le
moteur de combat jusqu’à une victoire ; elle n’invente pas d’événement de gain.
Le visualiseur d’animations du classeur, inutilisé par ce scénario, est exclu
du bundle de fixture.

Ce contrôle porte sur le raccordement des packs et la progression. Il ne valide
pas toutes les images de combattants, toute la navigation du jeu, un exécutable
Windows, ni une fidélité artistique ou canonique 1:1. L’unique objectif
incompatible identifié, `tracker-challenge-2`, reste conservé comme source et
ne restaure pas l’ancien jeu de coups.
