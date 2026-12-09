# V18 — Adieux des chasseurs historiques avant les sauts temporels

**Yautja — La Longue Chasse** · branche de PR #269 · décembre 2026.

**Principe :** le joueur peut continuer les six chasses personnelles de ses compagnons avant leur départ, puis leur parler aux véritables archives du Clan Ship pour conclure un **rite facultatif de trois échanges**. Le rite n'annule jamais les événements des films. C'est un dialogue original du fan-game ; aucune réplique de film, cinématique ou animation 1:1 n'est prétendue reproduite.

## Parcours narratifs inclus

| Personnage historique | Période du film | Suite de trois conversations aux archives | Continuité |
| --- | --- | --- | --- |
| Jungle Hunter | 1987, *Predator* | Traces de canopée → biomask et propriété de ses armes → appel de 1987 | Le chasseur quitte réellement l'équipe ; son équipement reste sien |
| City Hunter | 1997, *Predator 2* | Retour du smart-disc → code de chasse urbain → départ pour Los Angeles | Pas de smart-disc ou trophée de Harrigan donné au joueur |
| Scar | 2004, *Alien vs. Predator* | Masque sans marque avant le rite → solidarité avec les alliés → Bouvetøya | Scar reste un Young Blood avant son film ; aucun futur réécrit |
| Celtic | 2004, *Alien vs. Predator* | Limites d'un filet → retenue dans le duel → rite pyramidal | Aucun Celtic ressuscité ou casque historique volé |
| Chopper | 2004, *Alien vs. Predator* | Flanc découvert → garde des lames → appel des Trois Ombres | Son départ est enregistré et un porteur original pourra apparaître après |

Chaque étape offre une réponse conforme au code et une réponse contraire qu'il peut refuser. Les **trois choix acceptés** deviennent une seule archive par acteur ; pas de réputation artificielle, de rang, de monnaie, de biomask, d'arme ou de nouveau compagnon gratuit.

## Conditions réelles pour jouer le rite

- La ligne galactique doit exister et se situer **avant l'événement filmique**.
- Le rite n'est proposé qu'à **trois voyages validés ou moins** du seuil historique du personnage, selon la chronologie proposée V10. Les dates 1987, 1997 et 2004 sont des événements de films ; leur attribution au nombre de voyages reste une règle du fan-game à réconcilier avec la bible/Excel.
- Le compagnon historique doit être **vraiment recruté**, présent, disponible et libre de déploiement ou de travaux de quartier. Les simples portraits du codex ne donnent aucun dialogue.
- Il faut atteindre réellement la salle **`clan-archives`** sur le vaisseau personnel ou **`archives`** dans le Clan Ship. La position de la station est vérifiée par le réducteur de résidence, pas seulement par l'interface.
- Chaque décision exige le `stepId` actuel, le bon `choiceId`, l'identité de la campagne et l'`expectedRevision`. Une vieille réponse ou une décision de mauvais ordre est refusée.
- Terminer les trois adieux **ne rend pas les six chasses de loyauté obligatoires** et n'empêche pas l'histoire de progresser si le joueur décide de partir sans cérémonie.

## Sauvegarde et conséquences

`app/game/systems/companionResidence.ts` porte une extension optionnelle **`historicalFarewellsV1`**. Les sauvegardes anciennes sans ce champ restent strictement valides. Une archive contient uniquement :
- l'ID stable de l'acteur, distinct du futur représentant original ;
- l'année de la ligne principale lors du premier entretien ;
- la liste ordonnée des trois choix acceptés, sans copie des dialogues textuels ni du personnage.

Le chargeur rejette un ID inconnu, deux archives du même acteur, un mauvais choix, plus de trois étapes, une date au-delà de son destin filmique, une archive sans recrutement ni acteur réel ou un propriétaire incompatible. Le rédacteur de campagne rejette aussi une archive antidatée ou issue d'une époque supérieure à l'année présente.

Au moment où `historicalDepartureOnArrivalV1` retire le membre de la triade et libère son alcôve, **les archives d'adieux restent présentes** car la transaction conserve les données facultatives de résidence. Elles ne deviennent pas des objets à vendre, ne passent pas aux héritiers originaux et ne permettent pas de forcer le retour du chasseur historique.

## Intégration dans le jeu

| Fichier | Comportement |
| --- | --- |
| `app/game/systems/historicalFarewellsV1.ts` | Cinq scripts de trois scènes originales, validation de réponse et fenêtre d'époque |
| `app/game/systems/companionResidence.ts` | Commande `historical-farewell-choice` sur vraie station, reçus sauvegardés et validation stricte |
| `app/game/CompanionResidencePanel.tsx` | Choix de dialogue dans le quartier du compagnon, statut 0/3 → 3/3 |
| `app/game/systems/historicalCompanionDeadlinesV13.ts` | Prévision des adieux restants et indication d'urgence avant le départ |
| `app/game/GalacticChronologyPanelV1.tsx` | Compteur d'adieux achevés dans le journal des échéances |
| `app/game/systems/temporalDepartureWarningV1.ts` | Les adieux faits ou manquants figurent dans le calcul de l'avertissement |
| `app/game/TemporalDepartureDialogV1.tsx` | Alerte explicite sur les entretiens qu'il sera impossible de terminer après le saut |

Les effets de départ historiques déjà prévus en V12 restent prioritaires : **Annuler** ou **Confirmer** le saut avant le départ et conserver les chapitres de loyauté aux archives. Un adieu **ne remplace pas** cette confirmation.

## Contrôles de conformité ajoutés

- `tests/companion-residence.test.mjs` : disponibilité à trois voyages, mauvais ordre des conversations, mauvaise station, choix refusé, coût inchangé, trois échanges réels, idempotence, import/export, falsification et conservation après le départ de Jungle Hunter.
- `tests/temporal-departure-warning-v1.test.mjs` : cinq héros source, quinze scènes, absence de biens générés, historique 0/3 et 2/3 avant 2004, consentement unique au voyage et textes explicites dans l'alerte.
- La confirmation que la CI GitHub, le typecheck et les tests navigateur sont **verts** n'est pas encore disponible. La PR est **en conflit avec `main`**, ce qui nécessite une réconciliation distincte avant fusion.

## Travail toujours nécessaire

Ces échanges sont des **dialogues de l'interface existante**, pas de nouvelles cinématiques avec sprites. À produire après validation des sources : cinq vrais panoramas de salle d'archives, cinématiques d'adieux et d'embarquement, variantes de visage/mandibules/yeux, expressions et SFX, réactions de clan, gestes rituels, hologrammes de mémoire, animations masques en 1:1 et événements des films dans leurs DLC, le tout sans mélanger les continuums.

Le calendrier de voyages V10 est encore **proposé** : adapter les dates et les prévisions aux véritables durées de mission et à la bible évolutive avant la recette finale.
