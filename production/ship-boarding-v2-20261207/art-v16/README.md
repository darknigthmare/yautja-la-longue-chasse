# Abordage V16 — sprites originaux et audit d’art

**Statut : `pending-human-review`. Aucune validation artistique humaine ni certification canonique 1:1 n’est revendiquée.**

Ce lot contient **12 PNG individuels** : dix poses du même captif civil original, une console et une vanne. Le catalogue décrit aussi deux images de porte déjà présentes dans Git, réutilisées sans duplication. Les nouveaux PNG représentent **20 274 952 octets**. Ils conservent exactement les octets produits par `image_gen.imagegen` : aucune réduction, découpe, retouche d’alpha ou recompression n’a été appliquée.

L’audit part du commit `1b221962caa98157764ec91f8ea2d58dbb36d756`. Il couvre les douze entrées `category: art` du manifeste d’abordage. Le raccord de ces images au moteur natif est un travail distinct : ce dossier décrit les sources et la qualification des images, sans transformer une livraison de sprites en preuve de campagne ou d’animation complète.

## Identité et références

Le corps représenté correspond à l’acteur déjà écrit dans `app/game/systems/shipBoardingCaptivesV10.ts` : `barge-ecorcheuse-captive-01`, « Captif de la soute », `origin: project-original`, `species: offworld-noncombatant`. Le personnage est une création civile originale et anonyme, sans attribution à un personnage canonique. Sa référence commune est `public/game/ships/boarding-v16/captive-idle.png`. Les neuf autres poses ont explicitement reçu cette image comme référence.

La tenue reste une combinaison de travail gris sauge, avec panneau beige sur la manche, protections souples aux coudes et aux genoux, ceinture sombre, une petite poche de ceinture et bottes. Les poses entravée, de marche, de grimpe, au sol et portée conservent cette identité. La pose portée ne contient aucun sauveteur : son point d’appui au bassin/abdomen est destiné à se superposer au véritable chasseur. Les collisions de l’acteur restent sous la responsabilité du moteur, avec le corps existant de 48 × 94 unités.

La console et la vanne sont deux créations utilitaires originales. Leurs références observées sont `public/game/ship-interior/v23/navigation-console.webp` et `public/game/ship-interior/v21/wall-machinery.webp` : métal anthracite usé, nervures et chanfreins bronze, commandes encastrées, accents cyan et ambre. Une console ne constitue pas à elle seule une salle de réacteur propre à chaque classe de coque.

`references.json` donne les chemins, blobs Git, SHA-256, tailles et mesures des **neuf références existantes inspectées**. Le dépôt possède déjà **141 fichiers sous `public/game/ships`** ; leur absence dans un checkout réduit ne constitue pas un manque d’art.

## Fichiers et ancrages

Les mesures exactes, SHA-256, URL runtime et pivots sont dans `manifest.json`. Les fichiers sont installés sous `public/game/ships/boarding-v16/`.

| Famille | Fichiers individuels | Dimensions réelles |
|---|---|---|
| Identité et entraves | `captive-idle.png`, `captive-restrained.png` | 1024 × 1536 chacun |
| Marche | `captive-walk-01.png` à `captive-walk-04.png` | 1024 × 1536 chacun |
| Grimpe | `captive-climb-01.png`, `captive-climb-02.png` | 1024 × 1536 chacun |
| Blessure et portage | `captive-downed.png`, `captive-carried.png` | 1536 × 1024 chacun |
| Mécanismes | `reactor-console.png`, `pressure-valve.png` | 1254 × 1254 chacun |
| Porte existante, réutilisée | `airlock-frame` → `ship-interior/v21/door-frame.webp` | 1023 × 1537 |
| Feuille existante, réutilisée | `airlock-leaf` → `ship-interior/v21/door-leaf.webp` | 941 × 1672 |

Le seuil est identique pour les quatorze entrées : **alpha strictement supérieur à 8/255**. `alphaBounds` utilise `[left, top, right, bottom]`, avec gauche/haut inclus et droite/bas exclus. Le pivot est normalisé dans ce rectangle. Les PNG complets restent inchangés ; un rendu peut employer ces coordonnées comme rectangle source de `drawImage`.

Les poses debout et de marche ont un pivot bas centré. La grimpe utilise le support du pied inférieur : source x = 357 pour la première pose, x = 470 pour la seconde. La pose au sol s’ancre au bas de son propre cadrage horizontal. Pour le captif porté, le point d’appui est **[800, 265] dans le PNG**, soit **[0.55125101, 0.27529924] dans ses alphaBounds**. Ce sont des ancrages d’intégration proposés ; la continuité de mouvement reste à examiner dans la scène native.

Le cadre et la feuille de porte n’ont pas le même rapport de forme. L’ouverture centrale du cadre est mesurée par rangées dans le manifeste ; le rectangle `[269,180,752,1491]` est une zone intérieure garantie transparente, volontairement conservatrice aux épaules inclinées. Une composition du sas doit conserver les proportions et employer le masque réel du cadre pour l’alignement. Ces fichiers seuls ne prouvent pas une porte articulée achevée.

## Inspection et corrections

`technical-inspection.json` consigne les contrôles effectivement exécutés sur les douze PNG : décodage RGBA, pixels transparents présents, aucun pixel d’alpha supérieur à 8 sur le contour du canevas, empreintes distinctes, correspondance octet pour octet avec la sortie originale du service. Les dimensions retournées par le service sont mesurées, sans supposer qu’elles correspondent aux dimensions demandées dans le prompt.

**16 appels individuels ont produit 12 images retenues et 4 candidats écartés.** L’historique conserve chaque prompt et l’empreinte de sa sortie :

- Marche 03 : le premier candidat répétait l’ordre des membres du premier contact. Le second présente le bras proche en avant et la jambe proche en arrière.
- Marche 04 : le premier chevauchement de jambes était trop proche de la phase de passage précédente. Une correction a ajouté une grande poche de cuisse absente de la tenue ; cette poche a ensuite été supprimée en conservant la pose corrigée.
- Vanne : le premier candidat touchait les bords gauche et droit avec ses brides, avec 197 pixels de contour au-dessus du seuil d’alpha. La seconde génération montre les extrémités complètes et des marges dégagées.

Les quatre PNG écartés ne sont ni installés au runtime, ni dupliqués dans ce dossier. Leurs prompts, empreintes et motifs d’exclusion sont dans `generation-history.json`. Les images retenues sont elles-mêmes les sources intégrales livrées. Une régénération bit à bit n’est pas promise.

Certains aperçus montrent les valeurs RGB conservées sous des pixels transparents. Les mesures portent sur le canal alpha réel ; aucune suppression manuelle de fond n’a été pratiquée. Le compositing et les bords devront aussi être examinés sur les fonds réellement rendus par le jeu.

## Audit des douze catégories du manifeste

`art-category-audit.json` conserve les identifiants exacts, leurs statuts de départ et les preuves de l’inventaire. Aucun manque ci-dessous n’est déclaré terminé par la seule présence des douze nouveaux PNG.

| Catégorie | Apport ou art existant | Travail restant |
|---|---|---|
| `alarm-lights` | Petits témoins ambre/cyan dans les sources inspectées ; aucun nouveau jeu de lampes d’alarme. | États indépendants, propagation de l’éclairage d’urgence et lisibilité native. |
| `bulkhead-modular` | Cadre, feuille, nervures et murs existants ; deux portes référencées par V16. | États fermé, bloqué, abîmé et articulation liée aux collisions. |
| `cinematic-explosion` | Effets de destruction de pod déjà présents : noyau, anneau, suie, fragment, fumée. | Séquence de grande coque, échelle, propagation et comportement approprié dans l’espace. |
| `damage-ship-silhouettes` | Profils et dessus intacts existants ; un fragment de pod. | Silhouettes réellement déformées par classe et débris associés à leurs sources. |
| `departure-full-sequence` | `shipProfileAssetPath(playerShipId)` conserve le modèle réel du joueur. | Mise en scène native complète et continuité entre vaisseaux, caméras et éclairages. |
| `emergency-thrust-vfx` | Ondes et traînées d’entrée atmosphérique présentes ailleurs. | Émissions propres aux propulseurs, pivots, phases et direction ; une traînée d’entrée ne suffit pas. |
| `escape-pods` | Capsule et vue de dessus existantes, liées par le catalogue à Dek/Badlands. | États d’accès, occupants, éjection et secours ; aucune interchangeabilité générique affirmée. |
| `gangway-airlocks` | Cadre/feuille réutilisés ; échelle de service inspectée. | Composition native du sas, passerelle articulée, câbles et embranchements. |
| `reactor-original-hulls` | **Console et vanne originales livrées.** | Réacteurs complets et architectures multi-ponts propres aux coques originales. |
| `sentry-turrets` | Aucun nouveau sprite mécanique de tourelle. | Conception de référence, visée, tir, dégâts, pivot du canon et raccord aux projectiles. |
| `v10-original-captive-animated-1to1` | **Dix poses d’une même identité civile originale.** | Transition de libération, cycle de panique, pose de mort dédiée ; revue du rythme, des appuis et du portage. |
| `vacuum-sparks` | Fumée/vapeur et fragment de pod existants dans un autre contexte. | Jets atmosphériques directionnels, gel, particules sous pression, feu/fumée et débris de coque. |

Le profil de capsule et les coques inventoriées conservent leur identité et leurs qualifications existantes. Aucune coque canonique n’est substituée à une coque originale de l’abordage. Les marqueurs d’approximation déjà présents dans `shipCatalogue.ts` restent applicables.

## Portée de la livraison

Ce lot produit des images et leur provenance, sans modifier `HuntCanvas`, `GameClient`, les anciennes images ou les preuves V14/V15. Il ne contient pas une validation des contrôles, du combat, de la sauvegarde, de la cadence d’animation ou de l’ensemble de la CI. Ces qualifications appartiennent aux preuves d’intégration qui consomment les sources figées de ce dossier.

La revue humaine attendue porte notamment sur la cohérence du visage et des vêtements, l’alternance des membres à huit images par seconde, les ancrages de grimpe, le support du corps porté, les bords sur fonds clairs/sombres et la lisibilité à la taille réelle. Les détails canonique 1:1 restent séparés de cette création originale et de l’inspection technique.
