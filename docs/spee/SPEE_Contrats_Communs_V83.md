# SPEE V8.3 — Contrats communs et cohabitation

## Sources et état
18 décembre 2026. Base `32018b8d4240b2ec550cffc3c40d43a3d111c01f`, jeu `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`, derniers commits retournés inchangés. Source : https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/docs/INTEGRATION.md . Le contrat natif yautja-base/snapshot-v1 conserve les IDs locaux, fournit des correspondances multiples et ne modifie ni combat ni sauvegarde. Export hors ligne, commit épinglé, dataset_sha256. Aucun raccordement runtime certifié ici. Excel non lu directement.

## Autorité et frontières
Le moteur historique reste par défaut et intact. SPEE est facultatif, isolé en écriture. Base est documentaire, non propriétaire des statistiques. Le catalogue local possède les définitions jouables; chaque sauvegarde possède ses instances. Les rendus ne possèdent jamais la progression. Ne pas fusionner deux variantes d'œuvres sur leur seul nom. Aucun transfert de récompense initial.

## Contrats candidats (TypeScript, non implémentés)
```ts
type Engine = 'legacy' | 'spee';
type EntityKey = { namespace: string; localId: string };
type ReferenceLink = { baseId: string; continuity: string; status: 'verified'|'partial'|'to_verify' };
type Definition = { key: EntityKey; revision: number; references: readonly ReferenceLink[] };
type Representation = { definition: EntityKey; engine: Engine; morphologyId: string; view: string; assetId: string; revision: number };
type Instance = { instanceId: string; definition: EntityKey; ownerSaveId: string; revision: number };
type Appearance = { morphologyId: string; equipment: Record<string,string>; palette: Record<string,string> };
type SnapshotMeta = { schemaVersion: number; sourceCommit: string; datasetSha256: string };
```
Ces types sont une proposition locale, pas le schéma exact de Base. Validation runtime obligatoire. Les références multiples restent des listes. Les palettes sont sémantiques, pas des coordonnées de texture. Une représentation incompatible est signalée et non étirée. Les valeurs inconnues restent inconnues; pas de remplacement silencieux. Les IDs d'instance sont uniques dans leur domaine, les références de définition sont stables. Unité SI en SPEE; adaptateurs explicites pour unités historiques. Les coordonnées de carte ne sont pas des distances physiques.

## Flux
1. Charger le snapshot épinglé hors ligne et valider son empreinte.
2. Résoudre les IDs locaux sans mutation; garder les ambiguïtés.
3. Construire un catalogue de lecture immuable.
4. Résoudre la représentation selon moteur, vue, morphologie et équipement.
5. Créer une instance SPEE dans une sauvegarde séparée. Une copie de customisation éventuelle est explicite et ne transfère pas la propriété.
6. Toute synchronisation future passe par transaction versionnée, préconditions de révision, journal et idempotence, après autorisation. Pas de double écriture.

## Exemple Jungle Hunter
Même définition locale jungle-hunter; liens film et PHG distincts. Biomask et palette référencés par ID, sprite latéral et modèle 3D distincts. Pour Super Predator, utiliser une représentation dédiée si incompatible; sinon signaler indisponibilité. Les statistiques PIT ne deviennent pas des valeurs physiques SPEE. Aucun asset 3D certifié par cet exemple.

## Critères ouverts
- DAT-01 — Snapshot hors ligne vérifié : ouvert.
- DAT-02 — IDs locaux inchangés : ouvert.
- DAT-03 — Correspondances multiples conservées : ouvert.
- DAT-04 — Variantes et continuités distinctes : ouvert.
- DAT-05 — Aucune écriture historique par SPEE : ouvert.
- DAT-06 — Sauvegardes isolées : ouvert.
- DAT-07 — Palette sémantique cohérente : ouvert.
- DAT-08 — Morphologie incompatible refusée : ouvert.
- DAT-09 — Unités converties explicitement : ouvert.
- DAT-10 — Référence inconnue signalée : ouvert.
- DAT-11 — Validation de schéma et version : ouvert.
- DAT-12 — Pas de double récompense : ouvert.
- DAT-13 — Retour au moteur historique intact : ouvert.
- DAT-14 — Tests de non-régression des deux modes : ouvert.
- DAT-15 — Preuves ingame et Excel actualisé : ouvert.

## Suite
V8.4 : export Base épinglé, diff, adaptateur et tests hors ligne. V8.5 : sauvegardes. Aucun code modifié ni test exécuté.
