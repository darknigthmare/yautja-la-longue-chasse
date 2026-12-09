# SPACE-14 — Camouflage optique Yautja pendant l’évacuation

**Yautja — La Longue Chasse. PR #269. Statut : code, interface et tests ajoutés sur la branche, non fusionné, non déployé.**

## Objectif

L’approche furtive des V9–V13 dépendait essentiellement de la vitesse, des silhouettes et des portes. L’évacuation avait une **vraie furtivité accroupie**, mais pas encore de commande jouable de **camouflage optique Yautja**. SPACE-14 ajoute une version autonome et bornée du camouflage au **segment de retour**, sans remplacer le camouflage plus complet du moteur HuntCanvas de la mission principale.

## Mécanique intégrée

- `shipEscapeCloakV14.ts` possède un état local : `cloakedV14`, `cloakChargeV14` de 0 à 100 et `cloakButtonHeldV14`. La commande est déclenchée **sur le front de pression**, pour éviter d’activer/désactiver le camouflage plusieurs fois pendant une seule pression de touche ou de manette.
- La cellule optique se vide tant que le camouflage est actif (**14 points/s**, plus **8 points/s** si le chasseur court), puis récupère progressivement **9 points/s** lorsque le camouflage est désactivé. L’activation demande au moins **10 points de charge**, et l’invisibilité s’interrompt à zéro.
- La réduction réelle de portée de détection est propre à l’équipage : **marines coloniaux** principalement visuels, **drones synthétiques** capables de repérer une signature résiduelle, **Bad Blood** plus aptes à reconnaître une distorsion optique. Les comportements chiffrés constituent un équilibrage **original du jeu**, non une statistique prétendue officielle d’un film.
- Le sprint augmente les perturbations visibles du champ, tandis que l’accroupissement réduit la signature. Ce facteur modifie la **détection et la portée d’attaque**, pas seulement un texte de HUD.
- Une cloison étanche fermée reste un obstacle physique complet à la ligne de vue : le camouflage ne permet ni de franchir un sas verrouillé ni de donner une cible au tireur à travers celui-ci.
- Un joueur utilisant le camouflage continue d’avoir besoin de franchir les portes, de réparer ses conduites, de prendre les vraies cabines et de regagner sa navette avant l’explosion lorsqu’une surcharge a été amorcée.

## Interface et contrôles

Le retour présente un bouton tactile « CAMO », la touche **F**, et la commande de manette configurable **`huntAccessibility.gamepadButtons.cloak`** (par défaut Y/Triangle, bouton 3 du Gamepad API). Le HUD affiche charge restante et état actif/inactif, avec une transparence du personnage lorsqu’il est camouflé ; la préférence `prefers-reduced-motion` évite des effets d’animation imposés.

Le HUD du camouflage et les alertes sont des éléments originaux. Les différentes méthodes de camouflage montrées dans les films, jeux et comics restent une **famille d’assets VFX/SFX à reproduire**, pas un seul filtre CSS déclaré conforme à 1:1.

## Continuité et sauvegarde

La charge utilisée pendant l’évacuation reprend **la fraction d’énergie restante au moment de la victoire dans HuntCanvas**, transmise par la continuité SPACE-12, ainsi que l’état actif/inactif du camouflage. Un Yautja ayant terminé avec 9 % d’énergie ne reçoit donc plus une cellule miraculeusement rechargée à 100 % ; s’il était déjà camouflé, le champ reste actif jusqu’à épuisement. Ensuite, cette charge évolue dans l’**état de combat local** du retour, sans devenir une nouvelle monnaie, propriété de vaisseau ou ressource de campagne. Les quatre valeurs strictes du rapport `boardingClosuresV9` demeurent inchangées. Les anciens appels de `stepShipEscapeV9` n’envoyant pas `cloak` restent valides : la valeur est facultative et le camouflage démarre à zéro.

## Tests

`tests/ship-escape-cloak-v14.test.mjs` couvre les pressions unitaires (clavier/manette/tactile), la tenue sans bascule en boucle, la décharge, l’interruption automatique à zéro, le refus d’activation sans réserve, la régénération, les portées distinctes des équipages, les effets réels sur la santé/alerte et la non-traversée des cloisons.

`npm run test:space:v14` rassemble **19 fichiers de tests** V4–V14 et le workflow `.github/workflows/space-v11-boarding.yml` inclut les nouveaux tests et le lint du domaine.

**État QA :** 67/67 tests de bord des V9–V12 ont déjà réussi dans une exécution réelle antérieure de cette PR. Les nouveaux tests V13 et V14, le typecheck complet et le lint doivent encore être confirmés sur un commit qui contient ces changements. Les fichiers d’art et les manifestes exclus par les premiers checkouts GitHub ont été réintroduits dans les workflows de QA ; Vercel demeure limité par son quota de builds. Pas de fusion ni publication.

## Reste à produire

1. Camouflage modulable par biomask, modèle de cellule, émetteur de poignet et variante technologique Yautja, avec caractéristiques, dégradation et recharge raccordées au **vrai inventaire** du joueur.
2. Réactions tactiques IA au camouflage : drones qui patrouillent à la dernière position détectée, capteurs thermiques, stratégies de camouflage selon faction, lueurs du masque et capteurs d’armes.
3. Animations VFX/SFX haute définition de l’entrée/sortie de camouflage, de la décharge, du shimmer, de la perturbation sous pluie/eau, avec versions propres à chaque œuvre de la franchise et sources vérifiées.
4. Recette sur mobile, manette et clavier après build complet, contrôles de confort visuel, performances et réelle fidélité des modèles.

**Règle de livraison :** le camouflage est une mécanique de jeu codée, pas un rendu de Predator film exact en fidélité 1:1.