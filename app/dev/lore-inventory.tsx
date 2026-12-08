"use client";

import { useMemo, useState } from "react";
import {
  LORE_COVERAGE_INSPECTIONS_V5, LORE_COVERAGE_SCOPE_V5,
  findLoreCoverageV5, loreCoverageSummaryV5,
} from "../game/systems/loreCoverageAuditV5";
import { loreCandidateStatsV5 } from "../game/systems/loreCandidateStatsV5";
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1, KNOWN_YOUNG_BLOOD_DEFERRED_V1 } from "../game/systems/knownYoungBloodCompanionsV1";
import { ALL_HEROES_SOURCE_COVERAGE_V20, HERO_COVERAGE_SUMMARY_V20 } from "../game/systems/additionalCanonicalHeroesV20";
import { ADDITIONAL_SOURCE_PRESET_AUDIT_V20, HERO_PRESET_RECONCILIATION_V20 } from '../game/systems/additionalHeroSourceAuditV20';
import { HISTORICAL_LEGACY_DIALOGUES_V1 } from '../game/systems/historicalLegacyConnectionsV1';
import { KNOWN_HUNTER_MODULAR_ART_V1, KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1 } from "../game/systems/knownYoungBloodModularArtV1";
import { HUNTER_ARCHETYPE_DESIGNS_V5, HUNTER_ARCHETYPE_COUNTS_V5 } from "../game/systems/hunterArchetypeDesignV5";
import CustomizationProductionBoardV22 from "./customization-production-v22";
import BiomaskProductionBoardV24 from "./biomask-production-v24";
import styles from "./lore-inventory.module.css";

const categories: Record<string,string> = {
  "yautja-individual":"Chasseurs et individus",
  "yautja-variant":"Variantes d'un personnage",
  "yautja-morphology":"Morphologies (pas espèces confirmées)",
  "non-yautja-ally":"Alliés non Yautja",
  "fauna-boss":"Boss de faune",
  "fauna-companion":"Compagnons animaux non canins",
  "fauna-enemy":"Faune sauvage",
  "hazard-flora":"Flore et dangers",
  "vehicle-completion":"Véhicules déjà catalogués",
  "vehicle-variant":"Variantes de véhicules",
  "ship-completion":"Vaisseaux déjà catalogués",
  "weapon-asset":"Armes à intégrer",
  "gear-asset":"Équipement à intégrer",
};
const statusLabel=(value:string)=>value.replaceAll("-"," ");
const countSummary=loreCoverageSummaryV5();

export default function LoreCoverageInventoryV5() {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("all");
  const [priority,setPriority]=useState("all");
  const [unlinkedOnly,setUnlinkedOnly]=useState(false);
  const items=useMemo(()=>findLoreCoverageV5({
    query,category:category==="all"?undefined:category,
    priority:priority==="all"?undefined:priority,unlinkedOnly,
  }),[query,category,priority,unlinkedOnly]);

  return <section className={styles.root} data-dev-lore-inventory-v5>
    <details>
      <summary className={styles.summary}>
        <strong>Inventaire des éléments connus · audits de race, archétype, véhicule, faune et arsenal</strong>
        <span>{countSummary.candidates} dossiers à examiner · {countSummary.linkedToMaster} déjà reliés au catalogue maître</span>
      </summary>
      <div className={styles.content}>
        <CustomizationProductionBoardV22 />
        <BiomaskProductionBoardV24 />
        <p className={styles.warning}>
          Vérification en lecture seule de la branche. Une entrée du catalogue ne constitue pas un sprite 1:1, un combattant jouable, une espèce reconnue ou un bien possédé.
          Les candidats « non reliés » ne sont pas nécessairement absents de tous les DLC ; leur provenance doit être conciliée avant création.
        </p>
        <div className={styles.counts}>
          <span>{LORE_COVERAGE_SCOPE_V5.sourceRows} entrées au catalogue</span>
          <span>{LORE_COVERAGE_SCOPE_V5.hunterPresets} presets Yautja</span>
          <span>{LORE_COVERAGE_SCOPE_V5.mobilityModels} modèles de mobilité</span>
          <span>{LORE_COVERAGE_SCOPE_V5.shipModels} modèles de vaisseaux</span>
          <span>{LORE_COVERAGE_SCOPE_V5.enemyRoster} ennemis du registre V7</span>
          <span>{countSummary.unlinked} dossiers non reliés à ces registres</span>
        </div>
        {!!countSummary.sourceAnchorDrift.length && <p role="alert" className={styles.drift}>
          Références devenues incohérentes : {countSummary.sourceAnchorDrift.join(", ")}.
        </p>}
        <details className={styles.statDetails} data-dev-modular-weapon-art-v9>
          <summary>Production des armes, masques et pièces modulaires · {KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.assemblies} ensembles,
            {" "}{KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1.pieces} pièces à réaliser</summary>
          <p>Les fiches définissent la décomposition visuelle attendue des armes d&apos;Exalted, de Dark et des trois chasseurs d&apos;AVP 2004.
            Les images, les pivots et les perspectives ne sont PAS encore vérifiés en 1:1. Aucun modèle 3D, sprite, animation ou objet de jeu n&apos;est généré ici.</p>
          <div className={styles.archetypes}>
            {KNOWN_HUNTER_MODULAR_ART_V1.map(assembly=><article key={assembly.id} data-weapon-art-blueprint={assembly.id}>
              <strong>{assembly.source}</strong>
              <small>{assembly.actorId} · {assembly.style}</small>
              <p>{assembly.parts.length} pièces indépendantes, {assembly.requiredViews.length} vues,
                {" "}{assembly.actions.length} clips prévus, gabarits à contrôler séparément.</p>
              <details>
                <summary>Liste des pièces, fixations et états d&apos;animation</summary>
                <ul>{assembly.parts.map(part=><li key={part.id}>
                  {part.id} — {part.attachment} — {part.purpose}
                  <small> · {part.status} · pivot non calibré, aucun atlas validé</small>
                </li>)}</ul>
              </details>
            </article>)}
          </div>
        </details>
        <details className={styles.statDetails} data-dev-all-hero-coverage-v20>
          <summary>Couverture des héros de la franchise · {HERO_COVERAGE_SUMMARY_V20.sourceCharacters} identités ou rôles sourcés,
            {" "}{HERO_COVERAGE_SUMMARY_V20.addedHistoricalActors} héros temporels ajoutés,
            {" "}{HERO_COVERAGE_SUMMARY_V20.addedIndependentHeirs} héritiers originaux ajoutés</summary>
          <p>Films, histoires animées, jeux, comics et figurines restent des continuités séparées.
            Un rôle Enforcer ou une apparence NECA ne devient pas automatiquement un nouvel individu.
            La date d&apos;édition d&apos;un film/jeu n&apos;est pas forcément l&apos;année de son histoire :
            Wolf meurt en 2004 malgré un film sorti en 2007 ; Prey est en 1719, Killer of Killers
            comprend 841, 1609 et 1942, Badlands n&apos;a pas d&apos;année exacte attestée.</p>
          <div className={styles.archetypes}>{ALL_HEROES_SOURCE_COVERAGE_V20.map(item=><article key={item.presetId}
            data-dev-hero-coverage={item.presetId}>
            <strong>{item.character}</strong>
            <small>{item.source} · {item.medium} · {item.storyYear??"époque non établie"}</small>
            <small>État : {item.fate} · intégration : {item.plan} · source catalogue {item.rosterId??"non vérifiée"}</small>
            <p>{item.notes}</p>
            {item.successorId&&<p>Successeur lié/proposé : {item.successorId}.
              Les IDs `design-only` n&apos;ont pas encore de contrat jouable, et aucun lien de sang officiel n&apos;est affirmé.</p>}
          </article>)}</div>
        </details>
        <details className={styles.statDetails} data-dev-extra-hero-presets-v20>
          <summary>Réconciliation complète · {HERO_PRESET_RECONCILIATION_V20.visualPresets} presets Yautja,
            {" "}{HERO_PRESET_RECONCILIATION_V20.sourceRows} lignes d&apos;inventaire documentées,
            {" "}{ADDITIONAL_SOURCE_PRESET_AUDIT_V20.length} profils complémentaires</summary>
          <p>Les images existantes de Boar, Shaman, Borg, Snake, Warrior, Guardian, Scout, Stalker,
            les gardes de temple, Bull, Bonegrill et les héros de jeux/comics
            ne prouvent pas automatiquement une identité recrutée, un décès, une parenté ou une année de film.
            Aucun nouveau sprite 1:1, personnage ou héritier n&apos;a été validé par cette réconciliation.</p>
          <p>Presets visuels non rapprochés :
            {HERO_PRESET_RECONCILIATION_V20.visualPresetsUnmapped.length
              ? HERO_PRESET_RECONCILIATION_V20.visualPresetsUnmapped.join(", ")
              : "aucun dans la liste des presets actuelle"}.
            Rôles/clans et identités individuelles restent différenciés.</p>
          <div className={styles.archetypes}>{ADDITIONAL_SOURCE_PRESET_AUDIT_V20.map(item=><article key={item.presetId}
            data-dev-source-preset-audit={item.presetId}>
            <strong>{item.character}</strong>
            <small>{item.source} · {item.medium} · statut : {item.plan}</small>
            <p>{item.notes}</p>
            <p>{item.proposedAcquisition} ; aucune récompense physique, mission ni héritier débloqués par cet inventaire.</p>
          </article>)}</div>
        </details>
        <details className={styles.statDetails} data-dev-known-young-blood-v8>
          <summary>Acolytes connus et héritiers · {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length} dossiers recrutables sous conditions, {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length*6} chasses personnelles</summary>
          <p>Les chasseurs morts de 1987, 1997, 2004, 2010 et 2018 conservent leur destin ;
            les nouveaux porteurs de mémoire sont des personnages distincts. Les Super Predators et Upgrade
            sont des antagonistes accessibles seulement par trêve alternative Bad Blood.
            Exalted et Dark sont des invités de branches alternatives. Aucun nouveau sprite 1:1 ni arme signature
            n&apos;est automatiquement produit par ces fiches.</p>
          <div className={styles.archetypes}>
            {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.map(candidate=><article key={candidate.id} data-dev-acolyte-known={candidate.id}>
              <strong>{candidate.name}</strong>
              <small>Source : {candidate.sourceCharacter} · {candidate.sourceContinuity}</small>
              <small>Niveau de conception {candidate.targetLevel} · {candidate.rarity} · rang minimal {candidate.requiredRank}</small>
              <p>{candidate.sourceStatus.startsWith("original")
                ? "Représentant original, sans résurrection ni filiation officielle supposée"
                : "Invité connu ; alliance propre au fan-game sans effacer son histoire"}</p>
              <p>{candidate.health} PV, {candidate.attack.damage} dégâts, cadence {candidate.attack.cooldown} s.
                Nouvelle chasse : {candidate.missionId} ({candidate.minimumScore} score / {candidate.minimumScans} scans).</p>
              <p>Trois décisions personnelles, puis six chasses, passage aux archives et alcôve payée avant déploiement.</p>
            </article>)}
          </div>
          <p>Autres noms surveillés, mais non attribués comme compagnons : {KNOWN_YOUNG_BLOOD_DEFERRED_V1.map(x=>x.sourceId+" ("+x.status+")").join(", ")}.</p>
        </details>
        <details className={styles.statDetails} data-dev-historical-legacy-v19>
          <summary>Héritiers et derniers témoignages · {HISTORICAL_LEGACY_DIALOGUES_V1.length} origines à préserver</summary>
          <p>Le suivi ne déclare ni ressemblance parfaite, ni lien de sang canonique, ni nouveaux sprites.
            Il distingue les témoignages réellement enregistrés par le joueur des récits transmis par une tribu.</p>
          <div className={styles.archetypes}>
            {HISTORICAL_LEGACY_DIALOGUES_V1.map(record=><article key={record.id}
              data-dev-heir-memory-blueprint={record.id}>
              <strong>{record.id}</strong>
              <p>{record.motive}</p>
              <small>Texte source si témoignage réel : {record.introWitness}</small>
              <small>Texte de repli sans archive du joueur : {record.introNoWitness}</small>
              <p>État du contenu : dialogues originaux présents comme données, affichage contextuel V19 raccordé.
                Cinématiques, niveaux de vengeance, équipements et animations 1:1 toujours à produire et auditer.</p>
            </article>)}
          </div>
        </details>
        <details className={styles.statDetails} data-dev-lore-archetypes-v5>
          <summary>{HUNTER_ARCHETYPE_COUNTS_V5.proposed} archétypes de métier/compétence proposés (aucune race nouvelle)</summary>
          <p>Les archétypes sont des spécialités possibles des six corps Yautja existants, pas des espèces biologiques.
            Enforcer exige un mandat et Bad Blood une histoire de rupture. Ils ne sont pas encore des classes achetables ou jouables.</p>
          <div className={styles.archetypes}>
            {HUNTER_ARCHETYPE_DESIGNS_V5.map(role=><article key={role.id} data-dev-archetype={role.id}>
              <strong>{role.label}</strong>
              <small>Tier {role.tier} · niveau conseillé {role.recommendedLevel} · {role.faction} · rang minimal proposé {role.minimumRank}</small>
              <p>Spécialités : {role.statsFocus.join(", ")}.</p>
              <p>Limites : {role.weaknesses.join(", ")}.</p>
              <p>Accès potentiel : {role.unlockProposal.gate}.</p>
              <p>Sources à raccorder : {role.sourceFiles.join(", ")}.</p>
            </article>)}
          </div>
        </details>
        <div className={styles.filters}>
          <label>Rechercher
            <input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Viper, Kalisk, Bone Bison, Blade Fighter…" />
          </label>
          <label>Catégorie
            <select value={category} onChange={event=>setCategory(event.target.value)} data-dev-lore-category>
              <option value="all">Toutes</option>
              {Object.entries(countSummary.byCategory).map(([id,total])=><option key={id} value={id}>
                {categories[id]??id} ({total})
              </option>)}
            </select>
          </label>
          <label>Priorité
            <select value={priority} onChange={event=>setPriority(event.target.value)} data-dev-lore-priority>
              <option value="all">Toutes</option>
              <option value="P0">P0 · prioritaire</option>
              <option value="P1">P1 · importante</option>
              <option value="P2">P2 · exploration</option>
            </select>
          </label>
          <label className={styles.check}><input type="checkbox" checked={unlinkedOnly}
            onChange={event=>setUnlinkedOnly(event.target.checked)} />
            Non rattachés au catalogue inspecté seulement
          </label>
        </div>
        <p className={styles.result} role="status">{items.length} résultat(s) sur {LORE_COVERAGE_INSPECTIONS_V5.length}</p>
        <div className={styles.list}>
          {items.map(({entry: e,hasAnyCatalogueAnchor,inMasterRoster,inHunterPresets,inMobilityCatalogue,inShipCatalogue,inEnemyRoster,sourceAnchorDrift})=>
            <article key={e.id} className={styles.card} data-lore-gap-id={e.id} data-lore-gap-priority={e.priority}>
              <header>
                <span>{e.priority} · {categories[e.category]??e.category}</span>
                <strong>{e.name}</strong>
                <small>{e.id}</small>
              </header>
              <div className={styles.balance} data-lore-balance={e.id}>
                <span>Tier {e.balancing.tier} · {e.balancing.rarity}</span>
                <strong>Niveau conseillé {e.balancing.recommendedLevel}/{e.balancing.targetCap}</strong>
                <small>Barème de conception uniquement · pas d&apos;XP ni bonus de puissance accordés</small>
              </div>
              <p>{e.notes}</p>
              <div className={styles.pills} aria-label="Rattachement au dépôt">
                {inMasterRoster && <span>Catalogue Yautja</span>}
                {inHunterPresets && <span>Preset présent (QA restante)</span>}
                {inMobilityCatalogue && <span>Modèle mobilité présent</span>}
                {inShipCatalogue && <span>Modèle vaisseau présent</span>}
                {inEnemyRoster && <span>Ennemi V7 présent</span>}
                {!hasAnyCatalogueAnchor && <span>Pas de rattachement dans ces registres</span>}
                {sourceAnchorDrift && <span>Référence devenue incohérente</span>}
              </div>
              <dl className={styles.facts}>
                <div><dt>Source</dt><dd>{e.source}</dd></div>
                <div><dt>État</dt><dd>{statusLabel(e.status)}</dd></div>
                <div><dt>Type de preuve</dt><dd>{e.sourceTrust}</dd></div>
                <div><dt>Mécaniques ciblées</dt><dd>{e.roles.join(", ")}</dd></div>
                <div><dt>Statistiques à contrôler</dt><dd>{e.statScope.join(", ")}</dd></div>
                <div><dt>Obtention proposée</dt><dd>{e.methods.join(", ")} (non activée ici)</dd></div>
              </dl>
              <details className={styles.statDetails} data-lore-stat-panel={e.id}>
                <summary>Fiche complète des statistiques et paramètres · {loreCandidateStatsV5(e).length} champs</summary>
                <p>Les valeurs non développées restent indéfinies ; les indices d&apos;un véhicule déjà catalogué sont seulement des références source, jamais des attributs de la nouvelle recrue.</p>
                <dl className={styles.statGrid}>
                  {loreCandidateStatsV5(e).map(field=><div key={field.id} data-lore-stat={field.id}>
                    <dt>{field.label}</dt>
                    <dd>{field.value===null?"Non défini":field.value}{field.unit?" · "+field.unit:""}
                      <small>{field.evidence==="source-catalogue"?"Indice modèle existant":field.evidence==="design-only"?"À concevoir / équilibrer":"Source non validée"}</small>
                    </dd>
                  </div>)}
                </dl>
              </details>
              <details className={styles.production}>
                <summary>Art, rig et validations encore nécessaires</summary>
                <p>{e.assetGap}</p>
                <p>En attente d&apos;une source visuelle examinée, de pivots, de vrais assets runtime et d&apos;une QA 1:1. L&apos;index n&apos;en crée aucun.</p>
              </details>
              {e.link && <a className={styles.reference} href={e.link} rel="noreferrer noopener" target="_blank">
                Voir la référence indiquée
              </a>}
            </article>)}
          {!items.length && <p className={styles.empty}>Aucun dossier ne correspond. Essaie une autre catégorie ou désactive le filtre « non rattachés ».</p>}
        </div>
      </div>
    </details>
  </section>;
}
