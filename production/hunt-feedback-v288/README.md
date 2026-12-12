# V288 — art de référence, contacts et conservation

**Validation locale finale réussie, 11 décembre 2026.** La base publiée est
`75c4d38df45bdd102e735c0f9d24cfd066c5b71c` ; cet incrément continue la PR #317.

Le nouveau PNG brut Bad Blood est raccordé au registre. Les deux vues du croc
Hell-Hound réutilisent les pixels des mâchoires de référence sous leurs contours
de 64 points. Trois contacts de bouche suivent les cadavres au sol et suspendus.
Le [chapitre principal](../../docs/CHANTIER_GORE_V288.md) explique les décisions,
les règles anatomiques et les limites.

## Livrables et provenance

- [Références Excel, bible et douze images](references.json) et
  [croisement détaillé](../../docs/CHANTIER_GORE_V288_REFERENCES.md).
- [Suivi des six états de trois dents](suivi.csv), avec source, perspective,
  pivot, échelle, génération, intégration, test et revue humaine séparés.
- [Registre des trois remplacements](art/integration.json),
  [provenance Bad Blood](art/badblood-provenance.json),
  [contours Hell-Hound](art/hellhound-source-clips.json).
- [Décisions sur les cinq essais Hell-Hound](art/hellhound-generation-review.json).
  Les deux essais Bad Blood rejetés et cinq Hell-Hound rejetés sont conservés dans
  `art/` et ne sont pas chargés par le jeu.

**Un nouveau PNG de jeu, deux découpes au rendu ; 24 entrées logiques et 22 PNG
actifs distincts.** Le statut artistique demeure `generated-review-draft`.
Le parent Hell-Hound conserve tous ses octets ; la frontière sombre du contour
reste estimée à ±3 pixels. Bad Blood conserve encore un écart de crête d'environ
3 pixels et des différences de texture. La dent du Drone reste subpixel dans
les vues de terrain, avec zéro pixel visible dans les échantillons enregistrés.
Les images de cadavres n'ont toujours aucun masque indépendant de cette dent.

## Preuves exécutées

| Contrôle | Preuve | Résultat |
| --- | --- | --- |
| Régression Node | [Commande et empreintes](test-command.json), [sortie TAP](tests.tap) | 285/285, 22 fichiers, aucun ignoré |
| Types stricts ciblés | [Rapport](typecheck/typescript-details.json), [journal](typecheck.log) | 5 fichiers modifiés, 1 128 sources, 0 diagnostic |
| ESLint | [Commande et empreintes](eslint-command.json), [résultat](eslint-result.json) | 19 fichiers, 0 erreur, 0 avertissement |
| Navigateur final | [Rapport attempt02](conservation/attempt02/report.json), [journal](conservation/attempt02/run.log) | 29 contrôles du parcours + 48 terrain |
| Pixels source | Même rapport, `nativeTeeth.sourceClipChecks` | 11 919 + 11 317 pixels intérieurs strictement identiques |
| Synthèse vérifiable | [verification.json](verification.json) | Comptes, limites, empreintes et liens |

Le navigateur a chargé les six vues de dents au fil des transitions du véritable
atelier **avant** le préchargement des scènes terrain. Il a servi 77 ressources
vérifiées, dont les textures du chasseur, trois atlas de mort, le fond de mission
et les supports/plateformes/fougères existants. Les 890 sources et 22 PNG actifs
sont restés inchangés pendant la recette. Aucun substitut de fonction de jeu
n'est utilisé : seules l'exposition de fonctions et celle de la banque d'images
sont ajoutées au bundle de test.

## Captures natives

Les scènes complètes suivantes utilisent `renderGame` à **1280 × 720**. Les
acteurs, leur départ et les graines de ces rencontres sont contrôlés ; elles
ne constituent pas une campagne intégrale jouée.

![Prélèvement Bad Blood au sol, rendu natif](conservation/attempt02/ingame-ground-bad-blood-duelist-cut.png)

![Prélèvement Hell-Hound suspendu, rendu natif](conservation/attempt02/ingame-suspended-hell-hound-stalker-cut.png)

Les deux planches rapprochées utilisent les mêmes fonctions de corps, rig et
trophées. L'agrandissement **×1,48** est indiqué dans leurs légendes ; il ne
modifie pas la taille physique des dents dans le jeu.

![Coupe, tenue, victoire — trois espèces au sol](conservation/attempt02/10-native-ground-cut-held-victory.png)

![Coupe, tenue, victoire — trois espèces suspendues](conservation/attempt02/10-native-suspended-cut-held-victory.png)

Autres preuves d'interface :

- [Retour brut des six objets](conservation/attempt02/01-real-return-raw.png).
- [Travail payé puis suspendu](conservation/attempt02/02-cleaning-paid-paused.png).
- [Même travail après rechargement](conservation/attempt02/03-paused-after-browser-reload.png).
- [Six pièces nettoyées](conservation/attempt02/04-real-stage-cleaned.png).
- [Six pièces montées](conservation/attempt02/07-real-stage-mounted.png).
- [Réserve après fermeture/réouverture](conservation/attempt02/09-permanent-reserve-after-reload.png).

Les 17 PNG finaux et leurs SHA256 sont recensés dans le rapport. Les deux vues
de victoire Bad Blood et les scènes Drone se trouvent dans le même dossier.

## Ce que conserve le parcours

Trois donneurs produisent six objets réels : trois dents et leurs trois parents
partiels. L'atelier termine **24 travaux / 90 gestes**, paie **84 marques** et
conserve **116 marques**, six reçus d'outil et une condition de 70/100. Les six
groupes archivés gardent les qualités et ressources d'origine ; les trois
parents restent privés des dents déjà sorties. Aucun retour, travail ou
archivage rejoué ne duplique un item, une usure ou un devis d'honneur.

La reprise comprend une véritable actualisation de page puis une fermeture et
réouverture dans le même contexte navigateur. L'enveloppe de test conserve les
octets exportés par la campagne ; le driver n'injecte pas un inventaire de
remplacement. Le devis d'honneur de retour est contrôlé à 9, sans annoncer un
crédit complet de récompenses de mission.

## Diagnostics, CI et suite

[diagnostics/README.md](diagnostics/README.md) conserve les échecs intermédiaires
et explique la correction de cadrage du test raster. Les seuils de matrice et
l'égalité RGBA n'ont pas été relâchés. Les anciens bancs de catalogue, profil et
victoire sont détaillés dans [ci-diagnostic.md](ci-diagnostic.md) ; leurs 82 cas
font partie des 285 tests finaux.

Les workflows incluent l'art V288 et ses tests. L'ancien candidat d'inventaire
V287 demeure **non admis pour V288** ; aucun gate n'a été modifié. Les résultats
distants doivent être lus sur le commit publié, séparément des résultats locaux.
La PR reste en brouillon, sans fusion ni déploiement manuel.

La suite prioritaire concerne les masques de retrait des petites pièces
réellement visibles dans les cadavres, les écarts artistiques restants, puis
les autres anatomies et une chasse complète avec retour et reprise.
