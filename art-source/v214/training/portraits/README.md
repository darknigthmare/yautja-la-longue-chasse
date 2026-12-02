# Identités jouables et portraits d’apprentissage

La forge conserve le corps dans `HunterAppearance.bodyMorphId` et la corpulence dans `bodyBuildIdV180`. Les six corps acceptent ensemble dix-sept combinaisons. En l’absence de corpulence valide, la forge affiche « Athlétique ». Les origines narratives, la peau, les cicatrices, les têtes, les ornements et les pièces d’équipement disposent de sélecteurs séparés. Les portraits portent la tenue commune d’apprentissage.

| Corps de la forge | Corpulences |
| --- | --- |
| Classique, Feral, Chasseresse et Ancien | Sec / pisteur, Athlétique, Puissant |
| Super Predator | Athlétique, Puissant, Colosse |
| Jeune sang | Sec / pisteur, Athlétique |

Les six voies du classeur sont O1 « Rejeté du clan », O2 « Héritier du masque », O3 « Porteur des derniers noms », O4 « Nom entaché », O5 « Dette envers l’Étranger » et O6 « La Longue Chasse ». Elles décrivent le parcours du personnage.

## Corps enregistrés selon la source

Chaque colonne reproduit la correspondance que le sélecteur écrit en sauvegarde. Le preset Bionic Predator installe ainsi le corps Super Predator, tandis que la fiche morphologique Bionic installe le corps Classique. Cet inventaire documente le classement du jeu. Les fiches de figurines et de costumes gardent leur catégorie d’origine. Les corps Jeune sang et Ancien représentent des gabarits d’âge, et Chasseresse le gabarit féminin.

| Corps | 53 presets de la forge | 19 fiches morphologiques V185/V186 | 34 références PHG V177 |
| --- | --- | --- | --- |
| Classique | Jungle Hunter · City Hunter · Boar Predator · Lost Predator / Borg · Snake Predator · Warrior Predator · Guardian Predator · Scout Predator · Stalker Predator · Wolf · Bull Predator · Bonegrill Predator · Classic / Captive Predator · Fugitive Predator · Emissary Predator 1 · Emissary Predator 2 · Feudal Japan Hunter · Captive Yautja — individu sans nom officiel · Kwei · Scarface · Alpha Predator · Samurai Predator · Broken Tusk / Dachande · Bad Blood | Classique / Jungle Hunter · Alpha / Premier Chasseur · Spiked Tail · Hornhead · Stalker · Ghost · Viper · Bionic · Broken Tusk · Hive Wars · Lava Planet · Cracked Tusk · Wasp Predator · Armored Lost | Hunter masculin · Jungle Hunter ’87 · City Hunter ’97 · Samurai · Pirate · Exiled · Captured · Emissary |
| Super Predator | Berserker / Mr. Black · Falconer · Tracker · Assassin / Upgrade Predator · Viking Segment Hunter · Arena Guard — archétype collectif · Stone Heart · Bionic Predator · Enforcer Predator | Super Predator / Berserker · Nightstorm · Clan Leader · Stone Heart | Berserker masculin · Viking · Mr. Black · Bionic · Celtic · Gladiator · Jotun / Grendel |
| Feral | Feral Predator · Predator Pilot | Feral / Prey | Feral |
| Chasseresse | Valkyrie Predator · Cleopatra Predator · Witch Predator · Big Mama · Hashori | — | Hunter féminin · Scout féminin · Berserker féminin · Valkyrie · Cleopatra · Amazon · Exalted · Witch |
| Jeune sang | Scar · Celtic · Chopper · Ancient Warrior · Temple Guard · Youngblood Predator · Dek | — | Scout masculin · Falconer · Scar · Chopper · Oni |
| Ancien | Greyback · Shaman · AVP Elder · Warlord Predator · Njohrr — père de Dek · Ahab | — | Elder / Greyback · Alpha Predator · Wolf · Anubis · Father |

Les références de classement figurent dans `hunterLore.ts`, `hunterCustomizationV180.ts`, `hunterMorphologyProfilesV185.ts`, `hunterMorphologyProfilesV186.ts` et `phgCustomizationReferencesV177.ts`.

## Sources graphiques du projet

- La scène V47 fournit une plaque du joueur, `public/game/prologue/v47/unblooded-player.png`. Les deux planches d’action V48 se trouvent sous `public/game/youth/v48/unblooded-{left,right}.png`. Les manifestes `nurseryArtManifest.ts` et `youthArtManifest.ts` indiquent les actions.
- V74 fournit seize images du jeune Unblooded de la cité, avec huit orientations et deux pas dans `public/game/homeworld/v74/youth/`.
- Le catalogue `app/game/data/recentSpriteLibraryV85.json` identifie dix-huit entrées préférées au rôle exact `unblooded`. Les groupes sont `alpha`, `augmentes-assassin`, `bionic`, `city-hunter`, `feral`, `four-armed`, `grendel-kok`, `hornhead`, `human-accepted`, `kaal-or`, `oni-kok`, `pilot-kok`, `saar-keth`, `sha-rhess`, `spiked-tail`, `super-predators`, `ul-khar` et `vaal-tir`. Le groupe humain est un PNJ. Le catalogue conserve l’origine, l’empreinte et le statut de vérification de chaque pose statique.
- La tenue de référence vient de l’Unblooded du pack terrestre V213, `art-source/v213/pack/unblooded.png`. Le jeu fournit les silhouettes des corps de la forge et ses références de visages. Les portraits V214 sont des illustrations originales de ces gabarits.
- Les planches transparentes ont deux colonnes, gauche puis droite. Les rangées vont du gabarit le moins massif au plus massif. Chaque fiche publiée occupe un PNG RGBA de 300 × 400 pixels. Les pieds sont ancrés sur une ligne commune et les corps sont mis à l’échelle sans déformation. `export.py` permet de redécouper ces maîtres.

## Montage des visages démasqués

Les six Féraux conservent les six corps de la première planche dans `inputs/feral-bodies.png`. Pour le Super Predator, les corps de base sont la deuxième rangée Ancien, la troisième rangée Classique et la troisième rangée Ancien. Leur élargissement progressif reprend la proportion du gabarit Super de l’établi. La peau suit les rouges bruns du champion Berserker du jeu. Le champ de variation agit sur le thorax et garde les pieds sur la même ligne. Cette construction fournit trois corpulences de jeu en tenue d’apprentissage.

La tête employée dans les deux familles est le sprite démasqué V62 du jeu. Sa vue native regarde vers la droite. La vue gauche adapte cette pièce anatomique par symétrie sur un corps déjà dessiné vers la gauche. Les corps, les bras et les pans de tunique possèdent leurs deux dessins indépendants. Aucune vue gauche de la tête démasquée de ces deux personnages n’a été retrouvée dans les références V62 et V3. La planche donne une interprétation de jeu de leur visage et de leur jeunesse.

La découpe garde les dreadlocks du corps et raccorde la pièce au cou. Les portraits de chaque famille sont réunis en deux colonnes, dans l’ordre des corpulences de la forge. Pour reprendre ces deux montages, exécuter d’abord `python compose.py`, puis `python export.py`. Les maîtres publiés permettent aussi de réexporter directement les portraits.

| Pièce ou référence de proportions | SHA-256 |
| --- | --- |
| `public/game/sprites/v62/heads/super-head.png` | `8d6009d77cbd860a67b2adec2864c15b0ad998aa15cd9034284091b603f399d9` |
| `public/game/sprites/v62/heads/feral-head.png` | `98e248ad3fce6d6157f8b0d79593dbe822dd9b09652eff84cb6ba3527852ec0c` |
| `art-source/v23/pit/sources/berserker-key-art.png` | `2f70ce65f76b095c4059922c8b535e147c739f994e7e617226d27d9cb09de4db` |
| `public/game/assets/v3/actors/yautja/hunter/body/super/full.webp` | `c242872bcbac1703d13e067638d329dd645f3d3cdf409c0bbadeab233671d419` |
| `public/game/assets/v3/actors/yautja/hunter/body/classic/full.webp` | `82805f7c868f82cc619ca35217add18062911b541dd0882f9cd25ac5a56f751d` |
