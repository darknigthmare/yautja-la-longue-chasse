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
- Les planches transparentes ont deux colonnes. La vue gauche vient de la première colonne pour cinq familles et de la deuxième colonne pour Super Predator, dont les deux figures se regardent. Les rangées vont du gabarit le moins massif au plus massif. Chaque fiche publiée occupe un PNG RGBA de 300 × 400 pixels. Les pieds sont ancrés sur une ligne commune et les corps sont mis à l’échelle sans déformation. `export.py` permet de redécouper ces maîtres.

## Visages Feral et Super Predator

Pour le Feral, la référence de génération est le visage démasqué de la figurine Ultimate Feral Predator de NECA pour *Prey*. Le front est long, ocre et étroit, avec une marque médiane rouge et des crocs verticaux. Pour le Super Predator, la référence est le visage démasqué du Berserker de *Predators* sur la figurine Hot Toys MMS130. Elle permet de reprendre la crête striée, les mandibules rouges et les motifs contrastés de la peau. La tunique, la ceinture et les bandes de poignet/cheville dans les deux familles reprennent l’Unblooded V213. Chaque rangée et chaque sens sont dessinés dans la planche native. L’export affecte chaque vue à sa direction effective, sans symétrie du visage au montage.

Les deux maîtres `feral.png` et `super.png` ont chacun 1024 × 1536 pixels. Leurs SHA-256 sont respectivement `9c28d5896050d989398cd66b83e4d80a56d58e1a156022c6a4b35fe75dacf26c` et `716b7feb88a4600b3800457e56c9008fb95418facfbdac56108d08a78586941f`. Les images sont des interprétations illustrées de ces gabarits en tenue d’apprentissage. Les deux sculptures documentent la tête adulte.

[NECA, Ultimate Feral Predator](https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator) · [Hot Toys, Berserker Predator MMS130](https://www.hottoysph.com/checklist/hot-toys-mms-130-predators-berzerker/)
