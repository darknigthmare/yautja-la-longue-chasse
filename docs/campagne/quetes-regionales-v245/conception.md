# V245 — écrire des aventures pour un chasseur jouable

## La correction demandée

La Longue Chasse est un jeu d’action. Ses aventures doivent faire vivre une histoire au chasseur : rencontrer un interlocuteur lorsque la situation s’y prête, poursuivre des proies, se battre, choisir une approche et revenir avec quelque chose à raconter. Une trace peut lancer cette histoire ; sa lecture n’en constitue pas automatiquement la résolution.

L’audit de la V244 a montré le déséquilibre : sur 200 quêtes, 120 ne comportaient aucun combat, 74 ne le proposaient que dans certaines branches et 6 le rendaient incontournable. La V245 constitue une réécriture versionnée. Les définitions V244 restent disponibles pour leurs sorties enregistrées.

Chaque région comprend au moins seize aventures de chasse parmi vingt. Chaque branche d’une aventure déclarée « chasse » exige au moins deux affrontements distincts et trois proies vaincues. Il s’agit d’un plancher de conception, pas d’une mesure de qualité ou d’une promesse de durée. Les autres aventures font place aux rapports entre chasseurs, au matériel, à la transmission et à la vie locale.

## Ce que les références RPG apportent

Les [principes de dialogue présentés par Josh Sawyer à la GDC](https://gdcvault.com/play/1015758/Do-(Say)-The-Right-Thing), l’articulation des conflits et des choix dans [Far Harbor](https://bethesda.net/en-US/news/exploring-fallout-4%27s-far-harbor), et les récits de personnages et de mondes de [The Old Republic](https://www.swtor.com/info/news/crafting-the-next-story-of-star-wars-the-old-republic/) servent de références de structure. La documentation publique citée décrit ces approches ; elle ne permet pas de déduire une durée exacte pour chaque aventure originale.

La transposition retient des engagements successifs, des personnages qui reviennent, une première résolution qui révèle un problème plus large, et des décisions qui changent au moins l’action ou le nombre de proies de l’acte suivant. Les titres, personnages et situations du catalogue sont originaux. Les embranchements ne reproduisent pas les dialogues ni les intrigues de Fallout ou de SWTOR.

Les quatre séries de chaque région gardent trois chapitres. Le passage à un autre chapitre conserve le problème et ses personnes : un coffre peut être localisé sans que sa remontée soit réglée ; une première chasse peut préparer un adversaire ou un terrain plus exigeant ; une rivalité peut évoluer au retour. Une suite demande un précédent effectivement accompli ou déjà reconnu dans les anciennes mémoires.

## Rythme d’une aventure

Les actes alternent selon l’histoire. Une amorce de terrain conduit rapidement à une action ; une conversation peut établir l’engagement ; une poursuite, un affrontement ou une récupération crée une difficulté nouvelle ; une décision modifie la prochaine action ; une autre chasse ou un retour préparé conclut la sortie. Le catalogue ne requiert pas que chaque aventure applique exactement cet ordre.

Les commentaires personnels sont courts et réagissent à un événement accompli. Ils peuvent exprimer la satisfaction, l’agacement, la prudence ou la curiosité. Ils ne donnent pas au personnage la connaissance de faits qu’il n’a pas perçus. Les répliques adressées à un interlocuteur sont échangées dans un hall où cet interlocuteur est effectivement présent. Elles avancent à chaque nouvelle pression sur E, et le carnet conserve seulement celles qui ont été prononcées.

Le système laisse la dernière réplique lisible après la fin de l’acte. Le commentaire de conclusion attend ensuite son tour. Les sous-titres ne constituent pas une piste audio ni une animation faciale.

## Culture et limites de fidélité

La chasse, l’observation des capacités d’une proie, le danger personnel, les prises et la reconnaissance d’autres chasseurs donnent leur centre aux aventures. [Predator: Hunting Grounds](https://predator.illfonic.com/) fournit une référence licenciée de jeu centrée sur la traque et les capacités du Predator. Les scènes et comportements des films restent les références premières pour leur contexte ; les ressources détaillées sont répertoriées dans [sources.json](sources.json).

La diversité des personnages est conservée. Un chasseur peut parler, se disputer, plaisanter brièvement, reconnaître l’effort d’un autre ou défendre son propre récit. Les usages inventés sont attribués à un clan ou à un personnage précis. Un rival, un dissident ou un exilé ne devient pas automatiquement un Bad Blood. Un usage local original ne devient pas un code universel de l’espèce.

Les nouvelles régions narratives, intrigues et répliques sont des créations du projet. Elles visent la compatibilité avec les références retenues ; elles ne peuvent pas être présentées comme des événements canoniques reproduits à l’identique. La relecture culturelle et l’audit mécanique vérifient des risques différents. Aucun résultat de test ne certifie une fidélité artistique ou culturelle « 1:1 ».

## Ce qui est réellement joué

Les affrontements utilisent les créatures et les comportements régionaux déjà présents dans le moteur. Une rencontre ajoute une à trois proies de la famille régionale, avec des identifiants distincts et des positions accessibles. Les prises comptent après leur victoire effective. Les quêtes n’emploient pas plusieurs copies d’un dominant nommé en les faisant passer pour de nouveaux individus ordinaires.

Les rencontres de quête se déroulent dans les deux niveaux souterrains ou dans les territoires élites extérieurs déjà disponibles. Les amorces classées « surface » peuvent mener à ces lieux. Les quarante contrats de chasse V242/V243 restent distincts des deux cents aventures régionales.

Les contacts des halls utilisent les sources adultes existantes, sélectionnées de manière stable selon l’identité et le rôle. Ce sont des poses fixes. Les mentions d’un geste, d’un montage, d’une cargaison ou d’un objet dans le récit ne déclarent pas qu’une nouvelle animation, une nouvelle physique d’objet ou un système d’inventaire spécialisé ont été produits.

Une marque de navigation désigne l’endroit de l’acte. Le présent raccord ne crée pas une maquette visuelle propre à chaque coffre, sangle, dalle ou trace décrite par les textes. Ces éléments devront être matérialisés individuellement dans une passe de mise en scène ; les données et le carnet ne doivent pas être confondus avec cette production artistique.

Aucune escorte mobile, capture vivante, nouvelle arme accordée, porte physique inédite ou duel contre un Yautja n’est annoncée comme une mécanique livrée par cette version. Les conséquences sont enregistrées, certaines modifient l’acte suivant et les prérequis, mais elles ne commandent pas un monde politique simulé comparable à un grand RPG commercial.

## Reprise et reconnaissance

La sortie en cours conserve les lignes déjà entendues et les prises partielles. Le rejeu des commandes natives reconstruit ces éléments. Une consignation après retour vivant garde les actes partiels pour une prochaine sortie. Une mort ou un secours abandonne ce qui n’avait pas encore été rapporté. Une même récompense ne peut pas être accordée deux fois.

Les quêtes reconnues en V244 restent des souvenirs de leur récit d’origine. Elles débloquent leurs suites sans recevoir des actes ou des décisions V245 fictifs. Une ancienne sortie suspendue continue avec son propre catalogue.

## Lecture des chiffres

Le [résumé structuré](catalogue-summary.json) énumère les minima et maxima de chasse sur tous les chemins de décision. Les actes ne sont pas des quêtes supplémentaires et les alternatives exclusives ne s’additionnent pas au temps de jeu. Les fourchettes de durée restent des budgets à confronter à des essais humains, notamment pour la densité de combat, la navigation, la répétition des approches et l’intérêt des retours au clan.
