# The Isles — Infestation : place dans la chronologie, équipement, récompenses, salle

**Avenant du 13 décembre 2026 — proposition à valider.** Ce document propose l'entrée datée de la Bible pour le mode
« Infestation » de The Isles (réponse 46 du chantier 3) et décrit ce que le code de l'étape A apporte autour du mode :
équipement, sons, récompenses, salle. Rien ici ne modifie la Bible tant que l'utilisateur n'a pas validé la section 2.

Sources : [Mode The Isles](MODE_THE_ISLES_20261121.md) (époque : présent fixe, années 2020 ; le mode est sans effet sur la
campagne), [Bible, L-04 — La pyramide des Kainde Amedha](BIBLE_DE_CAMPAGNE.md), [Archipel, section 19.1](ISLES_ARCHIPEL_ZONES_20261128.md)
(modes des notes), [Multijoueur](ISLES_MULTIJOUEUR_20261129.md), [Culture yautja](culture-yautja/README.md).

Données : `app/game/data/islesInfestationKitV1.json`. Code : `app/game/isles/islesInfestationKitV1.ts`,
`islesInfestationAudioV1.ts`, `islesInfestationRewardsV1.ts`, `islesInfestationRoomV1.ts`, `islesInfestationKitChronologyV1.ts`.

## 1. Les trois places du mode (réponse 46)

| Place | Ce que c'est | Effet sur la campagne | Règle |
| --- | --- | --- | --- |
| (a) Mode à part | lancé depuis le menu de The Isles, sur une île au choix, avec ses réglages | aucun | `chronology.standalone` |
| (b) Arrivé une fois | le rite a été tenu une seule fois sur l'archipel : entrée datée ci-dessous | un drapeau posé une fois, `isles-infestation-rite` | `chronology.campaign` |
| (c) Événement rare | en chasse libre, un foyer peut apparaître une nuit | aucun | `chronology.freeHunt` |

Le mode à part se rejoue autant qu'on veut : il met en scène le rite, il n'ajoute pas de nouvelles dates. Seule l'entrée
(b) appartient à la chronologie.

## 2. Entrée proposée pour la Bible — « La Nuit du Semis »

**Validée telle quelle par l'utilisateur (décision relevée au lot V, 16 décembre 2026, Story ISLES-LOT-V)** : le jour, le
nom, le rang et l'absence d'année restent ceux ci-dessous ; l'île du rite reste au choix.

> **Nuit du Semis — 13 décembre, présent fixe (années 2020).** Le clan jouable tient une fois sur l'archipel le rite du
> Semis. Un engin semeur du clan, largué en capsule, roule sur une île et dépose des œufs sur sa route. Les chasseurs
> le suivent sans jamais le toucher et purgent tout ce qui naît de lui. L'île est purgée avant l'aube du dernier
> jour ; les autorités humaines parlent d'une épizootie et d'un exercice d'évacuation. Drapeau : `isles-infestation-rite`.

**Ce qui est fixé par cette entrée**

- **Une seule fois.** Le rite n'a lieu qu'une fois dans la campagne. Le drapeau, une fois posé, ferme l'entrée.
- **Date sans année.** L'époque de The Isles est un présent fixe : l'entrée donne un jour et un mois, pas d'année, comme
  le reste du mode. Si l'utilisateur veut une année, c'est le seul champ à remplir (`chronology.campaign.date.year`).
- **Après L-04.** Le rite demande le rang Blooded : un chasseur qui n'a pas reçu la marque à l'acide de la pyramide
  (L-04) n'est pas envoyé contre une ruche libre. L-04 reste l'épreuve de passage, dans une pyramide bâtie et fermée, avec
  une reine captive ; le Semis est une chasse rituelle d'adultes, à ciel ouvert, sur une île habitée. Les deux ne se
  confondent pas et le Semis ne donne aucun rang.
- **Coutume du clan jouable, et de lui seul.** Le rite du Semis, l'engin semeur et la règle « on le suit, on ne le touche
  pas » sont des créations de *La Longue Chasse*. Un autre clan peut les ignorer ou les réprouver.
- **Ce que le code du clan y impose.** Les enfants ne sont jamais des hôtes, jamais des cibles, jamais blessés. Un hôte
  pris peut être achevé (délivrance, sans perte d'honneur) ou sauvé au médikit (long, risqué, gros honneur). Les créatures
  sont des créations originales du projet : mêmes rôles et même cycle que dans la tradition du genre, formes propres au jeu.
- **Les ruches de la campagne ne sont pas touchées.** La reine captive de L-04 et le Quatza-Rij de L-02 et L-05 restent
  ce qu'ils sont ; aucune ruche de l'archipel ne survit à la Nuit du Semis.

**Points à valider par l'utilisateur**

1. Le jour (13 décembre) et l'absence d'année.
2. Le nom du rite (« le Semis ») et de sa nuit. Le module des créatures appelle l'engin « Semeur du clan » : les deux noms
   vont ensemble.
3. L'île où le rite a eu lieu dans la campagne : non fixée ici (le mode à part laisse le choix de l'île).
4. Le rang demandé (Blooded).
5. La section 19.1 de l'Archipel donnait le nom « Infestation » à un mode de survie par vagues des notes ; la réponse 2
   du chantier 3 donne ce nom à ce mode-ci. La section 19.1 est à mettre à jour à l'étape B.

## 3. L'événement rare en chasse libre — « Foyer d'infestation »

Règle en données (`chronology.freeHunt`), appliquée par `infestationFreeHuntRollV1` :

- au plus **un tirage par nuit** (de 22 h à 4 h ; les heures après minuit appartiennent à la nuit commencée la veille) ;
- le tirage vient de la graine du monde et du numéro de la nuit : il est le même pour tous les chasseurs d'une salle et
  recharger la partie ne le rejoue pas ;
- chance par nuit : 3 % ; pas avant 20 jours de chasse ; 30 jours au moins entre deux foyers ; réputation 3 au moins ;
- jamais pendant une mission, un cordon, un combat de boss ou en salle ; jamais sur Grayhaven ;
- c'est un **foyer**, pas le rite : une capsule, trois œufs, un seul passage de l'engin, pas de défaite par la résine.

Dans la fiction, un foyer est un reste : un œuf qu'un engin d'essai du clan a laissé. Il n'ajoute pas de date.

### 3.1 Ce qui est branché (lots I3 à I6, 15 décembre 2026, Stories ISLES-INFEST-I3 à I6)

- **Foyer conforme (I3)** : `infestationOutbreakStartV1`, `infestationOutbreakApplyV1` et `infestationOutbreakOverV1`
  (`islesInfestationKitChronologyV1.ts`) appliquent l'échelle `freeHunt.scale` : réserve de l'engin coupée aux œufs du
  foyer dès que la capsule quitte l'orbite ; une capsule et un passage (le cœur n'a qu'un engin, qui ne revient pas une
  fois parti ; une échelle sans capsule ni passage ne pond rien) ; pas de défaite par la résine (`resinDefeat: false`,
  lu par `checkOutcome` du cœur) ; à l'aube de sa nuit (`nightHours`), le foyer disparaît sans victoire ni défaite.
  Les bêtes que le foyer emporte comptent dans les populations (`ecosystemV1`, `ecosystemeV2`) ; les prises du mode à
  part n'y comptent jamais (ni ses mises à mort de faune, ni l'avance des jours) : `countsInEcosystem` des données.
- **Équipement (I4)** : le lance-braise ne se recharge plus partout ; il se recharge, et la forge répare lames et
  armure (`repairInfestationWearV1`), seulement au repaire (`atForge`, le même test que l'armurerie de terrain). Le
  vaisseau n'est pas une scène du mode : seule la forge d'un repaire compte. La résine qui retient un hôte vivant
  (cocon d'une ruche vivante) est marquée `holdsHost` et épargnée. Le HUD montre carburant, lame et armure en jauges, et
  dit quand la recharge a lieu.
- **Enfants (I5)** : une seule liste de mots, `exclusions.words.enfant` de `islesInfestationDnaV1.json`, lue par l'ADN et
  par la scène (`islesInfestationChildV1`, avec les drapeaux `child`/`minor` du monde vivant) ; la seconde liste de
  `islesInfestationPlayV1.json` est retirée. Un enfant près du chasseur est donné au lance-braise comme cible
  `protected` (jamais brûlé), n'entre jamais dans la partie, et l'hôte d'une salle refuse tout coup sur une cible
  `protected`.
- **Chronologie (I6)** : le premier rite du menu gagné par la purge (`campaign.qualifies`) pose `isles-infestation-rite`
  une fois dans le profil des Îles (`infestationCampaignFlagsV1`, champ additif) ; la chronologie de la campagne
  (`GalacticChronologyPanelV1.tsx`) lit ces drapeaux et montre l'entrée close. Le rang Blooded reste vérifié par la
  chronologie (sauvegarde de la campagne) : les Îles ne le voient pas. **Saison** : aucune règle du kit ni de ce document
  ne donne d'effet à la saison ; le foyer prend désormais la saison du monde (le mode à part garde celle choisie au
  menu) et la porte dans les réglages de la partie, prête pour une règle future.
- **Tests** : `tests/isles-infestation-kit-chronology-v1.test.mjs`, `-core-`, `-play-`, `-room-`, `-free-hunt-`.
- **Non fait** : pas de capture de la chronologie. Le HUD du foyer et sa fin à l'aube ont été capturés au lot V
  (`production/qa/evidence/isles-lot-v-20261216/`), qui ajoute aussi les crânes du foyer purgé pour le vaisseau et le
  carnet ([lot V](ISLES_LOT_V_INFESTATION_DUEL_20261216.md)).

## 4. Équipement du rite (réponse 44)

L'arsenal habituel de The Isles, plus trois règles propres au mode (`islesInfestationKitV1.ts`).

- **Sang acide.** Un coup de lame qui entame une créature ronge la lame ; à bout de bras, le sang ronge aussi l'armure,
  et sous un seuil il la traverse et blesse. Une lame rongée frappe moins fort ; ruinée, elle ne vaut presque plus rien.
  Le coup qui tue éclabousse le double. Les tirs à distance ne touchent pas le sang ; une arme lancée en prend la moitié.
  Les alliages du rite résistent : le fouet, la lance (combistick) et le disque presque entièrement, le shuriken bien.
  La forge d'un repaire ou du vaisseau répare.
- **Lance-braise.** Outil de feu à cône court (7 m), 24 secondes de flamme, rechargé au repaire. Il brûle la résine, les
  œufs, les nids, les parasites et les larves, peu les créatures adultes. La pluie le divise par deux. Il ne brûle jamais
  un hôte ni la résine qui en retient un : il faut d'abord le délivrer.
- **Pisteur d'infestation.** Mode du masque (masque porté, en état, non brouillé). Une impulsion toutes les 2,5 s, payée
  en énergie, relève : les œufs (en danger à moins de 6 m), les hôtes pris (emportés, collés, en gestation avec leur
  avancement), les pistes de moins de 90 s avec le sens de la marche, le bord de la résine. Portée réduite sous terre.
  Les créatures sont froides : presque rien en thermique, d'où l'utilité du pisteur.

Pour la mise en scène (chapitre culturel) : le pisteur est un filtre que le chasseur choisit ; dessiner séparément ce
que voit le joueur, ce que donne l'impulsion et ce que le chasseur en conclut.

## 5. Sons (réponse 48)

Tous produits par le code, sans fichier (`islesInfestationAudioV1.ts`, recettes dans `audio`) : sifflements, cliquetis,
alarme à deux tons de l'engin semeur, rumeur de la ruche (boucle) et ses gouttes, crissement avant le bond d'un parasite,
ouverture d'un œuf, acide sur le métal, impulsion du pisteur, flamme du lance-braise, cri de la reine. Le signal avant le
bond passe toujours, même sous d'autres sons. Chaque son a un sous-titre.

## 6. Récompenses (réponse 45)

- **Honneur selon les faits** : mise à mort par caste et rareté de la forme ; reine (moins si elle est prise pendant la
  mue) ; forme née d'un Yautja ; hôte sauvé au médikit ; ruche détruite, d'autant mieux payée qu'elle est jeune ;
  victoire ; le tout multiplié par la difficulté. Achever un hôte ne coûte ni ne rapporte.
- **Trophées** : un crâne par forme (une crête pour une reine), pour la salle des trophées du vaisseau. Un trophée a une
  provenance : le lieu de la prise est gardé.
- **Cosmétiques du rite**, gagnés sur la carrière : trois marques de sang (Marque du Semis, Trait de la Reine tombée,
  Sceau des Sept Reines), trois pièces d'armure (Épaulière de résine durcie, Plastron gravé à l'acide, Brassard du
  Délivreur), trois masques (Masque du Suiveur, Masque de la Ruche close, Masque au sang jumeau). Chacun nomme le fait
  qui le donne et qui le remet ou le trace.
- **Bestiaire** : la fiche d'une forme se révèle par paliers (silhouette, lignée, habitudes, maîtrise) en la voyant, en
  la pistant, en la tuant, en prenant son crâne. Revoir cent fois la même forme n'apprend rien de plus.

### 6.1 Ce qui est branché (lots I1 + I2, 15 décembre 2026, Story ISLES-INFESTATION-I1-I2)

- **Clôture du rite** (`app/game/isles/islesInfestationRiteV1.ts`, appelée par `IslesModeV1.tsx` quand la partie du
  mode à part se termine, victoire ou défaite) : `closeInfestationRunV1` est appelé ; l'honneur du rapport est crédité
  au profil des Îles (`yautja.isles.profile.v1`, `honor`) ; la carrière et les cosmétiques donnés vont dans
  `infestationCareerV1`. Une partie porte un identifiant (`runId`, gardé par sa sauvegarde) et n'est créditée qu'une
  fois (`infestationRitesClosedV1`, 32 dernières parties). Une partie abandonnée ou en cours ne crédite rien (elle reste
  sauvegardée). Le foyer de la chasse libre garde son propre crédit d'honneur, inchangé.
- **Trophées** : un par forme tuée pendant la partie (crâne ; crête pour une reine ; crâne du sang jumeau pour la forme
  née d'un Yautja — le registre garde le plus digne), ajoutés à `profile.trophies`, le stockage que la salle des
  trophées du vaisseau range (`islesHunterTrophyRoomV1`). Provenance : le nom de l'île du rite ; date : les secondes du
  monde. Leur honneur de plaque n'est pas recrédité (l'honneur vient du registre).
- **Salle** : seuls les faits du joueur local comptent, lus sur sa ligne du tableau de la salle (chaque fait y est
  attribué une fois par l'hôte) : créatures, reines, hôtes délivrés. Le tableau ne nomme pas les formes : une partie en
  salle ne donne pas de trophée.
- **Écran de fin** (`IslesInfestationPanelsV1.tsx`, `IslesInfestationRiteReportV1`) : lignes du registre (faits et
  honneur), sous-total × difficulté, honneur crédité, trophées et leur provenance, cosmétiques débloqués, fiches du
  bestiaire qui ont grandi depuis le début de la partie. Un rite déjà clos le dit et ne crédite rien.
- **Bestiaire** (`observeIslesInfestationBestiaryV1`) : pendant la partie, le Bio-mask note une forme vue
  (`watch.seenMeters`), pistée pisteur allumé (`watch.trackedMeters`), chaque créature une fois par partie, et chaque
  mort du registre du chasseur local ; le crâne est noté à la clôture. Profil : `infestationBestiaryV1`. Le **carnet du
  masque** s'ouvre dans le panneau Bio-mask (`IslesInfestationCarnetPanelV1`) : fiches connues d'abord, paliers
  silhouette, lignée, habitudes, maîtrise, faits notés, points manquants.
- **Cosmétiques** : les neuf parures sont dans l'armurerie existante (`IslesArmureriePanelV1`, section « Parures du
  rite d'Infestation »), chacune avec sa description et le fait qui la donne (« Reines abattues : 1 / 7 »). Une parure
  gagnée se porte ou se retire n'importe où (aucun avantage) ; le profil garde `infestationWornV1`, relu seulement pour
  une parure donnée par la carrière, et le panneau Bio-mask affiche les parures portées dans chaque mode des Îles.
- **Données** : `app/game/data/islesInfestationKitV1.json`, clé `rewards` (`bestiary.watch`, `bestiary.fieldLabels`,
  `bestiary.carnet`, `bestiary.parures`).
- **Tests** : `tests/isles-infestation-rite-v1.test.mjs`, `tests/isles-infestation-carnet-v1.test.mjs`,
  `tests/isles-infestation-parures-v1.test.mjs`.
- **Non fait** : les parures ne sont pas encore dessinées sur le modèle du chasseur ; pas de capture navigateur de
  l'écran de fin ni du carnet.

## 7. Salle (réponses 41 et 42)

- **Coopération et rivalité** : le classement de salle compte créatures tuées, reines et hôtes délivrés, chasseur par
  chasseur, avec le total commun. Un fait n'est compté qu'une fois.
- **Camp des créatures** : deux joueurs au plus dirigent une créature, l'un d'eux peut diriger la reine ; il reste
  toujours au moins un chasseur. L'hôte de la salle (le plus ancien présent) est la seule autorité : il accorde et
  reprend une créature, vérifie chaque intention et attribue les faits. Une cible protégée — un enfant, toujours — est
  refusée quelle que soit l'action.
