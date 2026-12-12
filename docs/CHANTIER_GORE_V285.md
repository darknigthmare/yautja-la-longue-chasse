# Gore V285 — pièces complémentaires et conservation de l’anatomie

Continuation du 11 décembre 2026 de **« Améliorer les animations gore 7-Old »**,
après [V284](CHANTIER_GORE_V284.md). Base publiée utilisée :
`5b7d112d05c21a0375431c5bbcd84f374ad9324c`, même PR #317.

Suite : [V286 — trophées partiels illustrés et cadrage conservé](CHANTIER_GORE_V286.md).
Le bilan ci-dessous conserve le périmètre et les résultats de la V285.

## Trois images supplémentaires intégrées

| Espèce du jeu | Pièce ajoutée | Usage de la nouvelle image |
| --- | --- | --- |
| `weyland-synth` | Capteur optique nettoyé | Nettoyé, traité, séché, monté |
| `weyland-synth` | Coupleur secondaire nettoyé | Nettoyé, traité, séché, monté |
| `hell-hound-stalker` | Mâchoire inférieure brute | Prélèvement, tenue, victoire et atelier brut |

Les deux composants synthétiques préparés dérivent de leurs images brutes
V284. La mâchoire brute dérive de sa base nettoyée V284 avec les références
du donneur. Les trois sorties originales du générateur sont copiées sans
retouche des pixels ni conversion. Prompts, références, mesures alpha et
empreintes figurent dans le [dossier d’art V285](../production/hunt-feedback-v285/art/).

Le registre cumulé contient **11 PNG : 5 bruts et 6 bases préparées**. Une
base préparée sert toujours quatre états ; ce ne sont pas quatre dessins
distincts. Les paires partagent leur pivot, leur axe et leur hauteur de
référence, avec une échelle recalculée selon leurs propres limites visibles.
Le terrain ne charge que les cinq bruts. Le gore réduit conserve ses règles
d’exclusion. Le fragment source V283 demeure prioritaire lorsqu’il existe,
notamment pour la tête synthétique brute.

Le Hell Hound dispose désormais d’un contact local `(187, 121)` dans sa
cellule de mort 256 × 192, lié à l’empreinte de cette source. Ce point sur la
branche visible de la mâchoire se projette de la même façon au sol et en
suspension. L’autre branche étant occultée, cette mesure ne prétend pas
fournir un masque de retrait complet dans le corps aplati.

## Une pièce incomplète le reste après rangement

L’atelier conservait correctement `anatomyV282` pendant les quatre travaux,
mais `archiveMountedSpecimenV112` omettait cette information lors du rangement.
Une mandibule déjà privée de sa dent pouvait donc rejoindre une ligne sans
absence connue et retrouver une présentation intacte.

L’entrée de réserve conserve désormais l’empreinte anatomique validée :
anatomie, région, emplacement, ressources physiques et sous-pièces absentes.
Le regroupement utilise l’espèce, la pièce et cette empreinte canonique.
Deux prises avec la même empreinte se cumulent ; une prise complète et une
prise incomplète occupent deux lots distincts avec leurs propres quantités
et qualités. L’ordre des listes ne crée pas un lot supplémentaire.

Cette distinction survit au sérialiseur et à l’import réel des sauvegardes.
Le normaliseur valide les métadonnées contre le catalogue anatomique,
refuse les empreintes forgées et refuse deux lignes représentant exactement
le même lot physique. Les limites de capacité, les coûts, le rythme manuel
et les droits de prélèvement restent les contrats existants.

### Sauvegardes historiques

Un ancien lot dépourvu de métadonnées garde sa clé historique à deux champs,
son compteur et sa qualité. Il n’est pas transformé en preuve de pièce
complète. Dans la réserve, une prise anatomique ancienne utilise un symbole
de catégorie et la mention « détails anatomiques non consignés ».
Elle ne reçoit aucun PNG intact déduit de cette absence d’information.

Pour une prise connue et partielle, l’aperçu conserve la géométrie des
absences. La liste des pièces déjà absentes est lisible à côté de la vignette
compacte, sans être rognée dans celle-ci.

## Débit de matériaux à la forge

La forge identifiait aussi les lots par leur seule paire espèce/pièce. Avec
deux empreintes différentes, sa table de réconciliation aurait pu confondre
les restes. `forgeMaterialKeyV146` partage maintenant la clé canonique de
la réserve. La sélection, le devis et le débit restent attachés au lot choisi.
Les libellés distinguent la pièce complète des parties absentes.

Le paiement conserve les métadonnées et retire la quantité ainsi que la
qualité proportionnelle du lot réellement consommé. Les tests couvrent un
lot complet de trois unités et un lot partiel de deux unités, un débit ciblé,
un débit combiné et un refus pour stock insuffisant. Les matériaux d’échange
historiques sans empreinte conservent leur identité.

## Vérification du parcours réel

Un [complément après lecture de la CI](../production/hunt-feedback-v285/ci-followup/README.md)
corrige également le dépôt terrain pendant une victoire suspendue. La pause
conserve la pose, mais déposer effectivement son trophée termine désormais
cette présentation avant l’enregistrement de la chasse. Le rechargement ne
retrouve plus une victoire attachée à un objet qui n’est plus porté. Un dépôt
refusé conserve la pose ; les reçus, le stock et les contrôles de sauvegarde
gardent leurs règles. Ce dépôt terrain est distinct de la réserve d’atelier.

La recette V285 prélève les six sujets entiers du registre ainsi qu’une
mandibule partielle, dont la dent est réellement prélevée en premier. Elle
produit huit spécimens, leurs huit reçus, une seule usure de terrain et un
devis de retour d’honneur plafonné à 20, sans répéter ce devis au rejeu.
Le helper ne règle pas les récompenses complètes de mission dans le profil.
Les sept pièces principales passent chacune les
quatre travaux : 28 démarrages payés, 98 marques au total et 15 gestes par
pièce. Il n’existe pas de coût d’énergie à ajouter à ce contrat d’atelier.

Les tests exercent les pauses, les reprises gratuites, les imports de
sauvegarde, les actions répétées, le montage et l’archivage. Un second clic
ne crédite pas de nouveau prélèvement et ne range pas deux fois la même
prise. Les boutons du vrai panneau d’atelier et le rendu natif du Hell Hound
font l’objet d’une recette navigateur distincte, détaillée dans le
[registre de vérification](../production/hunt-feedback-v285/README.md).

Les contrôles CI incluent désormais les dossiers d’images V284 et V285 dans
leurs extractions partielles. Cette correction répond aux quatre ressources
V284 en erreur 404 dans la recette `dev-travel` du commit précédent ; elle
ne masque pas les erreurs HTTP. Le workflow gameplay exécute aussi les
régressions de conservation et de débit V285.

## Fidélité et travail encore ouvert

Les trois entrées conservent le statut `generated-review-draft`. Leurs
références, silhouettes et points de prise ont été inspectés ; cela ne
constitue pas une validation artistique humaine ni une certification
canonique 1:1. L’intérieur des composants synthétiques demeure une
interprétation du projet. Aucun rite universel ni règle culturelle nouvelle
n’est déduit de ces images.

Cette passe ferme les trois manques de paires nommés en V284 et corrige la
continuité en réserve. Les corps redessinés après retrait de petites pièces
occultées, les autres espèces, les vues supplémentaires et les dessins
distincts pour chaque degré de préparation restent à produire. Les recettes
ciblées ne constituent ni un parcours de campagne complet ni une écoute
validée des sons. La publication de la branche reste distincte d’une fusion
ou d’une validation de production.
