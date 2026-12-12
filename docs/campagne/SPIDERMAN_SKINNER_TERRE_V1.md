# New York — Tanière de Skinner et réseau électrique

Qualification du lot : 11 décembre 2026. L'état général de livraison et les limites des images sont détaillés dans le [bilan d'intégration](SPIDERMAN_SKINNER_INTEGRATION_V1.md).

## Accès et périmètre

Le contrat `T-NY-SKINNER`, « Tanière de Skinner », est enregistré dans les routes du journal terrestre et ouvre le niveau `earth-field-t-ny-skinner` par le parcours existant `EarthRealtimeV1` → `HuntCanvas`. Il devient disponible au rang Blooded. Les 57 contrats historiques T-CT restent inchangés.

Cette mission est une adaptation jouable originale des références de *Predator vs. Spider-Man*. Elle ne prétend pas ajouter des faits canoniques au récit. Le biome nocturne utilise le panorama `city-background.png`, les éléments de tanière du module `comicsSkinnerSceneV1` et un boss Yautja identifié comme Skinner. Le vaisseau possède son alimentation propre, indépendante du quartier.

## Comportement jouable

Un graphe abstrait relie le poste principal aux relais de trois secteurs : rue, toits et tanière. Les lampes, caméras, alarmes et portes utilisent le même état calculé que le rendu. Le graphe peut être réutilisé dans d'autres niveaux urbains ; il accepte plusieurs sources et les boucles sans dupliquer la propagation.

- À portée d'un poste ou d'un relais, la commande d'interaction configurée coupe ou rétablit l'alimentation. Le libellé affiche la touche effective du joueur.
- La coupure se propage uniquement aux appareils reliés. Une lampe sur batterie garde un éclairage de secours. Les ascenseurs éventuellement déclarés sur batterie conservent leur secours ; aucun ascenseur spécifique n'est ajouté à ce niveau.
- La visibilité optique diminue dans le secteur coupé. La vision thermique et l'audition restent gouvernées par leurs règles existantes.
- Une caméra doit voir le corps dans sa zone, avoir une ligne de vue, être dans son cycle actif et alimenter une alarme en état de fonctionner pour transmettre une position observée. La coupure empêche les nouvelles observations sans effacer la mémoire déjà acquise des gardes.
- La caméra de rue couvre réellement le joueur au sol. Les dangers de détection de ce niveau sont optiques, sans dégâts électriques arbitraires.
- Hors tension, la plaque reste physiquement pressée mais ne commande plus le moteur de sa porte. Une ouverture manuelle accessible évite de bloquer le parcours. La porte ouverte manuellement reste ouverte après le retour du courant.
- Les anciens niveaux dépourvus de graphe conservent leurs comportements et leur empreinte de configuration.

Les objets représentent une mécanique de jeu ; le module ne décrit aucun procédé d'intervention sur une installation réelle.

## Sauvegarde et reprise

La mission réutilise l'enveloppe et le checkpoint de chasse existants. Une session terrestre associe le checkpoint au propriétaire de la sauvegarde, au niveau, à la difficulté et à la configuration d'équipement. Le stockage est distinct de la chasse de campagne en cours.

Les commandes électriques et les ouvertures manuelles déclenchent immédiatement une persistance. Le checkpoint restaure leurs états avec le reste de la simulation. Une reprise demande la continuation explicite du joueur ; recommencer efface explicitement l'ancienne session. Une configuration devenue incompatible conserve son ancienne session au lieu de l'écraser silencieusement. Les écritures périmées d'un autre onglet et les états d'un autre graphe sont rejetés. Si le stockage navigateur est indisponible, le jeu annonce une session volatile.

## Vérification

La passe groupée finale de ce périmètre comporte **31 tests réussis, aucune erreur** :

| Suite | Tests | Risque vérifié |
| --- | ---: | --- |
| `earth-power-grid-v1.test.mjs` | 9 | Validation, propagation, sources redondantes, secours, perception et interaction |
| `earth-realtime-resume-v1.test.mjs` | 7 | Propriété de session, configuration, reprise, refus des écritures périmées et rejet du règlement concurrent |
| `earth-new-york-skinner-v1.test.mjs` | 3 | Enregistrement réel, niveau valide, caméra au sol et règlement du contrat |
| `earth-city-native-v1.test.mjs` | 4 | Fonctions de simulation et checkpoint réelles de HuntCanvas |
| `hunt-custom-enemy-barriers-v1.test.mjs` | 8 | Barrières existantes et moteur de porte hors tension |

Commande reproductible :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/earth-city-native-v1.test.mjs tests/earth-power-grid-v1.test.mjs tests/earth-realtime-resume-v1.test.mjs tests/earth-new-york-skinner-v1.test.mjs tests/hunt-custom-enemy-barriers-v1.test.mjs
```

Les trois modules autonomes `earthPowerGridV1.ts`, `earthPowerGridDrawV1.ts` et `earthRealtimeResumeV1.ts` ont aussi passé une vérification TypeScript stricte ciblée. Cette vérification n'est pas une compilation exhaustive du projet.

Une relecture terminale a ensuite révélé le cas de deux onglets lancés avant leur première écriture. Le correctif impose désormais un checkpoint appartenant à la session avant son règlement, y compris si sa première écriture a été refusée ; seul le mode volatile annoncé au lancement peut terminer sans checkpoint. Un rejet ramène au briefing avec le checkpoint actuel préservé, sans créer de reçu. Après cette correction, seule la suite `earth-realtime-resume-v1.test.mjs` a été rejouée : **7 tests réussis, aucun échec**, incluant ce conflit et les callbacks réels de succès, échec et abandon. Les vérifications navigateur ci-dessous précèdent ce correctif ciblé.

### Parcours navigateur réel

`scripts/qa-earth-city-power-v1.mjs` monte la vraie interface terrestre avec le chasseur modulaire `spiderman-hunter-01`, envoie la vraie touche configurée et parcourt : courant initial → coupure → ouverture manuelle → écriture du checkpoint → rechargement complet de la page → reprise → rétablissement du courant.

Résultat : **réussi**, zéro erreur JavaScript non interceptée et zéro nouvel asset comics demandé mais absent. Cette dernière condition est bloquante dans le script. Le navigateur a été fermé après la vérification.

Le script place le corps de test à proximité des appareils par le point d'observation QA existant pour isoler les interactions. Il ne valide donc pas un parcours complet à pied ni la difficulté du combat. Les entrées, la simulation, le checkpoint et le stockage restent ceux du jeu. Le checkout local partiel laisse **197 anciens assets demandés absents**, signalés dans le rapport ; certains éléments anciens emploient leurs rendus de secours. Cette passe ne constitue pas une revue graphique complète du catalogue.

- [Rapport navigateur](qa-spiderman-skinner-earth-v1/report.json)
- [Quartier alimenté](qa-spiderman-skinner-earth-v1/city-online.png)
- [Quartier après coupure](qa-spiderman-skinner-earth-v1/city-blackout.png)
- [Vaisseau camouflé](qa-spiderman-skinner-earth-v1/scene-ship.png)
- [Tanière avec le boss](qa-spiderman-skinner-earth-v1/scene-lair.png)

Les deux captures de décor ajoutent un placement de test sous le vaisseau, puis
dans l'arène avec le boss natif activé. Elles vérifient le chargement et l'ordre
des calques ; elles ne certifient pas un parcours de mission ou un combat complet.

L'exactitude graphique par rapport aux photos reste à valider visuellement. Le sprite complet de Skinner utilise actuellement la respiration discrète du rendu partagé ; ce lot ne fournit pas une série dessinée image par image pour chacune de ses attaques.
