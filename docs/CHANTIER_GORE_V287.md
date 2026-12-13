# Gore V287 — dents séparées depuis leurs références

Continuation du 11 décembre 2026 de **« Améliorer les animations gore 7-Old »**,
après [V286](CHANTIER_GORE_V286.md). Base publiée utilisée :
`23c9fd6984a389f34b1eec67e8bc7f662b3c418f`, même PR #317.

## Les trois enfants anatomiques qui restaient procéduraux

V286 illustre les mâchoires privées de leur dent sélectionnée. V287 complète
les trois dents possédées séparément, dans les états brut et nettoyé.
Le choix reprend exactement la correspondance graphique documentée en V286.

| Espèce | Dent représentée | Références de forme et de matière |
| --- | --- | --- |
| `bad-blood-duelist` | Couronne de la grande défense terminale de la mandibule inférieure gauche | Mandibules brute et nettoyée V284 ; variantes sans dent V286 pour identifier la pièce retirée |
| `xeno-drone` | Petite couronne supérieure proche, juste à gauche du premier grand croc pâle | Mâchoires internes brute et nettoyée V284 ; versions sans dent V286 |
| `hell-hound-stalker` | Grand croc avant-centre de la mâchoire inférieure | Mâchoire brute V285, nettoyée V284 ; versions sans dent V286 |

Les références sont des images du projet, déjà enregistrées avec leurs
empreintes. L’isolation conserve la partie visible de la couronne ; une
racine cachée n’est pas reconstituée. Ces correspondances ne numérotent pas
les dents de toute une espèce et n’établissent pas une nouvelle règle de lore.

Six PNG s’ajoutent au registre : trois bruts et trois bases nettoyées,
soit **2 587 957 octets** d’images effectivement raccordées.
Le cumul devient **24 images, dont 11 brutes et 13 bases préparées**.
Les quatre stades préparés partagent toujours la base nettoyée de leur pièce.
Les marqueurs de nettoyage, traitement, séchage et montage restent ceux du
panneau existant ; aucune série de quatre peintures distinctes n’est annoncée.

## Mesurer la dent depuis sa propre mâchoire

Le grand cadrage d’une image isolée ne donne pas sa taille physique.
Pour chaque état, le dossier d’art mesure deux repères de la couronne visible
dans la mâchoire source, puis les repères correspondants dans la génération.
Le premier repère est le raccord visible à la gencive ou au support, et non
une racine anatomique exposée. Le second suit la pointe visible.

Le rapport pixels/unités du parent est déjà fixé dans V284–V285. V287 le
multiplie par le rapport des deux longueurs mesurées. Le rendu peut ainsi
utiliser le PNG complet, avec ses marges transparentes, sans faire grossir
la dent lors de sa séparation. Le pivot de prise correspond au raccord visible.
Les six correspondances sont consignées dans
`HUNT_TROPHY_TOOTH_REFERENCES_V287` et le dossier d’intégration.

La petite dent Xénomorphe ne mesure que quelques dizaines de pixels dans
la référence de mâchoire. Sa longueur native en jeu peut être inférieure à
un pixel et se confondre avec la main. L’aperçu d’atelier l’agrandit pour
l’inspection ; la scène terrain conserve la proportion de la référence.
Les détails inventés par une augmentation arbitraire de résolution ne sont
pas considérés comme de nouvelles preuves anatomiques.

## Raccordement au jeu et lecture des petites quantités

Le sélecteur V284 existant reçoit les six nouvelles entrées exactes pour
`partId: 'tooth'`. Une dent entière ne possède pas la référence de cadrage
d’un parent partiel : `intactReferenceId` garde son sens V286, réservé aux
deux variantes du même parent. Les anciens fragments source restent
prioritaires lorsqu’ils sont compatibles. Le chargement terrain ajoute
uniquement les trois nouvelles images brutes ; les bases nettoyées sont
chargées par les aperçus d’atelier.

La sélection conserve les contrôles d’espèce, de stade, d’empreinte anatomique,
de chemin et de dimensions. Une image absente ou incorrecte laisse le secours
existant. Le gore réduit continue de refuser et de ne pas précharger ces PNG.
La nouvelle illustration ne crée ni ressource supplémentaire, ni droit de
prélèvement, ni récompense ou rang.

Le panneau de conservation affichait une dent de 0,02 kg et 0,025 unité de
volume sous la forme « 0.0 kg · 0.0 volumes ». Il utilise désormais les
grammes sous un kilogramme et trois chiffres significatifs pour les petites
quantités. Les données et les règles de capacité restent inchangées.

## Recette de conservation et preuves terrain

Le scénario V287 prépare trois donneurs contrôlés. Il prélève d’abord la
dent de chacun, puis sa mâchoire restante, au moyen des rites de production.
Les six objets suivent les quatre travaux manuels, puis sont rangés dans
six groupes anatomiques distincts. La recette vérifie les ressources,
qualités, identités, reçus, coûts et sauvegardes pendant le parcours.

Le navigateur utilise le vrai panneau, ses boutons, une suspension payée,
une reprise sans nouveau débit, une actualisation de page puis une fermeture
et réouverture dans le même contexte navigateur. La seconde reprise retrouve
elle-même la sauvegarde locale, sans injection de données par le pilote. Les six
nouvelles images doivent avoir été réellement servies par l’atelier avant
le préchargement du scénario terrain. Les quantités affichées et les labels
des trois mâchoires sans dent sont contrôlés dans le DOM.

Trois rencontres terrain distinctes utilisent les acteurs, `stepGame`, le
rig et les rendus de production. Elles observent la coupe, la tenue après
détachement et la victoire de chaque dent. Les matrices Canvas mesurent le
pivot de main et la longueur de couronne comparée à sa source. Le registre
doit refuser un deuxième prélèvement et retirer la ressource de la mâchoire
encore disponible. L’état de scène ne doit pas changer pendant un dessin.

Les résultats exécutés, empreintes et captures sont consignés dans
[le dossier de vérification](../production/hunt-feedback-v287/README.md).
La passe finale compte **189 tests Node**, un contrôle TypeScript strict sur
les trois fichiers applicatifs modifiés, onze fichiers sans erreur ESLint,
**23 contrôles navigateur et 18 contrôles natifs**. Le parcours des six pièces
termine 24 travaux avec 90 gestes, dépense 84 marques et conserve six groupes
distincts après réouverture.
Le capital et les acteurs de départ sont contrôlés ; ces recettes ne
représentent pas une campagne complète jouée.

## Fidélité et limites conservées dans le suivi

Chaque génération garde le statut `generated-review-draft`. Les tentatives
qui changent trop la silhouette sont écartées et documentées. Les images
retenues sont des isolations générées depuis des références explicites,
pas des extractions garanties identiques pixel par pixel. Les points mesurés
sur la très petite dent Xénomorphe ont une incertitude liée à la source.
La défense Bad Blood brute conserve un bord supérieur raccourci d’environ
17 pixels dans l’image source ; la meilleure tentative retenue évite le
déplacement de la pièce provoqué par la reprise suivante. Les crocs Hell-Hound
présentent encore des différences locales de contour basal et de fissures.
Les mesures et tentatives sont documentées dans le dossier d’art.

Les cellules de cadavre aplaties n’ont pas encore de masque indépendant
mesuré pour chacune de ces petites dents, parfois occultées. V287 vérifie
la pièce détachée et sa propriété sans prétendre modifier ces pixels cachés.
Les autres espèces, vues et peintures distinctes de chaque stade de
préparation restent dans le périmètre général du chantier. La publication
de la branche ne constitue pas une fusion, un déploiement ou une validation
artistique humaine de fidélité canonique.
