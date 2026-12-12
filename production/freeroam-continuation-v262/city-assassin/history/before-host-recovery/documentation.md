# V262 — Wrist Launcher City PHG et sources Assassin

## Résultat matériel

La fiche **City Hunter ’97 — Wrist Launcher**, déjà présente dans le catalogue
officiel, retrouve le modèle PHG qui existait dans l’arsenal. Elle se choisit
dans **Forge → Catalogue des pièces → Brassards**, puis se confirme et se
sauvegarde avec les autres choix d’apparence.

| Contrat | Identifiant conservé |
| --- | --- |
| Fiche officielle raccordée | `v182-illfonic-gauntlet-city-hunter-97-wrist-launcher` |
| Modèle existant | `city-wrist-launcher-phg` |
| Source historique du modèle | `v275-city-wrist-launcher-phg-reference` |
| Famille et propriétaire | `wrist-cannon`, sélection dans `appearance` |
| Illustration | Un master PNG de 1774 × 887, sans kit de pièces articulées |

Le master conserve ses **1 755 081 octets** et son SHA-256
`5d56fa4c9cc5bd23be4cddaaac1f7a8b343515edfbd041ac322d6444e05f6a55`.
Il montre le boîtier de poignet, une ailette relevée et l’ouverture avant.
Le pivot `(850, 530)`, la bouche `(1650, 448)`, l’échelle uniforme et la
registration de l’avant-bras restent inchangés. Il ne devient ni un nouveau
modèle, ni un assemblage à articulations séparées. Aucun nouvel état fermé ou
surface cachée n’est produit.

`hunterOfficialCityReferenceV262.ts` utilise le contrat strict de raccord V260 :
identifiants, état, famille, URL de source et empreinte doivent correspondre
exactement. Le raccord est ajouté à `hunterOfficialArsenalLinksV251.ts`.
Le champ `sourceLinkV260` désigne ce contrat partagé ; les neuf enregistrements
historiques du lot V260 restent intacts. Le texte du catalogue explique la vue
unique disponible et les limites de fidélité.

## Identités et provenance

L’[annonce officielle d’IllFonic sur PlayStation Blog du 17 juillet 2020](https://blog.playstation.com/2020/07/17/july-free-update-comes-to-predator-hunting-grounds/)
nomme le Wrist Launcher parmi les équipements du City Hunter. Les
[notes officielles du patch 1.16](https://forum.predator.illfonic.com/t/patch-1-16/12536)
distinguent ce lanceur et la variante visuelle du Combistick. Ces sources
attestent l’identité de l’équipement ; elles ne certifient pas les détails
reconstruits de notre illustration.

Le Wrist Launcher PHG reste séparé du lance-filet NECA, du canon de poignet
de l’Assassin, du plasmacaster City HCG et de l’étude de support court NECA
V261. La référence PHG du Combistick ne récupère pas automatiquement le modèle
NECA. Une variation de couleur ne crée aucun équipement supplémentaire.

Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent inchangés.
Le modèle utilise le montage et le tir thermique déjà définis par le jeu.
Cette sélection d’apparence ne débloque ni n’équipe l’arme dans la campagne,
ne modifie pas l’inventaire et ne remplace pas le corps choisi.

Le catalogue conserve **408 références**. Les références reliées à l’arsenal
passent de **58 à 59** ; les références seules de **239 à 238**, dont toujours
5 études, et les éléments sans illustration reliée de **234 à 233**. Ce progrès
est un raccord vers une illustration existante, pas la production d’une
nouvelle image ou une certification 1:1. Le relevé antérieur est conservé dans
`production/freeroam-continuation-v262/city-assassin/coverage-before.json`.

## Canons d’épaule City : limites conservées

Les sources relues n’apportent pas de nouveau profil latéral complet exploitable
pour le support City. Le modèle HCG conserve son montage générique de travail ;
l’étude NECA V261 conserve sa vue trois-quarts et ses trois découpes natives à
joints fixes. Aucun mélange d’identités ne remplace l’un par l’autre.

La suite de visée vérifie de nouveau le contact HCG sur le berceau et le pied de
l’étude V261 sur l’épaule, avec leurs vrais rendus DOM et Canvas. Aucun nouveau
défaut de registration n’est démontré. Les pixels et les raccords de ces deux
modèles restent inchangés. La demande latérale refusée en V261 n’a pas été
réessayée ni reformulée auprès d’un autre générateur.

## Assassin : vérification ciblée des nouvelles archives

Cette passe complète l’[audit V261](assassin-anatomy-audit-v261.md), sans répéter
la production refusée. Le registre contient toujours 83 propriétaires de corps,
2 460 pièces et 7 collections d’accessoires ; aucun propriétaire anatomique
Assassin distinct n’y est installé.

| Source consultée | Vérification nouvelle | Résultat pour City / Assassin |
| --- | --- | --- |
| `archive/gpt-customisation-originals-20261210-lot01`, `ef015fcf` | Arbre complet et manifeste des 32 membres, dont 13 PNG nommés | Sprites Jungle/Feral ; aucun nouveau profil de canon City ou kit anatomique Assassin nommé. Le ZIP de 54 Mo n’a pas été recomposé pour cette lecture. |
| `archive/gpt-local-files-20261210`, `bfdd6a76` | Arbre complet, manifestes de restauration et complément de 423 fichiers | Le complément conserve des états de travail V258/V259 ; aucun nouveau kit anatomique admissible identifié. |
| `Yautja_Variantes_Archives_20261210.zip` | Octets récupérés par SHA Git, 73 membres ouverts, CRC vérifiés | Deux images nommées Scar/Youngblood et une petite vignette thermique de tête ; aucun jeu de segments Assassin. La vignette sans nom a été ouverte séparément. |
| `Yautja_Travaux_Locaux_20261210.zip` | Octets récupérés par SHA Git, 108 membres ouverts, CRC vérifiés | Captures Hornhead/Spiked Tail et volet City déjà existant ; le registre d’arsenal contient le même master du Wrist Launcher, pas une nouvelle version. |
| `archive/local-files-20261209`, `d2f234c5` | Arbre récursif complet de 1 212 entrées | Aucun nouveau candidat anatomique Assassin identifié dans cette recherche ciblée. |

Les limites de cette recherche sont explicites : elle ne constitue pas une
inspection pixel à pixel de toutes les archives et branches historiques. Les
arbres, manifests, URL immuables et SHA figurent dans
[source-audit.json](../production/freeroam-continuation-v262/city-assassin/source-audit.json),
et les deux ZIP effectivement ouverts dans
[archive-zip-inspection.json](../production/freeroam-continuation-v262/city-assassin/archive-zip-inspection.json).

La [page de production de MPC sur The Predator](https://www.mpcvfx.com/en/filmography/predator/)
apporte une référence primaire supplémentaire : son Character Lab a réalisé
modélisation, sculpture, textures et animation de l’Upgrade. La page consultée
ne livre pas un kit de quinze segments réutilisables. Les téléchargements locaux
de trois images annoncées par cette page ont renvoyé un contenu vide : aucune
inspection de leurs pixels, récupération d’anatomie ou intégration visuelle
n’est revendiquée.

Les manifestes actuels des générations Assassin V250 et du DLC ont été relus
au ref distant `4a52cf14`. Le refus V250 reste `not-produced`, la correction
DLC reste `moderation-blocked-no-output`, et la garde DLC conserve une liste
d’assets approuvés vide. Les essais présentant des articulations de figurine
restent rejetés. Aucun candidat refusé n’est réhabilité ; aucune nouvelle
génération ou retouche n’a été demandée. Le Super agrandi reste explicitement
un proxy incomplet, sans nouvelle identité anatomique.

## Vérification

Les quatre tests ciblés `hunter-city-reference-v262.test.mjs` passent : raccord
exact, refus des autres éditions, sélection et normalisation sur trois corps,
préservation de l’inventaire et de l’emport, verrou d’acquisition, identité et
octets du master, rejet des enregistrements périmés et couverture réelle.

Le fichier complet `produced-arsenal-aim.test.mjs` passe **27/27**, sans test
ignoré. Le nouveau cas City couvre **36 configurations** : trois corps,
deux orientations, trois angles et deux échelles. Il utilise la véritable
sélection du catalogue, puis compare les transformations DOM/Canvas et le
projectile réellement émis à l’ouverture native du master. Le modèle ne passe
ni par une couche d’arme tenue, ni par le canon d’épaule.

La recette isolée `qa-city-reference-v262.mjs` prévoit les actions réelles de
la Forge et le rechargement de page sur Classique, Super et Hornhead. Son
portrait utilise l’apparence d’inspection V260, désactive l’armure et le gantelet
accessoire, et masque les seuls nœuds de filet avec le filtre de présentation
déjà employé en V261. Elle consigne les calques visibles et les nœuds masqués
séparément. L’illustration de poignet inspectée reste affichée ; l’apparence
logique de Forge et la sauvegarde restent intactes. Les vues d’escalade ne
prétendent pas autoriser un tir pendant l’escalade.

Le dernier passage navigateur reste **partiel** : le choix, la confirmation et
le vrai rechargement du corps **Classique** passent. La page plante ensuite à
l’ouverture du corps Super (`page.goto: Page crashed`). Le reçu final du
10 décembre 2026 à **14:19:40 UTC** conserve donc **1 parcours sur 3**, **0 vue
complémentaire sur 12** et **1 capture**. Les trois corps sont couverts par les
tests de sélection/normalisation et de géométrie, mais leur parcours complet
dans le navigateur n’est pas validé. Aucune nouvelle relance n’est effectuée
après ce dernier échec.

La capture Classique a été ouverte et inspectée : le corps et ses raccords
restent dégagés, avec le seul Wrist Launcher porté. Son evidence relève une
seule couche `produced-wrist-cannon`, aucun kit, et aucune couche visible
d’armure ou de gantelet accessoire. Les **12 nœuds de filet restent dans le DOM** ;
ils sont masqués par le filtre de recette avec `display: none` et des bornes
nulles. Cette constatation ne s’étend pas aux vues Super/Hornhead non atteintes.

Le reçu navigateur consigne **836 sources** et **34 assets**, sans asset manquant,
erreur JavaScript observée ni changement de source pendant ce passage. Les
fichiers partagés `systems/homeworldOpenWorldV225.ts`,
`systems/homeworldCanopyCarryV262.ts` et `data/canopyCarryV262.json` ont ensuite
évolué dans le chantier Canopy :
leurs empreintes actuelles ne sont pas celles de ce bundle. La comparaison
datée figure dans `validation.json` ; ce reçu partiel ne vaut pas scellement du
graphe final en cours d’intégration.

Les journaux initiaux restent conservés : les deux lots de catalogue ont subi
des arrêts de processus par SIGKILL, dont les deux anciens fichiers V251/V260
après les quatre tests City passants dans le lot séquentiel. Le premier passage
de visée a également été interrompu ; sa relance isolée passe 27/27. Ces arrêts
ne sont pas présentés comme des validations fonctionnelles. Chromium s’est
d’abord fermé lors de navigations en mode `--single-process` ; le dernier essai
utilise un contexte et une page explicites, sans ce mode, et libère les buffers
d’assets après réponse. Il échoue encore au passage à Super ; sa cause n’est pas
établie par le reçu.

ESLint ciblé a été interrompu avec le code **137**, sans diagnostic de code.
Son journal conserve seulement l’avertissement npm sur `http-proxy` et
`Killed` : le lint n’est pas validé. Aucun typage global ni build complet n’a
été lancé pour cette passe.

Les résultats finaux et empreintes sont regroupés dans
`production/freeroam-continuation-v262/city-assassin/validation.json`.
Cette recette de composants et ces tests de géométrie ne remplacent ni un
parcours complet de campagne, ni une validation artistique humaine 1:1.
