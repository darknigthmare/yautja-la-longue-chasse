# SYS-01 — Premier parcours réellement raccordé : repli physique (lot R1)
  
**Révision de code : 7 décembre 2026.** Ce document présente le périmètre de la PR ; il ne valide pas les assets ou toute la chasse complète.

## Fonctionnalité
Le menu de pause propose un **ordre de repli** distinct de « Abandonner la chasse ». Lorsque le chasseur est vivant, hors prélèvement actif, il peut rappeler son transport, revenir par les véritables secteurs à la balise, attendre son arrivée, rassembler les membres de la triade, monter dans le faisceau et repartir. Le parcours de victoire Apex préexistant est conservé.

L'ordre **ne termine pas la mission** : il passe en phase d'extraction et crée le même transport réel que la chasse victorieuse. Le danger et les ennemis restent actifs pendant la traversée. Une mission interrompue sans embarquement conserve l'ancienne politique d'abandon immédiat : **aucun chargement n'est livré**. La mort n'est pas une extraction.

## Conséquences
- Repli effectivement achevé : résultat `abandoned`, pas de victoire Apex, pas de déblocage de mission/rang ni de trophée Apex. Débrief spécifique.
- Prélèvements anatomiques **portés** au moment du décollage : seuls ceux-là rejoignent le dépôt ; les prélèvements laissés au sol n'y arrivent pas.
- Trophées secondaires **déjà prélevés** : rapatriés depuis leurs identités existantes ; les proies non récupérées restent sans récompense.
- Usure d'outils, blessures, observations et état des compagnons gardent leurs propres règles existantes.
- La remise de prélèvements et des trophées secondaires passe par l'unique règlement du résultat de mission avec contrôle de la tentative, et ne crée pas une seconde transaction.

## Sauvegarde et reprise
Le drapeau optionnel `retreatRequestedV1` est enregistré dans le checkpoint existant, restauré et contrôlé (extraction réelle, pas de trophée Apex, transport présent). Les anciennes sauvegardes n'ont pas ce drapeau. Le reçu `physicalExtractionV1` n'existe dans le résultat que si le transport est en état **complete**, avec chasseur vivant. Il n'est jamais attribué par le bouton de menu. Aucune nouvelle clé de sauvegarde autonome n'est introduite.

## Recettes à exécuter
- [ ] Départ en chasse, retour sans proie : le joueur marche jusqu'à l'extraction, attend, embarque, obtient `abandoned` avec `physicalExtractionV1: true`.
- [ ] Clic « Abandonner » direct : aucune prise livrée ni `physicalExtractionV1`.
- [ ] Repli avec au moins une prise secondaire et prélèvement porté : sauvegarde après retour, sans victoire Apex ni double attribution.
- [ ] Tenter un repli pendant un prélèvement : refuser et ne pas changer les phases.
- [ ] Tenter de replier après la mort : refuser.
- [ ] Sauvegarde du repli en cours et restauration : ne pas créer un second navire ou une seconde équipe.
- [ ] Reprise d'une vieille chasse : pas de nouveau mode d'extraction inventé sans commande explicite.
- [ ] Entrer au sas sans les compagnons : procédure existante de rassemblement ou ordre de départ sans eux.
- [ ] Vérifier en navigateur réel la collision, la trame visuelle, le son optionnel et la lecture du HUD sur manette/tactile.

**Reste ouvert sur SYS-01 :** fuite des proies entre régions/planètes, conservation d'une cible vivante hors écran, chasse rivale, observation différée de témoins et cinématiques spécifiques au repli. Aucun sprite inédit ou certification 1:1 dans ce lot.
