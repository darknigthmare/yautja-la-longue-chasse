# Pigments des catalogues composés et fenêtres de source

## Autorités

Les modules actifs composent les catalogues historiques avec
`spidermanSkinnerVariantsV1.json` et `spidermanSkinnerArsenalV1.json`, introduits
par la PR 329, tête `112bc979b3a87de5b7ec384e0e5aa41f9b524c8a`.
Le générateur historique des variantes compilées conserve son périmètre : ces
deux autorités additionnelles ne sont pas ajoutées artificiellement au JSON brut
`userHunterVariants.json` ni aux anciens reçus de compilation.

| Propriétaire de palette | Rôle | Pièces |
| --- | --- | ---: |
| `spiderman-hunter-01` | Premier chasseur représenté | 31 |
| `spiderman-hunter-02` | Deuxième chasseur représenté | 31 |
| `spiderman-hunter-03` | Troisième chasseur représenté | 31 |
| `spiderman-skinner` | Skinner | 41 |
| `spiderman-skinner-rat-outfit` | Autre tenue du même Skinner | 36 |

Ces cinq configurations représentent quatre identités et aucune collection
d'accessoires. Leur présence dans le catalogue et la mesure de leurs pigments ne
valident ni leur fidélité artistique ni leur caractère canonique. Les statuts et
réserves de fidélité des sources sont conservés dans les preuves d'échantillonnage.

## Fenêtres mesurées

Les 170 pièces additionnelles utilisent 170 fenêtres distinctes, réparties sur
18 PNG. Les cinq modèles d'arsenal additionnels utilisent huit vues sur huit PNG.
Chaque rectangle doit comporter six entiers, rester dans les bornes de l'image
et annoncer exactement les dimensions de son PNG. Les octets, le SHA-256 et les
dimensions de chaque source sont contrôlés avant la mesure. L'échantillonneur ne
modifie jamais les images.

Les scripts refusent les autorités manquantes, les identités dupliquées et les
sources absentes de leur manifeste. Le catalogue réellement compilé est comparé
aux autorités composées ; un enregistrement refusé par le jeu ne peut pas être
compté comme couvert. La clé de déduplication inclut propriétaire, chemin et
fenêtre, afin que deux découpes d'un même atlas restent distinguées.

Les pigments supplémentaires conservent les 260 identités d'échantillons du reçu
d'arsenal antérieur. Le reçu courant apporte la source City absente de ce reçu et
les huit vues additionnelles. Une seconde autorité portant la même identité doit
avoir exactement le même chemin, SHA-256, fenêtre et triplet ; toute contradiction
interrompt la génération.

## Reçus privés conservés

Les archives PHG restent accompagnées de leurs reçus antérieurs. Sans les ZIP
privés, les couleurs et les preuves conservées ne sont pas présentées comme une
nouvelle mesure. Le script historique complet est livré ici sans modification :

- `legacy-extended-sampler.py`
- SHA-256 : `55c9d41df0772e9f8f065bfcc4b458b8eb1903ba8422db14e76c4cd9315459d8`
- Source : `scripts/build-yautja-extended-pigments.py`, version déjà présente dans
  le commit publié `34b285db7748852b9740763ecfffce6175c590b1` avant l'intégration 329.

La réutilisation exige une identité, un membre d'archive et une empreinte de
source inchangés ; elle exclut un chemin public ou une nouvelle fenêtre. Le SHA
du script historique est vérifié sur ses octets. Les preuves conservent leur
ancien `samplerSha256`, et le reçu courant indique le fichier de code historique
effectivement utilisé pour vérifier leur provenance. Un sampler inconnu ou
altéré est refusé.

Les tests exécutent les fonctions de calcul extraites de ce code exact sur des
pixels contrôlés et comparent leurs résultats aux fonctions courantes hors
nouvelle fenêtre. Ils vérifient également le refus d'une source changée, d'une
fenêtre hors bornes, d'une autorité contradictoire et d'un reçu historique réutilisé
pour une découpe nouvelle. Les anciennes archives et les anciens reçus d'arsenal
restent inchangés.

## Vérification

Le workflow `yautja-universal-colors.yml` exécute les tests négatifs des fenêtres,
les trois générateurs en mode `--check`, les contrats des palettes et l'audit de
couverture. Ses sources comprennent le manifeste et les PNG additionnels.
L'inventaire de couverture est régénéré à partir des modules actifs, après la
génération réelle. Le présent document décrit ce contrat ; seul un reçu produit
par ces scripts et les contrôles du SHA candidat établissent son exécution.
