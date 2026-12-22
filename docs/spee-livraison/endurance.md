# SPEE · Endurance du menu et du moteur

## Parcours vérifié

Le [banc Chromium](../../scripts/qa-spee-endurance.mjs) couvre une partie des contrôles A02, J01 et M8 définis dans [l’ordonnancement](../spee/SPEE_Ordonnancement_V109.md) et les [scénarios QA-004 à QA-006](../spee/SPEE_Validation_Ingame_V108.md). Il utilise les composants réels `CampaignFrontEnd`, `CampaignMainMenu` et `SpeeMode`, assemblés à la demande avec esbuild. Le composant de partie campagne est vide. Le jeu historique revient donc à son menu Modes à chaque sortie.

Le [test existant du moteur](../../tests/spee-lifecycle.test.mjs) instancie directement vingt fois `Expedition`. Il vérifie la reprise d’une position de hangar, les déplacements, les écouteurs, la perte du contexte WebGL et l’absence de rappel d’animation après destruction. Le banc complémentaire examine la transition React, l’annulation du chargement, le retour du focus, l’activation audio et les ressources au retour au menu.

### Reproduire

Depuis la racine de la version de travail, utiliser un Chromium local et les dépendances du projet. Aucun serveur ni profil personnel n’est utilisé. Les requêtes du navigateur sont interceptées. Les modules et les cartes sont servis depuis le dépôt sur une origine de test temporaire. Les autres origines sont bloquées.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-endurance.mjs
```

Le répertoire de résultats est `work/spee-endurance`, remplaçable avec `SPEE_QA_CAPTURE`. Il contient le relevé détaillé `endurance.json` et les captures du hangar `cycle-1.png` et `cycle-20.png`. Une nouvelle exécution remplace ces fichiers.

1. Démarrer avec le menu historique, ouvrir Modes et contrôler l’absence de demande du module JavaScript de SPEE.
2. Insérer quatre témoins texte dans le stockage local du profil temporaire. Enregistrer les compteurs avant activation.
3. Demander SPEE, retenir la réponse du module jusqu’au clic sur Annuler, puis livrer et évaluer ce module tardif. Vérifier l’absence de démarrage 3D et le retour du focus.
4. Ouvrir SPEE, attendre l’atlas, presser E, attendre le hangar, activer le son et relever le signal à la sortie du limiteur audio. Presser Échap et choisir Retour au menu. Refaire le trajet vingt fois dans le même onglet et sans recharger la page.
5. Après chaque retour, laisser passer deux images du navigateur puis relever les écouteurs, rappels en attente, contextes, travailleurs, canevas, focus et valeurs du stockage. Comparer chaque relevé à celui du menu après annulation.

### Ce que mesurent les compteurs

Le protocole de débogage de Chromium permet de lire les écouteurs actifs sur la fenêtre, le document et le dernier canevas WebGL avant abandon de sa référence de test. L’instrumentation suit les demandes et annulations de rappel d’animation, les contextes WebGL 2 ouverts par les canevas, les contextes Web Audio et les instances de Worker dédiées. Elle vérifie la perte effective de chaque contexte graphique et l’état fermé de l’audio.

Le menu possède son propre rappel d’animation pour la [navigation manette](../../app/game/useMenuGamepad.ts). La valeur attendue après retour est celle du menu au repos. Elle diffère du test direct du moteur, dont la page vide attend zéro rappel. L’analyseur audio lit jusqu’à huit images et s’arrête au premier signal non nul. Il vérifie la présence d’un signal numérique. Le volume perçu, la qualité sonore et les sorties physiques restent à contrôler séparément.

## Relevé du banc local

Environnement de départ du 20 décembre 2026, Node.js 24.19.0, arbre de travail basé sur `36e3acf3` avec modifications en cours, moteur logiciel SwiftShader et fenêtre de 384 × 216 pixels. Une seconde exécution a été réalisée après la correction de la texture du hangar. Le tableau et les empreintes ci-dessous correspondent à cette seconde exécution. Le dossier Validation/spee4-endurance de l’archive des correctifs contient ses résultats.

Le premier démarrage a affiché le menu historique sans demander le module SPEE. Après annulation puis arrivée tardive du module, aucun contexte WebGL 2 n’avait été créé. Le focus avait quitté The Pit pour revenir sur SPEE. Les valeurs des quatre clés historiques témoins étaient intactes.

### Résultat sur Chromium 154.0.8037.57

**20 retours sur 20 conformes au relevé de référence.** Chaque activation a créé un seul contexte WebGL 2 et un seul contexte audio supplémentaire. Au contrôle du hangar, le contexte graphique était actif, un rappel d’animation restait en attente et l’analyseur mesurait un signal non nul. À chaque sortie, le focus est revenu au bouton SPEE et les quatre valeurs historiques témoins sont restées strictement identiques. Aucun échec JavaScript, avertissement de dépassement de contextes ou erreur de compilation Three.js n’a été relevé.

| Compteur | Menu avant SPEE | Après annulation | Minimum et maximum sur les vingt retours |
|---|---:|---:|---:|
| Écouteurs de fenêtre, instrumentation comprise | 15 | 15 | 15 à 15 |
| Écouteurs du document | 3 | 3 | 3 à 3 |
| Écouteurs du dernier canevas retiré | Sans objet | Sans objet | 0 à 0 |
| Rappels d’animation en attente | 1 | 1 | 1 à 1 |
| Contextes WebGL 2 actifs | 0 | 0 | 0 à 0 |
| Contextes audio ouverts | 0 | 0 | 0 à 0 |
| Workers dédiés actifs | 0 | 0 | 0 à 0 |
| Canevas dans le document | 0 | 0 | 0 à 0 |

Les amplitudes ci-dessous sont les pics absolus des premiers échantillons non silencieux, sans unité. L’arrêt de la mesure dès le premier signal explique la dispersion des pics.

| Cycle | Pic audio | Cycle | Pic audio |
|---:|---:|---:|---:|
| 1 | 0,0218114 | 11 | 0,0000325 |
| 2 | 0,0000084 | 12 | 0,0000325 |
| 3 | 0,0000815 | 13 | 0,0217067 |
| 4 | 0,0001815 | 14 | 0,0001891 |
| 5 | 0,0000084 | 15 | 0,0000077 |
| 6 | 0,0001444 | 16 | 0,0154962 |
| 7 | 0,0000084 | 17 | 0,0170240 |
| 8 | 0,0000818 | 18 | 0,0138251 |
| 9 | 0,0175314 | 19 | 0,0000325 |
| 10 | 0,0225396 | 20 | 0,0000325 |

Les empreintes SHA-256 identifient la série de contrôle conservée dans le dossier de résultats local. Les captures et amplitudes peuvent varier d’une exécution à l’autre.

| Fichier | SHA-256 |
|---|---|
| `endurance.json` | `4f8f5f83a4f938a571c4a5405c78866cc2e54a3db907b136e2b6154e2587d26a` |
| `cycle-1.png` | `f957e859987f1a526fe575fe34f0cd740d9b0407429acc5d4345ed8ed618aa5f` |
| `cycle-20.png` | `4dfa1a613880201ab6bca0591cea9153478e492ade1885b49f98d75caaae48e5` |

### Périmètre du verdict

Cet essai porte sur les ouvertures et fermetures depuis le menu de campagne. Il ne lance aucune partie historique et n’éprouve aucun vrai profil de campagne, de The Pit, de The Isles ou de Clan War. Les quatre valeurs locales contrôlées sont des témoins artificiels écrits après le démarrage du menu. Leur comparaison exacte détecte un changement persistant aux points de contrôle. Elle ne retrace pas les écritures transitoires. La restauration de la position du joueur relève du test direct du moteur.

Le banc ne mesure ni les octets du tas JavaScript ni la mémoire du pilote graphique. Il ne suit pas les temporisateurs génériques, les travailleurs partagés ou les abonnements situés sur des éléments autres que les cibles décrites. La petite fenêtre réduit la charge logicielle. Des commandes et le texte du hangar s’y superposent. Cette taille ne constitue pas un contrôle d’ergonomie. Les essais PC et mobile physiques, la panne graphique à l’ouverture, les reprises à chaque transition, les parcours historiques complets et les preuves sur les appareils de référence restent à établir avant un verdict M8 global.
