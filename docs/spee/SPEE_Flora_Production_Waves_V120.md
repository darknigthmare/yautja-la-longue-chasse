# SPEE V17 — Flore et écosystèmes
100 concepts originaux, 10 familles, 100 prompts candidats hors index 202. Origines provisoires, rapprochement Base non effectué. Champignons et analogues distingués des plantes au futur schéma biologique.

## Arbres grimpables — Kor-Venn (candidat)
Korrath, Velthar, Myrdal, Tavorel, Elyvar, Ruvath, Sarnel, Dromsil, Veshar, Kaalven.

## Forêts géantes — Myr-Sylva (candidat)
Myralon, Orravel, Thalor, Aervan, Nyrdal, Vorrasil, Ekravan, Saelorn, Khevral, Urdavel.

## Champignons et analogues — Nyss-Lux (candidat)
Nysscap, Myrveil, Saelcup, Nexmoss, Osscap, Vhalspore, Ekracap, Torgmold, Syrveil, Kalmyr.

## Carnivores fictifs — Yss-Marek (candidat)
Yssmaw, Veshcup, Korrvine, Nexjaw, Myrtrap, Threxleaf, Orymaw, Saeltrap, Drevthorn, Kaalcup.

## Médicinales fictives — Ela-Syl (candidat)
Elasève, Serafleur, Orygel, Kalsève, Nyssleaf, Tavherb, Myrbloom, Vhalroot, Syrbud, Ruvapetal.

## Agriculture — Kal-Aure (candidat)
Kalgrain, Elafruit, Seraberry, Orykelp, Nyssbean, Dromroot, Tavfiber, Myrgrain, Khevfruit, Sarnseed.

## Aquatiques — Qel-Reef (candidat)
Qelkelp, Orynfan, Vhalfrond, Ivrakelp, Nyssreef, Uresedge, Phaefan, Qelgrass, Mhorvine, Saelalga.

## Déserts et extrêmes — Drev-Ignis (candidat)
Ignicact, Torbrush, Mekthorn, Syrlichen, Kaalspine, Arkhmoss, Drevfern, Hessgrass, Aurfloat, Veshroot.

## Bioluminescentes — Nyss-Lux (candidat)
Nysslantern, Saelstar, Nexglow, Myrpulse, Elylight, Oryglow, Vhalstar, Kalfire, Seralux, Ruvaglow.

## Ornementales et urbaines — Sera-Veil (candidat)
Seracrest, Elafold, Orybloom, Kalspire, Nyssorn, Tavbonsai, Myrglass, Dromleaf, Sarnrose, Veyrfern.

## Pilotes
001 Korrath, 011 Myralon, 021 Nysscap, 031 Yssmaw, 041 Elasève, 051 Kalgrain, 061 Qelkelp, 071 Ignicact, 081 Nysslantern, 091 Seracrest. 90 extensions.
## Technique
SpeciesId/PlantInstanceId/PopulationId/PlotId/HarvestBatchId; placement déterministe par biome, pente, humidité et lumière; GPU instancing, mesh LOD/HLOD, impostors, alpha-tested foliage, vent par shader, culling, streaming textures et cellules, collisions proches uniquement, ancrages Predkour explicites, simulation agrégée croissance/saisons, récolte et modifications persistantes. Pollinisation par faune compatible après audit. Tests proposés : déterminisme, frontières cellules, ancrages, récolte unique, reprise, vent, budgets CPU/GPU/mémoire. Aucun test/runtime/merge/deploy.
