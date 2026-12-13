# Vingt apprentis — qualification native V7

## Résultat et portée

Cette passe complète les huit profils de la recette native V5 par les douze autres individus du catalogue. Les **vingt profils** produisent maintenant chacun une preuve personnelle dans HuntCanvas, extraient les deux compagnons vivants, restent Unblooded au retour, puis reçoivent leur reconnaissance aux archives. Un export et un import réels conservent leur dossier Blooded et leur résidence.

Les **22 tests** comprennent ces vingt parcours et deux diagnostics qui reproduisent les échecs de l'ancien automatisme uniforme pour Korr et Rhaak. Le [journal TAP](tests.log) et le [rapport détaillé](report.json) conservent les résultats. Ces échecs de conduite ne sont pas déclarés défauts du moteur ; aucun changement d'IA, de dégâts, de portée, de statistiques ou de condition de reconnaissance n'est apporté par cette qualification.

## Deux manières de conduire le groupe

**Korr** poursuit un marine colonial. Le plan antérieur maintenait le mentor derrière lui, trop loin pour le premier engagement de Suivre. L'approche corrigée fait marcher et sauter le mentor de l'autre côté de l'adversaire, en laissant le couloir de frappe libre. Korr porte réellement ses coups, le témoin voit la prise, puis le mentor s'éloigne physiquement avant de demander Regrouper. Le retour de 160 pixels et le rapprochement final sont mesurés par le moteur.

**Rhaak** conserve le même adversaire puissant de sa mission. Le mentor prend une part du risque depuis l'autre côté de la proie. Lorsque sa santé baisse, il demande Tenir à l'apprenti, se retire sur ses appuis et emploie son propre médicomp. Il revient ensuite et redonne Suivre. La phase de fuite de la proie demande le regroupement du témoin ; le mentor lui laisse davantage d'espace quand la décision native signale un allié dans le couloir. Les trois charges originales sont consommées, sans remplissage. Les treize frappes de Rhaak produisent les 55 % de dégâts restants, sa prise et la présence du témoin.

Ces plans utilisent uniquement les commandes du jeu et les lectures du moteur. Après l'admission initiale, ils ne changent directement ni position, ni santé, ni IA, ni compteur. Les dix-huit autres profils conservent le plan V5. L'aide éventuelle du témoin est permise par le contrat : l'apprenti doit infliger au moins la moitié des PV maximaux et porter le coup décisif, pas nécessairement infliger tous les dégâts. Le rapport sépare cette aide du crédit personnel.

## Une entrée reproductible

Le générateur natif utilise un aléa de placement, même quand son catalogue écologique est fixé. Le helper V5 choisit ensuite un adversaire réellement au sol. Une répétition sans graine peut donc changer cette sélection, notamment pour Vorr.

La recette V7 fixe **la même graine `0x20261210` avant chacun des scénarios**. Elle n'a pas été recherchée après un échec. Le petit générateur déterministe remplace `Math.random` seulement pendant la recette synchrone et restaure immédiatement la fonction précédente. L'adversaire demeure créé par le code natif, avec ses PV, ses dégâts et son IA d'origine. Le rapport conserve son identifiant, son archétype, ses PV maximaux et sa santé après admission.

La première passe de développement est conservée dans [le journal sans graine](initial-unseeded-tests.log) et [son rapport](initial-unseeded-report.json). Elle avait une assertion trop stricte exigeant de Selka tous les dégâts restants, alors que le jeu exige une majorité, et un adversaire initial variable pour Vorr. Ces défauts de recette sont corrigés sans modifier le contrat de production. Les deux vrais plans incomplets Korr/Rhaak restent rejoués dans la passe finale déterministe, puis comparés avec les commandes adaptées.

## Admissions conservées

Les limites V5 restent intégralement déclarées :

- La préparation, le recrutement et les enseignements passent par les réducteurs existants ; les résultats de chasses nécessaires à ces prérequis sont des données de scénario.
- Le combat commence dans une arène dégagée, avec les corps et une proie native placés une fois au départ. La carte complète n'est pas traversée.
- Quand la proie dépasse 75 PV, le helper V5 conserve sa blessure préalable de 45 %, attribuée au joueur par le vrai résolveur de dégâts. Cette aide initiale n'est pas une attaque manuelle rejouée par la recette.
- Les objectifs de mission et le trophée Apex sont admis à la frontière d'extraction. Le trajet des trois corps, leur rassemblement et l'embarquement sont réellement simulés.
- Les soins au vaisseau et la reconnaissance utilisent les vrais réducteurs. La présente recette CPU ne remplace pas un parcours des archives dans Chromium.

Ce résultat qualifie vingt combats et retours bornés. Il ne prouve ni vingt traversées complètes des niveaux, ni tout l'équilibrage des difficultés, ni de nouvelles animations ou une validation artistique 1:1.

## Reproduction

```bash
APPRENTICE_TWENTY_QA_REPORT=docs/qa/life-paths-v7-20261210/apprentice-twenty/report.json \
node --max-old-space-size=900 --test --test-concurrency=1 --test-reporter=tap \
  tests/apprentice-twenty-v7.test.mjs
```

Le rapport inscrit les empreintes des fichiers réellement lus. Elles identifient le code de ce passage ; une modification ultérieure du HUD ou d'un module ne lui est pas attribuée rétroactivement. Les deux nouveaux fichiers de test ont également passé ESLint, sans assouplissement de règle.
