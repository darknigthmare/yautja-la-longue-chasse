# SPEE V0.6 — Population et écosystèmes
Statut : conception, aucun runtime validé. 17 décembre 2026.

## Contrat de données
Réutiliser les identifiants de Yautja Base et les systèmes The Isles/Preserve Hunt après inspection du code. Séparer identité documentaire, archétype de gameplay et instance persistante. Un PNJ possède instanceId, archetypeId, planetId, regionId, seed, état, emploi du temps, relations, inventaire et dernière simulation. Les habitants sont fictifs; aucune donnée personnelle réelle. Les organisations sous licence sont filtrées par époque et continuité.

## Population
Civils, familles, travailleurs, agriculteurs, scientifiques, secours, transports, chasseurs, gardes et militaires fictifs. Variations régionales sans stéréotypes; vêtements adaptés au climat et à l'activité. Horaires de travail, sommeil, loisirs, déplacements, réactions à la météo, évacuation et entraide. Les enfants et autres personnes vulnérables ne sont pas des cibles de chasse. Ne pas utiliser les données réelles pour simuler des vulnérabilités ou dispositifs de sécurité de lieux réels. Les rencontres de combat sont conçues dans des espaces fictifs.

## Faune et flore
Profils par biome, altitude, saison et disponibilité en eau. Herbivores, prédateurs, charognards, oiseaux, poissons, insectes et pollinisateurs. Territoires, migration, reproduction, repos, alimentation, fuite et compétition. Capacité de charge et renouvellement bornés; pas de croissance exponentielle. Les espèces extraterrestres et invasions sont des couches fictionnelles distinctes, jamais introduites silencieusement dans la géographie réelle. Végétation par strates, densité, âge, saison et humidité; arbres grimpables seulement si collision et animation compatibles.

## Simulation multi-échelle
Proche : agents individuels, animation, perception, collision et navigation. Intermédiaire : agents simplifiés, trajectoires et événements. Distant : cohortes statistiques et stocks. Hors planète : agrégats et événements horodatés. Les seuils sont adaptatifs, avec hystérésis et budgets CPU; promotion/démotion conserve les identités importantes, évite doublons et téléportations visibles. Pas de simulation exhaustive de chaque humain terrestre. Rattrapage temporel borné et déterministe au retour, sans rejouer chaque tick.

## Génération et persistance
Seed stable par planète/région/époque; génération de base immuable, journal des modifications et snapshots versionnés. Les missions, compagnons et PNJ nommés sont épinglés. Les mises à jour cartographiques ne réinitialisent pas les sauvegardes. Une transition 2D/3D conserve inventaire et état uniquement via adaptateur testé; archives indépendantes de guerre des clans préservées. Transactions idempotentes pour extraction et récompenses.

## Gameplay Yautja
Observation de la faune, traces, empreintes, sons, signatures thermiques, météo et visibilité. Les proies fictives admissibles dépendent du code d'honneur, de la continuité et du contrat. Les règles exactes sont à vérifier dans Yautja Base; ne pas transformer une convention de gameplay en canon. Les témoins fictifs peuvent fuir, chercher de l'aide et mémoriser un événement; connaissance locale, pas d'omniscience. Les compagnons ont fatigue, soins, loyauté et comportement adaptés au système existant.

## Production et QA
POP-01 audit des archétypes existants; POP-02 profils régionaux; POP-03 horaires et navigation; POP-04 perception; POP-05 faune; POP-06 végétation; POP-07 cohortes hors écran; POP-08 persistance; POP-09 honneur et missions; POP-10 adaptateurs Isles/Preserve; POP-11 performances; POP-12 accessibilité et QA.
Tests : même seed même population initiale; retour après 24 h; absence de duplication à la frontière de tuiles; sauvegarde/reprise pendant migration; agent nommé conservé; perception sans omniscience; densité plafonnée; absence de fuite mémoire sur trois descentes; changement d'époque isolé; fonctionnement hors ligne avec données en cache; aucun transfert de récompense depuis un mode isolé sans contrat explicite. Mesurer p95 frame time et mémoire sur PC et mobile; objectifs 60/30 FPS non mesurés.

## Références et limites
Références de gameplay : Red Dead Redemption 2 (faune), Watch Dogs Legion (foule), Predator Hunting Grounds (chasse). Références visuelles à relever par biome et espèce avant production. Aucun asset ni capture ingame SPEE produit. Commits retournés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Audit runtime et Excel encore ouverts.
