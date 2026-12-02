# Recette du Serment des Trois Cendres

Le DLC se lance depuis **Archives & chroniques** en partie autonome ou depuis **Warp Universe** pour le chasseur dont le vaisseau remplit les conditions de départ. Dans cette seconde voie, le registre du vaisseau conserve le chapitre atteint et le verdict. Le profil du navigateur conserve aussi le secteur et les interactions en cours. Une sauvegarde de campagne importée sur un autre appareil permet de reprendre au début du chapitre consigné.

## Vérifications réalisées

| Parcours | Observation |
| --- | --- |
| Compilation du jeu | `npm run build:production` a compilé le projet Next, contrôlé TypeScript, généré les pages et passé la vérification CSS de production. |
| Sauvegarde du jeu principal | Sur une sauvegarde issue du rite Blooded, de l’acquisition du vaisseau, de la nomination Adjutant et de l’installation du Warp, le registre refuse la progression pendant un autre voyage, le recul du chapitre et le remplacement d’un verdict acquis. Les deux verdicts survivent à l’export/import. |
| Navigation réelle sous Chromium | Entrée depuis le menu Archives, puis entrée depuis le Warp sur une sauvegarde admissible. Une reprise de test au choix final permet de choisir la garde de Sa’ren, de revenir à bord et de rouvrir l’épilogue après effacement du seul point de reprise local de l’extension. |
| Contrôles de terrain | Le parcours automatisé des 45 secteurs inclut les 73 préparatifs, les trois groupes de rescapés, le combat à deux adversaires et ses deux projecteurs. Les deux verdicts ont été exercés. Les 15 découvertes annexes ont des points d’observation et des terminaux accessibles. |
| Pilotage | Aux commandes du remorqueur, franchissement des quatre portiques avec le coffre. Aux commandes du bac, dépôt des trois groupes aux pontons. Les deux épreuves donnent accès à la suite. |
| Lisibilité | Inspection sous Chromium en 1360 × 810 et 390 × 844, incluant le terrain, les répliques et l’entrée des deux Sith. Les huit images WebP se décodent. |

Les graphes, les médias et la continuité du Warp peuvent être contrôlés avec `node --experimental-strip-types --test tests/trois-cendres-campaign.test.mjs tests/warp-epochs-v165.test.mjs tests/homeworld-adjutant-save-m029.test.mjs tests/main-menu-modes-v81.test.mjs tests/save-social-reconciliation.test.mjs`.

Les neuf budgets de première découverte totalisent **148 minutes**. L’automate de terrain connaît les chemins et les solutions. Son parcours des secteurs représente environ **42 minutes de terrain obligatoire** en temps simulé, en excluant lecture, prise de décision, découverte des lieux, annexes et traversées. La durée de 2 à 3 heures doit encore être mesurée sur des premières parties humaines.
