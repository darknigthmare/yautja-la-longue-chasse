# Retour d’une chasse régionale : confirmation et réessai

## Correction du 9 décembre 2026

Le rapport régional reste ouvert tant que le propriétaire de la campagne n’a pas confirmé son enregistrement. `HomeworldRegionHuntV1.onComplete` renvoie un booléen : seul `true` autorise le retour au sentier. Un refus ou une exception du callback conserve le résultat dans le composant et affiche **Réessayer l’enregistrement**. Revenir depuis le briefing ne produit aucun résultat de chasse.

Dans `GameClient`, le retour vérifie toujours le propriétaire, la session vivante, l’identité de la sortie et la région. Une callback conservée d’une ancienne sortie ne peut pas clore une nouvelle chasse, même dans la même région.

### Écriture incertaine et progression concurrente

Le brouillon conserve le résultat, son horodatage initial, la base du Monde natal, le payload calculé et l’identité de sa propre tentative d’écriture. Cela permet trois traitements distincts :

- **Sa propre écriture reste incertaine** : le payload est réutilisé à l’identique. La réconciliation peut reconnaître des octets déjà enregistrés malgré une exception après l’écriture ou une relecture impossible. Elle n’ajoute ni deuxième tentative ni deuxième validation de l’acte.
- **Une autre action a été confirmée depuis la préparation du rapport** : une fois la tentative propre résolue, le brouillon est recalculé depuis le dossier confirmé, en gardant son résultat et son horodatage. L’enquête, les preuves et les autres progrès ne sont donc pas remplacés par une ancienne copie.
- **Une autre callback a déjà confirmé exactement ce retour** : l’écran peut se fermer sans réécrire ni recompter cette chasse. L’entrée régionale, son horodatage et les éventuelles étapes de campagne ont été écrits ensemble.

Le deuxième cas corrige une régression reproduite avec l’écrivain réel : après un refus quota, l’acquisition confirmée de `suspect-trophy` pouvait disparaître au réessai régional. Le test vérifie maintenant sa conservation, y compris si une autre tentative sociale incertaine s’intercale.

Le résultat en attente reste en mémoire dans l’écran. Ce correctif n’introduit pas de sauvegarde d’une sortie régionale en cours et ne promet pas de récupérer un rapport non confirmé après fermeture de l’onglet.

## Vérification

La recette et ses preuves compactes sont dans [evidence/homeworld-region-return-20261209](evidence/homeworld-region-return-20261209/).

| Niveau | Résultat et portée |
| --- | --- |
| Callbacks de production | 11 tests exécutent les fonctions `completeRegionHuntV1` et `persistSocialProgress` extraites du vrai `GameClient`, avec les réducteurs, la validation, l’écrivain et la réconciliation réels. Seuls le stockage navigateur, l’horloge et les setters React sont contrôlés. |
| Régressions voisines | 38 tests existants couvrent les sentiers régionaux, le registre, les sauvegardes et les actes de campagne. Total de la commande ciblée : **49/49**. |
| Navigateur | **10 contrôles** sur le vrai composant régional et son mapper : refus, exception, réessai accepté, stabilité du résultat, prévention du double envoi et sortie du briefing. Aucune erreur navigateur non gérée. |

La recette navigateur remplace explicitement **seulement l’import de `HuntCanvas`** par une source de résultat déclaré et fournit un callback d’acquittement contrôlé. Elle vérifie le contrat de l’écran ; elle ne constitue pas une victoire jouée, un parcours complet de `GameClient`, une preuve de sauvegarde navigateur ou un build Next de production. Les cas de sauvegarde sont couverts séparément par les tests de callbacks réels. Aucun modèle ou visuel de franchise n’est certifié par cette recette.

### Rejouer

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-region-return-game-client-v1.test.mjs \
  tests/homeworld-region-hunt-save-v1.test.mjs \
  tests/homeworld-region-hunt-v1.test.mjs \
  tests/homeworld-campaign-acts-v1.test.mjs

CHROMIUM_EXECUTABLE=/chemin/vers/chromium \
  node scripts/qa-homeworld-region-return-v1.mjs
```

La variable facultative `YAUTJA_QA_CHROMIUM_PACKAGE` accepte un module exportant les arguments du runtime Chromium ; `YAUTJA_REGION_RETURN_QA_OUTPUT` permet de choisir le répertoire du rapport. Les empreintes des sources utilisées et les limites sont enregistrées avec les résultats.
