# V19 — Héritiers et mémoire vivante des chasseurs disparus

**PR #269 — décembre 2026.** Complément au SYS-16 de la bible temporelle et au SYS-04 consacré à la loyauté et aux lignées. Ces deux bibles sur `main` définissent la chronologie persistante et l'indépendance des successeurs ; la PR reste ouverte en conflit avec `main`.

## Objectif narratif

Après le départ du Jungle Hunter (1987), du City Hunter (1997) ou de Scar, Celtic et Chopper (2004), l'héritier original ou le membre commémoratif d'une tribu cherche son propre nom et peut vouloir venger un clan. Il n'est ni le personnage mort ressuscité, ni un fils officiel inventé, ni la propriété du joueur. Deux joueurs qui n'ont pas eu la même relation avec l'historique ne doivent **pas** recevoir exactement le même faux récit.

**Cinq représentants originaux :** Vek'Thar, Rha'Vek, Kha'Rek, Tor'Kaal et Cha'Ruun.

## Tranche V19 réellement enregistrée

Le module `app/game/systems/historicalLegacyConnectionsV1.ts` dérive un témoignage **en lecture seule** de :
- la date de campagne réellement atteinte via les arrivées spatiales enregistrées ;
- l'identité de la source historique et la date de son film, sans années inventées pour Badlands ;
- un éventuel recrutement/contact de cet individu avant le film ;
- les choix d'adieux réellement enregistrés aux archives (`0/3`, `1/3`, `2/3` ou `3/3`) ;
- les chapitres de loyauté historiques existants, conservés dans le journal ;
- **la progression propre de l'héritier**, qui commence à zéro et n'hérite jamais de la progression du mort.

Quatre situations principales influencent les textes :

| Situation du joueur | Ce que sait le nouvel Yautja |
| --- | --- |
| Film non encore passé | Aucune mémoire posthume affichée, aucune rencontre d'héritier prématurée |
| Film passé sans rencontre historique | Récit de clan et pistes à vérifier ; le joueur n'affirme pas avoir rencontré personnellement le défunt |
| Film passé, joueur ayant connu le chasseur, adieux absents ou partiels | Témoin personnel possible mais **aucun** faux dernier entretien complet ; les choix réellement consignés sont visibles |
| Film passé avec trois adieux complets | Message de reconnaissance fondé sur les trois vrais choix persistés ; **pas** de récompense matérielle, d'XP ou de pouvoir hérité |

Le module n'écrit **aucun** état de sauvegarde. C'est l'autorité précédente `companionResidence` qui conserve les vrais reçus historiques. Les copies d'archives illégales, données futures et états de campagnes invalides ne produisent pas de témoignage.

Le panneau `app/game/CompanionResidencePanel.tsx` affiche cette relation seulement après la date de film correspondante : provenance du témoignage, nombre d'adieux, loyauté du défunt, propre loyauté de l'héritier, prochaine vraie quête personnelle si elle reste ouverte. Les personnages vivants Dark/Exalted ne sont pas classés en « héritiers de morts ».

## Enjeux de gameplay et limites

- La connaissance de l'histoire n'est **pas** une preuve de droit : les missions de chasse et les trois décisions de recrutement du nouvel Yautja restent obligatoires.
- Le rite d'adieux de la source peut enrichir des dialogues, mais ne donne **ni masque, ni smart-disc, ni plasma-caster, ni progression, ni rang** au nouvel arrivant.
- Le nouvel allié peut choisir `pledged` ou `independent` dans **sa** chaîne de six chasses, sans permettre une résurrection.
- Le témoin sans rencontre préalable n'a pas le droit de prononcer une réplique en tant qu'ancien compagnon du défunt.
- Les images actuellement montrées sont des rigs de secours ; il reste à produire les vrais personnages modulaires, voix, décors et cinématiques 1:1.

## Vérification et statut

Le test `tests/historical-legacy-connections-v19.test.mjs` examine les cinq dates, la mémoire inexistante avant le film, l'absence de témoignage personnel d'un joueur non lié, les archives partielles ou complètes, le rejet d'un reçu falsifié, l'indépendance de l'XP et des biens ainsi que l'affichage sur le panneau.

Le workflow `.github/workflows/yautja-historical-v13.yml` inclut désormais ces tests, la suite de résidence, le typecheck et les vérifications lint des modules. **Cela ne démontre pas à lui seul une exécution CI réussie.**

**Chantiers suivants :** jouer une véritable scène de vengeance et d'hommage avec le successeur physique, enquêtes/chasses en plusieurs phases et dialogues cinématiques, variations de clan, méfiance envers les Bad Blood, chef de clan et compagnons témoins ; créer les assets et animations modulaires requis ; raccorder les migrations de la bible à une horloge du monde qui compte aussi les durées des soins, réparations, opérations et quêtes, pas seulement les voyages ; synchroniser les classeurs Excel sans en modifier artificiellement les cellules.
