# Preuves de la chasse V275

Reprise de la V274 `0f3aa75423a083ddef066fdeb82fe8bfb97fea01`.
Le [rapport fonctionnel](../../docs/hunt-feedback-v275.md) décrit les trois
corrections : impacts du sang contre les surfaces, signatures du médicomp et
réattache d’un corps après perte du support.

## Sources et résultats

- `checks/node-results.json` récapitule **339 tests réussis dans 36 fichiers**.
  Les 298 premiers ont passé la suite principale. Un fichier de 41 tests
  n’avait pas démarré, car `docs/hunt-mechanics-v112.json` manquait dans la copie
  de travail partielle. Ce fichier d’entrée suivi a été repris à l’identique
  depuis le commit de base, puis les 41 tests ont réussi. L’échec de chargement,
  les commandes et les journaux restent dans `checks/attempt01/` et
  `checks/catalogue-tests.txt`. Aucune source de test n’a changé entre ces passes.
- `checks/typescript-details.json` vérifie intégralement les **7 fichiers
  TypeScript modifiés**, avec leurs dépendances réelles : **864 sources**, zéro
  diagnostic, cible omise ou source modifiée pendant le contrôle. Il s’agit
  d’un contrôle strict ciblé, pas du `tsc` complet du dépôt.
- `checks/eslint-results.json` couvre les **14 fichiers de code modifiés ou
  ajoutés**, sans erreur, avertissement ou source modifiée pendant le contrôle.
- `qa/verification.json` couvre **29 contrôles Chromium**, avec **115 ressources
  réelles**, sans ressource manquante ni erreur de page. La nouvelle planche
  `blood-surfaces-native-v275.png` passe par le vrai `stepGame` et le dessin de
  production. Elle montre six situations contrôlées : mur, plafond, plateforme
  traversable, support déplacé, couverture intacte et couverture détruite.
- `medicomp-vision/verification.json` couvre les **quatre visions** dans le vrai
  rasteriseur Canvas, sans ressource manquante ni erreur de page. La planche
  isole le matériel, sans prétendre reproduire une partie complète.
- `mounted/summary.json` déclare une **validation partielle** du composant
  `HuntCanvas` réellement monté. L’essai 06 confirme l’admission, la pause
  et le premier soin, avec une dose et un signal vocal synthétisé mesuré.
  L’essai historique 03 confirme aussi l’interruption par déplacement et la
  reprise. Aucun essai ne valide les six parcours prévus : des arrêts du
  moteur Chromium, de cause inconnue, et un dépassement du délai d’attente
  ont empêché de conclure les rites et la réattache dans le composant monté.
  Les cinq sources de production sont identiques dans ces essais et dans
  l’état livré. [Le détail des essais](mounted/README.md) distingue chaque
  résultat et conserve les limites de la recette.

Le rapport consolidé `verification.json` porte le statut
`PASS_WITH_MOUNTED_LIMITATION` : les contrôles ciblés passent ; le parcours
monté reste partiel. Il distingue les preuves finales des essais historiques
et compare leurs empreintes aux fichiers livrés.

## Reproduction

Le dossier `checks/attempt01/node-test-command.json` conserve la liste des
36 fichiers de la suite. Ils peuvent être exécutés ensemble après présence
des fichiers d’entrée suivis. Le fichier du catalogue peut être relancé avec :

```bash
node --experimental-strip-types --test --test-reporter=spec \
  tests/hunt-catalogue-contract-v112.test.mjs
```

```bash
YAUTJA_FEEDBACK_BASE_REF=0f3aa75423a083ddef066fdeb82fe8bfb97fea01 \
YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v275/checks \
node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs

CHROMIUM_PATH=/tmp/chromium \
HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v275/qa \
node scripts/qa-hunt-feedback-v270.mjs

CHROMIUM_EXECUTABLE=/tmp/chromium \
node scripts/qa-medicomp-vision-v275.mjs

CHROMIUM_PATH=/tmp/chromium \
node scripts/qa-hunt-feedback-mounted-v275.mjs
```

Le chemin Chromium dépend de l’environnement. Les versions installées de
Next, React, React DOM, TypeScript, Playwright et esbuild ont été comparées à
`package-lock.json` ; elles correspondent au verrouillage de cette branche.

## Essais conservés et limites

`attempts/native-01` est une vérification intermédiaire antérieure au raccord
sonore final de la réattache. La preuve native finale est `qa/verification.json`.
L’essai `medicomp-vision/attempt01` échouait sur un calcul d’alpha de la recette :
le revêtement est superposé au boîtier, donc deux passages d’opacité `0,7`
donnent une opacité composée de `0,91`. Le calcul attendu a été corrigé.

Les plans du médicomp et de collision utilisent les fonctions natives avec
des conditions initiales contrôlées. Le parcours du composant monté exerce
ses vrais gestionnaires d’entrée et son horloge, dans une rencontre aménagée
pour vérifier ces gestes. Ces preuves ne représentent ni une campagne
complète, ni un build de production, ni un benchmark matériel. Les ressources
artistiques restent celles de V274 et ne sont pas certifiées 1:1 au film par
ces tests.
