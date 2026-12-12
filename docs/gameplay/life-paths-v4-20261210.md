# Parcours de vie V4 — enfance, fidélité des apprentis et pertes confirmées

**10 décembre 2026.** Reprise du chantier « Vérifier et développer le code » sur `main` à `c8345f74a01ef491f1145fd20d71f72c0cf04766`, après l’intégration de la V3 par la PR #311. Cette livraison poursuit les lacunes identifiées dans [le bilan V3](life-paths-v3-20261209.md). Elle ne remplace ni les origines de création, ni les journaux de mentorat, ni les rencontres Bad Blood déjà jouables.

## État de départ et portée

La V3 avait déjà raccordé les douze sorties d’enfance de six foyers originaux, les vingt profils d’apprentis et les quatre rencontres natives de prédation contre des Yautja. Les dix-huit apprentis ajoutés au duo historique avaient un corps de combat, un recrutement, une installation et une progression de terrain, mais pas de contrat personnel de loyauté. La présentation de l’enfance réutilisait surtout les poses de repos et de déplacement ; sa recette navigateur complète restait ouverte. Un compagnon yautja pouvait être blessé ou manquant, mais aucun événement terminal natif ne produisait encore sa mort persistante.

| Sujet | Changement V4 | Propriétaire conservé |
| --- | --- | --- |
| Enfance | Gestes de signal, observation basse et manipulation ; banque d’images adaptée à la scène ; reprise des douze sorties vérifiée dans Chromium. | `NurseryPrologueScreen`, journal `birthPreludeV1` / `chaptersV3`. |
| Parcours personnels | Dix-huit contrats de six étapes, ajoutés aux deux cadets historiques ; dossier des vingt profils avec prochaine sortie, retour et choix aux archives. | `companionResidence.loyalty`, reçus de mission et échanges à bord existants. |
| Mort d’un compagnon | État terminal distinct, produit après douze secondes simulées continues à terre dans une lave active ; écriture immédiate et conservation à la reprise. | Corps natif de `HuntCanvas`, `expeditionRoster` et sauvegarde de campagne. |
| Continuité | Import, reprise exacte, soins, embarquement, attribution d’expérience et dossier mémoriel connaissent cet état terminal. | Validateurs de sauvegarde, résidence et projection de combat V26. |

Les foyers et apprentis originaux sont des créations du jeu. Un gabarit n’attribue ni comportement moral, ni rang social, ni faute héréditaire. Le délai de secours dans la lave est une règle de jeu, sans prétention de biologie canonique.

## 1. Gestes et chargement de l’enfance

La scène utilise les cellules réellement présentes dans les atlas Youngling. Le signal montre un bras levé ; l’observation basse utilise une pose agenouillée ; la manipulation exploite les mains et leurs ancrages. La réponse du partenaire suit un signal confirmé. Une commande de déplacement ne valide pas à elle seule une tâche.

Le geste visuel commence après l’acceptation du checkpoint. Une écriture refusée laisse donc l’enfant à sa dernière position confirmée, sans jouer une réussite qui ne pourrait pas être rechargée. Les horloges de présentation respectent la pause et l’option de mouvements réduits. Ces animations de présentation n’ajoutent pas de faits dans le journal V3.

Le foyer prépare cinq images nécessaires au lieu de charger immédiatement les dix-neuf images utilisées par l’ensemble nurserie, duel et réception. Sur les trois banques d’acteurs de la recette, leur volume théorique décodé RGBA passe de **119 541 120 à 31 451 712 octets**, hors fond courant. Cette comparaison porte sur les dimensions des images sources ; elle n’est ni une mesure de mémoire du navigateur, ni une promesse de fréquence d’affichage.

La banque complète arrive au moment du passage vers les scènes qui l’utilisent. Une banque partielle n’est pas remise au renderer de la scène suivante pendant la transition. Les décodages devenus inutiles sont annulés à la fermeture de leur propriétaire.

Le [dossier de présentation](childhood-presentation-v4-20261210.md) et la [recette Chromium](../qa/life-paths-v4-20261210/childhood/report-all-12.json) détaillent les douze sorties, les rechargements, les commandes et les captures. Les poses proviennent des atlas du dépôt ; cette passe ne prétend pas produire douze nouveaux jeux complets de dessins.

## 2. Une suite personnelle pour les vingt apprentis

Les deux cadets déjà raccordés conservent leurs identifiants, leurs chapitres et leurs reçus. Les dix-huit autres rejoignent le même système de loyauté : **108 étapes supplémentaires** sur les terrains de chasse existants. Le registre total passe de 33 à 51 contrats, sans réinterpréter un ancien chapitre comme un nouveau.

Pour avancer, le joueur accepte le contrat, choisit réellement l’apprenti dans la triade, engage la mission demandée et revient avec les conditions requises. Le débrief aux archives porte ensuite le choix personnel du personnage. Le résultat d’une ancienne chasse ou la présence d’un profil dans le catalogue ne remplit pas ces étapes rétroactivement.

Le dossier de mentorat montre les retours acquis, la prochaine sortie, le lieu de discussion et les indisponibilités. Les blessures, les soins, les départs, la suspension de relation et la mort restent gérés par les propriétaires habituels. La fin du parcours peut maintenir une coopération volontaire ou reconnaître un choix indépendant. Elle ne délivre pas automatiquement le rang Blooded et ne crée pas une seconde réserve d’expérience.

La maîtrise de terrain demeure fondée sur l’extraction physique du compagnon vivant. Le bonus de loyauté demeure soumis au choix effectivement confirmé et au plafond de combat existant. Les textes distinguent ce que le groupe a accompli de ce qu’un individu aurait fait : une présence dans la triade ne devient pas la preuve d’un scan ou d’une mise à mort personnelle.

Le [dossier des contrats](../campagne/APPRENTICE_LOYALTY_V4.md) décrit leur contenu et leur qualification. Ces arcs réutilisent les cartes natives ; ils ne sont pas 108 cartes ou séquences cinématiques inédites.

## 3. Pertes terminales et secours

Le zéro de santé continue de signifier « à stabiliser ». Un abandon ou un statut manquant ne devient pas une mort. La règle terminale de cette livraison concerne un cas physique précis : un compagnon déjà à terre reste en contact avec une lave active et dommageable pendant douze secondes continues de simulation.

La scène et le panneau de triade affichent le danger et le délai de secours. Une stabilisation valide consomme la charge de médicomp existante et interrompt l’exposition. Quitter la zone dangereuse ou perdre le contact avec la lave interrompt également le décompte continu. La pause et le temps passé hors simulation ne tuent personne. Les anciennes reprises dépourvues de l’extension ne reçoivent pas cette règle rétroactivement.

Après le seuil, le reçu contient le compagnon, la sortie, la mission, la tentative, la lave concernée, la position et l’instant simulé. Le corps mort reste distinct d’un blessé : il ne bloque pas l’extraction des survivants et ne peut être soigné, rapatrié comme vivant, affecté à une nouvelle sortie ou gratifié d’une extraction réussie. Son dossier et ses retours antérieurs restent consultables.

### Écriture et reprise

`GameClient` lit le snapshot à travers le décodeur réel de `HuntCanvas`, puis vérifie la même arrivée terminée, la même mission, la même tentative, le même vaisseau et la même équipe. Il enregistre le fait terminal dans la campagne avant de confirmer le checkpoint natif.

Si une écriture échoue ou reste non confirmée, la scène se fige et conserve exactement le candidat à réessayer. Si la campagne a été écrite mais que le checkpoint échoue ensuite, le reçu durable est réappliqué à l’ancienne reprise de cette même sortie. Un ancien checkpoint ne peut pas ressusciter le compagnon. Une écriture ordinaire de campagne ne peut ni supprimer ni remplacer un reçu déjà confirmé.

La reprise accepte ce compagnon mort uniquement comme membre historique de la sortie encore ouverte. Le contrôle de nouveau départ exige toujours des compagnons vivants et disponibles. La projection V26 conserve les acquis vérifiés du survivant lors de cette reprise et exclut le mort des bonus actifs.

Le [dossier des pertes](companion-death-v4-20261210.md) précise les scénarios moteur et les limites. Aucun héritier, décès par âge, assassinat adverse supplémentaire ou événement hors écran n’est créé par cette passe.

## 4. Qualification et reproduction

Les tests exécutent les modules de production, le décodeur natif et, pour les transactions, les véritables callbacks extraits de `GameClient`. Les scénarios de test peuvent placer un acteur devant le danger ou à l’extraction afin d’isoler une règle ; ils ne sont pas présentés comme une traversée manuelle intégrale du niveau.

```sh
node --test --test-concurrency=1 tests/childhood-presentation-v4.test.mjs
node --test --test-concurrency=1 tests/apprentice-loyalty-v4.test.mjs
node --test --test-concurrency=1 tests/companion-death-v4.test.mjs
node --test --test-concurrency=1 tests/companion-death-campaign-v4.test.mjs
node scripts/qa-childhood-chapters-v4.mjs
node scripts/qa-apprentice-loyalty-v4.mjs
```

Les scripts navigateur acceptent respectivement `CHILDHOOD_QA_BROWSER` / `CHILDHOOD_QA_OUTPUT` et `APPRENTICE_LOYALTY_QA_BROWSER` / `APPRENTICE_LOYALTY_QA_OUTPUT`. Le workflow existant `life-paths-v3.yml` est étendu à la V4, avec les sources et ressources nécessaires, les suites historiques et Chromium issu de la version Playwright verrouillée.

Le [rapport de qualification de la livraison](../qa/life-paths-v4-20261210/qualification.md) conserve les commandes réellement terminées, leurs résultats et la portée des preuves. Une capture observée ou un test réussi ne constitue pas une validation artistique humaine de fidélité 1:1.

## 5. Travail restant dans le cycle de vie général

- Les six foyers ont des parcours différenciés ; ils ne sont pas encore six mondes d’enfance ouverts avec une campagne complète chacun.
- Les vingt apprentis disposent désormais d’un raccord de loyauté ; leurs épreuves individuelles de reconnaissance Blooded, leurs cinématiques propres et la succession après décès restent des chantiers distincts.
- Les quatre rencontres Bad Blood de la V3 gardent leurs conséquences judiciaires. Cette livraison n’ajoute pas encore une poursuite physique généralisée des Enforcers de planète en planète.
- La chronologie du voyage, les retraites, les legs et les morts Hardcore existantes ne constituent pas une simulation complète du vieillissement biologique ou de la mort naturelle.
- Les ressources réutilisées sont traçables. Un catalogue de contenu ou une animation de présentation ne vaut pas production et revue de tous les dessins spécifiques encore manquants.
