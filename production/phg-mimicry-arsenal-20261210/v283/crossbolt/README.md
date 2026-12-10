# Crossbolt V283 — chargeur visible

## Correction

Le carreau porté suit maintenant le chargeur du mécanisme natif, en plus de la réserve et du délai entre deux tirs. Trois tirs peuvent vider le chargeur alors qu’il reste des munitions : aucun carreau n’est affiché avant la fin effective du réarmement. La pause, le changement d’arme et la reprise d’une sauvegarde ne remplissent pas cette chambre visuellement.

Le quatrième argument facultatif de `phgCrossboltLoadedV282` est `PhgCrossboltMechanismV283` : `weaponId`, `modelId`, `magazineRemaining` et `reloadRemainingSeconds`. L’absence d’état conserve la présentation initiale avant la première sélection du mécanisme. Un état présent doit appartenir au même Crossbolt, avoir un chargeur positif et un réarmement terminé. La décision reste pure.

Le Crossbolt n’a aucun délai de déploiement dans son profil. Le champ générique `deployment` n’ajoute donc pas de blocage visuel : un modèle chargé peut être repris et tirer immédiatement. Le PNG, les pivots, la réserve, le chargeur, la durée de réarmement, les dégâts et les projectiles conservent leurs règles et ressources existantes.

## Preuves conservées

- `before-native-codec.log/json` : trois parcours échouent sur le carreau affiché trop tôt, avec les octets de production V282. Le premier essai `before.log/json` avait également une erreur de contexte VM dans la recette de décodage ; la correction de cette recette utilise le même décodage natif que les tests PHG existants, sans modification de sauvegarde.
- `after.log/json` : première passe de onze contrôles. Elle précède le retrait du filtre de déploiement, que la revue du profil existant a montré inapproprié.
- `after-magazine-contract.log/json` : contrat final ; onze contrôles Crossbolt, dix contrôles PHG et vingt contrôles de mécanismes réussissent. La compilation du fichier natif PHG s’arrête avant ses cas avec « The service was stopped » ; ce résultat demeure incomplet.
- `native-arsenal-retry.log/json` : le seul fichier interrompu est relancé ; ses quatorze cas réussissent. Les quatre fichiers représentent **55 cas distincts réussis**, sans compter deux fois les onze cas de la première passe.
- `lint-final.log/json` : contrôle des quatre fichiers propres à ce correctif réussi.
- `types-helper.log/json` : processus TypeScript interrompu par `SIGKILL`, sans résultat de diagnostics. Cette tentative ne constitue pas un typage réussi ; la qualification intégrée peut vérifier à nouveau cette cible.

La recette navigateur a été étendue à 34 états/poses et quatre visions du projectile. Elle observe les véritables dessins, trois tirs payés, un réarmement partiel puis interrompu par chaque action, la reprise du réarmement et le changement d’arme chargé. Ses assertions incluent les quantités de chargeur, les munitions et l’absence de mutation du combat pendant le rendu.

```bash
QA_PHG_CROSSBOLT_V282_OUT=production/phg-mimicry-arsenal-20261210/v283/crossbolt/browser \
CHROMIUM_PATH=/tmp/chromium node scripts/qa-phg-crossbolt-v282.mjs
```

## Résultat navigateur

`browser/report.json` et `browser-exit.json` enregistrent une sortie réussie : **17 contrôles sur 17**, **34 états/poses portées et quatre visions du projectile**, 56 ressources servies, aucun fichier manquant et aucune exception JavaScript. Les 852 sources regroupées sont restées stables pendant la preuve. Le navigateur a été fermé après la capture.

La planche `browser/crossbolt-native.png` a été inspectée : les silhouettes restent entières ; le carreau porté disparaît après les tirs et reste absent dans les cases de chargeur vide, de réarmement partiel et d’interruption. Il revient dans la case de réarmement terminé. Les poses gauche/droite et les traitements thermiques, électromagnétiques et PredTech sont présents. Les contrôles instrumentés mesurent en complément le nombre de dessins de la pièce et le point physique de sa pointe.

La recette n’établit ni un parcours complet de campagne, ni une nouvelle validation artistique du carreau. Ses empreintes décrivent les sources au moment de la preuve ; les raccords Isles disposent de leur qualification séparée.
