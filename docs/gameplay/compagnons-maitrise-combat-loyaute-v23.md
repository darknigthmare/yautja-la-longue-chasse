# V23 — Maîtrise réelle des compagnons en chasse (progression et loyauté)

**Yautja — La Longue Chasse** · branche de développement empilée sur PR #280 et #269.  
**Statut :** code de combat, projection de sauvegarde, UI quartiers et tests ajoutés. Les tests de la PR et la recette navigateur ne sont pas déclarés réussis avant publication des résultats CI.

## 1. Le manque corrigé

Les arcs de loyauté existaient déjà : six chasses de terrain réelles par compagnon, preuves de présence, score, scans, extraction et débrief, XP de coopération tirée des reçus, indépendance ou serment en fin d'arc. Dans le moteur de combat, seul un **serment achevé** donnait auparavant +2 dégâts à la frappe alliée ; les étapes intermédiaires ne changeaient pas les capacités du Yautja.

La V23 transforme l'effort **confirmé par le débrief** en une petite montée de maîtrise dans **le combat réel**, et non un titre d'interface. Elle réutilise les reçus de la campagne **sans inventer un deuxième compteur d'XP ou des compétences apprises fictivement**.

## 2. Barème de conception

| Épreuve accomplie et débrief confirmés | XP de coopération minimum vérifiés sur reçus acceptés | Bonus sur chaque frappe défensive du compagnon |
| --- | ---: | ---: |
| 0–1 ou XP insuffisants | — | +0 |
| ≥ 2 chapitres | 375 | +1 |
| ≥ 4 chapitres | 900 | +2 |
| 6 chapitres, fin de loyauté | 1 500 | +3 |
| Serment pledged déjà existant | 6 chapitres, choix personnel | **+2 supplémentaires** par mécanisme V1, **pas** recopiés dans la V23 |

**Maximum cumulable normal :** +3 maîtrise +2 serment = **+5 dégâts** sur la frappe d'un compagnon éligible. Un personnage indépendant ne reçoit pas de prime et ne réintègre pas automatiquement la triade. Les nombres sont un **équilibrage original du jeu**, non des statistiques officielles des œuvres.

Les reçus d'une chasse terminée mais **en attente de débrief** peuvent compter dans l'XP général déjà affichée, mais **ne comptent pas dans la maîtrise combat** jusqu'à validation de la décision aux archives. Un ancien chapitre rejoué n'accorde pas de deuxième bonus.

## 3. Conditions exactes d'activation

Le calcul est pur et ne modifie aucun registre. Le bonus est préparé pour la sortie par le vrai SaveGame :
- plan d'insertion valide **triade** ;
- deux partenaires réellement recrutés, disponibles, affectés à **la coque effectivement utilisée** ;
- membre vivant, accord actif, alcôve installée sur la coque et aucun réaménagement incompatible ;
- registre de résidence **validé**, preuves de progression mission et reçus personnels cohérents ;
- compagnon vraiment sélectionné dans les deux slots de la triade ;
- chasseur historique encore avant la mission de son film, sans faux retour après sa disparition ;
- loyauté différente de independent ; valeurs des six chasses confirmées.

Toute sauvegarde future, étrangère ou mal formée, tout contact qui n'est pas recruté, tout chasseur en soins ou disparu, tout vaisseau différent, tout prêt temporaire ou absence d'alcôve => **aucun bonus**.

La progression de la carrière du joueur (Young Blood/Blooded/Elite/Elder) et le rang propre du chasseur historique restent **intacts**. La maîtrise ne vend pas de nouvelle arme, ne transfère aucun masque, ne donne aucun droit de coque ou d'appartenance de clan. Un Elder ne devient pas Acolyte.

## 4. Architecture et fichiers

- app/game/systems/companionCooperationMathV23.ts : seuils uniques et validateur de bonus. Ce module **ne dépend pas** des sauvegardes ni du système social ; limite les coûts du bundle de combat.
- app/game/systems/companionCooperationCombatV23.ts : projection source-aware, vérifie les vrais registres, déduit XP/chapitres et renvoie seulement les deux compagnons éligibles.
- app/game/GameClient.tsx : passe les bonus calculés au HuntCanvas au **lancement de mission**, d'après le vrai SaveGame et sa coque.
- app/game/HuntCanvas.tsx : fige la sélection et les bonus pour toute la chasse. Les changements de costumes, d'archives ou d'un autre onglet ne réattribuent pas les statistiques au milieu d'une sortie.
- app/game/systems/huntInsertion.ts : ajoute seulement ce bonus plafonné à une frappe alliée réellement déclenchée contre un ennemi vivant et menaçant. Les règles existantes d'engagement, couverture, portée, visibilité, furtivité, extraction, pression, blessure et soin ne sont pas contournées.
- app/game/CompanionResidencePanel.tsx : affiche le nombre de débriefs confirmés et le gain de dégâts **potentiel**, différent des XP et du rang.

**Point important :** les PV maximum et leur validation de checkpoint ne changent pas. Les dégâts sont modifiés lors d'une vraie frappe ; la sauvegarde, les montures, le chien, le joueur, le véhicule et les modes The PIT/Clan Wars ne sont pas artificiellement affectés.

## 5. Recettes de test

La suite tests/companion-cooperation-combat-v23.test.mjs vérifie notamment :
1. Barème aux chapitres 0–6, seuils et plafonds, refus des valeurs négatives, infinies, décimales ou >3.
2. Pas de récompense au milieu du chapitre ni pendant un débrief manquant.
3. Recrutement de Saar-Kesh, véritables contrats et alcôves, six chasses avec extraction en triade, six décisions aux archives, persistance import/export.
4. Retour de mission sans mutation du SaveGame ; un XP n'est jamais crédité par l'ouverture d'un panneau.
5. Refus des droits de coque différents, équipes solo, soins, accords suspendus ou indépendant, identités/sauvegardes étrangères et reçus altérés.
6. Combinaison en combat **+3 +2** uniquement lors d'une frappe réellement possible, sans augmentation des PV ni contournement de la distance, ni multiplicateur injecté.
7. Le JSX/les composants et le moteur sont reliés au GameClient réel.

Ces tests restent à exécuter au SHA définitif, puis à compléter par une recette navigateur manette/clavier, reprises de checkpoint sur chasses longues et contrôle de performance.

## 6. Évolutions suivantes — non encore livrées

- **Techniques signatures** réellement animées pour Exalted (doubles lames), Dark (arsenal AVP), Wolf (équipements de nettoyage), Scar/Celtic/Chopper, et héritiers originaux avec leurs propres armes ; production V22 des pièces 1:1 avant activation.
- **Équipements à effets différents** (résistance thermique, perception, scan, récupération) : futurs forge/reçus par individu ; aucune nouvelle stat ne doit être simulée par un changement cosmétique.
- **Ordres de triade** suivre/tenir/contourner/protéger, avec IA, cooldowns et animations sourcées, équilibrés par rôle sans confondre rang, rareté et niveau.
- **Missions de loyauté cinématiques** (cartes dédiées, dialogues, choix de clan, VFX/SFX, cutscenes) : les chasses existantes sont des contrats sur cartes déjà présentes.
- **Horloge multi-épreuves** : les missions de rang à saut d'époque doivent présenter le vrai avertissement avant la dépense et le choix final. Aucun départ filmique n'est modifié par cette PR.
- **Tous les autres domaines** restent propriétaires de leurs systèmes : chiens V147/V18, montures V153/V19, véhicules V20/V21, vaisseaux V15, maison V149/V17, Clan Ship.

## 7. Conditions de livraison

- Lint, typecheck, tests V23 et régressions du moteur HuntCanvas/companionResidence sur le dernier SHA ;
- aucune perte d'XP ou de loyauté après fermeture/réouverture de la sauvegarde ;
- pas de changement dans les checkpoints existants, jamais de PV ou d'attaque surgonflés par des entrées invalides ;
- préserver la séparation historique film/héritier et les pactes réellement autorisés ;
- réconcilier la branche V21 des gardes-robes et V22 du registre d'art sans écraser leurs exports et sans fusion aveugle.

**Définition honnête :** V23 est une tranche de progression de combat effectivement branchée à la simulation ; les assets uniques, ses nouveaux gestes animés, les quêtes de loyauté inédites, le navigateur et la publication Vercel restent des chantiers séparés.
