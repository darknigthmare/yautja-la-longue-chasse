"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import {
  ECOLOGY_V8_BOSS_ENEMY_IDS,
  ECOLOGY_V8_CATEGORIES,
  ECOLOGY_V8_PLANETS,
  ecologyV8ForPlanet,
  type EcologyV8Category,
  type EcologyV8Distribution,
  type EcologyV8PlanetId,
} from "./ecologyV8";
import { HydraHeadArchive } from "./HydraHeadArchive";
import EnemyTrophyPreview from "./EnemyTrophyPreview";
import YautjaTranslationV67 from "./YautjaTranslationV67";
import HomeworldFaunaCatalogueV77 from "./HomeworldFaunaCatalogueV77";
import AlienBaseArchiveV1 from "./AlienBaseArchiveV1";
import { BADLANDS_FAUNA_V1 } from "./badlandsFaunaV1";

const CATEGORY_LABELS: Record<EcologyV8Category, string> = {
  fauna: "Faune",
  flora: "Flore hostile",
  humanoid: "Humanoïdes",
  "bad-blood": "Bad Blood",
  other: "Autres",
};

type CategoryFilter = "all" | EcologyV8Category;
type DistributionFilter = "all" | EcologyV8Distribution;

export interface EnemyBestiaryV8Props {
  discoveredEnemyIds: readonly string[];
}

export default function EnemyBestiaryV8({
  discoveredEnemyIds,
}: EnemyBestiaryV8Props) {
  const [planetId, setPlanetId] = useState<EcologyV8PlanetId>(
    ECOLOGY_V8_PLANETS[0].id,
  );
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [distribution, setDistribution] =
    useState<DistributionFilter>("all");

  const planet = useMemo(
    () =>
      ECOLOGY_V8_PLANETS.find((candidate) => candidate.id === planetId) ??
      ECOLOGY_V8_PLANETS[0],
    [planetId],
  );
  const planetEnemies = useMemo(() => ecologyV8ForPlanet(planet.id), [planet]);
  const discoveredEnemyIdSet = useMemo(
    () => new Set(discoveredEnemyIds),
    [discoveredEnemyIds],
  );
  const discoveredOnPlanet = useMemo(
    () =>
      planetEnemies.filter((enemy) => discoveredEnemyIdSet.has(enemy.id))
        .length,
    [discoveredEnemyIdSet, planetEnemies],
  );
  const visibleEnemies = useMemo(
    () =>
      planetEnemies.filter(
        (enemy) =>
          (category === "all" || enemy.category === category) &&
          (distribution === "all" || enemy.distribution === distribution),
      ),
    [category, distribution, planetEnemies],
  );

  return (
    <section className="enemy-bestiary-v8" aria-labelledby="enemy-bestiary-v8-title">
      <header className="enemy-bestiary-v8-heading">
        <div>
          <p className="eyebrow">Archive écologique // biomask</p>
          <h2 id="enemy-bestiary-v8-title">Écosystèmes planétaires</h2>
          <p>
            Analyse les signatures pendant les chasses pour révéler leur
            identité, leur comportement et le trophée digne d&apos;être prélevé.
          </p>
        </div>
        <span className="enemy-bestiary-count" aria-live="polite">
          {discoveredOnPlanet} / {planetEnemies.length} identifiées
        </span>
      </header>

      <nav className="ecology-planet-tabs" aria-label="Choisir une planète">
        {ECOLOGY_V8_PLANETS.map((candidate) => (
          <button
            className={candidate.id === planet.id ? "selected" : ""}
            type="button"
            key={candidate.id}
            aria-pressed={candidate.id === planet.id}
            onClick={() => {
              setPlanetId(candidate.id);
              setCategory("all");
              setDistribution("all");
            }}
          >
            <strong>{candidate.name}</strong>
            <span>{candidate.biomeLabel}</span>
          </button>
        ))}
      </nav>

      <div className="ecology-planet-brief">
        <div>
          <span>Planète sélectionnée</span>
          <strong>{planet.name}</strong>
        </div>
        <p>{planet.description}</p>
        <dl>
          <div><dt>Endémiques</dt><dd>24</dd></div>
          <div><dt>Communes</dt><dd>6</dd></div>
          <div><dt>Total</dt><dd>30</dd></div>
        </dl>
      </div>

      <div className="ecology-filter-row">
        <nav className="enemy-bestiary-filters" aria-label="Filtrer par catégorie">
          <button
            className={category === "all" ? "selected" : ""}
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            Toutes · 30
          </button>
          {ECOLOGY_V8_CATEGORIES.map((candidate) => {
            const count = planetEnemies.filter(
              (enemy) => enemy.category === candidate,
            ).length;
            return (
              <button
                className={category === candidate ? "selected" : ""}
                type="button"
                key={candidate}
                aria-pressed={category === candidate}
                onClick={() => setCategory(candidate)}
              >
                {CATEGORY_LABELS[candidate]} · {count}
              </button>
            );
          })}
        </nav>
        <nav className="ecology-distribution-filter" aria-label="Filtrer par origine">
          {(["all", "endemic", "common"] as const).map((candidate) => (
            <button
              className={distribution === candidate ? "selected" : ""}
              type="button"
              key={candidate}
              aria-pressed={distribution === candidate}
              onClick={() => setDistribution(candidate)}
            >
              {candidate === "all"
                ? "Toutes origines"
                : candidate === "endemic"
                  ? "Endémiques · 24"
                  : "Communes · 6"}
            </button>
          ))}
        </nav>
      </div>

      <div className="enemy-bestiary-grid">
        {visibleEnemies.map((enemy) => {
          const isDiscovered = discoveredEnemyIdSet.has(enemy.id);
          return (
            <article
              className={`enemy-bestiary-card category-${enemy.category}${
                isDiscovered ? "" : " is-locked"
              }`}
              key={enemy.id}
            >
            <figure>
              <div
                className="enemy-sprite-preview"
                role="img"
                aria-label={
                  isDiscovered
                    ? `${enemy.name}, relevé biomask animé`
                    : "Signature biologique non identifiée"
                }
              >
                <img
                  className="enemy-sprite-preview-track"
                  src={enemy.sheetPath}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ animationDuration: `${Math.max(2.6, 4.8 - enemy.threat * 0.35)}s` }}
                />
              </div>
              <figcaption>
                <span>
                  {isDiscovered
                    ? <YautjaTranslationV67 text={CATEGORY_LABELS[enemy.category]} />
                    : "Signature brouillée"}
                </span>
                <strong>
                  {isDiscovered ? `Menace ${enemy.threat}/4` : "Scan requis"}
                </strong>
              </figcaption>
            </figure>
            <div className="enemy-bestiary-card-copy">
              {isDiscovered ? (
                <>
                  <div className="ecology-card-kicker">
                    <span className={`distribution-${enemy.distribution}`}>
                      {enemy.distribution === "endemic"
                        ? "Endémique"
                        : "Commune"}
                    </span>
                    <span>{enemy.role}</span>
                  </div>
                  <h3><YautjaTranslationV67 text={enemy.name} /></h3>
                  <p>{enemy.behavior}</p>
                  {enemy.id === ECOLOGY_V8_BOSS_ENEMY_IDS["swamp-hydra"] && <HydraHeadArchive />}
                  <EnemyTrophyPreview
                    enemyId={enemy.id}
                    consumer="enemy-bestiary-v8"
                  />
                  <dl>
                    <div>
                      <dt>Trophée</dt>
                      <dd>{enemy.trophy}</dd>
                    </div>
                    <div>
                      <dt>Présence</dt>
                      <dd>
                        {enemy.distribution === "endemic"
                          ? planet.name
                          : `${enemy.planetIds.length} mondes`}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <div className="enemy-bestiary-locked-copy">
                  <span className="codex-label">Donnée verrouillée</span>
                  <h3>Signature non identifiée</h3>
                  <p>
                    Approche cette forme de vie et déclenche le scan du biomask
                    pour consigner son dossier.
                  </p>
                </div>
              )}
            </div>
          </article>
          );
        })}
      </div>
      <section aria-labelledby="badlands-coast-bestiary-title" data-badlands-coast-bestiary-v1>
        <header className="enemy-bestiary-v8-heading"><div>
          <p className="eyebrow">Yautja Prime · Désert de Verre</p>
          <h2 id="badlands-coast-bestiary-title">Observations du Littoral des Strates</h2>
          <p>Les scans de la sortie côtière alimentent ces relevés.</p>
        </div><span className="enemy-bestiary-count">
          {BADLANDS_FAUNA_V1.filter(enemy => discoveredEnemyIdSet.has(enemy.id)).length} / {BADLANDS_FAUNA_V1.length} identifiées
        </span></header>
        <div className="enemy-bestiary-grid">{BADLANDS_FAUNA_V1.map(enemy => {
          const known = discoveredEnemyIdSet.has(enemy.id);
          return <article key={enemy.id} className={`enemy-bestiary-card category-fauna${known ? '' : ' is-locked'}`}
            data-badlands-coast-species={enemy.id} data-discovered={known}>
            <figure><img src={enemy.sheetPath} alt={known ? enemy.name : 'Signature biologique non identifiée'}
              loading="lazy" decoding="async" style={{ width: '100%', height: 180, objectFit: 'contain',
                filter: known ? undefined : 'brightness(.12) blur(4px)' }} /></figure>
            <div className="enemy-bestiary-card-copy"><h3>{known ? enemy.name : 'Signature non identifiée'}</h3>
              <p>{known ? enemy.behavior : 'Scanner cette forme de vie sur le littoral et enregistrer le rapport de sortie.'}</p>
              {known && <dl><div><dt>Présence</dt><dd>Littoral des Strates</dd></div>
                <div><dt>Menace</dt><dd>{enemy.threat}/4</dd></div></dl>}
            </div>
          </article>;
        })}</div>
      </section>
      <HomeworldFaunaCatalogueV77 />
      <AlienBaseArchiveV1 />
    </section>
  );
}
