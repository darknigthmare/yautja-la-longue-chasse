# Parcours de vie V8 — calendrier fidèle et mémoire commune

## Résultat

La V8 corrige deux raccords du parcours de vie : le calendrier avance selon les arrivées spatiales réellement confirmées, et le dossier du chasseur partage avec son mémorial les faits personnels de ses apprentis. Une route annulée ne fait plus franchir artificiellement une époque. Un rite Blooded accompli reste visible lorsque son bénéficiaire est ensuite blessé, disparu, suspendu ou mort.

Cette continuation conserve les épreuves personnelles [V5](apprentice-trials-v5-20261210.md), leur accompagnement [V7](life-paths-v7-20261210.md) et les conditions de clôture et de transmission [V6](life-paths-v6-20261210.md). Elle rapproche leurs résultats sans ajouter une nouvelle fin de vie.

## Ce qui change pour le joueur

| Situation | Avant V8 | Avec V8 |
| --- | --- | --- |
| Plusieurs départs annulés, puis une arrivée | Le numéro du dernier voyage pouvait faire franchir plusieurs seuils du calendrier. | Seule l’arrivée confirmée ajoute une progression. Les annulations et les retours à l’origine restent neutres. |
| Reprise d’une ancienne partie | L’époque était liée au plus grand numéro d’arrivée conservé. | Cette époque reste acquise ; les nouvelles arrivées poursuivent le calendrier depuis cet ancrage. |
| Longue campagne au-delà des reçus détaillés conservés | La progression dépendait du numéro de voyage, qui comprenait aussi les départs abandonnés. | Le total des arrivées nouvelles demeure enregistré lorsque les reçus les plus anciens quittent la fenêtre de 64. |
| Prochain voyage menaçant un compagnon historique | La prévision pouvait surestimer l’année à cause des numéros consommés par les annulations. | L’alerte prévoit une seule arrivée supplémentaire et reste liée au voyage exact que le joueur confirme. |
| Apprenti revenu de son épreuve | Le dossier de vie restait centré sur les enseignements préparatoires. | Le retour et sa preuve sont visibles ; l’apprenti reste Unblooded jusqu’à la reconnaissance aux archives. |
| Apprenti reconnu Blooded | Le dossier pouvait encore annoncer une épreuve à accomplir, alors que le mémorial connaissait déjà le rite. | Les deux vues montrent la même reconnaissance, la même mission et le même témoin. |
| Perte ou indisponibilité après le rite | Le dossier ne rapprochait pas le mérite acquis de la situation actuelle. | La reconnaissance est conservée et la disponibilité actuelle est affichée séparément. |
| Ancien cadet ou registre protégé | Les deux vues ne partageaient pas une lecture commune de toute cette mémoire. | Les anciens enseignements restent lisibles ; un registre incompatible produit un avertissement sans inventer de preuve ou d’état disponible. |

## Le calendrier suit les arrivées

L’identité d’un voyage sert à retrouver ses incidents, son manifeste et son consentement. Elle continue d’augmenter quand une nouvelle route est engagée. La progression du calendrier est désormais distincte : elle augmente lorsque le vaisseau atteint effectivement la destination et que son arrivée est enregistrée.

Engager une route, parcourir un segment, répondre à un incident, annuler avant de bouger ou piloter le retour vers l’origine n’ajoute aucune arrivée. Dans une nouvelle partie spatiale, 24 annulations suivies d’une première arrivée représentent donc une seule arrivée aboutie. Le seuil proposé de 1987 reste celui de la quatrième arrivée réelle. Les années et les seuils de la campagne ne changent pas. Les scénarios et leurs conditions sont décrits dans le [rapport du calendrier V8](../qa/life-paths-v8-20261210/chronology-arrivals-v8.md).

### Préserver l’époque déjà vécue

Une ancienne partie peut ne conserver qu’une fraction de ses voyages. La migration garde donc sa position historique déjà atteinte ; elle ne prétend pas reconstruire combien d’arrivées ont réellement eu lieu avant V8. Une campagne située en 2003 reste en 2003 à son ouverture. Ses nouvelles arrivées avancent ensuite depuis cette position, sans faire revivre des compagnons déjà partis.

La lecture, la normalisation et l’import d’une ancienne archive n’installent pas spontanément le nouveau compteur. La première commande de route acceptée prépare cette adaptation ; elle devient durable avec la sauvegarde réussie de la commande. Un ancien trajet déjà en cours peut encore arriver, être annulé ou revenir à son origine. Son arrivée compte une fois, ses autres issues ne comptent pas.

Le journal conserve les **64 derniers reçus détaillés**, tandis que le compteur garde aussi la progression antérieure. Il n’est pas recalculé à partir du nombre de lignes encore visibles. Cette séparation permet de poursuivre une longue campagne sans perdre son époque lors de la rotation des reçus. Ces garanties et les cas d’archives anciennes figurent dans le [contrat de migration](../qa/life-paths-v8-20261210/chronology-arrivals-v8.md).

### Confirmer les pertes avant de les enregistrer

Avant un voyage susceptible de provoquer un départ historique, l’alerte utilise l’année de la prochaine arrivée confirmée et les personnes réellement présentes ou rencontrées. Afficher cette proposition ne déplace pas le vaisseau et ne retire aucun compagnon.

Le consentement concerne ce voyage précis, son époque et les personnes concernées. Il reste dans le manifeste après une sauvegarde et un rechargement. À l’arrivée, la campagne vérifie de nouveau la situation. Un ancien consentement préparé pour une année différente ne suffit pas : une nouvelle confirmation est demandée lorsque la perte attendue ne correspond plus à celle qui avait été acceptée.

L’arrivée, l’avancement du calendrier, le départ historique, le retrait de la triade et la libération de l’alcôve appartiennent à **une seule écriture de campagne**. Si l’écriture ou sa relecture échoue, l’écran garde le dernier état confirmé ; la reprise vérifie ce qui a été enregistré avant de poursuivre, sans compter deux fois la même arrivée. Les scénarios de refus d’écriture, de relecture et de reprise sont décrits dans la [recette de campagne V8](../../tests/chronology-campaign-v8.test.mjs).

Une fois le compteur installé, une sauvegarde ordinaire ne peut pas le retirer, abaisser sa valeur, réécrire son ancrage ou ajouter une arrivée sans le voyage correspondant. La restauration explicite d’une archive valide reste une opération distincte, soumise aux protections de l’import. Cette distinction permet de restaurer volontairement une partie sans transformer une écriture courante périmée en retour silencieux dans son histoire. Voir le [rapport du calendrier](../qa/life-paths-v8-20261210/chronology-arrivals-v8.md) et la [recette de stockage](../../tests/chronology-campaign-v8.test.mjs).

## Un même souvenir dans le dossier et le mémorial

La section **« Ceux que vous avez accompagnés »** relit les mêmes faits que le mémorial : proposition d’épreuve, retour personnel, reconnaissance accomplie et situation actuelle. Elle distingue une épreuve proposée d’un retour validé, puis d’un rite effectivement reconnu.

Lorsqu’une preuve existe, le dossier affiche la mission, la date du retour, le témoin et la forme de reconnaissance. Au retour, le message conserve explicitement le rang **Unblooded** tant que la cérémonie n’est pas accomplie. Après la reconnaissance, le rang **Blooded** demeure dans cette mémoire même si l’ancien apprenti entre ensuite en soins, disparaît ou meurt. Le mérite acquis et la disponibilité répondent à deux questions différentes.

Les deux anciens cadets et les sauvegardes dépourvues du registre des épreuves personnelles conservent leurs premiers enseignements. Une absence de preuve ne devient pas une reconnaissance inventée. Si un registre est illisible, appartient à une autre campagne ou provient d’une version future, la mémoire affiche son avertissement ; un roster protégé ne permet pas de déclarer le compagnon prêt par défaut.

Cette lecture ne modifie aucun registre et n’écrit aucune sauvegarde. Les faits de rite et de perte restent conservés après export/import. Les conditions de clôture de la vie et d’ouverture de la succession restent celles de V6. Le [rapport de mémoire V8](../qa/life-paths-v8-20261210/life-memory/README.md) décrit les preuves utilisées, les anciennes archives et les cas protégés.

## Des libellés accordés au comportement

Le panneau de chronologie ne présente plus la position historique conservée comme un nombre de reçus réellement identifiés. Il indique :

> L’époque déjà vécue est conservée. Seule une nouvelle arrivée confirmée peut faire avancer cette chronologie.

À une arrivée du seuil d’un compagnon, l’avertissement précise :

> Dernier voyage possible : la prochaine arrivée interstellaire confirmée déclenchera sa sortie.

Le joueur peut ainsi distinguer l’engagement d’une route de l’arrivée qui déclenche réellement le départ. Ces deux changements de texte ne modifient ni les commandes ni les seuils. Dans le dossier de vie, **« Étape du parcours »** remplace également **« Temps de vie »**, pour décrire la carrière sans lui attribuer un âge biologique. Sources : [panneau de chronologie](../../app/game/GalacticChronologyPanelV1.tsx) et [rapport de mémoire](../qa/life-paths-v8-20261210/life-memory/README.md).

## Limites de cette tranche

La V8 n’ajoute pas de vieillissement biologique continu, d’âge déduit du rang ou de nouvelle règle de durée de vie yautja. Les seuils de voyage restent des paramètres proposés pour cette campagne. Elle ne crée aucun sprite, aucune texture, aucune nouvelle animation ni certification artistique supplémentaire.

**BB-E2, « La dernière traque », reste non jouable.** L’arc du prototype Warp volé et le duel terminal ne fournissent pas encore le parcours et le résultat nécessaires. La poursuite Enforcer existante prévoit fuite, capture ou reddition ; elle ne constitue pas ce duel mortel. Il reste à relier l’entrée narrative, le combat, sa persistance, la clôture de la chronique et les dispositions d’héritage, notamment l’absence de transmission du masque et de l’arme. Le [diagnostic BB-E2](../qa/life-paths-v8-20261210/bad-blood-e2-scope.md) détaille ces contrats. Le calendrier et le dossier ne rendent pas cette fin accessible.

Les recettes de mémoire admettent certaines conditions de départ et d’extraction pour vérifier les gestes, les reçus et leur conservation. Elles ne constituent pas une vie complète jouée depuis la création du chasseur, ni une traversée intégrale de toutes les cartes. Le [rapport de mémoire](../qa/life-paths-v8-20261210/life-memory/README.md) distingue ces conditions des actes réellement exécutés.

## Qualification

Point d’entrée des preuves de cette tranche : [qualification V8](../qa/life-paths-v8-20261210/qualification.md).

Les rapports du [calendrier](../qa/life-paths-v8-20261210/chronology-arrivals-v8.md), de la [mémoire](../qa/life-paths-v8-20261210/life-memory/README.md) et du [périmètre BB-E2](../qa/life-paths-v8-20261210/bad-blood-e2-scope.md) conservent leurs observations et leurs limites propres. Ils permettent de distinguer la progression jouable, les écritures de campagne et la présentation des faits dans les panneaux.
