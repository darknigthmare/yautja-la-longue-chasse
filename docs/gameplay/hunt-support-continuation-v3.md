# Reprise des drones, animaux et gadgets — installations V2 et suite V3

**État d’intégration : 8 décembre 2026. Base reprise : `98c4ded4`, suite du lot
V1 de la PR #287.** Ce document décrit les contrats présents dans les sources.
Les résultats de la recette finale sont suivis séparément à la fin du document ;
un raccord implémenté n’y vaut pas validation globale de la campagne.

## Périmètre de la reprise

Le chantier V2 local a été récupéré avec ses deux salles, ses six images et son
registre de réserves. La suite V3 raccorde la mallette de Wolf au poste de
reconnaissance, donne un stock persistant aux deux consommables déjà jouables,
expose trois longueurs de chaîne et corrige plusieurs chemins de reprise.

| Ensemble | État dans cette reprise | Contrat détaillé |
| --- | --- | --- |
| Installations V2 récupérées | Volière et baie de reconnaissance parcourables, mobilier distinct des occupants, services au poste et réserves entre les chasses. | [Soutiens V2](hunt-support-facilities-v2.md) |
| Mallette V3 | Deux nouveaux dessins, ouverte et fermée, placés sur l’établi ; contenu lié au vrai stock et ravitaillement payant. | [Consommables V3](field-supply-v3.md) |
| Chaîne optionnelle | Réglages Courte, Standard et Longue dans le panneau natif du compagnon. | [Commandes de chaîne V3](hound-leash-controls-v3.md) |
| Reprise de chasse | Renoncement explicite à une reprise illisible, clôture cohérente des deux registres et confirmation des écritures incertaines. | Sections de persistance ci-dessous |
| Gadgets de terrain | Actions V1 conservées, raccordées aux charges natives et à l’identité stable de la rencontre. | [Gadgets V1](field-gadgets-v1.md) |

Le catalogue d’arsenal reste à **222 fiches** dans ce lot. La mallette est un
objet du poste de préparation, sans nouvelle fiche d’arme ni emplacement de
gadget supplémentaire. Le [relevé d’inventaire](hunt-support-v1-inventory.md)
conserve la liste des écarts encore identifiés ; cette reprise ne prétend pas
achever tout l’arsenal des films, jeux et comics.

## Neuf salles, deux installations distinctes

Le Clan Ship comporte maintenant les neuf salles déclarées par
[`clanShipInterior.ts`](../../app/game/systems/clanShipInterior.ts) : hangar,
armurerie, cercle d’entraînement, conseil, archives, trophées, baie médicale,
volière et baie de reconnaissance. Les deux ajouts possèdent leurs portes,
collisions, points de service et identifiants de lieu persistants.

| Poste | Salle et lieu | Ce qui y est géré |
| --- | --- | --- |
| Volière du clan | `voliere` / `clan-ship:voliere` | Animal `clan-wing-scout-original` : identité, PV, endurance, soins, repos et affectation. |
| Baie de reconnaissance | `reconnaissance` / `clan-ship:reconnaissance` | Falconer réutilisable : PV et batterie ; Witch jetable : unités disponibles ; mallette Wolf : doses au dépôt. |

L’ouverture d’un panneau ne donne pas une autorisation durable. La scène mesure
à nouveau la distance au poste ; le propriétaire de campagne vérifie aussi la
salle, l’amarrage, l’accessibilité, le focus, la pause et l’absence de chasse
engagée ou suspendue. La portée de service est de **64 unités du monde**.

Les services V2 débitent leurs marques au démarrage, une seule fois. La
réparation du Falconer dure 8 secondes, sa recharge 6 secondes ; l’ajout d’une
unité Witch dure 2 secondes ; les soins de l’animal durent 12 secondes et son
repos 20 secondes. Ces durées sont simulées uniquement au bon poste. S’éloigner,
changer de salle, perdre le focus ou mettre en pause suspend l’opération. Le
temps hors ligne ne termine pas le travail. Les coûts, acquisitions et limites
sont détaillés dans le [contrat des services V2](hunt-support-facilities-v2.md).

`GameClient` conserve les fractions de service en cours et enregistre les
étapes utiles ainsi que les changements de contexte. Une panne de sauvegarde
bloque leur confirmation et expose une reprise de l’enregistrement ; cliquer à
nouveau ne doit pas repayer l’opération. Le registre de campagne reste distinct
du temps non encore confirmé en mémoire.

## La mallette et ses vraies doses

La mallette fermée apparaît sur l’établi de reconnaissance. Son état ouvert
accompagne l’usage du poste actif. La seringue et le dissolvant sont des couches
distinctes dans la mallette : leur présence et leurs quantités suivent le stock
du dépôt. Une réserve vide peut donc être affichée vide. Les PNG de ces deux
outils sont ceux du lot V1 ; ils ne sont pas comptés parmi les deux nouveaux
dessins de mallette.

| Consommable | Prix par dose | Capacité aux niveaux 0 / 1 / 2 |
| --- | ---: | ---: |
| `wolf-trace-syringe` | **2 marques de clan** | **3 / 4 / 5** |
| `wolf-cleaner` | **3 marques de clan** | **2 / 3 / 4** |

Le panneau permet d’ajouter une dose ou de compléter la réserve jusqu’à la
capacité effective. Ce service est immédiat ; il ne possède pas de minuteur de
réparation. Il exige le déblocage du gadget, un solde suffisant et une révision
encore courante. Le stock et les marques sont enregistrés ensemble.

Au départ, seuls les gadgets équipés reçoivent des doses, dans leurs vrais
`arsenal.slots`. Le jeu emporte le minimum entre stock disponible et capacité
du slot résolu par l’arsenal. Le dépôt est débité dans la même écriture que le
contrat de départ, l’arrivée planétaire et le registre des éclaireurs. Le reste
du stock demeure au dépôt. Changer de visuel, de slot, de difficulté ou de niveau
d’amélioration ne crée aucune dose.

Les actions V1 continuent de consommer une charge à leur réussite réelle :
prélèvement d’une trace accessible ou nettoyage d’une trace/corps autorisé. Une
interruption ne consomme pas la dose. Les protections des boss, des trophées et
des objectifs restent celles du moteur de terrain. Le retour restitue seulement
les charges restantes attestées par le rapport natif, une fois ; il est réglé
avec les récompenses de mission et la clôture du registre des soutiens.

## Récupération, perte et continuité des identités

Le retour d’un éclaireur réutilisable doit être physique : `docked` signifie
qu’il est porté. Le Falconer récupéré conserve ses PV et sa batterie ; l’animal
récupéré conserve son identité, ses blessures et son endurance. Un Falconer
laissé dehors devient `lost`, un animal laissé dehors devient `missing`.
Le remplacement au clan est payant ; celui de l’animal crée une nouvelle
identité. Un animal porté à zéro PV est `critical` et peut être soigné : ce
statut d’incapacité V1 n’est pas transformé en décès puis en résurrection.

Une unité Witch déployée est consommée. La désactivation et l’extraction ne la
remettent pas en stock. L’affectation ou un changement d’apparence n’effacent
ni cette dépense, ni les réserves du réutilisable.

Le dialogue qui précède un départ laissant un éclaireur dehors possède son
verrou de pause. Échap/Start et le bouton Pause ne relancent plus la simulation
derrière ce choix ; le focus suit le remplacement du menu Pause par ce dialogue.
Le joueur peut rester pour rappeler/récupérer ou confirmer la conséquence.

### Reprise illisible : conserver ou renoncer

Les validateurs ordinaires restent stricts. Un snapshot invalide n’est pas
accepté pour inventer un retour, restituer du matériel ou créditer des doses.
Lorsque le contrat de départ et les registres de la campagne sont vérifiables,
l’interface propose deux choix explicites : conserver les archives et revenir
au titre, ou abandonner cette seule reprise avec les réserves emportées.

La confirmation de renoncement vérifie à nouveau propriétaire, mission, session,
séquence du checkpoint, bail et révisions affichées. Elle ferme **les deux
registres dans la même transaction** quand ils possèdent une sortie active.
Le Falconer est perdu, l’animal est déclaré manquant et les unités/doses
emportées sont perdues sans crédit. Le stock non emporté de la mallette est
conservé. Le checkpoint n’est supprimé qu’après la confirmation de cette
écriture. Une autre session qui a repris la chasse empêche cette suppression.

Cette voie reste limitée au bail courant vérifié. Un contrat forgé, un autre
propriétaire ou un registre invalide n’est pas rendu acceptable par le bouton.
Le décès normal avec possibilité de réessai conserve son checkpoint ; l’échec
définitif utilise les rapports natifs vivants, qui peuvent être plus récents que
la dernière sauvegarde de terrain.

### Écriture réussie, confirmation de lecture interrompue

Une écriture de résultat peut atteindre le stockage avant que sa lecture de
confirmation échoue. `GameClient` conserve désormais le reçu exact
`SaveWriteResult` dans `pendingTerminalWriteAttemptRef` avec la chasse concernée.
Le bouton Réessayer commence par `reconcileSaveWrite` : s’il retrouve les mêmes
octets, il confirme le résultat sans rejouer le bilan ni recréditer les doses ;
si l’ancienne campagne est toujours présente, il réessaie ce résultat retenu.
Une autre campagne ou une autre reprise provoque un refus sans écrasement.
La recette ciblée de ce dernier correctif a réussi 5/5 cas, puis les 60 scénarios
de la suite de départ/retour ont réussi dans quatre groupes distincts.

## Deux identités de sortie à ne pas confondre

| Identité | Usage | Comportement à la reprise |
| --- | --- | --- |
| `ActiveHuntSession.runId` / `insertionRunId` | Propriété de la session navigateur et du sidecar. | Peut changer lorsqu’un autre runtime revendique la reprise. |
| `insertion.runId` et `huntRites.runId` | Identité locale stable de la rencontre, traces, rites et gestes Wolf. | Reste liée à la même rencontre sauvegardée. |
| Baux de `supportSortieV2` et `fieldSupplyFlightV3` | Réserves emportées, propriétaire, mission et numéro de sortie. | Restent ceux du départ figé ; le changement de session ne recrée pas une sortie. |

Le bridge [`huntFieldGadgetBridgeV1.ts`](../../app/game/huntFieldGadgetBridgeV1.ts)
emploie maintenant `insertion.runId` en premier, puis les valeurs de repli des
anciens états. Il vérifie toujours la correspondance avec `huntRites.runId` et
la mission. Cette correction évite qu’un nouveau bail de navigateur suspende à
tort les gadgets d’une rencontre valide ; elle ne permet pas de manipuler les
traces d’une autre chasse.

## Chaîne : 100, 220 ou 360 unités

Les trois boutons **Courte / Standard / Longue** choisissent respectivement
**100 / 220 / 360 unités**. Le solveur conserve ses 24 segments, les ancrages
main/collier et les collisions existantes. Un raccourcissement n’est accepté
que si le trajet actuel, y compris les détours autour des obstacles, tient dans
la longueur demandée. Sinon le réglage et les positions restent inchangés.

Le réglage ne téléporte aucun acteur et n’avance pas la simulation. Les limites
d’attaque continuent de dépendre de la portée réelle. La longueur est déjà
portée par `leashV1` dans les checkpoints ; une libération puis une réattache
la conservent. Les détails et preuves propres à ce contrôle figurent dans
[hound-leash-controls-v3.md](hound-leash-controls-v3.md).

## Migration et archives

Seule l’absence d’un registre permet sa migration historique unique. Le
brouillon n’est durable qu’avec un service ou un nouveau départ enregistré.
Un registre présent, nul, invalide, futur ou étranger est refusé ; une lecture
ne le remplace pas par des réserves neuves. Les écritures ordinaires empêchent
sa suppression, le recul de révision et une mutation à révision identique.
Les protections des sauvegardes de secours empêchent aussi le retour silencieux
à une archive antérieure à ce stock.

Une chasse V1 déjà active, sans contrats V2/V3, termine avec ses règles
historiques. Elle ne reçoit pas de doses ou de soutien rétroactifs. Lors d’une
reprise moderne, le checkpoint restaure les charges et réserves réellement
restantes ; le seed de départ ne s’applique qu’à un runtime neuf.

## Images, références et limites artistiques

| Lot | Fichiers dans cette reprise | Provenance |
| --- | --- | --- |
| V2 récupéré | **6** : `aviary-room`, `drone-bay-room`, `aviary-perch`, `aviary-care-station`, `drone-workbench`, `drone-charge-cradle`. | Deux fonds et quatre meubles d’un aménagement original du clan. |
| V3 nouveau | **2** : `wolf-cleaner-case-open`, `wolf-cleaner-case-closed`. | Interprétation graphique de la Cleaner Case Wolf, guidée par la référence licenciée Hot Toys/Sideshow. |

Les PNG gardent leurs octets d’import ; les manifestes enregistrent dimensions,
bornes alpha, pivots et SHA-256. Les meubles, les occupants et le contenu de la
mallette sont rendus séparément. La présence visuelle d’une machine ou d’un
animal dépend du registre, pas d’un occupant peint dans le fond de salle.

Les huit images portent **`generated-unvalidated`**. Leur chargement, leur
transparence et leur intégration technique ne certifient pas une fidélité
canonique 1:1. Les deux salles et leur mobilier sont des créations du projet ;
`clan-wing-scout-original` demeure un animal original, sans attribution au
Falconer du film. Les prix, durées, capacités et longueurs sont des valeurs de
jeu, pas des spécifications officielles.

La provenance détaillée est conservée dans
[le journal V2](hunt-support-facilities-art-provenance-v2.json),
[le journal V3](field-supply-art-provenance-v3.json) et
[la recherche lore V2](hunt-support-facilities-v2-lore.md).
La [référence licenciée Wolf](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/)
documente les accessoires ; elle n’établit pas l’économie du poste de clan.

**La mine laser Wolf reste `PREPARED`, verrouillée à l’équipement.** Le refus
de génération de son art appartient au chantier précédent ; aucune nouvelle
tentative de génération de mine n’a été faite dans cette reprise. La mallette
ne fournit ni image de substitution, ni déblocage de `laser-mine`. La seconde
lame Exalted, la fiche autonome du fusil Machiko et les autres accessoires
Feral identifiés dans l’inventaire restent des sujets séparés.

## Vérification finale — 8 décembre 2026

Les documents de modules décrivent leurs preuves ciblées et leurs limites.
Les anciennes captures V2 récupérées et la recette historique V1 ne doivent
pas être présentées comme une nouvelle recette complète V3.

| Contrôle | Résultat final | Portée et preuve |
| --- | --- | --- |
| Régressions du lot | **389 tests réussis dans 28 fichiers**, aucun cas ignoré ou annulé. | 329 cas confirmés dans la passe agrégée, puis les 60 cas de `game-client-ship-flow` exécutés intégralement en quatre groupes distincts. [Reçu et liste exacte](hunt-support-continuation-v3-verification.json). |
| Services GameClient et reprise illisible | **22/22 réussis** dans la passe finale. | Inclus dans les 389, après la correction du reçu terminal. |
| Registre Wolf, sauvegarde, terrain et panneau | **39/39 réussis** dans les quatre suites `field-supply`, plus les scénarios réels de campagne. | Inclus dans les 389 ; [contrat des consommables](field-supply-v3.md). |
| Chaîne et verrou de confirmation | **36 tests réussis**, plus **5 contrôles navigateur** ciblés. | Tests inclus dans les 389 ; [preuve navigateur et limites](hound-leash-controls-v3.md). |
| TypeScript des fichiers modifiés | **21 points d’entrée vérifiés en mode strict**, aucun diagnostic, avec résolution de 2 535 fichiers de source/dépendance. | [Rapport avec SHA-256](hunt-support-continuation-v3-types.json), produit par `scripts/check-hunt-support-v3-types.mjs`. La résolution des dépendances ne signifie pas que leurs 2 535 fichiers ont tous reçu un contrôle sémantique individuel. |
| TypeScript complet du dépôt | **Non terminé** : les deux processus locaux `tsc --noEmit` ont été interrompus avec le code 137. | Ce contrôle global n’est pas annoncé réussi. Les 21 fichiers modifiés ont ensuite été contrôlés séparément avec les options réelles du dépôt. |
| ESLint | **42 fichiers JS/TS modifiés vérifiés**, aucun diagnostic restant. | L’observateur de la fixture a été déplacé dans un effet React puis revérifié ; aucune règle source désactivée. |
| Navigateur V3, mallette et parcours des postes | **12/12 contrôles réussis**, Chromium 158, aucune erreur navigateur ni requête échouée. | [Rapport V3](hunt-support-facilities-v3-browser-qa.json), sept captures bureau/mobile ; vrais composants et adaptateur `localStorage` isolé, sans campagne complète de production. |
| Validation artistique/canonique | Aucune validation humaine 1:1 consignée. | Statut des assets conservé : `generated-unvalidated`. |

La première passe agrégée a terminé 329 tests et interrompu le processus portant
`game-client-ship-flow`, sans diagnostic d’assertion. Ce fichier a été repris
intégralement avec un plafond mémoire plus bas et quatre filtres disjoints :
23 + 11 + 22 + 4 = 60 succès. Le total de 389 compte chaque test une seule fois.
La dernière modification de `fieldSupplyV3.ts` ajoute uniquement une annotation
de paramètre effacée à la compilation ; elle ne change aucune instruction du
runtime testé.

Commandes de reproduction des contrôles ciblés :

```sh
NODE_OPTIONS=--max-old-space-size=3072 node --experimental-strip-types --test \
  --test-reporter=spec --test-name-pattern='Wolf|terminal reward storage' \
  tests/game-client-ship-flow.test.mjs
for pattern in '^[aA]' '^[b-qB-Q]' '^[r-tR-T]' '^[u-zU-Z]'; do
  NODE_OPTIONS=--max-old-space-size=1536 node --experimental-strip-types --test \
    --test-reporter=spec --test-name-pattern="$pattern" tests/game-client-ship-flow.test.mjs
done
node --max-old-space-size=2560 scripts/check-hunt-support-v3-types.mjs
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium HUNT_SUPPORT_QA_SINGLE_PROCESS=1 \
  node scripts/qa-hunt-support-facilities-v2.mjs
```

Le harnais navigateur conserve son nom V2, mais son rapport final est en
`schemaVersion: 3` et inclut les consommables Wolf. Il exerce la navigation des
neuf salles, le déplacement physique vers les postes, le paiement unique, les
services interrompus/repris, le refus de checkpoint, les stocks de la mallette,
sa fermeture au changement de salle et à la pause, puis les commandes tactiles
et la présentation à **390 px**. Les six images d’installations sont chargées.
Les options Chromium `--single-process` et la limite JS de 768 Mo stabilisent
ce harnais dans l’environnement de recette ; ce passage n’est pas un benchmark
de la campagne en production.

Les captures de la [mallette ouverte](field-supply-v3-case-open.png), du
[panneau de ravitaillement](field-supply-v3-panel.png) et de
[la vue mobile](hunt-support-facilities-v3-mobile.png) ont été relues pendant
l’intégration. Elles sont des preuves de présentation à ces tailles, sans
changer le statut artistique des dessins.
