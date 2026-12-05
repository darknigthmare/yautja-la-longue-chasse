# ClanWars V242 — relecture culturelle et provenance

Lecture du 5 décembre 2026. Base de développement : `b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab`.
Le but est de conserver la fidélité aux œuvres et à la continuité de **La Longue
Chasse**, avec une référence identifiable pour chaque choix. Cette note ne
certifie pas l’ensemble du jeu ou des images « 1:1 ».

## Référentiel du projet

La passe culturelle la plus récente consultée se trouve dans la PR236,
branche `claude/bible-manquants-v204`, à la révision
`2fcbca167e2941797e52a3f2c8e36fe9dc729dbb`. Elle est consultée comme référence ;
aucune fusion de cette branche n’est effectuée ici.

- [Culture et comportement](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2fcbca167e2941797e52a3f2c8e36fe9dc729dbb/docs/campagne/culture-yautja/README.md), blob `134ab1c29895b913f1bacd80d92453842b527047`.
- [Relecture des créations](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2fcbca167e2941797e52a3f2c8e36fe9dc729dbb/docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md), blob `25e5ecbed66b3086f557151484b16ae4959c3e57`.
- Le catalogue de missions local conserve la provenance de ses créations :
  `app/game/clanWarBibleV6Source.json`, classeur V6, empreinte
  `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.

Ces documents demandent de situer la décision : qui agit, pour quel motif,
avec quel savoir et quel matériel, au titre de quel engagement, puis avec
quelle conséquence observable. Une scène de film, une intention de production,
une règle d’un jeu sous licence et une institution originale de notre campagne
ne possèdent pas le même statut.

## Précédents primaires rouverts

| Source | Ce qu’elle étaye | Limite de l’application |
| --- | --- | --- |
| [IllFonic — Predator: Hunting Grounds](https://predator.illfonic.com/) | Le chasseur observe les combattants et choisit les adversaires qu’il engage. | Cette présentation décrit la boucle de ce jeu ; elle ne fixe pas une loi morale commune à chaque Yautja. |
| [Stan Winston Studio — costumes de Predator 2](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits) | Greyback reconnaît la valeur au combat de Harrigan et lui remet le pistolet ; les costumes distinguent les individus. | Ni vengeance automatique du groupe, ni récompense identique dans toute autre rencontre. |
| [Wētā Workshop — Yautja Costume](https://wetaworkshopdesignstudio.artstation.com/projects/98GeOL) | Les concepts de Dek et de son père différencient tenue d’entraînement, armure lourde et trophées personnels. | L’équipement de ces personnages ne définit pas la tenue obligatoire d’un rôle U01 ou U16 original. |

Les détails de matériel, les visages et les asymétries doivent rester attachés
au modèle de référence choisi. La variété attestée des individus n’autorise pas
à changer d’identité entre deux poses d’un même personnage.

## Consignes appliquées à la tranche

### RTS11 : une piste n’est pas un verdict

La mission et MAP06 proviennent de la Bible du projet. Les deux voyageurs
adultes, leurs trajets, leurs vitesses et leur présentation sont des réglages
et des créations de cet exercice. Les voyageurs ne sont ni des troupes
recrutables ni des prises attribuées au chasseur.

Le mandat du clan jouable vise le passage et l’affrontement avec les rivaux.
Identifier une trace humaine prouve un passage antérieur ; cela ne révèle pas
à distance une position actuelle. L’interface doit donc distinguer un indice
lu, un dernier contact et une personne actuellement visible. Le déplacement
d’un acteur hors de vue ne doit pas déplacer clandestinement son repère connu.

Une pose de lecture U01 accompagne un temps réellement consacré à l’indice.
Le travail U16 accompagne une progression matérielle du piège. Le dispositif
reste un objet distinct, avec position et état ; une animation ne doit pas
dupliquer le matériel dans les mains et au sol.

La protection de la traversée est une consigne située du clan et de la mission.
La faction rivale ne devient pas « Bad Blood » par sa seule couleur de HUD.
Ses réactions doivent pouvoir être rapportées à un contact ou à un objectif
connu. La progression du mandat ne se mesure pas au nombre de voyageurs tués.

### OR015 : transmettre suppose recevoir

Le poste isolé et sa garnison gardent leur propre rôle. Rejoindre le guet,
remettre le matériel en état, émettre et recevoir la liaison sont des faits
distincts. Une transmission réussie ne crée pas de nouveaux membres dans
l’équipe du joueur, de nouvelle expertise ni de points d’expérience gratuits.

Les deux interlocuteurs ne doivent pas réagir ensemble avant qu’un signal
approprié les ait atteints. Le journal distingue le contact local du message
reçu au point de liaison. Le motif de l’intervention est le secours demandé
dans ce contrat, sans invention d’une obligation universelle de l’espèce.

### OR009 : le retour appartient aux personnes présentes

La dernière traversée reste un objectif de déplacement. Ouvrir un passage
et ramener une formation ne sont pas un même événement. Les personnes
effectivement engagées doivent franchir la sortie ; le bilan conserve celles
qui restent isolées, blessées ou perdues. Une opération ultérieure reprend le
site et ses identités ; elle ne rembobine pas l’état du monde.

### Corps, gestes et équipement

- Conserver la morphologie du modèle, ses mandibules quand elles sont visibles,
  ses dreadlocks, ses appuis et les attaches de son matériel.
- Préserver les côtés anatomiques et les asymétries entre les directions. Une
  direction nouvellement générée n’est pas un simple retournement du PNG.
- Garder les mains et le regard cohérents avec l’action. Une attente ne joue pas
  le même travail qu’une progression, une pause ne continue pas la simulation.
- Ne pas ajouter de pulls humains aux chasseurs. Les vêtements pratiques des
  voyageurs humains appartiennent à leurs propres modèles, clairement distincts.
- Ne pas inventer de traduction yautja ou de glyphe prétendument lisible pour
  donner une apparence d’authenticité au décor.

## Ce que cette passe ne démontre pas

Les géométries, durées, capacités, effectifs d’exercice et conditions de
victoire sont des choix de conception. Les identifiants de rôle du jeu ne
décrivent pas des castes biologiques de la franchise. Les audits moteur doivent
nommer les événements réellement vérifiés ; les contrôles d’art doivent séparer
la présence de pixels, la découpe exacte, la lecture à l’écran et la validation
artistique humaine.

Les nouveaux manifestes conservent `humanArtValidated: false` et
`canonCertified: false`. Les parcours reproductibles, leurs limites et les
résultats de la recette sont documentés dans les audits V242 correspondants.
