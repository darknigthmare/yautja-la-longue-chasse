# SYS-01 R3 — Proie Apex persistante, fuite annoncée, dépouille à reprendre

**Révision de conception + code : 7 décembre 2026.** Lot pilote **partiel**, sans migration interplanétaire ni nouvel asset visuel certifié. Se rattache au [chapitre SYS-01](01-chasse-de-la-traque-au-trophee.md) et à [R1/R2 repli + mémoire](SYS01-REPLI-PHYSIQUE-R1.md).

## Périmètre effectivement raccordé au runtime

- Pour les **deux missions pilotes uniquement**, la cible Apex a une identité de continuité stable : **l'ID de son trophée de mission**, indépendant du numéro de tentative. Il ne s'agit pas d'un nouvel ennemi généré à chaque visite.
- Après une **rencontre réelle avec la cible non définitivement résolue**, y compris lorsque le chasseur échoue ou abandonne, le résultat peut conserver un état `wounded` (blessée), `escaped` (sortie de l'arène) ou `unclaimed` (morte, mais trophée non prélevé).
- La fiche persiste dans le **MissionProgress existant** : ID, numéro de tentative, état, ratio de santé, blessure anatomique, position relative dans l'arène, hauteur, nombre de fuites (max. 2), scan observé et horodatage. Elle est bornée, validée et liée à la mission. Les sauvegardes anciennes ne sont pas enrichies rétroactivement.
- Lors d'une **nouvelle tentative**, cette même cible est replacée dans le boss patrol corridor de son terrain, avec la blessure réelle et la position mémorisée (après fuite : nouvelle position plausible dans le même couloir). Les éléments de jeu l'affichent avec sa santé propre au niveau de difficulté actuel. Les scans et objectifs du nouveau parcours restent à effectuer.
- Une dépouille non réclamée **reste morte** lors de la reprise. Elle n'est rendue disponible au prélèvement qu'après le parcours de repérage et les objectifs de terrain réels. Aucun deuxième honneur de mise à mort n'est attribué.
- Une **victoire réelle** purge la fiche de suivi de proie ; une mission n'est pas complétée par un repli. La connaissance d'une ancienne chasse ne délivre pas de rang, de nouveau troc, de récompense ou de droit sur un autre système.
- Le briefing affiche la dernière trace disponible sans injecter de texte de date technique ou divulguer les espèces inconnues aux autres planètes.

## Fuite active — pilotes volontaires, pas universels

La règle de fuite **et la continuité d'un corps non prélevé** sont volontairement limitées à deux cibles dont le comportement et la mise en scène ont été évalués. Pour les six autres Apex, l'enregistrement de la proie d'une tentative à l'autre n'est **pas activé** tant que les mécanismes de sanctuaire, de purge, de boss géant ou de duel n'ont pas été réconciliés :

| Cible | Condition de départ | Télégraphie | Fuite |
| --- | --- | --- | --- |
| Commandante Vey, jungle | santé ≤ 22 % puis nouveau dégât subi | 2,2 secondes | course vers la limite de l'arène ; peut être interceptée |
| Cryostalker, glace | santé ≤ 29 % puis nouveau dégât subi | 2,5 secondes | recul vers son secteur de tanière ; peut être intercepté |

Après une première fuite, le seuil est plus bas (moins 7,5 points de pourcentage). Après deux fuites, il ne se redéclenche plus automatiquement pour ce même individu. Ce réglage maintient un affrontement achevable sans rendre la proie immortelle ou sans cesse fuyante. Les cinématiques de terrain, les boss fixes, Bad Blood et le Gardien conservent leurs mécaniques existantes.

La progression de fuite passe par des **frames simulées** : avertissement, course, sortie physique de la zone de patrouille. La victime peut être blessée/abattue avant la sortie. Si elle atteint sa limite, le jeu passe en extraction avec le transport réel et conserve un état de fuite seulement après le retour de l'équipe.

## États et restrictions de la continuité

- **Jamais de duplication :** la cible a un seul ID, elle ne réapparaît pas sur deux cartes ou sur une planète inventée.
- **Aucune résurrection d'une dépouille non réclamée :** même si la chasse n'a pas été validée, elle reste morte si la proie a été vaincue et que le chasseur est physiquement rentré.
- **Aucun transport fictif :** une fuite en arène ne devient pas automatiquement un voyage spatial, un enlèvement ou un refuge sur une autre planète.
- **Aucune trace inventée :** si la cible n'a pas été rencontrée ou blessée, aucun dossier nouveau n'est créé. Une vraie blessure, une vraie fuite ou une vraie mort de la cible reste un fait du monde même si le joueur abandonne ou échoue ; **cela ne rapporte jamais un trophée ni une cargaison sans extraction**.
- **Exclusion des niveaux hébergés personnalisés :** le pilote s'applique aux missions natives de campagne, pas aux copies de boss utilisées dans d'autres modes.
- **Checkpoint unique :** `preyFlightV1`, `preyEscapeCountV1` et le nouveau-contact sont stockés dans le checkpoint existant avec validation stricte. Un retour navigateur ne redéclenche pas une fuite déjà accomplie.
- **Altérations d'art :** les silhouettes, rigs et VFX déjà raccordés demeurent tels quels ; aucune nouvelle animation 1:1, aucune nouvelle tête/sprite ou cutscene n'est revendiquée.

## Critères d'acceptation prévus

- [ ] R3-A : cible blessée puis retour physique (ou échec) → santé et position conservées à la nouvelle tentative.
- [ ] R3-B : un boss jamais rencontré ne devient pas un souvenir de chasse.
- [ ] R3-C : Vey/Cryostalker avertissent, courent réellement puis quittent l'arène, sans mission validée.
- [ ] R3-D : tirer pendant la fuite peut encore vaincre l'Apex ; l'issue de trophée reste possible.
- [ ] R3-E : après deux fuites du même individu, la mécanique ne crée pas une boucle sans fin.
- [ ] R3-F : dépouille non prélevée reste morte même après l’échec du chasseur ; rituel relancé avec ses prérequis, sans deuxième kill ni butin fictif.
- [ ] R3-G : ancienne sauvegarde et sauvegarde restaurée ne créent pas de proie/individus ni récompenses gratuites.
- [ ] R3-H : un résultat de succès efface la trace de chasse inachevée.
- [ ] R3-I : fiche d'une autre mission, tentative future, date mal formée ou données incohérentes refusées à la normalisation.
- [ ] R3-J : parcours navigateur visuel/manette/tactile, performances, contrôles et issue des compagnons revus.

Les tests natifs et unitaires sont dans `tests/hunt-prey-continuity-r3.test.mjs`, à qualifier sur la branche et le SHA exacts. L'exécution de tests sur source n'atteste pas l'aspect visuel ou les performances réelles.

## Première extension R4

[Le lot R4](SYS01-POURSUITE-INTERSECTEURS-R4.md) étend **uniquement Vey** à une liaison à pied réellement écrite dans `worldScreens`, en partageant le même runtime et les véritables empreintes, sans présumer de l'aptitude des autres espèces à ces passages. Ses recettes de navigateur et intégration sont encore à qualifier.

## Manquants au-delà de R3

**R4 — mobilité interrégionale** : créer des routes réellement traversées entre les régions avec poursuite continue, empreintes et régime de cachettes.

**R5 — interplanétaire** : établir disponibilité de véhicule/navire pour la cible, son équipage, son itinéraire, l'horloge de monde, l'opération de poursuite et le rapatriement éventuel. Une coordonnée de galaxie ou une rumeur ne suffit pas à certifier un déplacement.

**R6 — témoins, rivaux et lignées** : mémoires d'IA, revendication de trophée, rumeurs vérifiables, factions et contentieux du clan.

**R7 — qualité finale** : animations de fuite par espèce, réactions à la blessure, cinématiques, vraie trace au sol, VFX/SFX, QA de chaque perspective et intégration du tableau de chasse après jugement.
