# V10 — Temps évolutif de la campagne, chasseurs historiques et alliance des Badlands

**Yautja — La Longue Chasse · PR #269 · 7 décembre 2026.**
**Statut :** premier moteur de calendrier et parcours de gameplay versionnés sur la branche PR ouverte, non fusionnée. **Les années proposées par nombre de voyages sont à confronter aux bibles/Excel et à équilibrer**, pas des dates canoniques additionnelles. Les nouveaux sprites 1:1 et cinématiques ciné restent à produire et à vérifier. Les checks CI n'ont pas été attestés verts.

## 1. Nouvelle règle temporelle du joueur

La demande utilisateur est désormais la règle principale :

1. Dès que le joueur atteint vraiment l'espace, une **année de campagne** apparaît, mais le compteur ne progresse **que par arrivées spatiales réellement enregistrées** dans `spaceRoutesV159` (qui possède déjà une identité de campagne et des reçus de voyages). Ni l'horloge de l'ordinateur, ni un écran d'archive, ni le lancement d'un voyage abandonné n'avancent le temps.
2. Un héros historique est **vivant/recrutable** avant son départ attesté, sous conditions de rang, honneur, nouvelle chasse prouvée, trois décisions de consentement et alcôve réelle payée. Il ne devient pas la propriété du joueur.
3. Lorsque le voyage correspondant est réellement confirmé, le personnage part dans le film. L'opération enregistre **dans une seule sauvegarde** l'arrivée, son inactivité, sa sortie de la triade et la libération de son alcôve, en conservant sa fiche et ses anciennes loyautés. Un travail d'alcôve prépayé ou un déploiement actif **bloque le passage** pour éviter une perte de ressources ou de personnage hors caméra.
4. Lorsque l'événement est passé, le véritable acteur historique n'est plus recrutable ni déployable. Son **représentant original** de clan ou de tradition peut apparaître selon ses propres épreuves, sans filiation canonique inventée et sans ancien masque/arme offert.
5. La mémoire d'un personnage ne le fait **pas ressusciter**. Les voyages Warp continuent de suivre des branches séparées : revenir à 1629, 1719 ou 2204 dans le Warp ne fait pas régresser le calendrier principal.

## 2. Fenêtres de recrutement et transmission

| Personnage historique | Preset déjà existant | Dernière fenêtre de recrutement | Événement filmique | Héritier ou porteur original après l'événement |
| --- | --- | --- | --- | --- |
| **Jungle Hunter** | `jungle-hunter` | Jusqu'à l'année précédant 1987 | *Predator* (1987), chasse dans la jungle et mort du chasseur | **Vek'Thar** `pred-jungle-memory` (nouveau, parenté non attestée) |
| **City Hunter** | `city-hunter` | Jusqu'à l'année précédant 1997 | *Predator 2* (1997), chasse de Los Angeles et mort du chasseur | **Rha'Vek** `pred2-city-memory` (nouveau, parenté non attestée) |
| **Scar** | `scar` | Avant 2004 | *AVP* (2004), rite de Bouvetøya | **Kha'Rek** `avp-scar-memory` |
| **Celtic** | `celtic` | Avant 2004 | *AVP* (2004), rite de Bouvetøya | **Tor'Kaal** `avp-celtic-memory` |
| **Chopper** | `chopper` | Avant 2004 | *AVP* (2004), rite de Bouvetøya | **Cha'Ruun** `avp-chopper-memory` |

Les cinq héros historiques ont leurs vrais **IDs propres** et leurs presets déjà disponibles ; les cinq représentants originaux disposent d'autres IDs, statistiques et contrats. **Aucun contrat ne réécrit les films.** Le départ n'exécute pas une mort avec violence sur le navire : il ouvre simplement l'événement de film hors cadre et enregistre l'absence.

**Cas encore ouverts :** Wolf/AVPR (autre événement postérieur dans l'année 2004, exige sous-paliers et décor propre), Feral de *Prey* 1719 (époque antérieure au départ spatial : revoir seulement via le Warp et ses limites), les figures des autres films, séries, comics/figurines, et toute diplomatie/départ d'un personnage encore vivant. Les héros de la franchise sont **individualisés par époque**, pas achetés par masse.

## 3. Barème temporel **proposé** (pas extrait tel quel de la bible)

La table `GALACTIC_CHRONOLOGY_STAGES_V1` utilise les indices durables de **voyages accomplis**, et non des minutes réelles. Ajuster dans la bible après tests de temps de jeu, de fréquence des voyages et de quêtes longues :

| Arrivées spatiales attestées | Année de jeu actuelle | Repère |
| ---: | ---: | --- |
| 0–3 | 1986 | Premières rencontres avant 1987 |
| 4–7 | 1987 | Départ du Jungle Hunter, mémoire de Vek'Thar possible |
| 8–11 | 1997 | Départ du City Hunter, mémoire de Rha'Vek possible |
| 12–15 | 2000 | Période préparatoire AVP |
| 16–19 | 2003 | Dernière période avant le rite de Bouvetøya |
| 20–27 | 2004 | Scar, Celtic, Chopper partent vers l'événement filmique |
| 28–35 | 2007 | Mémoire des chasses passées |
| 36–43 | 2010 | Période de transition |
| 44–51 | 2018 | Chasse contemporaine |
| 52–77 | 2025 | Archives des chasses modernes |
| 78–119 | 2104 | Avant-postes humains |
| 120–179 | 2204 | Repère narratif Tantalus de la ligne principale, **distinct du Warp 2204** |
| 180–219 | 2382 | Futur lointain proposé |
| 220+ | 2400 | Fenêtre future proposée pour les contacts de Genna, **pas** une année certifiée de *Badlands* |

Il faudra faire correspondre cette table au calendrier de simulation, aux années des DLC, aux personnages, aux planètes, aux stations et aux technologies humaines selon le lore.

## 4. Lois du recrutement / loyauté

- Le calendrier alimente `historicalYoungBloodGateV1` et `knownYoungBloodGateV1`. Les cinq historiques possèdent des **chasses liées** à leur accord initial et trois décisions de confiance. Après le film, le joueur peut recruter un nouveau porteur de mémoire mais **pas obtenir gratuitement l'ancien personnage**.
- Les **19 arcs de six chasses de terrain = 114 étapes** comprennent les cinq historiques, les cinq porteurs mémoriels, les jeunes originaux, les vétérans, les deux champions et les invités alternatifs Exalted/Dark. Les quêtes se passent sur les cartes existantes ; les 120 quêtes cinématiques inédites de la bible sont **une autre production**.
- Fin `pledged` ou `independent` : le serment ne peut pas prolonger l'existence d'un individu au-delà de sa date filmique. Le bonus défensif du compagnon ne fonctionne plus après son départ, car son ID n'existe plus dans le roster de mission.
- Les frais d'installation concernent le **quartier/équipement**, jamais l'achat d'un personnage vivant.
- Les couleurs, masques, rangs, espèces, filiation et personnalité d'un historique sont soumis aux sources, pas à la seule disponibilité d'un PNG dans la bibliothèque.

## 5. Alliance de Dek : clan indépendant et futur lointain

**Gameplay intégré dans la tranche actuelle (contrat V1 au conseil du Clan Ship)** :

1. Le joueur possède un cercle reconnu, une autorité de clan et un statut juridique honorable, et a atteint la **fenêtre future proposée** de Genna.
2. Il accepte explicitement une **invitation diplomatique** depuis la table du conseil. Cela crée seulement un dossier dans `clanShipOperations.dekAllianceV1`, sans ajouter Dek, Thia ou Bud au roster.
3. Il réalise une **nouvelle** chasse `fungal-hivemind` après la prise de contact, puis en rapporte les preuves au conseil.
4. Une **deuxième nouvelle** chasse `ocean-leviathan` permet soit un **pacte libre**, soit une reconnaissance d'indépendance.
5. Les étapes sont conservées dans le registre clanique existant et les contrôles de mission comparent les tentatives et complétions enregistrées **après** acceptation ; un ancien résultat ne suffit pas. Le pacte ne crée aucun bien et n'ouvre pas artificiellement un vaisseau personnel de Dek.

**Non livré encore** : une vraie rencontre physique avec Dek, Thia et Bud dans une station/vaisseau/planète, leurs modèles/sprites HD en couches séparées, les dialogues doublés, les animations de clan, la chasse sur Genna, les capacités spécifiques de Thia et la vraie apparition de Bud en scène. Le pacte actuel est une tranche de gameplay **au conseil** avec terrains de chasse réutilisés.

## 6. Livraison technique et sécurité

| Code / UI | Travail enregistré dans cette PR |
| --- | --- |
| `galacticChronologyV1.ts` | Horloge calculée sur arrivées enregistrées, cinq échéances film et portes de successeurs |
| `historicalYoungBloodsV1.ts` | Cinq héros vivants et temporairement recrutables avec vrais presets, statistiques source/équilibrage et épreuves |
| `knownYoungBloodCompanionsV1.ts` | Cinq héritiers mémoriels originaux, disponibles **après** la période source ; deux invités de fan-game encore indépendants |
| `historicalDepartureV1.ts` | Départ atomique avec libération des quartiers et disparition des combattants, mémoires/loyauté conservées |
| `GameClient.tsx`, `GalacticChronologyPanelV1.tsx` | Horloge cartographique et panneau du vaisseau, conséquence au même commit de route |
| `companionResidence.ts`, `planetInsertion.ts`, `companionLoyaltyContractsV1.ts` | Recrutements sous conditions, vraie triade et 19 arcs à reçus persistants |
| `dekClanAllianceV1.ts`, `clanShipOperations.ts`, `ClanShipOperationsPanel.tsx` | Dossier politique de Dek à partir du conseil, deux chasses et fin alternative |
| `knownYoungBloodModularArtV1.ts` et `/dev` | Sept plans de couches et 59 pièces à produire, source/pivot/échelle et certification **non validés** |
| `tests/galactic-chronology-v1.test.mjs`, `tests/dek-clan-alliance-v1.test.mjs`, `tests/known-hunter-modular-art-v1.test.mjs` | Nouveaux tests structurels/fonctionnels, résultats CI encore à vérifier |

## 7. Critères de recette avant fusion

1. Sauvegardes anciennes sans `companionResidence.loyalty` ni contrats de Dék préservées.
2. **Aucun** départ depuis la date du téléphone, le Warp ou une route encore en cours.
3. Les années 1987/1997/2004 ne réécrivent jamais une mort canonique : personnages partis, équipements non transférés.
4. Les héros non embarqués ne reçoivent pas de fausse expérience, de stat ni de récompense.
5. Un chantier payé ou une mission active n'est pas effacé arbitrairement par la transition ; aucun blocage de recrutement par un ancien appel `accepted`.
6. Retour dans le menu/chargement/import ne double ni le départ, ni les personnes, ni les récompenses.
7. Deux vrais résultats après invitation au clan de Dek sont exigés ; le second pacte est refusé.
8. Visuels et animations (meshes, sprites 1:1, perspectives, biomasks, armes) **ne sont pas** considérés réussis sans revue et fichiers physiques validés.

**Preuve actuelle :** code et documents commités dans PR #269, contrôle statique des IDs à effectuer en fin de passe, tests Node/CI/Playwright **non attestés réussis** et Vercel non déployé.
