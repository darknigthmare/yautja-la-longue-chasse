# V287 — preuves des dents séparées et de leur conservation

Travail du 11 décembre 2026, après le commit V286
`23c9fd6984a389f34b1eec67e8bc7f662b3c418f`, destiné à la PR #317.
Les résultats ci-dessous concernent les fichiers dont les empreintes sont
enregistrées dans [verification.json](verification.json) et les rapports liés.
Ils ne constituent pas une fusion ni un déploiement en production.

## Ce qui est livré

Six nouveaux PNG transparents représentent les trois dents qui restaient
procédurales : défense terminale de la mandibule inférieure gauche Bad Blood,
petite couronne proche de la mâchoire interne Drone, croc avant-centre
Hell-Hound. Chaque pièce possède un état brut et une base nettoyée. Les
états traité, séché et monté partagent cette base, avec les marqueurs du
panneau existant. Le registre cumulé contient 24 PNG : 11 bruts et 13 bases
préparées. Les six nouveaux fichiers totalisent 2 587 957 octets.

Les [références, repères, tailles et empreintes](art/integration.json)
relient chaque couronne à sa propre mâchoire V284 ou V285. Les parents sans
dent V286 servent à identifier la même pièce déjà retirée. Les nouveaux
PNG sont chargés par le sélecteur et les rendus existants ; aucune dent
supplémentaire, récompense ou règle anatomique n’est créée. Le mode de gore
réduit garde son refus et son absence de préchargement pour ces images.

Le panneau affiche désormais `20 g · 0,025 volumes` pour la petite prise de
0,02 kg ; la masse, le volume et les capacités enregistrés ne changent pas.
Le détail fonctionnel est dans [CHANTIER_GORE_V287.md](../../docs/CHANTIER_GORE_V287.md).

## Résultats finaux

| Contrôle | Résultat et portée |
| --- | --- |
| Node | **189/189**, 16 fichiers, aucun échec ; [commande](test-command.json) et [journal TAP](tests.tap) |
| TypeScript | **PASS**, strict, trois fichiers applicatifs modifiés, 1 130 sources résolues, zéro diagnostic ; [détails](typecheck/typescript-details.json) |
| ESLint | **11 fichiers**, zéro erreur et zéro avertissement ; [résultat](eslint-result.json) |
| Navigateur | **23/23 contrôles**, Chromium 158.0.8127.0 ; [rapport final](conservation/attempt02/report.json) |
| Terrain natif | **18/18 contrôles**, trois rencontres séparées, trois moments par rencontre ; inclus dans le rapport final |
| Intégrité | **888 empreintes de sources**, 24 PNG enregistrés, pilote, fixture et données concordants avant/après ; aucune erreur navigateur |
| Captures | Huit captures finales, empreintes et tailles enregistrées ; trois d’entre elles relues visuellement par l’agent principal |

TypeScript vérifie les cibles modifiées avec leurs dépendances réelles. Ce
n’est pas un `tsc` complet du dépôt ni un build de production local. Les
contrôles GitHub du nouveau commit restent distincts de cette preuve locale.

## Parcours des six objets

Trois proies contrôlées passent par les rites réels : la dent est prélevée
avant la mâchoire de chaque donneur. Les six objets reviennent avec six
reçus, une usure totale de 30 points et un outil à 70/100. Le retour fournit
un devis d’honneur de 9 ; le scénario ne crédite pas une récompense de
mission complète, un rang ou un trophée de collection.

Le panneau de conservation de production effectue les quatre travaux pour
chacune des six pièces : **24 travaux, 90 gestes acceptés, 84 marques
dépensées**, de 200 à 116. Le premier nettoyage est suspendu après un geste
et son paiement. Une relance répétée et un geste pendant la pause sont
refusés sans débit ni progression. Après une vraie actualisation de page,
la reprise réutilise le travail et son paiement.

Les six pièces montées rejoignent **six groupes d’archive distincts** : trois
dents entières et trois mâchoires dont l’empreinte exclut la dent. Les
identités, qualités, ressources et reçus sont vérifiés à chaque étape. Les
boutons rejoués ne redonnent ni objet, ni qualité, ni coût. Après rangement,
il reste 116 marques, zéro prise à l’atelier et zéro travail en cours.

La deuxième reprise ferme la page puis ouvre une page neuve dans le même
contexte navigateur. Le navigateur retrouve lui-même le stockage local ;
le pilote ne copie ni ne réinjecte la sauvegarde. Les six archives et leurs
quantités sont conservées. Le champ historique `scope` du rapport dit encore
« two browser reloads » : les actions exactes sont celles de
`reentryMethods`, soit `page.reload`, puis fermeture/réouverture de page.

Les six nouveaux PNG ont été réellement demandés pendant les transitions
d’atelier, avant tout préchargement terrain. Avec les six bases de mâchoires
sans dent, cela représente douze images servies à ce stade. Le serveur
désactive le cache et compare chaque image enregistrée à son empreinte.

![Six pièces montées, avec les petites quantités lisibles](conservation/attempt02/07-real-stage-mounted.png)

![Les six groupes conservés après fermeture et réouverture](conservation/attempt02/09-permanent-reserve-after-reload.png)

## Vérification des dents en terrain

Trois autres rencontres contrôlées utilisent les acteurs, les rites,
`stepGame`, le rig et les dessins natifs. Le banc observe la coupe avant
détachement, la dent tenue après détachement, puis la présentation de
victoire. Il ne substitue pas les algorithmes du jeu : deux ajouts limités
au bundle de test exposent les fonctions et la banque d’images existantes.

Chaque dent utilise son propre PNG brut. Les matrices Canvas vérifient la
liaison à la main et la longueur issue de la référence parent. À la taille
de référence du chasseur, les longueurs brutes mesurées valent environ
3,5145 unités pour Bad Blood, 0,1648 pour Drone et 2,2486 pour Hell-Hound.
L’image n’est pas peinte prématurément avant le détachement. Le prélèvement
crée un seul objet et un seul reçu ; le parent encore disponible exclut la
dent. Les dessins ne changent pas le registre ou la scène.

La dent Drone est inférieure à un pixel à cette échelle : son dessin est
vérifié par les matrices mais elle peut se confondre avec la main. Le banc
n’exige des pixels visibles que pour les deux couronnes plus grandes.
L’aperçu d’atelier sert à l’inspection agrandie.

![Trois rites natifs : coupe, tenue et victoire](conservation/attempt02/10-three-teeth-native-cut-held-victory.png)

## Fidélité et limites connues

Le statut des six images reste `generated-review-draft`. Elles sont
générées à partir des images identifiées du projet, et non certifiées
identiques aux pixels d’un film ou d’un objet physique. Une racine cachée
n’est pas inventée. Les tentatives qui changent trop la pièce sont écartées
et documentées dans les fichiers de provenance de [art/](art/).

La défense brute Bad Blood conserve un raccourcissement d’environ 17 pixels
du bord supérieur visible, et certaines textures sont réinterprétées. Les
crocs Hell-Hound gardent des différences locales de contour basal et de
fissures. La référence de dent Drone ne mesure qu’environ 16 pixels entre
les deux repères : son agrandissement ne prouve pas les détails absents de
la source. Ce sont des points ouverts pour la validation artistique 1:1.

La cellule aplatie de chaque cadavre ne possède pas encore de masque
indépendant mesuré pour cette petite dent. Les preuves portent donc sur la
pièce détachée, sa taille et sa propriété ; elles ne certifient pas un
effacement visuel de la dent sur tous les pixels du cadavre. Les acteurs,
le capital initial et les graines choisies sont contrôlés : ce parcours
n’est pas une campagne complète jouée.

## Tentatives précédentes conservées

Les essais interrompus ou échoués restent dans
[diagnostics/README.md](diagnostics/README.md), avec leurs journaux. Ils ne
sont pas additionnés aux résultats finaux. Ils couvrent deux anciennes
attentes de test corrigées, un volume de travail plein, cinq manifestes
retirés de la copie locale puis rétablis depuis Git et un crash Chromium
au deuxième rechargement de la première tentative navigateur. La cause
de ce crash n’est pas établie. La deuxième tentative complète est celle
rapportée ci-dessus.
