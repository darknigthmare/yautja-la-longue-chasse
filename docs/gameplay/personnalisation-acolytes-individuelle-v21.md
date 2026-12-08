# V21 — Personnalisation individuelle des Acolytes Yautja

**Projet : Yautja — La Longue Chasse** · **8 décembre 2026** · **branche de travail empilée sur PR #269**.
**Statut :** première personnalisation individuelle avec sauvegarde additive et rig réel ; **pas une refonte 1:1 de toutes les races, tenues, armes et biomasks**.

## 1. Intention et état des systèmes conservés

Le joueur dispose déjà de systèmes séparés : `hunterCustomizationV146` (avatar du joueur, gabarits et pièces), `companionResidence` (recrutement, quartiers, serment, loyauté et disponibilité), `planetInsertion` (triade et dégâts), `huntingHoundsV147` (identité/harnais V18), `mountsV153` (sellerie V19), `mobilityV1` (véhicules, modules et livery V20), `shipAppearance` (coques acquises V15), `residenceV149` (mobilier et objets uniques).

**V21 ne duplique pas ces propriétaires et n'ajoute pas un deuxième Acolyte.** Le nouveau propriétaire de tenues est l'extension facultative `companionResidence.wardrobesV21`, strictement vérifiée par son `ownerCreatedAt` et sa `revision`. C'est une personnalisation d'individu connu de la campagne, pas un droit de recrutement ni une nouvelle race.

## 2. Personnages concernés

**Personnalisables :** Acolytes originaux Saar-Kesh et Vrakh-Sen (`cadet-sable`, `cadet-cendre`), champions originaux `serpent-vanguard` et `cinder-warden`, héritiers originaux ayant une fiche `knownYoungBloodCompanionsV1` marquée `original-*`. Tous doivent être **réellement recrutés et avoir un quartier physiquement installé**.

**Apparence protégée :** invités historiques et personnages encore vivants dans leur continuité, y compris les apparitions PHG/AVP et les homologues des films. Ils restent soumis à leur calendrier et à leur identité ; ils ne changent pas de peau, de biomask, d'armes ni de morphologie par le vestiaire V21. Une alliance temporaire n'implique pas que le joueur possède une personne.

La possession d'un masque de film, le rang ou le droit d'un clan ne sont **jamais** implicitement acquis avec une coiffure.

## 3. Quatre composants personnels déjà rendus par le rig

| Composant | Choix V21 | Effet de gameplay |
| --- | --- | --- |
| Coiffure dreadlocks | classique / cerclée / tressée / vétéran / ancienne / temple / Feral / chasseuse | Variation visuelle, rig Yautja existant |
| Teinte dreadlocks | obsidienne / terre sombre / cendres | Pigment, aucun ADN modifié |
| Teinte générale de l'armure | bronze / acier sombre / obsidienne | Peinture, pas une nouvelle plaque ou résistance |
| Couleur du laser de visée | ambre / cyan / rouge / violet / électrique | Couleur visuelle, aucun module ni cible garanti |

Quatre préréglages purement cosmétiques — **Bronze du clan**, **Traque nocturne**, **Cendres des Forges** et **Rites des dunes** — utilisent les mêmes paramètres, sans activer de nouveau statut de faction ni vendre une tenue. Les huit coiffures déjà prises en charge par le rig restent disponibles et la remise à l'origine conserve même les dreadlocks ancestrales/du Temple/Feral/chasseuse.

La vue préalable propose les **deux directions G/D**, et un commutateur d’inspection du visage **sans biomask**, qui ne déséquipe pas réellement le masque ni ne modifie la sauvegarde. Aucun nouvel asset facial n'est déclaré certifié 1:1. Les mêmes quatre propriétés sont appliquées aux rigs natifs des quartiers (et emplacements de soin) et aux assets individuels des chasseurs en triade. Les compagnons ont leurs propres banques de corps/armures/masques ; l'apparence du joueur **n'est pas réutilisée**.

Le jeu **fige une copie des tenues au montage d'une chasse** pour que la personnalisation ne transforme pas le partenaire pendant une simulation, un replay ou une reprise de checkpoint.

## 4. Transactions réelles et verrouillage

- Débloquer l'Acolyte avec une **nouvelle chasse liée et ses trois préparations**, puis un consentement et sa mise en réserve.
- Achever le réaménagement de l'**alcôve réelle sur la coque possédée**, avant toute personnalisation. Un permis ou un rang ne crée pas d'occupant.
- Le personnage doit être **vivant, disponible, non suspendu, non blessé, hors mission et hors travaux**.
- Pour sauvegarder les couleurs : se placer près de la vraie `appearance-forge` du navire personnel choisi, ou à l'`armurerie` du Clan Ship si son quartier y est réellement installé.
- La commande `set-wardrobe` emprunte **le même réducteur natif `actCompanionResidence`**, avec `expectedRevision` et propriétaire de campagne. La confirmation durable est prise en charge par `GameClient` et son writer existant, comme pour les autres actions de compagnon.
- Les changements purement identiques sont **idempotents**. Un changement de station/screen, de propriétaire, une donnée modifiée ou un vieux ordre dupliqué est refusé.

Chaque style est un petit objet JSON à quatre clés imposées et valeurs de listes déterministes. Aucun `localStorage` concurrent, aucun achat caché, aucune vente d'Acolyte, aucune mutation des PV/dégâts/cadence ou du grade n'est générée.

## 5. Héritage, continuité et loyauté

Les Acolytes **originaux** gardent leur apparence, leurs choix et leur équipement lorsqu'ils passent en réserve, changent de vaisseau ou poursuivent leurs chapitres de loyauté. Le système de loyauté en six chasses conserve ses reçus, son niveau de coopération gagné et sa sortie `pledged/independent`. Une coiffure n'altère ni ces reçus ni l'XP.

Un chasseur de film arrivé à la date connue de son départ ne peut pas être retenu ni ressuscité par le vestiaire. Un nouvel héritier du même clan est un **nouvel individu**, pas un clone à qui on attribue un masque, une arme ou une mémoire de combat en cadeau.

## 6. Statistiques, niveau et moyens d'acquisition

**État effectif :** pigments et dreadlocks sont cosmétique uniquement. Les PV, dommages, cooldowns et armures restent issus de `planetInsertion` et de la charge réellement équipée. Aucune valeur de combat n'est modifiée.

**Niveau conseillé :** le dressing V21 n'attribue **aucun niveau/XP** ; seuls les niveaux de coopération gagnés en loyauté fonctionnent, séparés du rang Yautja. Les variantes plus avancées (teintes de chaque plaque, scarifications, masques, augmentation prothétique) restent à équilibrer.

**Voies futures possibles :** teintures de clan achetées, pigment trouvé en biomes, récompense de rite, événement local, forge de métal, présent d'un mentor, relique authentique. Elles devront comporter un véritable fournisseur/interaction, reçus, provenance et restrictions factionnelles. Aucune de ces voies nouvelles n'est activée par la palette V21 actuelle.

## 7. Manquants explicites de la personnalisation profonde

| Fonctionnalité | État V21 | Suite indispensable |
| --- | --- | --- |
| 6 gabarits Yautja de référence, pièces d'armures du joueur | Existants côté avatar | Découpe 1:1 par personnage, vues dos/face et pivots QA |
| Apparence de chaque Acolyte original | Palette V21 jouable | Biomask, armure/soupière/plastron par slot et réels équipements |
| Visage non masqué et mandibules de toutes sources | Non intégré ici | Pivots anatomiques par morphologie, rig jaw/eye et animations |
| Quatre bras et prothèses | Non intégré ici | Géométrie, collision, bon nombre de mains et slots |
| Variation ADN des animaux | V18/19 accessoires, V1 pigments | Trait biologique par espèce, stat et hérédité prouvés |
| Véhicules / coques | V20 véhicules, V15 coques | Pièces mobiles, réacteurs détachés et coûts de craft/salvage |
| Clan Ships / maisons | Services, contrats, meubles V17 | Classes de coques, équipage, salles et objets 1:1 |
| The PIT et RTS | Non relié au dressing V21 | Synchronisation de rigs d'un même Acolyte sans clone de recrutement |

## 8. QA et intégration dans la PR

Fichiers :
- `systems/companionWardrobeV21.ts` : classes, palette, eligibility et normalisation stricte.
- `systems/companionResidence.ts` : état facultatif `wardrobesV21`, commande `set-wardrobe` avec propriétaire/révision/consentement, station et quartier réel.
- `CompanionWardrobePanelV21.tsx` / CSS : panneau responsive deux vues.
- `CompanionResidencePanel.tsx` : action déclenchée depuis le vrai registre, previews personnage et navigation du bord.
- `CompanionQuartersScene.tsx` : tenue individuelle conservée chez le compagnon.
- `HuntCanvas.tsx` et `GameClient.tsx` : propagées puis figées dans les sprites de chasse.
- `tests/companion-wardrobe-v21.test.mjs`, `tests/companion-residence.test.mjs` : sous-systèmes, interdiction de faux guests, sauvegarde/export, doubles commandes, stats inchangées.
- `.github/workflows/acolyte-wardrobe-v21.yml` : CI Node/ESLint/Next typecheck sur la branche V21.

**Cette branche est volontairement empilée sur la PR #269, pour ne pas écraser les autres développements simultanés.** Une PR de V21 cible la branche #269 ; elle doit être intégrée une fois la CI et la résolution de conflits confirmées. Ni publication Vercel ni nouvel art 1:1 certifié avant les contrôles correspondants.
