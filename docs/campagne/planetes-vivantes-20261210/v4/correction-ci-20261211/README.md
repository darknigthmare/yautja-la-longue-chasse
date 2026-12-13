# Correctif V4 après les contrôles du source d002

Le parent source est `d0029e98450a982659b99e319528736cbfd984e3`, arbre
`6d8434e5107172f3e86dc064d2d7b8a00979dd11`, application
`db43f0798085de76b95cea19ccde7671773e949f`. Les preuves historiques ci-dessous
restent attachées à ce parent. Les contrôles complets du correctif sont attendus
sur son propre commit publié. Le [reçu](retention-receipt.json) fixe les octets
conservés, les empreintes des cinq sources corrigées et les limites de validation.

Les six copies de preuves TypeScript/TSX avant et après correction, ainsi que les
deux scripts de preuve, sont archivées en `.gz` sans modifier leurs octets.
Elles restent ainsi hors des inclusions TypeScript existantes du projet. Les
rapports originaux gardent leurs noms d'entrée ; le reçu associe ces noms aux
archives. Une reproduction doit décompresser ces copies dans un dossier scratch
séparé, sans les réintroduire dans la compilation du dépôt. Aucune inclusion ou
exclusion de tsconfig ni aucune garde n'est modifiée.

## Résultats réels du parent

Le [job planétaire](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48792847105/job/150010161996)
a extrait le source d002 exact, distinct du merge technique de la PR. Les JUnit,
les journaux et results.tsv confirment **513 tests réussis dans 28 suites**, zéro
échec, erreur ou test ignoré. La faune V3 réussit 56 contrôles/10 captures, le dépôt
106/9 et la recharge 111/7. Le dépôt conserve une erreur console HTTP 404 sans URL ;
son origine n'est pas attribuée. Le [bilan détaillé](ci-d002/planetary/review-d002.json)
conserve les versions, les chiffres et les empreintes des trois ZIP officiels.

La V4 est **FAILED** avec 26 contrôles partiels et six captures de Nivalis. Sa seule
erreur console est `/favicon.ico` 404, signalée aussi comme non attribuée par la
garde de la recette ; aucun défaut JavaScript, crash Chromium ni asset natif
manquant n'est rapporté dans ce passage. Les trois autres cas ne sont pas exécutés.
Ce résultat n'est pas une qualification complète des rencontres V4 et n'explique
pas la cause des interruptions locales antérieures.

Le [raccords direct](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48792847171/job/150010161801)
échoue ensuite au typage complet : acteurs JsonValue non affinés dans
`planetaryFaunaV4.ts` et union ActiveV3/ActiveV4 transmise à un constructeur V3 dans
les deux anciens harnais cargo/recharge. La construction Next est sautée. Le
[journal entier](ci-d002/raccords/raccords-verify-150010161801.log.gz) est conservé.

## Changements bornés et validation ciblée

La lecture de progression V4 utilise une boucle explicite et vérifie chaque objet
et sa date avant accès aux propriétés. Les conditions JSON, clés, cardinalité,
ordre, observation et dates sont conservées ; aucun cast permissif n'est ajouté.
Six formes JSON invalides enrichissent un test de refus existant : le nombre de
tests ne change pas. Le [domaine](domain-fix/summary.json) réussit ses 11 tests et
le lint de ses deux fichiers.

Les deux harnais historiques ne construisent une scène V3 que lorsque
`encounterVersion === 3`. Le serveur de la recette V4 répond 204 avec un corps vide
à sa seule requête implicite `/favicon.ico`. Les autres ressources absentes restent
404 et les gardes d'erreurs restent intactes. Le [reçu du harnais](harness-fix/validation-receipt.json)
et la [sonde](harness-fix/probe.json) établissent 12 requêtes HTTP avant/après sur
les callbacks exacts extraits de l'AST. Deux projections limitées des expressions
et discriminants réels reproduisent TS2345 avant, puis n'ont plus de diagnostic.
Elles ne constituent pas le typage de toute l'application. Syntaxe de la recette
et lint des trois fichiers réussissent ; aucun nouveau navigateur local complet
n'est revendiqué après cette correction.

## Inventaire non admis et preuves à venir

Le [producteur officiel d002](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48792847171/job/150010162546)
a produit et reproduit le candidat de 6 721 entrées / 2 761 387 932 octets, puis refusé
l'ancien inventaire engagé. Son ZIP 16526493876, de 1 312 449 octets, a été téléchargé,
haché contre GitHub et contrôlé par CRC. Le candidat brut fait 1 302 358 octets,
SHA256 `e97873540d0241373af2fa7a11011bb0b1b25784943ea86dccc8f773eaca7c78`.
Le [reçu officiel](ci-d002/raccords/runtime-generator-receipt.json) conserve son
statut de candidat non admis. Ce candidat appartient à l'ancien arbre applicatif :
**il ne sera pas admis pour l'application corrigée**. Le contrôle capsules d002
s'est arrêté avant toute archive ; son journal ne remplace pas un candidat ZIP.

Les grands ZIP du planétaire et du candidat sont conservés sans duplication dans
ce petit correctif. Leurs empreintes et provenances restent dans les reçus ; les
archives finales pourront être rattachées à l'admission de la source qualifiée.
Un nouveau candidat officiel, ses revues indépendantes, le typage complet, Next
et les quatre scénarios V4 restent nécessaires. Aucun inventaire n'est généré
localement, aucun reçu historique n'est réécrit et aucun succès de ces contrôles
futurs n'est annoncé ici.
