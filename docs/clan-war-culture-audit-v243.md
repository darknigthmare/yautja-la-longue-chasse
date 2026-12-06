# ClanWars V243 — convoi, diversion et arsenal : relecture culturelle

Lecture du 5 décembre 2026. Base de développement :
`009c81d9b7de0b621eb12cb4933600f6e1c44703`.

La demande reste une fidélité maximale au lore et à la culture yautja. La
production s’appuie sur des références identifiées, conserve la continuité des
personnes et distingue les règles originales du jeu des faits attribués aux
œuvres. Cette passe ne délivre pas une certification générale « 1:1 ».

## Références effectivement consultées

La référence culturelle de travail est la révision
`225cdaa8d5677b6c756aa3c98d875b85aaff4e83` de la PR236, branche
`claude/bible-manquants-v204`. Sa consultation n’a pas fusionné cette branche.

- [Référentiel culturel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/225cdaa8d5677b6c756aa3c98d875b85aaff4e83/docs/campagne/culture-yautja/README.md).
- [Relecture des créations](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/225cdaa8d5677b6c756aa3c98d875b85aaff4e83/docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md), consignes de production et de transposition entre médias.
- [Porter et se déplacer ensemble](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/225cdaa8d5677b6c756aa3c98d875b85aaff4e83/docs/campagne/culture-yautja/PORTER_ET_SE_DEPLACER_ENSEMBLE.md).
- [Perception et fausses pistes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/225cdaa8d5677b6c756aa3c98d875b85aaff4e83/docs/campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md).
- [Clans en conflit](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/225cdaa8d5677b6c756aa3c98d875b85aaff4e83/docs/campagne/culture-yautja/CLANS_EN_CONFLIT.md).

Ces textes du projet discutent des œuvres et citent leurs propres sources.
Leurs recommandations de mise en scène sont employées ici comme des consignes
de continuité. Cette passe n’ajoute pas de nouveau fait de franchise à partir
d’un entretien ou d’un film qui n’aurait pas été revu directement.

RTS17, MAP09 et les rôles proviennent du classeur embarqué
`app/game/clanWarBibleV6Source.json`, empreinte de source
`87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.
OR003 et OR024 proviennent du catalogue original
`app/game/systems/clanWarVariantAtlasV120.ts` ; leurs entrées portent
`canonClaim: false` et ne figurent pas dans ce classeur.
Les identifiants W3-RTS17, W3-MAP09, OR003, OR024, U17, U19 et U24 sont ceux de
ce jeu. Ils ne constituent pas une nomenclature universelle de la franchise.

## RTS17 — qui revient du convoi ?

Le mandat situe le convoi au nord et le refuge au sud. La scène conserve les
trois possibilités matérielles de MAP09 : passage de glace central, moraine et
corniche supérieure. Les dimensions, poids, durées et cycles de vent sont des
paramètres de l’exercice. La résistance d’une plaque ne décrit aucune faculté
biologique particulière des chasseurs.

Le détachement conserve les huit alliés du scénario embarqué : deux U24, trois
U17 et trois U19. Cette composition, les sept rivaux et les huit PV du blessé
reprennent la recette V129 et son instanciation V234 ; le classeur fournit les
rôles et les effectifs de formation, sans imposer cette composition exacte de
RTS17. Les sept rivaux conservent leurs identités source. Le blessé suivi est la
personne déjà prévue par RTS17, `W3-RTS17-TRACKED-01`, avec ses huit PV initiaux.
Il est représenté visuellement par l’identité U19. Ce choix de présentation ne
recrute pas un neuvième combattant dans les formations du joueur.

U17 désigne l’équipe d’extraction du catalogue. Le contrat emploie un membre
individuel pour porter le blessé. Le sprite historique montrant deux porteurs
et une silhouette couverte ne convient donc pas à cette action. Le nouveau
porteur et la personne portée sont deux images distinctes reliées par des
ancrages de soutien. La posture au sol est distincte de celle du transport.
Le corps ne doit apparaître qu’à un endroit à la fois, conserver son identité
au dépôt et à la reprise, et suivre le déplacement du porteur réel.

Le portage occupe les mains et ralentit ce membre. Son trajet tient compte du
poids cumulé ; la moraine permet son retour. Les deux U19 affectés au traîneau
tirent une charge unique. Leurs cordes rejoignent les mains et l’attelage dans
les images effectivement affichées. Arrêter un opérateur interrompt la
traction ; la charge reste là où elle se trouve.

Choisir de ramener d’abord les personnes ou de ramener aussi la charge annonce
la priorité de ce départ. Cela ne définit pas la valeur morale de toutes les
autres décisions yautja. Le rapport décrit les personnes revenues, les pertes
et les objets réellement ramenés. Il ne distribue pas automatiquement un
trophée ou un jugement de caste.

## Savoir, entendre et agir

| Événement | Information disponible | Limite conservée |
| --- | --- | --- |
| Une plaque entre dans le champ visuel | Aspect actuel de la surface | La capacité chiffrée exige le sondage U24 terminé. |
| Une plaque quitte le champ visuel | Dernier constat daté | Sa charge et son état actuels ne sont pas suivis à distance. |
| Un appui craque à portée d’un allié | Événement audible daté, liste des auditeurs alliés | Aucune coordonnée exacte, capacité ou contrainte n’est révélée par le son. |
| Le blessé est pris | Identité, état et porteur effectif | Aucun double corps laissé au sol, aucune guérison due à l’animation. |
| La traction s’arrête | Position conservée de la même charge | Aucun retour instantané au convoi ou au refuge. |

Le craquement est une courte synthèse originale sur le bus d’effets du jeu.
Il ne reprend ni voix ni son de film. Le texte d’alerte fournit la même
information que l’événement sonore. Une sauvegarde ancienne, une pause, une
page inactive ou un périphérique audio bloqué ne doivent pas déclencher une
rafale différée de craquements au retour.

## OR003 — une diversion doit être perçue

Le leurre est une fausse piste finie, placée sur le terrain. La patrouille
source doit pouvoir la remarquer, changer réellement de trajet, puis être
observée dans ce déplacement par le détachement du joueur. Un objectif ne se
valide pas simplement parce que le joueur a pressé une commande de leurre.

La patrouille réagit à ses contacts visibles et conserve la découverte du leurre. Son
déplacement caché ne devient pas un compteur omniscient dans l’interface.
Si elle voit le poseur fabriquer l’indice, cette observation change sa réaction.
Une patrouille perdue avant la diversion n’est pas remplacée par une nouvelle
personne commode pour compléter l’objectif.

Le clan rival reste un groupe engagé dans ce conflit local. Sa couleur de HUD
ne prononce pas un verdict « Bad Blood ». Aucun glyphe ou discours prétendument
traduit n’est ajouté pour rendre le leurre artificiellement authentique.

## OR024 — un arsenal contient du matériel identifiable

L’inspection sur place précède la reconnaissance du dépôt. Les armes non
identifiées ne donnent pas droit à une prise ou à une récompense supposée.
La coupure agit sur une distribution future du matériel ; un rival déjà
arrivé reste une personne présente, avec son état et sa position.

Le départ de réserve à l’échange 52 est un réglage original de cet exercice.
Il conserve le budget de garnison source et ne crée pas de nouveaux effectifs.
La pluie salée et sa fenêtre de fermeture du chenal sont également des
paramètres de conception annoncés, avec des possibilités de retrait physique.

La destruction conserve une conséquence matérielle : souffle sur les corps à
portée, chenal encombré, blessés et rapport d’échec. Le secours OR019 reprend
les personnes et ce site. Un artisan présent peut déblayer ; le passage ne
réapparaît pas par effacement de l’histoire du mandat. Les identités et les
blessures traversent la transition entre opérations.

## Contrôle des gestes et des images

- Chaque rôle conserve son modèle de référence, ses attaches et ses asymétries
  entre les directions. Une nouvelle vue ne peut pas être un simple miroir
  numérique qui inverse la lance, les bracelets ou les poches.
- Les appuis et les mains doivent expliquer le geste. Le travail de sondage,
  de renforcement et de traction suit la progression matérielle. Une garde
  immobile conserve une pose d’attente.
- Les références de hauteur conservent une anatomie comparable entre porteur
  et passager ; elles ne gonflent pas une silhouette recroquevillée jusqu’à la
  hauteur entière d’un chasseur debout.
- La fourrure et l’armure U24 suivent son modèle polaire existant. Les couches
  humaines génériques, textes décoratifs et symboles prétendument traduits
  ne constituent pas une référence culturelle.

Les manifestes d’art conservent `humanArtValidated: false` et
`canonCertified: false`. Les contrôles de pixels, de découpe, de reprise
déterministe et de rendu serveur ne remplacent pas une validation artistique
humaine. Les preuves moteur et navigateur sont détaillées dans les audits
V243 correspondants ; leurs limites doivent accompagner les résultats publiés.
