# SPEE V8.5 — Sauvegardes et cohabitation
18 décembre 2026 — spécification, non implémentée.

## Références et périmètre
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. README du jeu : sauvegarde, suspension, transfert et protection des versions futures. Le code de sérialisation n'a pas été inspecté dans cette passe. Excel non lu. La cohabitation est obligatoire, aucun remplacement sans autorisation.

## Autorité et isolation
Le moteur historique conserve son stockage, son format, ses clés et ses règles. SPEE dispose d'un espace distinct par profil et slot, avec schéma versionné. PIT et Clan Wars restent indépendants. Aucun partage d'écriture initial. Le catalogue Base reste documentaire en lecture seule. Ne jamais modifier les clés natives pour les besoins de SPEE.

## Import facultatif
Lire une copie exportée du profil natif, valider le schéma et l'empreinte, produire un aperçu des correspondances et incompatibilités, demander confirmation, écrire un nouveau slot SPEE. Ne jamais écraser un slot existant. Nom, race, morphologie, palette, dreads, biomask, armure, armes, prothèses, compagnons et vaisseaux sont mappés selon disponibilité. Trophées : copie documentaire sans crédit économique. Honneur/rang facultatifs, sans déblocage automatique. Missions en cours et positions non transférées initialement. Conserver les références non résolues dans un manifeste, sans inventer de représentation. Une nouvelle importation crée un nouveau slot ou exige confirmation distincte. Aucune récompense SPEE ne remonte vers le jeu historique.

## Contrat candidat
```ts
type SpeeSaveEnvelope = {
  schema: 'spee/save-v1'; slotId: string; profileId: string;
  revision: number; activeGameSeconds: number;
  worldKey: string; catalogCommit: string; datasetHash: string;
  payloadHash: string; payload: unknown;
  importedFrom?: { sourceHash: string; sourceSchema: string; importedAt: string };
};
```
Le hash porte sur une sérialisation canonique du payload ; ce n'est pas une signature de sécurité. Validation runtime obligatoire. Les dates murales servent à la provenance, jamais à la simulation. IndexedDB candidat, transactions atomiques, verrou par slot, comparaison de révision, sauvegarde précédente conservée. Quota insuffisant : annuler l'écriture et proposer export. Format futur : lecture refusée sans écrasement. Migration pure sur copie avec rapport et validation. Export portable sans secrets. Aucun progrès hors ligne par défaut.

## Transitions
Préparer, valider, commettre, finaliser. Un identifiant de transaction persistant empêche duplication de trophées ou ressources. Au changement de moteur, suspendre et sauvegarder le moteur actif, libérer ses ressources, ouvrir le slot de destination ; si échec, reprendre l'ancien moteur. Aucun transfert implicite de position, mission ou inventaire. Les synchronisations ultérieures nécessitent autorisation, liste de champs et arbitrage des conflits ; pas de last-write-wins global.

## Prototype P0
Créer slot SPEE vierge, importer un profil Jungle Hunter de test, conserver une pièce non compatible, modifier la couleur dans SPEE, sauvegarder, revenir au jeu historique, vérifier l'empreinte de l'export original inchangée. Simuler fermeture pendant écriture, quota, version future et deux onglets. P1 : export/import SPEE portable et restauration. P2 : étude de synchronisation optionnelle après validation explicite.

## Critères ouverts
- SAVCO-01 — Clés natives inchangées : ouvert, preuve à produire.
- SAVCO-02 — Slot SPEE distinct : ouvert, preuve à produire.
- SAVCO-03 — Import facultatif confirmé : ouvert, preuve à produire.
- SAVCO-04 — Original inchangé après import : ouvert, preuve à produire.
- SAVCO-05 — IDs et variantes conservés : ouvert, preuve à produire.
- SAVCO-06 — Incompatibilités visibles et conservées : ouvert, preuve à produire.
- SAVCO-07 — Aucun crédit de trophée dupliqué : ouvert, preuve à produire.
- SAVCO-08 — Aucun retour de récompense vers historique : ouvert, preuve à produire.
- SAVCO-09 — Version future non écrasée : ouvert, preuve à produire.
- SAVCO-10 — Migration sur copie réversible : ouvert, preuve à produire.
- SAVCO-11 — Écriture atomique après interruption : ouvert, preuve à produire.
- SAVCO-12 — Conflit multi-onglet détecté : ouvert, preuve à produire.
- SAVCO-13 — Quota insuffisant sans perte : ouvert, preuve à produire.
- SAVCO-14 — Export portable vérifié : ouvert, preuve à produire.
- SAVCO-15 — Retour au moteur historique sans régression : ouvert, preuve à produire.
