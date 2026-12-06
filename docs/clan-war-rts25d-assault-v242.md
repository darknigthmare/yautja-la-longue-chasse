# ClanWars V242 — pistes, liaison et dernier passage

Cette tranche poursuit la V241, commit `b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab`,
dans la PR254 et la branche `feat/clan-war-rts25d-assault-art`. Elle raccorde
RTS11, OR015 et OR009 aux moteurs existants, puis conserve les conséquences
d’une traversée manquée dans OR019. Les créations de la campagne, les réglages
d’exercice et les précédents de la franchise sont distingués dans
[l’audit culturel](clan-war-culture-audit-v242.md).

## Une piste n’est pas une personne actuellement visible

**W3-RTS11 — La piste n’est pas la cible** utilise MAP06, ses berges, son pont
de racines et ses deux gués. Deux U01 lisent sur place deux indices différents.
Leurs observations distinguent une piste humaine d’une piste de proie ; elles
ne donnent pas les coordonnées actuelles de ceux qui les ont laissées.

Deux voyageurs adultes suivent leur propre route. Ils attendent devant un
obstacle, un piège ou un danger constaté, et reprennent lorsque le passage le
permet. Ils n’appartiennent pas au roster, ne reçoivent pas d’ordres de combat
et ne deviennent pas des cibles de la mission. Le corridor humain intervient
dans les collisions, les lignes de tir et les emplacements de construction.

Le piège est un objet fini. U16 le désarme, le transporte avec les mains
occupées, peut le déposer à sa position réelle puis le reprendre et l’installer
à l’un des emplacements hors du trajet humain. Sa charge n’est consommée
qu’une fois. Un observateur U01 ou U05 suit le gué ; deux combattants aux mains
libres tiennent la ligne choisie. Le temps de garde et les deux traversées
effectivement constatées sont distincts du retour final des chasseurs.

Les rivaux conservent leurs individus et leurs munitions. Leur réaction à la
garde repose sur un contact réellement vu. Le parcours de référence termine
sans tirer : la présence de la garde provoque un détour, et les chasseurs se
retirent pendant cette manœuvre. Ce parcours démontre une solution de passage,
pas une neutralisation de tous les rivaux ni une obligation universelle de
pacifisme yautja.

Le panneau **Pistes et traversée**, le Canvas et la minicarte distinguent
les corps en vue des derniers points observés. Un ancien contact reste à son
ancienne position et porte son âge. Une arrivée hors du champ de vision ne
devient pas une arrivée connue. Le piège conserve lui aussi son dernier état
observé : un déclenchement caché ne révèle ni l’événement ni son auteur.

## Secourir un poste exige une liaison reçue

**OR015 — Sauvetage du poste isolé** ajoute un terrain et une garnison locale
indépendante. Le guetteur possède une identité, une santé et une position ; il
participe aux échanges simultanés selon sa portée, ses couverts et sa ligne
de vue. Sa présence ne fournit pas un nouveau membre à l’équipe du joueur.

Le contact au guet, la réparation par U20, l’émission et la réception au relais
occidental sont quatre faits distincts. La propagation prend trois échanges,
puis le destinataire doit se trouver physiquement au bon poste. Un contact
ancien ne suffit pas à afficher la santé courante du guetteur hors de vue.

Le gel avertit avant l’effondrement du pont ; une intervention peut préserver
le passage. Le tunnel annulaire reste une autre route. La réussite exige le
retour des formations engagées après réception du message. Ce secours ne
produit ni recrutement automatique, ni annexion, ni pression territoriale
militaire sans rapport avec le mandat.

## Une fenêtre fermée ne se réinitialise pas

**OR009 — Dernière traversée** demande le regroupement réel des formations
attendues avant l’ouverture. La fenêtre dure 54 échanges et ne peut pas être
rouverte par une seconde activation du même poste. Ouvrir et revenir sont
deux conditions séparées.

Si le délai expire, les personnes restantes gardent leurs identités, positions
et état dans le site enregistré. Le secours **OR019** peut employer un artisan
déjà existant pour ouvrir un passage de maintenance, rejoindre les personnes
isolées puis les ramener. Les coûts et déplacements restent dans Operations ;
le rapport d’échec initial n’est pas réécrit en victoire rétroactive.

## Gestes, objets et identité visuelle

La lecture U01 utilise le temps de travail réellement accompli. U16 possède
un geste de manipulation, une marche sans charge et un portage distinct. Le
piège reste séparé des pixels du corps et n’est dessiné qu’une fois. Les mains
de portage et l’objet doivent partager l’ancrage propre à la pose affichée.
La pause et les attentes interrompent la progression visuelle correspondante.

Les voyageurs ont deux identités humaines séparées et des directions produites
indépendamment. Ils utilisent une horloge de marche alimentée par la distance
réellement parcourue ; l’attente tient la première pose de marche et ne
constitue pas un nouveau cycle de repos dessiné. Leur taille relative est une calibration de scène ; elle
ne prétend pas fixer une mesure biologique universelle.

Les originaux, prompts, rectangles RGBA, pivots, références de corps et
empreintes sont conservés dans `art-source/clan-war-v242/`. Le résolveur actif
et l’atelier exposent les nouvelles actions sans effacer les anciens fichiers.
Les contrôles de pixels et les recettes ne remplacent pas la validation
artistique humaine : `humanArtValidated:false` et `canonCertified:false`
restent explicites.

## Recettes reproductibles

Les reçus définitifs de cette tranche sont rassemblés dans
`art-source/clan-war-v242/validation.json`. La suite commune s’exécute par :

```bash
node scripts/verify-clan-war-v242.mjs --out=outputs/clan-war-v242
```

Les parcours natifs peuvent être relancés séparément :

```bash
node scripts/qa-clan-war-rts11-v242.mjs
node scripts/qa-clan-war-assault-v242.mjs
```

Les preuves RTS et assaut distinguent le moteur sans interface du parcours
interactif. RTS11 emploie exclusivement le roster source et les commandes
publiques. Les parcours latéraux choisissent initialement des formations de
rôles V6, puis suivent les commandes publiques sans modifier les positions,
la santé, les ennemis ou les objectifs en cours de route. Le rendu serveur
ne prouve pas le Canvas ; la recette navigateur est consignée séparément.

| Contrôle commun sur la tranche | Résultat local |
| --- | --- |
| Régressions et nouveaux cas | **416/416 tests**, 51 fichiers, zéro échec, annulation ou test ignoré ; 112,23 s. |
| TypeScript strict | Sortie 0, aucun diagnostic ; 34,58 s. |
| ESLint | Sortie 0 ; trois avertissements existants sur les images natives de la galerie. |
| Rendu serveur | **Huit cas**, aucune exception ni avertissement, dont les constats anciens après retour natif. |
| RTS11 source, commandes publiques | Victoire à **65,267 s**, cinq personnes revenues, aucune perte ni tir ; sept rivaux toujours présents, sept checkpoints identiques. |
| OR015 | **89 échanges / 106 commandes** ; contact à 36, émission à 39, réception à 57. |
| OR009 | **65 échanges / 75 commandes** ; ouverture à 39, retour avant fermeture à 93. |
| Échec OR009 puis secours OR019 | **93 + 77 échanges** ; mêmes personnes retrouvées, rapport antérieur conservé. |
| Art | **52 nouveaux PNG**, 647 enregistrés ; 16 originaux retenus et un rejeté conservés ; zéro différence RGBA à la découpe. |

La passe navigateur utilise les composants natifs avec les règles V6 : lecture
des deux pistes, observation, garde, désarmement, portage et pause ont été
observés dans RTS11. Les voyageurs possèdent leurs corps propres et le piège
reste entre les mains du seul porteur. Cette passe partielle ne prétend pas
rejouer la victoire complète du reçu moteur. L’aperçu compile 708 entrées sans
avertissement ; il ne remplace pas un build Next de production.

Dans Operations, OR015 refuse aussi le départ sans U20. La recette interactive
a recruté cette équipe pour 13 RAV, attendu les 45 secondes de formation, puis
engagé U01, U07 et U20. Le premier échange et la vue agrandie montrent le
terrain, le gel annoncé et l'absence de renseignement courant sur le guetteur
hors de vue. Le titre « Escalier des Lames » désigne le territoire W3-K02 de
la Bible V6 ; le contrat reste « Sauvetage du poste isolé ». Cette recette
s'arrête au premier échange et ne vaut pas victoire interactive d'OR015.

Les trois captures finales et leur périmètre exact figurent dans
`art-source/clan-war-v242/browser-review.json` : panneau RTS11, piège porté,
et premier échange OR015. Aucun avertissement ou erreur de l'application
n'a été relevé dans les journaux navigateur consultés ; les journaux des
extensions du navigateur sont exclus de ce constat.

## Couverture et limites

RTS11 porte la couverture physique à **15 des 24 scénarios RTS**. RTS10 et
RTS17–24 conservent leurs objectifs génériques. Le latéral dispose de
**10 terrains et 11 contrats** raccordés, la récupération OR019 réutilisant
un site enregistré.

Le propriétaire des transactions de campagne RTS, le héros partagé, les gains
de rang et les autres prolongements globaux restent des chantiers séparés.
Cette tranche n’annonce pas leur achèvement. Les angles RTS animés, les attaques
encore manquantes, les blessures et chutes, ainsi que l’examen humain de toutes
les proportions et transitions, demeurent ouverts. Les temps des parcours
mesurent la simulation ; aucune performance en images par seconde n’en est
déduite.
