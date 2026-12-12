# Sortie orbitale de Saal — qualification de la scène et de son panneau

Date : 10 décembre 2026. Résultat final : **94 contrôles réussis, quatre captures, aucune exception JavaScript ni ressource manquante**. Les 979 entrées source recensées par la recette sont restées identiques pendant cette passe. Le résultat complet, ses empreintes et les contrôles individuels figurent dans [report.json](report.json).

## Ce qui a été réalisé

`WarpPrototypeSearchSceneV10.tsx` et sa feuille de style présentent une sortie jouable dans le théâtre orbital de Saal. Le pilote utilise les flèches, ZQSD/WASD ou les boutons tactiles ; Espace coupe le cap automatique et freine avec l’inertie native. Le cap automatique appelle les mêmes étapes `galaxyFlight` que le pilotage manuel. L’interface envoie des commandes bornées de 250 ms et dessine le dernier état confirmé. Elle ne transmet pas une position calculée séparément à la sauvegarde.

Les contrôles de capteur s’ouvrent après une approche physique suffisamment lente. L’écho minéral précède la récupération de la balise ; le repère du contact mobile reste absent avant cette récupération. Le Conseil demande deux mesures, la recherche indépendante trois. La tenue d’approche est suivie d’un retour physique et d’un rapport au point d’entrée. Le retrait permet de préparer une nouvelle sortie.

La pause, le changement d’onglet, la perte de contexte, une archive remplacée et une écriture incertaine arrêtent le contrôleur. Une reprise explicite le réactive. La perte de focus libère les commandes maintenues, y compris le frein. Les coordonnées visibles sont comparées aux positions natives dans le DOM.

## Scénarios réellement exécutés

| Groupe | Contrôles réussis | Contenu |
| --- | ---: | --- |
| Ordinateur, 1320 × 1100 | 30 | Propulsion maintenue au clavier, freinage, annulation du cap, libération du frein en quittant le focus, approche et capteurs, deux mesures avec appui du Conseil, tenue d’approche, pause/rechargement, retour complet et rapport durable. |
| Mobile tactile, 390 × 844 | 50 | Commandes tactiles, trois mesures indépendantes, reprise exacte, refus avant écriture et après écriture durable, retry idempotent, archives plus récentes/anciennes/absentes/protégées, changement de propriétaire ou de coque, suspension et autre activité, branches au même compteur, réordre profond des clés JSON, retour et rapport. |
| Panneau Warp réel | 11 | Même nœud de scène au départ, pendant le vol, les réglages, le retour et le rapport ; coque issue du reçu natif ; autres commandes Warp retirées pendant la sortie ; champs Warp antérieurs préservés ; retrait et reprise d’une seconde sortie. |
| Ressources et erreurs | 3 | Aucune exception du navigateur, aucun fichier demandé manquant, 58 images natives sélectionnées effectivement servies. |
| **Total** | **94** | Chaque contrôle est nommé dans le rapport JSON. |

La recette n’utilise pas un compteur de réussite fixé à l’avance pour produire son résultat. Elle additionne les contrôles effectivement terminés et échoue dès qu’une assertion ou une interaction requise échoue.

## Archives alternatives au même numéro de révision

La preuve antérieure au correctif est conservée dans [diagnostics/same-revision-before.json](diagnostics/same-revision-before.json), avec le [script effectivement exécuté](diagnostics/same-revision-before.mjs). Ce script historique contient le chemin d’import de la copie de travail utilisée lors de l’exécution.

Deux sorties ont été construites par les reducers natifs : départ puis propulsion à droite pour A, départ puis propulsion à gauche pour B. Les deux archives étaient valides à la révision 2. Un ordre en attente après A, lié seulement à cette révision, pouvait être accepté après remplacement par B. Le résultat appliquait alors le même ordre sur une autre trajectoire. Cette preuve exécute les reducers et l’ancienne expression de garde ; elle ne prétend pas être une exécution navigateur de l’ancienne scène.

Le correctif lie désormais le contrôleur au journal normalisé entier. Une commande en attente conserve le journal avant son émission et le résultat exact qu’elle devait produire. Seuls ces contenus, avec le même propriétaire et la même coque, permettent la reprise. Le résultat déjà durable reste reconnaissable après un échec de relecture ; une archive différente au même compteur appelle une réconciliation sans rejeu.

La passe finale vérifie ces branches au même compteur pendant le vol et pendant une commande refusée. Elle vérifie aussi le réordre récursif des clés JSON : les objets `flight`, `position`, les événements de l’historique et les autres champs sont réordonnés, mais l’archive normalisée reste équivalente. Le vol et le retry conservent alors leur identité. L’ordre des événements dans le tableau d’historique reste inchangé.

## Frontières de la recette

Le premier mode monte la scène de production avec ses reducers réels. Il admet le rang, la coque AVPR désamarrée et la présence dans Oseris. Son dossier OR-7 est joué par les commandes natives V9. Ses écritures utilisent une clé `localStorage` réservée à la recette.

Le second mode monte `WarpEpochsPanelV165` lui-même avec la campagne importable fournie par la recette native de l’agent d’intégration. La préparation relit son reçu V161 ; le panneau de production relit ce reçu pour choisir et lier la coque `classic-predator-spaceship`. Le contexte de disponibilité est fourni par cette admission. Le callback `onPersist` du navigateur écrit également une clé de test. Le panneau, ses projections, ses commandes et la scène sont ceux du jeu.

Le JSON de préparation et son identité sont conservés dans [parent-preparation.json](parent-preparation.json) et dans le champ `parentCampaign` du rapport. Le fichier fourni est parsé puis sérialisé sans indentation ; l’empreinte du rapport correspond à ces octets compacts servis au navigateur.

Les transactions du service de sauvegarde réel, l’arrivée interstellaire dans Oseris et la navigation de `GameClient` relèvent des autres qualifications. Cette recette ne monte pas `GameClient`. Elle ne vérifie ni l’abordage du prototype, ni un duel, ni une clôture BB-E2 ou une transmission d’héritage. La compilation TypeScript globale n’a pas été exécutée dans cette tâche de scène.

## Revue visuelle et ressources

Les captures finales ont été ouvertes et examinées. Les repères, le texte, le journal et les commandes restent lisibles aux deux tailles testées, sans débordement horizontal. Le centre du sprite correspond à la position native sauvegardée ; les boutons de pilotage conservent leurs dimensions tactiles. La mention « Votre coque » distingue le sprite du chasseur du repère de capteur lorsqu’ils se superposent.

Le décor est l’image native d’Oseris. Les coques sont les images du catalogue existant, sans nouvelle génération. Le contact recherché est un repère de capteur ; aucune image ne lui attribue une apparence canonique. Les 58 images sont inventoriées avec leur blob Git, leur taille et leur SHA-256 dans [assets.json](assets.json). Cette revue par l’assistant documente la présentation observée ; elle n’ajoute pas une validation artistique humaine au statut des ressources. Aucun taux d’images par seconde n’a été mesuré.

- [Écho minéral sur ordinateur](desktop-mineral-echo.png).
- [Rendez-vous confirmé sur ordinateur](desktop-confirmed-rendezvous.png).
- [Rendez-vous confirmé au format mobile](mobile-confirmed-rendezvous.png).
- [Rapport après retour au format mobile](mobile-returned-report.png).

## Commandes et preuves

Commande finale exécutée depuis la racine du dépôt :

```sh
NODE_OPTIONS=--max-old-space-size=640 \
WARP_PROTOTYPE_SEARCH_QA_FETCH_ASSETS=1 \
WARP_PROTOTYPE_SEARCH_PARENT_SAVE=/tmp/v10-integration/parent-ready-campaign.json \
WARP_PROTOTYPE_SEARCH_QA_OUTPUT=/tmp/yautja-v10-search-browser-qualification \
node scripts/qa-warp-prototype-search-v10.mjs
```

Le [journal final](browser.log) rapporte 30 contrôles après le profil ordinateur, 80 après le profil mobile, puis **94** après le panneau et les vérifications transversales. Les quatre captures sont celles de cette même passe.

Sans `WARP_PROTOTYPE_SEARCH_PARENT_SAVE`, le script prépare la campagne par `prototypeSearchSessionV10().roundtrip()`. Avec un fichier fourni, il relit ce fichier et les composants natifs nécessaires au reçu et aux images, sans recharger tout le service de campagne pour une préparation déjà réalisée. Les imports du panneau et du moteur de chasse restent différés dans les bundles. Le processus esbuild est arrêté avant Chromium et un nouveau navigateur est lancé pour chaque profil. Tous les scénarios et assertions restent présents.

L’analyse ESLint ciblée est passée sans diagnostic. Sa commande, sa durée, son code de sortie et les empreintes avant/après sont conservés dans [lint-verification.json](lint-verification.json), avec [lint.log](lint.log). Ce reçu conserve le chemin local du journal au moment de l’exécution ; la copie présente ici contient les mêmes octets.

Le guide local `AGENTS.md`, le guide de développement du projet, les pages Next locales pertinentes et la fiche de relecture culturelle ont été consultés. Les deux références gamedev distantes sélectionnées, `custom-engines` et `game-feel`, n’ont pas été accessibles par le service de lecture lors de cette tâche ; le raccordement et les contrôles ont été établis à partir des modules du projet.

## Passes antérieures et interruptions

Le dossier [diagnostics](diagnostics/index.json) les conserve séparément, sans leurs bundles ni leurs captures. Aucune de ces exécutions n’est présentée comme la qualification finale :

| Exécution | Résultat observé |
| --- | --- |
| Première scène isolée | 75 contrôles réussis sur une version antérieure. |
| Première compilation incluant le parent | Cinq URL publiques CSS à déclarer externes au bundler de recette ; configuration corrigée dans le script. Aucun contrôle navigateur exécuté. |
| Capture du parent élargi | 13 contrôles terminés, puis erreur de protocole de capture Chromium. |
| Page mobile du parent élargi | 55 contrôles terminés, puis crash du processus de page. |
| Passe avant le correctif du journal exact | 89 contrôles réussis ; preuve historique conservée. |
| Préparation après le correctif | Sous-processus de préparation arrêté par SIGKILL avant les essais navigateur. |
| Rechargement mobile après le correctif | 36 contrôles terminés, puis crash de la page au rechargement. |

Ces interruptions n’ont produit aucun échec d’assertion métier. Une faible mémoire disponible a été observée sur l’hôte, mais les journaux ne permettent pas d’attribuer formellement les interruptions à un manque de mémoire. Les dépendances de préparation et les imports inutiles de la fixture ont été retirés avant la passe finale ; aucun moteur ni scénario de production n’a été remplacé pour obtenir le résultat.

[evidence-manifest.json](evidence-manifest.json) recense les fichiers de preuve et leurs empreintes, à l’exception du manifeste lui-même.
