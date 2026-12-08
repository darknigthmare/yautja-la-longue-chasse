# Poses montées, actions et Falmer — continuation du 6 décembre 2026

Cette continuation corrige le placement du personnage modulaire sur les deux montures et poursuit les éléments animés manquants. Elle conserve le travail publié dans `ebe74c8dac131ce38ca768c5048f93eb0f5536b3` : portage des armes, montée/descente dans V156 et gestion du mouvement réduit. La branche distante a avancé pendant la production ; ses changements ont été réunis avec ce lot avant la vérification finale.

## Correction du cavalier

Le problème venait en partie de la correspondance entre le côté anatomique des découpes et le côté visible de la projection. Une jambe utilisait la hanche d’un côté pour atteindre le flanc opposé. Les mains se croisaient, et une botte éloignée était rendue séparément devant le corps de la monture.

Le côté proche utilise maintenant les articulations `Back` correspondant au côté gauche des sources. Les deux chaînes de jambes gardent leurs points d’origine ; la jambe éloignée reste entièrement dans le plan arrière. Les appuis du rhinocéros descendent le long du flanc pour redresser le tibia et cacher réellement la genouillère éloignée. Les étriers visibles de la monture biomécanique gardent leur rôle de repère.

Le bassin suit le fond de selle. Le torse accompagne le mouvement dans une plage bornée, en fonction de la portée réelle des bras. Les articulations tournent ; aucune longueur de membre n’est étirée. Les modèles conservent leurs proportions propres et une échelle uniforme par monture : 1,12 pour le rhinocéros et 1,05 pour la biomécanique.

Les avant-bras et les mains forment une passe de dessin devant le bord de selle. Chaque os est rendu une seule fois. Le canon d’épaule utilise son articulation de repos pour dégager le visage et le cou de la monture. La caméra fixe conserve l’espace nécessaire aux armes rangées et au cavalier au sol.

## Éléments produits

| Ensemble | Contenu |
| --- | --- |
| Actions du rhinocéros | 6 poses d’attaque et 6 de réaction au choc |
| Actions de la biomécanique | 6 poses d’attaque et 6 de réaction au choc |
| Catalogue actuel des montures | 60 poses : 2 montures × 5 clips × 6 images |
| Plans des nouvelles actions | 24 bases, 24 premiers plans de selle et 4 atlas |
| Falmer | 2 états d’origine conservés et 6 positions intermédiaires |
| Mains en prise | 16 dessins : 6 paires natives et 2 paires pour les cavaliers associés |

Les 36 anciennes poses de monture gardent leurs pixels. Leurs repères de mains et les appuis du rhinocéros sont corrigés. Les PNG d’action sont produits à partir de nouvelles planches, extraits et inscrits dans le même canevas de 640 × 768 avec le même sol. Les premiers plans contiennent les véritables pixels du bord de selle, sans repeindre le cavalier.

Les nouveaux dessins de mains sont des alternatives réservées au montage à cheval. Les mains d’origine et les corps restent présents. Une paire ne remplace que les pièces de son propriétaire et les identifiants explicitement correspondants. Une pièce empruntée sans variante de prise conserve sa propre image ; elle ne reçoit pas une main d’un autre personnage pour compléter artificiellement le lot.

Les références, prompts, sorties natives et extractions reproductibles sont conservés dans [actions](actions/README.md), [Falmer](falmer/README.md) et [mains en prise](grip-hands/README.md). Les captures de preuve ne sont pas comptées comme de nouveaux sprites de jeu.

## Comportement dans le jeu

### Allures et actions

Chaque attaque ou réaction dessinée dure 600 ms, avec six positions de 100 ms et sans boucle. Dans l’atelier, le déclenchement part toujours de la première image, indépendamment du temps déjà passé à marcher. La lecture revient ensuite à l’allure choisie. Une nouvelle monture remet aussi cette allure à zéro : une attaque au repos ne repart plus sur la course mémorisée de la monture précédente.

La pause et le mouvement réduit arrêtent la lecture. L’avance manuelle parcourt les vraies images et reste sur la dernière. Dans V156, l’instant du choc existant déclenche l’image de réaction correspondante ; une montée ou descente conserve priorité. L’attaque est inspectable dans l’atelier et ne crée pas une nouvelle commande de dégâts ou une IA de combat.

### Équipement, portage et transitions

Les pièces, les retraits, les remplacements et les modèles d’armes viennent de la véritable apparence et du véritable chargement. Le portage publié dans `ebe74c8` reste le seul renderer de rangement. Les nouvelles passes de mains ne dupliquent pas ses armes. Le préchargement vérifie aussi les sprites rangés et les mains dédiées ; une image indisponible affiche une reprise explicite sans modifier les sélections.

La montée et la descente réelles de V156 sont conservées : ticks gelés pendant le geste, pause et suspension respectées, annulation possible avant le retour, transaction soumise une seule fois une fois au sol, réessai explicite après refus d’écriture. Le correctif du mouvement réduit reste actif. Aucun format de sauvegarde, coût, BOND ou calcul de fatigue et de blessures n’est changé.

### Falmer porté

**Animation du Falmer** inspecte les huit positions sur le personnage modulaire sélectionné, en conservant ses autres pièces. Une vue agrandie permet de relire le mécanisme. Ouvrir, fermer, inverser, mettre en pause et avancer d’une image ne modifient pas la pièce sauvegardée. Seuls **Équiper l’état fermé** et **Équiper l’état ouvert** enregistrent l’un des deux identifiants historiques.

Les deux extrémités lisent les PNG d’origine. Les six états intermédiaires restent propres à l’atelier ; ils ne créent pas six masques supplémentaires. Une variante modulaire active est nécessaire, selon le contrat existant des accessoires de cette collection.

## Vérification et preuves

| Contrôle final | Résultat |
| --- | --- |
| Suite ciblée combinée | **125/125 tests**, aucun échec |
| TypeScript | **13 racines modifiées**, aucun diagnostic sémantique ; syntaxe de **1 183 sources** |
| ESLint | **24 fichiers**, aucun diagnostic |
| Navigateur monté | **76 contrôles**, aucune erreur ni ressource manquante |
| Portage et entrée Falmer dans la collection | **9 contrôles**, aucune erreur ni ressource manquante |
| Falmer porté | **10 contrôles**, aucune erreur ni ressource manquante |
| Régression native à pied | **232 observations**, 96 mélanges, 27 captures, 288 ressources |
| Contacts | **18 720 cas**, 52 anatomies et 60 poses ; écart maximal **0,000008004 pixel source** |
| Exports reproductibles | **152 sorties monture**, **8 sorties Falmer**, **18 sorties mains**, sans différence |
| Cycles du composant monté | **10 GIF** et leurs 60 frames ; 116 PNG de contrôle au total dans le dossier final |

Les 18 tests de poses/mains et les 9 tests Falmer/mains figurent dans les 125 tests ; ils ne s’ajoutent pas au total. Les observations natives, les cas géométriques et les contrôles navigateur mesurent des choses différentes.

Le résultat final consolidé est enregistré dans `qa/verification.json`, avec les empreintes des fichiers vérifiés. Les sources et comportements sont contrôlés séparément : tests, diagnostics TypeScript ciblés, lint, export des images, contraintes de contact, navigateur réel et revue des pixels capturés.

- `pose/final/` : corps natifs, cavaliers associés, deux directions, actions, transitions, pause, mouvement réduit et vraie séquence V156.
- `carry/browser/` : chargements réels, absence de doublons, reprise après une image d’arme volontairement indisponible et entrée Falmer dans le véritable éditeur de collection.
- `falmer/browser/` : huit positions portées sur les deux cavaliers, miroir, équipement explicite, sauvegarde, mobile, mouvement réduit et reprise après erreur.
- `qa/native-browser/` : conservation du rendu à pied des six corps et des armures ajustées.
- `actions/technical-check.json` : formes entières, recomposition et conservation des anciennes images.

Les dossiers `first-pass`, `second-pass` et `actions-precheck` sont des étapes antérieures. Leurs captures ont permis d’identifier les défauts ; leurs comptes ne sont pas additionnés aux résultats finaux. Le premier contrôle Falmer avait laissé un viewport de personnage invisible malgré le chargement des images : la capture rejetée et sa correction sont documentées. Les premières vérifications ont aussi corrigé un niveau d’amélioration invalide dans la fixture et actualisé les anciennes assertions de plans anatomiques pour la nouvelle correspondance proche/éloignée. Le premier contrôle de portage utilisait un chargement de fixture auquel le disque n’était pas débloqué ; la sauvegarde l’excluait correctement. La fixture a reçu un inventaire de contrôle valide sans modifier les règles du jeu.

Les rapports des commits précédents restent dans leurs dossiers historiques. Aucun ancien succès de CI n’est présenté comme un résultat du nouveau commit.

## Reproduire

```sh
python3 production/mount-animations-20261206/export.py --check
python3 scripts/export-falmer-mask-animation.py --check
python3 scripts/export-mounted-grip-hands.py --check
node scripts/build-mounted-hunter-contacts.mjs --check
MOUNT_QA_OUTPUT=production/mounted-refinement-20261206/pose/browser node scripts/qa-mounted-hunter-contacts.mjs
NODE_OPTIONS=--max-old-space-size=4096 node production/mounted-refinement-20261206/qa/typecheck.cjs
USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium MOUNT_QA_RECORD_GIF=1 MOUNT_QA_GIF_CLIPS=idle,walk,run,attack,hurt MOUNT_QA_OUTPUT=production/mounted-refinement-20261206/pose/final node scripts/qa-mounted-hunter-animations.mjs
USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium node scripts/qa-mounted-carry-refinement.mjs
USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium node scripts/qa-falmer-mask-animation.mjs
USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium NATIVE_EQUIPMENT_REPORT_DIR=production/mounted-refinement-20261206/qa/native-browser node scripts/qa-native-outfit-masters.mjs
```

Les scripts acceptent aussi `USER_VARIANTS_BROWSER_PROVIDER` pour un fournisseur de Chromium exposant `executablePath()` et `args`. Les commandes et résultats de la suite ciblée figurent dans `qa/`.

## Fidélité et éléments encore absents

**Statut artistique : `generated-unvalidated`.** Les originaux conservés sont comparables à l’octet près, et les contacts sont mesurables. Cela ne certifie pas la fidélité artistique 1:1 des nouveaux dessins. Les prises, les phases d’attaque, les surfaces cachées et les plaques intermédiaires du Falmer restent reconstruits à partir d’images fixes. Les gabarits sources gardent aussi leur perspective d’origine ; les rotations de leur squelette ne créent pas une nouvelle anatomie dessinée en trois dimensions.

Le corps Radiant reste absent après le refus déjà documenté. Les sous-corps découverts noir-rouge et mécanique bleu acier restent non résolus ; les références ne documentent pas toutes les surfaces cachées. Le fusil bleu acier reste tronqué dans sa source. Le mélange universel des accessoires de référence directement sur les six corps natifs n’est pas introduit par ce lot. L’inventaire courant est dans `production/user-variants-series02/missing-assets.json`.

Les essais portent sur les composants et les scénarios décrits, pas sur une campagne complète. Le contrôle TypeScript est ciblé ; aucun build global ni déploiement de production n’est revendiqué. La publication continue dans la PR #260 en brouillon.
