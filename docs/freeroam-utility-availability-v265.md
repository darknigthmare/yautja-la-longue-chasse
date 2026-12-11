# V265 — disponibilité réelle des utilitaires au Garage

## Correction

Les fiches de la Forge mobile et du Grand Trophy Hauler affichaient leur
condition de conception, puis « Ce modèle s’obtient par la voie indiquée
ci-dessus ». Aucun parcours natif ne remet pourtant ces deux utilitaires.
Le joueur pouvait chercher une restauration ancestrale ou une prise Colossus
sans disposer d’un parcours qui reconnaisse cette condition.

`UtilityAvailabilityV265.tsx` remplace cette promesse dans les deux fiches du
vrai `MobilityGarage`. Il présente le service déjà disponible et donne un accès
direct au poste existant :

- **Forge** : réparation, recharge d’énergie et module sur un véhicule déjà
  possédé, avec choix du châssis et confirmation du prix natif.
- **Hauler** : contrôle gratuit des chaînes et ancrages, à vide.

La même fiche précise que l’acquisition et les déplacements restent à venir.
Le Hauler indique aussi que le chargement et l’extraction d’une prise géante
ne sont pas accessibles. Les autres fiches du catalogue gardent leur parcours.

## Contrats conservés

Le composant reçoit seulement le modèle, l’état désactivé du bouton et son
callback d’ouverture. Il n’importe aucune commande ni sauvegarde et ne peut
accorder un véhicule, un service de clan, une classe de trophée ou une charge.
Le Garage conserve son contrôle frais du checkpoint au clic ; les transactions
restent celles du poste V263 et du writer natif.

Le paiement et son effet sur le châssis sont persistés ensemble. Fermer le
panneau peut interrompre son geste de présentation, local à ce panneau ; cela
ne retire pas le service déjà appliqué et ne crée pas une nouvelle commande à
la réouverture. Le contrôle Hauler ne demande aucune écriture.

Le lot ne modifie aucun PNG, aucune pose, aucun contact de travailleur, ni le
statut `generated-unvalidated` des images existantes. La chaîne mobile des
équipes et l’extraction Colossus restent décrites dans
[le contrat des utilitaires V263](freeroam-utility-crews-v263.md).

## Vérification ciblée

Les vérifications de ce lot sont regroupées dans :

- `tests/homeworld-utility-availability-v265.test.mjs` : refus des droits
  d’achat, prêt, entretien et traversée pour les utilitaires non possédés,
  même avec rang élevé et preuves de trophée insuffisantes ; manipulation
  indisponible lorsque sa scène source manque.
- `scripts/qa-utility-availability-ui-v265.mjs` : le vrai Garage, les fiches,
  les postes V263, `actMobility`, `writeSaveWithStatus` et `loadSaveWithStatus`.
  Le runner conserve chaque tentative, compare les empreintes des sources
  entre les compilations seed/interface puis en fin de parcours, et produit
  ses reçus dans `production/freeroam-continuation-v265/utility-availability/`.

Le parcours navigateur contrôle l’ouverture et le retour, le checkpoint
arrivé après l’affichage, un seul paiement sur le deuxième châssis, la fermeture
pendant le geste et la réouverture dans un navigateur neuf, le contrôle du
Hauler sans écriture, puis une image de Forge indisponible et son retour.

Deux campagnes de recette supplémentaires inspectent le préflight Canopy du
Garage : Canopy possédé avec 88 % d’état, énergie nulle, lames de poignet et
Plasma Caster conservés après le normaliseur natif ; une
référence dorsale Jungle mémorisée laisse le dos libre, tandis que le véritable
« Paquetage de chasse » bloque son portage. La référence et les octets de
sauvegarde restent conservés dans les deux cas, et le départ en harnais demeure
possible. Ces deux campagnes sont des données de recette explicites : elles
ne prouvent aucune acquisition ni sortie effective du Canopy.

## Résultats navigateur

**Sept contrôles nommés sont réussis et sept captures ont été ouvertes et
relues**, sans compter deux fois une reprise :

| Preuve | Portée acceptée |
| --- | --- |
| `counter-prefix-reconciliation.json` | Cinq contrôles utilitaires terminés : fiches, gardes, paiement/reprise, Hauler sans écriture, source absente. |
| `preflight-browser.json` | Deux préflights Canopy rejoués sur les sources finales avec un emport natif valide. |
| `browser.json` et `visual-review.json` | Consolidation des sept contrôles et relecture des sept JPEG ; 918 sources compilées relues. |

La première tentative combinée reste enregistrée comme **échouée** : après
les cinq contrôles utilitaires, la recette attendait une liste d’armes vide,
alors que le normaliseur avait correctement rétabli ses deux armes par défaut.
Les deux préflights utilisent désormais les lames de poignet et le Plasma
Caster. Une reprise a aussi corrigé l’assertion de recette qui exigeait le
littéral `backpackIdV180: "none"` : le normaliseur retire ce champ optionnel
lorsqu’il vaut « aucun ». Aucun contournement du normaliseur n’est conservé.

Les cinq contrôles terminés sont reliés précisément aux sources finales :
915 fichiers compilés sont identiques, et les trois changements ultérieurs
possèdent leurs reçus avant/après. Le premier corrige seulement la note
actuelle du montage droit Clan Leader ; ses projections se comparent à
l’identique hors de cette note. Le second corrige le conseil affiché par
`HomeworldOpenWorldV225` pour un Canopy stationné ; les cinq contrôles
utilitaires n’ouvrent jamais cette scène de traversée. Le troisième complète
l’adaptateur `Storage` de la fixture QA avec `length`, `key` et `clear`, tous
limités à son préfixe isolé. La comparaison AST et l’essai ciblé de cet
adaptateur confirment que `getItem`, `setItem`, `removeItem` et tout le reste du
flux de la fixture sont identiques. Cette correction répond aux quatre
diagnostics TypeScript d’interface ; elle ne nécessite pas une nouvelle
recette navigateur. Son reçu se trouve dans
`storage-adapter-reconciliation/report.json`.

La réconciliation ne transforme pas la tentative combinée d’origine en
succès complet. Les empreintes réellement compilées restent dans les reçus
de chaque tentative ; la consolidation contient les empreintes finales et
les liens vers les trois comparaisons exactes.

Le service de réparation effectivement contrôlé coûte **67 marques**, touche
le deuxième châssis choisi et préserve son énergie à **27 %**. La fermeture,
la réouverture et le navigateur neuf conservent le même résultat sans nouveau
paiement. Les deux préflights préservent les octets du stockage et le nombre
d’appels au writer.

Les trois tests directs passent dans la validation finale V265. La première
passe assemblée a relevé deux assertions de recette incorrectes : un refus natif
renvoie `state: null`, et non un registre de remplacement. Cette attente a été
corrigée sans modifier `actMobility`, les gardes, le solde ni les contrôles
d’immutabilité. Le fichier de trois tests et son lint ont été rejoués ; la
consolidation conserve 142 autres résultats inchangés, soit 145 tests distincts
réussis sans compter deux fois la reprise. Le reçu est
`verification/utility-refusal-reconciliation/report.json` dans le dossier V265.
La recette du Garage ne parcourt pas l’ensemble de `GameClient`, et ne mesure
pas une performance globale ou une fidélité artistique humaine.
