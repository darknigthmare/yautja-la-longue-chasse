# V9 — Le relevé du prototype

**État au 10 décembre 2026 : enquête initiale jouable et sauvegardée.** Le joueur entre dans l’Observatoire, rejoint trois postes, compare leurs relevés et revient déposer une conclusion. Le parcours du prototype volé après cette enquête reste à développer. La finale BB-E2 « La dernière traque » demeure indisponible.

## Accès et parcours

Le panneau des destinations Warp présente le relevé du prototype. L’entrée exige les faits de campagne déjà utilisés par les accès Warp : rite Blooded, nomination Adjutant et remise d’une coque personnelle attestée au chantier naval. Le contexte est dérivé par `warpPrototypeLeadContextV9`, partagé avec la garde de sauvegarde. Une chronique close ou une activité incompatible bloque une nouvelle action ; les observations acquises restent consultables.

Le chasseur se déplace sur la passerelle bornée de **0 à 16**, avec le `WarpWalker` et le décor déjà intégrés au jeu. Les flèches gauche/droite agissent lorsque la passerelle a le focus ; les boutons de marche assurent les mêmes gestes au toucher. La touche **E** ou le bouton de relevé permettent d’observer le poste annoncé à proximité. Les textes des indices apparaissent seulement après l’interaction confirmée.

| Étape | Repère sur la passerelle | Ce que le joueur peut réellement établir |
| --- | --- | --- |
| Console du signal | 3 | Deux impulsions ont été archivées avec la signature d’essai OR-7. Elles n’indiquent pas la position actuelle du vaisseau. |
| Registre du prototype | 8 | OR-7 désigne le prototype de l’Observatoire. Un départ est inscrit, sans réception de retour sur ce feuillet. |
| Relais de départ | 13 | La même signature apparaît, mais la ligne d’autorisation est vide. Le relevé ne donne ni visage ni nom du pilote. |
| Table d’entrée | 0 | Les trois relevés peuvent être rapprochés pour enregistrer une piste et demander la vérification de l’autorisation. |

L’interaction est possible à une distance maximale d’un pas du repère. Les observations suivent cet ordre : le premier signal donne la référence à chercher dans le registre, puis au relais. Un bouton de conclusion n’apparaît qu’après les trois lectures et le retour près de l’entrée. Le parcours de qualification rejoint exactement 3, 8 et 13 puis revient à 0, soit 26 pas confirmés ; ce nombre n’est pas une condition artificielle de réussite.

Deux conclusions erronées sont proposées pour rendre la limite des indices explicite. Accuser Spiked Tail est refusé, car personne n’a identifié le pilote. Déclarer le module récupéré est refusé, car aucun objet n’a été rapporté. Ces réponses laissent le dossier ouvert et n’entraînent aucune écriture. La conclusion admissible consigne la correspondance avec le prototype et les incertitudes restantes.

## Pause, reprise et écriture

Chaque déplacement et chaque observation appartiennent au relevé persistant, sous `warpEpochsV165.prototypeLeadV9`. Le journal porte `ownerCreatedAt`, `hullInstanceId`, une révision, la position, l’orientation, le nombre de pas, les observations ordonnées et la dernière commande acceptée. La position affichée provient toujours de l’état confirmé par le parent.

**Mettre le relevé en pause** suspend les commandes de terrain. **Revenir au dossier** ferme la passerelle en conservant la position. Après rechargement, **Reprendre le relevé** restitue la même position et les mêmes observations. Ces choix de présentation ne réécrivent pas les faits du journal.

Si la sauvegarde refuse une commande, la scène affiche l’attente et bloque les nouveaux déplacements. **Réessayer l’enregistrement** présente exactement la même commande et sa révision attendue. Si l’écriture avait réussi mais que son acquittement avait été perdu, le domaine reconnaît la dernière commande déjà inscrite et la confirme sans la rejouer.

Si les propriétés de la scène reçoivent entre-temps un autre état confirmé, la récupération est explicite : **Reprendre le relevé confirmé** abandonne seulement l’ordre local en attente. Elle fonctionne pour une révision plus récente, une archive restaurée plus ancienne, une archive antérieure à l’entrée, une autre coque ou un autre propriétaire. Elle ne modifie pas cette archive et ne réexécute pas la commande abandonnée.

## Compatibilité et transitions

L’inspection est sans effet de bord. Une archive sans ce champ reste dépourvue de relevé jusqu’à l’entrée volontaire. Une version future, un propriétaire étranger, une structure incohérente ou un journal artificiellement complété sont protégés ; la lecture ne les remplace pas par une enquête vide. Un journal valide demeure attaché à sa coque d’origine.

`isWarpPrototypeLeadSuccessorV9(previous, next, context)` rejoue **une seule** commande acceptée à partir du journal précédent. Le compteur de révision, les pas, les observations et la dernière commande doivent concorder. Suppression, régression, téléportation, observation distante, transfert de coque et conclusion forcée échouent. Une écriture sans modification du journal peut le conserver tel quel, y compris lorsqu’il est protégé. Les restaurations explicites d’archives restent la responsabilité du service d’import de campagne.

`advanceWarpPrototypeLeadV9` raccorde ce domaine au journal Warp. Le panneau passe le même contexte de campagne que la garde de sauvegarde. La garde de campagne vérifie aussi qu’une commande de relevé ne modifie pas simultanément une autre progression ; le raccordement traite séparément la migration historique Tantalus déjà existante. Les tests de transaction de campagne exercent ce contrat avec les services de sauvegarde réels.

| Fichier | Responsabilité |
| --- | --- |
| `app/game/systems/warpPrototypeLeadV9.ts` | Texte des trois indices, commandes, inspection stricte, accès, transition et vue du dossier. |
| `app/game/WarpPrototypeLeadSceneV9.tsx` | Déplacement, lecture proche, choix de conclusion, pause et récupération d’une écriture. |
| `app/game/WarpPrototypeLeadSceneV9.module.css` | Mise en page responsive et repères dégagés de la silhouette du chasseur. |
| `app/game/systems/warpEpochsV165.ts` | Champ optionnel, protection des archives et raccordement au journal Warp. |
| `app/game/WarpEpochsPanelV165.tsx` | Présentation du relevé dans le panneau existant et demande d’écriture au parent. |
| `app/game/systems/warpPrototypeLeadCampaignV9.ts` | Prérequis dérivés de la partie et garde des transactions. |

## Provenance narrative et suite

Les postes, la signature **OR-7**, les trois textes et cette enquête sont une création pour **La Longue Chasse**. Le catalogue `WARP_PROTOTYPE_ARC_V165` reprend les personnages et propositions de la bible ; il précise que les textes originaux des biographies NECA ne sont pas présents dans le dépôt. Cette enquête n’ajoute donc pas de fait canonique à propos de Spiked Tail, Lasershot, Armored Lost ou des Enforcers. La note « À propos de cette piste » donne cette attribution au joueur.

Le résultat est un dossier de piste. Aucun module, choix Rogue/Enforcer/Bad Blood, hostilité du Serpent Clan, rang, finalité de vie ou transmission n’est accordé. Le catalogue distingue l’enquête initiale `jouable` de l’arc complet encore `non-implemente`.

La recherche du prototype, les engagements et trahisons puis les fins demandent leurs scènes et leurs preuves propres. Les points ouverts pour BB-E2 — entrée attestée, adversaire et duel natif, clôture en mode normal et Hardcore, testament antérieur immuable, transmission effective sans masque ni arme — restent décrits dans le [diagnostic de portée V8](../qa/life-paths-v8-20261210/bad-blood-e2-scope.md). Le nouveau relevé ne change pas la poursuite Enforcer V5 de capture vivante et ne délivre aucun reçu de finale.

## Vérification exécutée

Les commandes suivantes ont été exécutées séparément, avec une limite de tas Node de 384 Mo :

```bash
NODE_OPTIONS=--max-old-space-size=384 node --test --test-concurrency=1 tests/warp-prototype-lead-v9.test.mjs
NODE_OPTIONS=--max-old-space-size=384 node --test --test-concurrency=1 tests/warp-prototype-wiring-v9.test.mjs
NODE_OPTIONS=--max-old-space-size=384 WARP_PROTOTYPE_QA_FETCH_ASSETS=1 node scripts/qa-warp-prototype-v9.mjs
NODE_OPTIONS=--max-old-space-size=384 ./node_modules/.bin/eslint app/game/systems/warpPrototypeLeadV9.ts app/game/WarpPrototypeLeadSceneV9.tsx app/game/systems/warpEpochsV165.ts app/game/WarpEpochsPanelV165.tsx tests/browser/warp-prototype-v9.fixture.tsx scripts/qa-warp-prototype-v9.mjs tests/warp-prototype-lead-v9.test.mjs tests/warp-prototype-wiring-v9.test.mjs
```

Résultats : **13 tests de domaine, 3 tests de raccordement et 45 contrôles navigateur réussis** ; ESLint sans diagnostic sur les huit fichiers ciblés. Les tests de campagne sont consignés séparément par la qualification d’intégration V9.

La recette Chromium joue la scène de production au clavier en 1280 × 980 et au toucher en 390 × 844. Elle couvre les approches et lectures, les deux mauvaises conclusions, le retour, le dossier final, pause et rechargement, écriture refusée puis réessayée, concurrence et changement d’archive pendant l’attente. Elle vérifie aussi l’absence de débordement horizontal, d’exception navigateur et de ressource manquante.

Les images proviennent du dépôt : **55 fichiers, 6 272 489 octets**, vérifiés contre leurs objets Git et par SHA-256. Le décor de 1672 × 941 pixels et les 69 éléments image du rig présents dans chaque scène ont été décodés dans le navigateur. Les captures ont été relues ; les repères ont été placés au-dessus du chasseur pour rester lisibles sur mobile. Aucun statut de validation artistique humaine n’est attribué.

Les [preuves navigateur](../qa/life-paths-v9-20261210/prototype-browser/report.json), les [empreintes des images](../qa/life-paths-v9-20261210/prototype-browser/assets.json), les journaux de tests et quatre captures se trouvent dans `docs/qa/life-paths-v9-20261210/prototype-browser/` :

- [Premier poste, clavier](../qa/life-paths-v9-20261210/prototype-browser/desktop-first-observation.png).
- [Troisième poste, tactile](../qa/life-paths-v9-20261210/prototype-browser/mobile-third-observation.png).
- [Dossier final, bureau](../qa/life-paths-v9-20261210/prototype-browser/desktop-reported-dossier.png).
- [Dossier final, mobile](../qa/life-paths-v9-20261210/prototype-browser/mobile-reported-dossier.png).

Le rapport lie ces preuves aux empreintes des sources utilisées. `WARP_PROTOTYPE_QA_OUTPUT` change le dossier de sortie ; sans cette variable, la recette écrit sous `outputs/life-paths-v9/prototype-browser`. `WARP_PROTOTYPE_QA_FETCH_ASSETS=1` autorise seulement la matérialisation des images suivies déjà requises par le chasseur par défaut et le décor, dans des limites de taille ; il n’invente aucun substitut graphique.

**Portée de la preuve navigateur :** la fixture admet les rangs, la coque et le chasseur par défaut, puis utilise les commandes et le garde monotone réels avec son propre journal `localStorage`. Elle ne parcourt pas `GameClient` et ne remplace pas les tests de transaction du service de sauvegarde. Elle qualifie cette passerelle et cette enquête ; elle ne qualifie ni l’arc complet, ni un duel, ni BB-E2. Aucun build Next complet n’est revendiqué par cette recette.
