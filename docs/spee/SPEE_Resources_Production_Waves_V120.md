# SPEE V18 — Ressources, industrie et forge
100 concepts originaux, 10 familles, 100 prompts candidats hors index 202. Noms et usages provisoires, rapprochement Base non effectué. Pas de remplacement des matériaux officiels.

## Minerais métalliques — gisement rocheux
Veyrite, Korrfer, Dromium, Sarnite, Tavral, Mekron, Arkhium, Ruvetal, Khevrite, Orral.

## Cristaux — veine cristalline
Nysscrist, Saelquartz, Qelprisme, Vhalite, Nexlume, Ekragem, Auralithine, Syrcrist, Kalprisme, Hessgem.

## Roches et céramiques — affleurement
Drevbas, Torceram, Veshstone, Myrslate, Kaalrock, Urdgran, Oryncal, Phaestone, Threxclay, Ivraceram.

## Composites fictifs — atelier
Griffal, Veilmesh, Korrplate, Sarnweave, Dromlam, Nexshell, Tavflex, Arkhbond, Vyrskin, Mekframe.

## Ressources énergétiques fictives — collecteur ou dépôt
Aurcell, Veyrflux, Nexcharge, Saelpulse, Kaalcore, Drevheat, Syrstore, Oryncell, Hesswind, Vhalflux.

## Ressources organiques — récolte autorisée
Myrfiber, Elasap, Nyssfilm, Tavwool, Qelgel, Kalfiber, Ruvafeather, Veshshell, Orynweave, Serapulp.

## Ressources aquatiques — collecte aquatique
Qelsalt, Orynbrine, Vhalmud, Ivragel, Ureclay, Phaesand, Mhorstone, Saelkelp, Qelcarbonate, Nysssed.

## Ressources atmosphériques — collecteur fictif
Aurmist, Hesscond, Nexvapor, Veyrcloud, Syrfrost, Drevcond, Kaalair, Orrmist, Aevcond, Ruvafog.

## Matériaux de récupération — épave ou recyclage
Dockalloy, Hullscrap, Circuitreclaim, Glassreclaim, Sealreclaim, Cablelot, Panelreclaim, Bearinglot, Ceramreclaim, Frameoffcut.

## Matériaux de forge Yautja originaux — forge fictive
Griffe-Noire, Bronze-Voile, Os-Lune, Trame-Clan, Plaque-Rite, Fil-Chasse, Verre-Masque, Nacre-Trophée, Cuirasse-Astre, Sceau-Héritage.

## Pilotes
001 Veyrite, 011 Nysscrist, 021 Drevbas, 031 Griffal, 041 Aurcell, 051 Myrfiber, 061 Qelsalt, 071 Aurmist, 081 Dockalloy, 091 Griffe-Noire. 90 extensions.
## Technique
ResourceId, DepositId, BatchId, RecipeId, JobId, ReceiptId; unités explicites et conversions validées, génération déterministe par biome, épuisement et renouvellement selon profil, extraction/récolte autorisée, transport, raffinage abstrait, forge, recyclage, vente. Recettes fictives sans paramètres chimiques réels. Réserver intrants, commit atomique sorties et reçu, annulation et reprise idempotentes, conservation matière avec pertes déclarées, énergie séparée de masse. Auditer fieldKit et registres existants avant intégration. LOD, instancing, streaming, simulation hors écran. Tests proposés : déterminisme, stock négatif interdit, crash, duplication, épuisement, reprise, prix et budgets CPU/GPU. Aucun test/runtime/merge/deploy.
