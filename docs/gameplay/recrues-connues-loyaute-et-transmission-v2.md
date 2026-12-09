# Personnages de franchise connus — Recrutement rare, transmission et loyauté V2

> **Statut : dossier de conception complémentaire, aucune recrue canonique vivante ajoutée au jeu par ce fichier.** Le nom d'une figurine, d'un skin PHG ou d'une entrée de roster ne suffit pas à affirmer une présence vivante en 2026 ou une parenté.

## 1. Deux cas clairement distincts

### A. Le personnage **connu et vivant dans la continuité retenue**

Lorsque la source exacte atteste que le personnage historique est vivant **à l'époque d'un événement** et que le scénario autorise sa présence et sa volonté de servir, il peut être :
1. **Compagnon permanent rare**, avec pacte précis, identité, équipement, rang et 6 missions de loyauté individualisées ;
2. **Allié d'une série de missions**, qui conserve autonomie, vaisseau, clan et poste d'origine ;
3. **Mentor ou conseiller d'exception**, sans descendre de son rang ni devenir un Youngling sous les ordres du joueur ;
4. **Rival temporairement coopératif**, relation de respect mutuel sans fidélité inconditionnelle ;
5. **Commandant / donneur de mission**, jamais une unité simplement achetable.

**Un Elder ou chef connu ne devient pas Acolyte** ; le terme « mission de loyauté » désigne son arc personnel et le lien au joueur, pas une régression de son statut.

**Contrôle préalable** : état vivant attesté dans sa dernière apparition de la continuité, période dans laquelle le jeu le rencontre, statut après cette scène (inconnu si non sourcé), déplacements plausibles, motivation, clan, passé, rivalités, relation à l'honneur, voix/armes/rig, source/édition. Un personnage vivant **en 1990** n'est pas automatiquement vivant **dans une campagne située des décennies plus tard**.

### B. Le personnage connu est **mort dans sa continuité**

Son récit reste intact. Le jeu peut introduire **un héritier original** : membre du même clan, frère d'armes, ancien apprenti, porte-serment, descendant **si source ou fiction originale clairement signalée**. Cet héritier peut devenir recrue rare, mais obtient une personnalité et des missions propres : vengeance, dette, protection des proches, récupération du masque, rite, choix de reconnaître l'adversaire qui a vaincu le défunt.

**Pas de pseudo-résurrection par copie du sprite et du nom**. On peut réutiliser matériel de tradition/techniques comme ressemblance raisonnable, mais le nouveau venu doit être physiquement et narrativement identifiable. Si le personnage d'origine n'a pas de clan établi, inventer **un lien original explicite**, pas annoncer « frère canonique ».

## 2. Source multi-média et degré de fiabilité

| Source d'origine | Ce qu'elle peut confirmer | Ce qu'elle **ne** confirme pas par défaut |
| --- | --- | --- |
| Films et séries | Apparence et équipement vus, actes et sort lors de la scène, dialogue, relation montrée | Filiation des personnages non montrés, avenir après le dernier plan |
| Comics et romans | Biographie et relations expressément écrites, événements de cette continuité | Fusion automatique avec une chronologie contradictoire du film |
| Jeu vidéo / PHG | Kit, personnage jouable, règles et description de la version concernée | Que chaque skin est un être distinct, vivant à date fixe |
| NECA / merchandising | Référence de forme, masque, peinture, accessoires et éventuellement texte officiel | Qu'une silhouette issue d'une gamme commerciale soit forcément un membre canonique connu d'un clan |
| Bible originale du jeu | Défis, événements de la campagne, rangs et conditions de recrutement du jeu | Attributions à la franchise officielle non présentes dans la source originale |

**Règle d'implémentation** : `existingLicensedCharacterId` est une identité unique de source ; `runtimeCandidateId` doit être lié à une fiche de survie/continuité validée ; `heirOfCharacterId` indique un **autre individu**. Une entrée `assetPresetId` n'est jamais suffisante pour générer un `recruitmentReceipt`.

## 3. Fiche enrichie de personnage connu

La fiche de production doit porter les champs :
- **Faits sourcés** : `canonicalCharacterId`, œuvres/édition, `lastKnownStatusAtSourceTime`, `sourceSceneOrPage`, `continuityId`, `clanAffiliation`, `rank`, `canonicalRelationships`, `knownWeapons`, `sourceUrlOrCitation`.
- **Hypothèses de jeu** : `inGameTimeContext`, `locationProposal`, `reasonToEncounterPlayer`, `typeOfPartnership`, `loreAdaptationStatement`, `historicalFactsProtected`.
- **Gates de recrutement** : `minimumPlayerRank`, `requiredQuestIds`, `mustHaveTribunalAccess`, `requiresMandateOrNetwork`, `consentSceneId`, `temporaryDurationOrUniqueLease`, `originalSourceProofId`.
- **Identité gameplay** : `instanceId`, `bodyTemplateId`, `rigVersion`, `biomaskId`, `loadoutIds`, `faction`, `availability`, `costOrServiceAgreement`, `assignedHome`, `duty`, `loyaltyArcId`.
- **Animation et son** : `expressionRig`, `mandibleRig`, `voiceProfile`, `cloakingStyle`, `eyeLensPattern`, `faceWithMaskAndWithout`, `weaponPivotProfiles` ; chaque champ réfère à des assets existants ou reste **missing**.
- **Épreuves spécifiques** : `arcStartTrigger`, six `personalQuestIds`, choix en S4/S5, conséquences et droit/absence de retour, dialogue de fin, apparition dans le Clan Ship et autres lieux.

## 4. Schéma de six missions de loyauté **à écrire sur mesure pour chaque personnage connu recruté**

Il ne s'agit pas de six événements génériques injectés dans n'importe quel personnage : chaque mission suit ce qu'il **veut réellement** et ce que sa source permet.

### S1 — Un nom, une dette, un serment

Le personnage demande au joueur d'effectuer une chasse ou une récupération **liée à son vécu**. Rencontre dans son vrai lieu, puis premier déploiement. À la fin, on sait pourquoi il veut collaborer ; aucune compétence rare offerte sans preuve.

### S2 — Le lieu où il doit revenir

Le joueur l'accompagne sur un lieu qui compte pour lui : anciennes routes de clan, cellule de chasse, temple, vaisseau ou bataille perdue. Exploration et confrontation à un rival, pas simple exposition. La mission peut être limitée au DLC ou à une époque donnée pour ne pas casser le canon.

### S3 — Le conflit qu'il cache

Une situation de combat révèle un secret, une faute passée, une peur, un serment ou une loyauté préexistante. Les choix ont des réactions précises. Aucun proche ne doit être inventé comme personnage canonique si la source ne le confirme.

### S4 — Le désaccord réel

Le joueur doit choisir entre demande personnelle et code/mandat/sécurité d'un allié. Exemple : respecter une proie digne, retirer une arme contaminée, ne pas déshonorer un duel, ne pas abandonner un novice. Le compagnon peut se retirer de l'équipe de façon temporaire et explicite, sans disparition aléatoire du registre.

### S5 — Une chasse qui lui appartient

Un vrai niveau avec une cible et des conséquences qui reflètent **ses capacités propres** : vétéran au combat de mêlée, éclaireur au repérage, Enforcer au mandat et à l'interception, spécialiste d'armes aux systèmes et soins. Avec blessure/mort possibles si les règles de ce mode l'autorisent.

### S6 — Sa décision, pas une vente

Le compagnon conclut son arc : serment partagé, allié autonome, rôle de mentor, pacte temporaire, séparation, confrontation ou retour à son clan. Le joueur peut obtenir un bonus de duo **seulement si** la personne est réellement assignée et en état. Une mission « accomplie » n'est pas obligatoirement une mission « loyauté gagnée ».

## 5. Exemples de dossiers **candidats à rechercher**, pas de personnages actuellement achetables

| Source candidate | Proposition de rôle | Blocage avant production |
| --- | --- | --- |
| Elder du Lost Tribe (« Greyback », *Predator 2*) | Conseiller/mentor rare dans une période où son statut vivant est prouvé | Rang, date de rencontre, pouvoir de décision et allégeance ; ne pas le rétrograder en Acolyte. |
| Chasseurs nommés de PHG | Compagnons spécialisés **seulement après examen du dossier d'identité**, sinon presets esthétiques | Skin/armure ≠ identité vivante ; chronologie et personnage derrière le skin à confirmer. |
| Chasseurs de comics encore présents dans leur série | Chasse/missions personnelles compatibles avec leur source | Ne pas déplacer gratuitement un protagoniste d'une continuité vers une autre. |
| Unité d'élite Enforcer nommée | Mission personnelle de devoir et preuve avant arrestation ; possible renfort temporaire | Droit de juridiction, mandat et survie dans la source, pas simple armure. |
| Yautja proche ou hériter d'un défunt du film | Acolyte/partenaire **original**, quête familiale ou rituelle | Personnage nouveau, lien source ou original avoué ; film du mort non réécrit. |
| Héros d'un DLC cinématographique | Recrutement limité au DLC ou partenaire de mission ; import dans hub si cohérent | Continuité, campagne, spoilers, nombre de vaisseaux et restrictions d'emploi. |

## 6. Personnalisation des personnages connus — identité préservée

Le joueur peut personnaliser la **configuration compatible** : armure, biomask, teintes, modules, armes, dreadlocks et ornements si personnage et source permettent cette liberté. Éviter de refaire une tête identique à un autre personnage ; l'identité reconnue conserve ses proportions et caractéristiques sources. Plusieurs presets : **aspect d'origine**, **équipement de service**, **tenue de chasse**. Remplacement de masque seulement après accord ou rite si l'objet est narrativement important.

Un personnage venant d'une figurine ou d'une publicité PHG dont les sources ne décrivent pas les faits peut inspirer **un original distinct**. Le jeu doit l'indiquer explicitement dans le codex plutôt que déclarer « ce Yautja est un personnage officiel en campagne ».

## 7. Intégrations avec Acolytes, compagnons et infrastructures

- **Quartier d'équipage** : installation selon `companionResidence` ; chef/mentor de passage peut refuser un poste permanent.
- **Journal des compagnons** : source historique, liens, état, six quêtes, derniers choix, accès possible, missions bloquées.
- **Bureau Enforcer** : preuve de mandat et de juridiction, pas uniforme ou accessoire.
- **Refuge Bad Blood** : pactes instables, interdictions du monde natal et réactions des PNJ honorables.
- **Honneur et Tribunal** : choix qui modifient relation/justice au travers des vrais registres.
- **Clan Wars / Outer Ops / Assaut** : ID unique déployable suivant restrictions ; pas une seconde copie parce qu'un combattant est aussi visible dans The PIT.
- **The PIT** : débloquer le roster et les mouvements de combat n'accorde pas automatiquement la loyauté de campagne ; séparer les deux profils.
- **Maison, musée, mausolée** : mémoire d'un chasseur, objets uniques transmis, exposition persistante, scènes de deuil.
- **Montures, chiens, véhicules et vaisseaux** : chaque compagnon peut avoir préférences, aptitudes et restrictions (soins du hound, siège dans le vaisseau, masse, conduite, équipement, haine des espaces clos). Une quête ne crée jamais une monture ou un véhicule par simple mention.

## 8. Production et QA attendues

Pour chaque compagnon connu : **une fiche historique vérifiée**, six missions vraiment jouables, au moins deux choix aux conséquences visibles, huit animations minimum liées à sa posture/son rig, dialogues/voix originaux, preuve de contrat, sauvegarde, retour, QA gameplay et artistique. Les quantités artistiques sont des cibles de travail et non des actifs livrés.

**Aucune livraison canonique** ne peut être marquée `runtime` ou `certified-1:1` avant un test par version précise de la source, du modèle et du jeu. Document source : [Bible Acolytes et héritiers](acolytes-loyaute-heritage-narration-v2.md).
