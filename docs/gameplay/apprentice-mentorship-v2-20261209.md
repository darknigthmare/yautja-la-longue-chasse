# Vingt apprentis et mentorat de camp · V2

Évolution de la PR 299, 9 décembre 2026. Personnages et usages des camps **originaux du jeu**. Les trois morphotypes décrivent l'apparence proposée, pas une classification biologique canonique exhaustive. Tous les candidats sont de jeunes adultes Unblooded. Sexe et morphologie ne déterminent pas leur code moral ni leurs statistiques : les fiches décrivent des individus.

## État réellement livré

Le dossier propose vingt personnes, dont Saar-Kesh et Vrakh-Sen déjà présents. Il permet de choisir une méthode, d'enregistrer un accord actif, d'accomplir trois exercices coopératifs, de consigner séparément leur retour, de suspendre l'accord et de le reprendre sans perdre sa progression. Un mentor personnel s'occupe d'un apprenti à la fois. Les vingt dossiers peuvent être conservés au cours d'une vie.

Chaque personne possède son nom, son sexe, son morphotype, son clan original, son origine, sa spécialité, son histoire, sa mentalité, sa description visuelle, trois chapitres personnels et trois réactions situées. Les vingt portraits sont distincts : dix-sept images générées pour ces personnages originaux et trois captures du rendu modulaire du jeu. Leur chargement ne certifie pas un ensemble complet de sprites animés 1:1.

| Apprenti | Sexe | Morphotype | Spécialité | Méthode préférée |
| --- | --- | --- | --- | --- |
| Saar-Kesh | Mâle | Classique | Lecture de piste | Observation et discussion |
| Vrakh-Sen | Mâle | Classique | Arrière-garde | Démonstration |
| Kaïra-Thal | Femelle | Feral | Franchissement | Épreuve bornée |
| Drauk-Ven | Mâle | Super | Soutien du pack | Observation et discussion |
| Selka-Rin | Femelle | Classique | Approche silencieuse | Démonstration |
| Torek-Sa | Mâle | Feral | Traque rapprochée | Épreuve bornée |
| Yhara-Kel | Femelle | Super | Protection de passage | Épreuve bornée |
| Keshri-Na | Femelle | Classique | Observation du vivant | Observation et discussion |
| Vorr-Tek | Mâle | Classique | Réparation en chasse | Démonstration |
| Mahka-Ruun | Femelle | Feral | Signaux de groupe | Observation et discussion |
| Narek-Voss | Mâle | Super | Maîtrise de la pression | Démonstration |
| Tseya-Ka | Femelle | Classique | Piste froide | Observation et discussion |
| Rekhan-Sol | Mâle | Classique | Retour des blessés | Épreuve bornée |
| Veyra-Neth | Femelle | Feral | Écoute en galerie | Démonstration |
| Orrak-Tesh | Mâle | Super | Endurance du retour | Observation et discussion |
| Syra-Vaal | Femelle | Classique | Capteurs et repères | Démonstration |
| Korr-Nesh | Mâle | Classique | Déplacement coordonné | Épreuve bornée |
| Azhra-Sen | Femelle | Super | Retenue dans l'engagement | Démonstration |
| Rhaak-Tul | Mâle | Feral | Adaptation du trajet | Épreuve bornée |
| Velka-Shaar | Femelle | Classique | Mémoire des engagements | Observation et discussion |

Le portrait de **Vrakh-Sen** est une capture du personnage modulaire déjà utilisé par le jeu, obtenue avec `HunterRigPreview`, `acolyteAppearanceV1("cadet-cendre")` et son équipement existant. Les portraits de **Vorr-Tek** et **Torek-Sa** sont des captures de leurs propres recettes `apprenticeAppearanceV2`, composées avec les ressources existantes : peau cuivre et plaques assorties pour Vorr, peau cuivre et protection osseuse originale pour Torek. Il ne s'agit pas de l'image d'un autre personnage. Chaque capture charge 46 ressources ; la caméra conserve le biomask entier et le buste. Les trois fichiers `.provenance.json` conservent les apparences, empreintes des couches, paramètres de caméra et empreintes des captures. Les deux nouvelles recettes restent des interprétations modulaires, sans certification de fidélité canonique 1:1.

Les dix-huit nouveaux apprentis ont chacun une recette native explicite. Elle associe une des huit teintes de peau enregistrées, une disposition de tresses, une morphologie et un masque original conservé du catalogue. Les assemblages de Vorr et Torek emploient en plus les véritables choix de plaques et teintures du jeu. Les coutures réparées, liens particuliers et ornements décrits dans certaines fiches ne sont pas déclarés comme de nouvelles géométries : le portrait et la recette modulaire ont chacun leur périmètre. Les apparences natives des deux cadets historiques sont conservées exactement.

Le référentiel jouable fait foi : `app/game/systems/apprenticeRosterV2.ts` contient les profils complets, valeurs et réactions.

## Différences qui agissent sur les exercices

Les trois plans de neuf colonnes et cinq lignes comportent deux acteurs, des cloisons, deux objectifs ordonnés, des cellules exposées périodiquement et un point de retour. Ils servent les soixante combinaisons personne/enseignement. **Cela ne représente pas soixante cartes natives distinctes.**

Le joueur déplace le mentor. L'apprenti attend un ordre effectivement recevable, puis cherche un passage praticable. Une cloison ou la distance coupe les signaux. Le mentor doit observer le prochain repère depuis un angle dégagé et le transmettre avant de demander à l'élève de le rejoindre. La dernière étape exige le retour des deux corps. La conclusion ne devient durable qu'au débrief.

| Faculté | Effet appliqué |
| --- | --- |
| Observation | Distance à laquelle un repère peut être vérifié |
| Agilité | Nombre de pas protégés par une couverture annoncée |
| Endurance | Réserve de souffle consommée par les déplacements |
| Sang-froid | Portée des signaux et seuil de pression avant arrêt |
| Technique | Souffle rendu pendant une halte commune |

Un premier enseignement améliore l'observation employée dans le deuxième. Le suivant améliore le sang-froid employé dans le troisième. Ces effets restent dans le cercle : ils ne modifient pas silencieusement les dégâts d'un compagnon natif, son équipement ou son rang.

La méthode préférée donne une confiance initiale de 60 ; une autre méthode consentie commence à 50. Chaque enseignement réussi ajoute 10. Les retraits diminuent la confiance de 4, avec une pénalité totale plafonnée à 20 afin de conserver un chemin de reprise. Suspendre et reprendre l'accord ne change ni sa méthode ni sa confiance : aucun reroll de bonus.

## Preuves de terrain et continuité

Pour les **dix-huit nouveaux apprentis de camp**, chaque enseignement requiert une nouvelle victoire du mentor sur la mission associée à la fiche, postérieure à l'accord. L'état lit les compteurs réels de `missionProgress` et leur date, produits par `applyMissionResult`. Une défaite, une consultation répétée ou une victoire antérieure à l'accord ne fournit pas cette preuve. Une même victoire consommée ne peut pas financer une deuxième leçon ou être dupliquée pour un autre apprenti.

Le dossier nomme la véritable mission et sa planète. L'apprenti est resté au camp pendant cette chasse : le rapport ouvre une séance préparée à partir du terrain. Le jeu ne lui attribue pas une participation, une prise, un crâne ou une présence dans HuntCanvas qu'il n'a pas eue.

Pour **Saar-Kesh et Vrakh-Sen**, les contrats de résidence, les éventuelles installations et les sorties appartiennent toujours au réseau historique des compagnons. L'accord actif et la disponibilité sont requis ; une convalescence, une disparition ou un décès bloque l'enseignement. Une nouvelle séance validée de leur formation V23, déjà soutenue par leur retour vivant de chasse, fournit la preuve du nouvel enseignement. Les deux cadets ne se prêtent pas leurs dossiers. La V2 n'ajoute aucun second paiement d'XP et n'invente aucune couchette. Leurs anciennes missions de discipline MS/MC et leurs nouvelles séances de camp sont deux progressions distinctes : un accord V2 neuf n'efface pas un acquis antérieur et ne fabrique pas une leçon rétroactive.

Les trois enseignements donnent le statut « prêt pour une épreuve personnelle ». Ils ne délivrent pas automatiquement le rang Blooded. Un véritable rite individuel, les animations de terrain pour les dix-huit nouveaux personnages et leur recrutement dans les vaisseaux restent des productions distinctes.

## Justice, concurrence et sauvegardes

L'accord exige un mentor Blooded disposant des droits d'encadrement de son clan. La déclaration Bad Blood, les restrictions judiciaires ou l'exil suspendent l'enseignement officiel selon le système social existant. Les personnes et les leçons restent dans le dossier. Un exercice déjà ouvert peut être interrompu pour revenir, même si les droits ont changé.

Une séance réserve le chasseur : les autres activités de vie, la réserve et le voyage ne peuvent pas démarrer en concurrence. Le registre ne reprend aucune autorité du seul état d'ouverture d'un panneau. Les commandes vérifient la campagne et la révision au moment du geste.

Le champ optionnel `SaveGame.apprenticeMentorshipV2` conserve propriétaire, révision, accord actif, vingt dossiers au maximum, session et journal de gestes. Les tableaux creux, accesseurs, versions futures, propriétaires étrangers, gestes invalides, duplications de preuve et faux retours sont refusés. La validation de succession recalcule la commande contre l'état précédent avant l'écriture. Les sauvegardes anciennes sans ce champ ne reçoivent aucun apprenti rétroactif.

## Vérification

`tests/apprentice-mentorship-v2.test.mjs` utilise les vrais modules, le vrai `applyMissionResult`, la résidence et la formation des anciens cadets, ainsi que l'écrivain de sauvegarde. Il contrôle les soixante trajets, les paramètres individuels, les recettes natives, le retour distinct du débrief, les preuves fraîches, l'interdiction de duplication, la continuité d'un accord, la suspension judiciaire, les anciens contrats, l'indisponibilité médicale, les états invalides, la reprise et une écriture refusée. Le SSR vérifie les vingt fiches et les commandes rendues ; il ne constitue pas un contrôle de pixels.

`scripts/qa-apprentice-mentorship-v2.mjs` monte le vrai panneau React et les vrais réducteurs dans Chromium avec une campagne de recette et un rapport de chasse préparé. Il joue une séance par les commandes, refuse une écriture, recharge l'exercice et son retour, valide le débrief, suspend/reprend l'accord et vérifie l'absence de débordement à 390 pixels. La passe finale a chargé les vingt portraits, sans erreur JavaScript ni image manquante. Les captures et le rapport sont conservés dans `docs/qa/life-paths-v2-20261209`. Cette recette n'est pas une traversée complète de GameClient ni de la chasse native.

Les règles culturelles ont été revues avec `docs/campagne/culture-yautja/README.md`, `ENSEIGNER_PAR_L_EXEMPLE.md` et la fiche de relecture : les réactions portent sur ce que l'individu a perçu et accompli. Les guides externes épinglés `save-systems` et `custom-engines` n'étaient pas accessibles via l'outil de consultation pendant cette passe ; les contrats du projet ont été conservés.
