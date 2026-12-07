# SYS-01 R5A — Réutilisation du véritable terrain d'une chasse régionale inachevée

**Lot R5A du 7 décembre 2026 — code raccordé aux chasses régionales, validation en jeu à effectuer.** Ce dossier continue [R4](SYS01-POURSUITE-INTERSECTEURS-R4.md), sans inventer de sortie interplanétaire ou de région inaccessible.

## Pourquoi ce lot existe

Les dix régions du monde natal ont chacune un niveau de chasse instancié par \`createHomeworldRegionHuntV1(regionId, seed)\`. Le monde procède à un nouveau tirage de segments à chaque tentative grâce à l'index des essais du registre \`homeworld.regionHuntsV1\`. Un chasseur qui revient immédiatement après un repli pourrait donc trouver un ravin, une caverne ou une passerelle qui s'est déplacée sans aucune explication.

R5A conserve le **seed réellement écrit dans la sauvegarde de la dernière sortie** tant que l'aventure dans cette région n'a jamais rapporté un trophée. Le générateur du jeu retrouve alors, dans la même version de contenu, la même disposition de terrain, les mêmes sorties, crevasses et routes. **Ce lot ne conserve pas encore les blessures ni la position de l'Alpha régional** : un même terrain n'est pas une preuve qu'un même individu a été simulé hors champ.

## Contrat de fonctionnement

- **Première visite d'une région :** seed normal issu de la clé propriétaire/région/nombre d'essais. Aucun droit, ouverture de zone ou trophée n'est ajouté.
- **Après \`withdrawn\` (repli) ou \`fallen\` (défaite) sans trophée déjà pris :** nouvelle entrée dans la même région, avec le **dernier seed enregistré**. On retrouve les mêmes secteurs et reliefs.
- **Après \`trophy-taken\` :** l'activité suivante est une nouvelle sortie de chasse ; l'ancien trophée est conservé par le registre, mais une nouvelle graine fournit un autre parcours dans cette région.
- **Un trophée historique déjà pris suivi d'un repli :** l'état historique \`trophy-taken\` reste le meilleur résultat, donc la prochaine sortie obtient une nouvelle graine. Aucun résultat favorable n'est effacé.
- **Autre région :** chaque région possède sa propre clé ; jamais emprunter le seed d'une région voisine.
- **Save ancienne, invalide ou partiellement absente :** normalisation V1 ; si aucun enregistrement exploitable n'existe, génération normale, sans supposer que le joueur a déjà parcouru ce terrain.
- **Campagne et lore :** aucun transfert de proie/companion, aucun rang, aucune récompense, aucun prix de vente, aucun changement d'époque. La continuité des reliefs ne modifie pas les conditions d'accès existantes.
- **UI :** le briefing de la région montre « Sentier déjà reconnu » si le seed a effectivement été repris. Ce texte ne dit pas que la cible se trouve dans le même état.

## Raccords effectifs

| Source | Modification R5A |
| --- | --- |
| \`homeworldRegionHuntLedgerV1.ts\` | Fonction pure \`chooseHomeworldRegionTrailR5A\` validant regionId et seed, lisant le registre existant, retournant \`seed\`, \`priorAttempts\` et \`reusedTerrain\` |
| \`GameClient.tsx\` | Le départ vérifie encore les droits, l'exil, les expéditions et les chasses suspendues ; remplace uniquement le seed neuf par le seed historique lors d'un repli |
| \`HomeworldRegionHuntV1.tsx\` | Message d'information non récompensant, affiché seulement si reprise du même terrain |
| \`tests/homeworld-region-hunt-save-v1.test.mjs\` | Tests de reprise du seed, chute/repli, trophée obtenu, séparation des régions et normalisation de sauvegarde |

**Aucune écriture supplémentaire n'est faite à la sauvegarde.** Le champ seed et l'index des tentatives existaient avant ce lot, y compris les migrations et restrictions d'anciennes sauvegardes.

## Scénario de contrôle

Le joueur entre dans \`cold-crown\`, traverse un pont au-dessus de sa crevasse, puis abandonne la chasse. Le registre V1 consigne le résultat et le seed. Depuis la cité, une nouvelle entrée dans \`cold-crown\` reprend le même terrain, sans téléporter la proie ni créer un second monde. Le joueur vainc et ramène réellement l'Alpha. La sortie suivante est une nouvelle opération, avec une nouvelle carte procédurale, mais le trophée acquis n'a pas disparu.

## Recettes non présumées réussies

- [ ] Retour après un repli : le fingerprint des plateformes, pit, tunnel et sorties est identique dans le navigateur.
- [ ] Retour après une chute : même terrain, sans prime ni réparation de blessure inventée.
- [ ] Après un trophée : nouvelle configuration de sentier, récompense déjà prise préservée et succès inchangé.
- [ ] Un résultat d'une autre région n'influence jamais le seed du terrain courant.
- [ ] Export/import et anciennes sauvegardes : compatibilité sans nouvelle histoire.
- [ ] Revenir depuis le briefing avant de jouer ne compte pas une tentative.
- [ ] L'ancien seed conserve un niveau valide sous le générateur actuel ; comparer aussi les évolutions de version de générateur.
- [ ] Jouer au clavier/manette/tactile, vérifier lisibilité, collision, retour physique et non-duplication.

## Ce qui reste pour un véritable R5B de proies inter-régions

1. **Identité régionale unique :** le générateur instancié doit exposer l'ID de sa proie propre à la région, distinct de l'Apex de la mission hôte.
2. **Blessures et état vital :** rapporter une seule mémoire de cible après défaite ou repli, sans confondre résultat du chasseur et sort de la proie.
3. **Temps mondial et environnement :** simuler l'intervalle hors zone, météo, migration et récupération compatibles avec l'espèce, sans guérison arbitraire.
4. **Liaisons géographiques :** déterminer les véritables passages connectant des régions. Les accès actuels du monde natal rejoignent la cité ; ils ne constituent **pas** des tunnels directs entre tous les biomes.
5. **Transfert jouable :** produire un franchissement de sortie réellement joué, puis traverser l'espace de connexion. Attendre les preuves d'arrivée et l'acceptation du nouvel acteur avant de désactiver l'ancienne instance, de façon atomique.
6. **Faune et Yautja :** interdire la traversée d'une ouverture dont largeur, dénivelé, atmosphère, faction ou confinement ne conviennent pas à la proie ; les Xénomorphes éventuels de la réserve ne deviennent pas de la faune autochtone.
7. **Soutien et exploitation :** traits de piste, témoins, membre d'escouade, chronologie, mounts et cargo, légitimité des trophées, carte galactique et sauvetage d'un chasseur.

Sans ces prérequis, **ne pas marquer une migration inter-régions comme implémentée**. R5A garantit la continuité des terrains, pas encore la continuité inter-instanciée des créatures ni les voyages spatiaux.

## Version du générateur — dette à lever

Un seed identique ne garantit un terrain identique **que si le générateur et ses données restent compatibles**. Une révision future de \`homeworldRegionHuntV1.json\` peut modifier les placements même avec le seed conservé. R5B devra fournir version/fingerprint de terrain, migration sûre ou retour au seuil avec explication, plutôt que faire croire que la même caverne n'a pas bougé après une mise à jour.