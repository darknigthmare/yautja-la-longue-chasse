type Pin = {
  schema: string; version: string; as_of: string; dataset_sha256: string;
  file: {bytes: number; sha256: string};
  options: {consumer: string; include_fan: boolean; verified_only: boolean};
  source_ids_without_publisher?: string[];
  collection: string;
};
type Key = {consumer: string; collection: string; local_id: string};
type Evidence = {id: string; verification: 'verified' | 'partial' | 'to_verify'; source_ids: string[]};
type Entity = Evidence & {origin: 'licensed'; continuity: string; work_ids: string[]};
type Binding = {binding_id: string; source: {repository: string; path: string; commit: string}};
type Relation = Evidence & {
  from_id: string; to_id: string; relationship: 'game_variant_of' | 'adaptation_counterpart' | 'related_reference';
};

/** Minimal protocol supplied by the bench; no import of the producer in the game. */
export interface RegistryA03 {
  /** Direct bindings only, scoped to the specified collection. */
  resolveLocal(consumer: string, localId: string, collection: string): readonly Entity[];
  /** Documentary edges in either direction, not additional bindings. */
  relations(id: string): readonly Relation[];
}

/** One approved, in-memory batch. No implicit replacement or selection of a candidate. */
export interface ReadOnlyA03 {
  /** Profile version, not the version of the game. */
  readonly version: string;
  /** Full corpus digest, distinct from the SHA-256 of this consumer's bytes. */
  readonly dataset_sha256: string;
  /** Preserve the exact local key. Reject out-of-profile queries; unknown IDs are unmapped. */
  resolve(key: Key): Key & {
    status: 'unmapped' | 'unique' | 'ambiguous';
    candidates: (Entity & Binding)[];
    relations: Relation[];
  };
}

type Row = Record<string, unknown>;

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new TypeError(`A03: ${reason}`);
}

function record(value: unknown, field: string): Row {
  check(value && typeof value === 'object' && !Array.isArray(value), field);
  return value as Row;
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function oneOf(value: unknown, ...choices: string[]) {
  return typeof value === 'string' && choices.includes(value);
}

function strings(value: unknown, field: string, unique = true): string[] {
  check(Array.isArray(value) && value.every(v => typeof v === 'string'), field);
  if (unique) check(new Set(value).size === value.length, `duplicate ${field}`);
  return value;
}

function reference(index: Map<string, Row>, id: unknown, owner: string) {
  const target = text(id) && index.get(id);
  check(target, `orphan ${owner} -> ${id}`);
  return target;
}

function references(index: Map<string, Row>, ids: unknown, owner: string, required = false) {
  const list = strings(ids, owner);
  check(!required || list.length > 0, `missing evidence ${owner}`);
  for (const id of list) reference(index, id, owner);
}

function provenance(value: unknown, id: string) {
  const {repository, path, commit, visibility} = record(value, `${id}.source`);
  check(visibility === 'public' && text(repository) && text(path) && text(commit) && /^[0-9a-f]{40}$/.test(commit),
    `${id}.source`);
  return {repository, path, commit};
}

function validate(data: Row, pin: Pin) {
  check(data.schema === 'yautja-base/snapshot-v1' && data.schema === pin.schema, 'schema');
  check(data.version === '0.1.0' && data.version === pin.version, 'version');
  check(data.as_of === pin.as_of && /^\d{4}-\d{2}-\d{2}$/.test(pin.as_of), 'as_of');
  check(data.dataset_sha256 === pin.dataset_sha256 && /^[a-f0-9]{64}$/.test(pin.dataset_sha256), 'dataset_sha256');
  const policy = record(data.policy, 'policy');
  check(policy.scope === 'documentary-reference' && policy.canon_universality_asserted === false &&
    policy.visual_fidelity_verified === false && policy.gameplay_balance_included === false &&
    policy.imports_are_not_runtime_installation === true, 'policy');
  check(policy.consumer === 'yautja-la-longue-chasse' && policy.consumer === pin.options.consumer, 'consumer');
  check(policy.include_fan === false && policy.verified_only === false &&
    policy.include_fan === pin.options.include_fan && policy.verified_only === pin.options.verified_only, 'options');
  check(pin.collection === 'long-hunters', 'collection');

  // IDs are unique across sections. References must also land in the right section.
  const seen = new Set<string>();
  function table(name: string) {
    const rows = data[name];
    check(Array.isArray(rows), name);
    const index = new Map<string, Row>();
    for (const value of rows) {
      const row = record(value, name);
      const id = row.id;
      check(text(id) && /^[a-z0-9][a-z0-9._:-]*$/.test(id), `${name}.id`);
      check(!seen.has(id), `duplicate ID ${id}`);
      seen.add(id);
      index.set(id, row);
    }
    return index;
  }

  const sources = table('sources');
  // The producer accepts some sources without publisher despite snapshot.schema.json.
  // Require the exact omissions recorded by the bench. Never invent publisher metadata.
  const gaps = new Set(strings(pin.source_ids_without_publisher ?? [], 'source_ids_without_publisher'));
  for (const [id, s] of sources) {
    check(s.publisher === undefined ? gaps.delete(id) : typeof s.publisher === 'string' && !gaps.has(id),
      `${id}.publisher`);
    check(text(s.title) && text(s.supports) &&
      oneOf(s.source_type, 'official', 'creator', 'secondary', 'project') && text(s.url) &&
      text(s.checked_at) && /^\d{4}-\d{2}-\d{2}$/.test(s.checked_at), id);
    const url = new URL(s.url);
    check(oneOf(url.protocol, 'http:', 'https:') && !url.username && !url.password, `${id}.url`);
  }
  check(gaps.size === 0, 'source_ids_without_publisher');
  const works = table('works');
  for (const [id, w] of works) {
    check(w.origin === 'licensed' && text(w.title) && text(w.continuity) && text(w.medium) &&
      (w.year === null || Number.isInteger(w.year)) && typeof w.notes === 'string' &&
      oneOf(w.verification, 'verified_metadata', 'to_verify'), id);
    references(sources, w.source_ids, id, w.verification === 'verified_metadata');
    if (w.parent_work_id !== undefined) reference(works, w.parent_work_id, id);
    if (w.contains_work_ids !== undefined) references(works, w.contains_work_ids, id);
  }
  const entities = table('entities');
  for (const [id, e] of entities) {
    check(e.origin === 'licensed' && text(e.name) && text(e.continuity) && text(e.summary) &&
      typeof e.notes === 'string' && e.visual_fidelity_verified === false && Array.isArray(e.traits) &&
      oneOf(e.verification, 'verified', 'partial', 'to_verify') &&
      oneOf(e.kind, 'character', 'species', 'faction', 'location', 'vehicle', 'weapon', 'equipment', 'culture',
        'biology', 'effect', 'animation', 'gameplay', 'cosmetic'), id);
    strings(e.aliases, `${id}.aliases`);
    strings(e.visual_notes, `${id}.visual_notes`);
    references(works, e.work_ids, id);
    references(sources, e.source_ids, id, e.verification !== 'to_verify');
    for (const trait of e.traits) {
      const t = record(trait, `${id}.traits`);
      check(text(t.label) && 'value' in t && oneOf(t.verification, 'verified', 'to_verify'), `${id}.traits`);
      references(sources, t.source_ids, `${id}.traits`, t.verification === 'verified');
    }
  }
  for (const [id, c] of table('coverage')) {
    reference(works, c.work_id, id);
    check(text(c.area) && oneOf(c.status, 'partial', 'indexed', 'to_verify'), id);
    strings(c.remaining, `${id}.remaining`, false);
  }
  for (const [id, x] of table('external_identities')) {
    reference(entities, x.entity_id, id);
    check(x.namespace === 'alien_base' && text(x.external_id), id);
    provenance(x.source, id);
  }
  const edges = new Set<string>();
  for (const [id, r] of table('relations')) {
    reference(entities, r.from_id, id);
    reference(entities, r.to_id, id);
    check(r.from_id !== r.to_id && typeof r.note === 'string' &&
      oneOf(r.relationship, 'game_variant_of', 'adaptation_counterpart', 'related_reference') &&
      oneOf(r.verification, 'verified', 'partial', 'to_verify'), id);
    references(sources, r.source_ids, id, r.verification === 'verified');
    const edge = JSON.stringify([r.from_id, r.relationship, r.to_id]);
    check(!edges.has(edge), `duplicate relation ${id}`);
    edges.add(edge);
  }

  // Base filters missing targets and collapses repeated targets. Reject both before it can do so.
  const links = new Map<string, Binding>();
  for (const [id, b] of table('bindings')) {
    check(b.consumer === policy.consumer, `${id}.consumer`);
    check(b.collection === pin.collection && text(b.local_id), `${id}.collection/local_id`);
    const target = reference(entities, b.entity_id, id);
    check(b.target_verification === target.verification, `${id}.target_verification`);
    check(b.relationship === 'documentary_reference' && b.visual_fidelity_verified === false, id);
    const key = JSON.stringify([b.consumer, b.collection, b.local_id, b.entity_id]);
    check(!links.has(key), `duplicate binding ${id}`);
    links.set(key, {binding_id: id, source: provenance(b.source, id)});
  }
  return links;
}

function byId(a: Evidence, b: Evidence) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Verify the original UTF-8 bytes and the entire consumer profile before creating a registry.
 * The bench supplies a trusted lock (including any known publisher omissions) and
 * separately hashes the unfiltered corpus. Requires Web Crypto, not a file or a URL.
 * Reject on the first discrepancy; never mutate the input or replace a previous reader.
 */
export async function openBaseA03(bytes: Uint8Array, lock: Pin,
  createRegistry: (snapshot: unknown) => RegistryA03): Promise<ReadOnlyA03> {
  // Snapshot both inputs before yielding to the digest.
  const pin = structuredClone(lock);
  check(bytes.byteLength === pin.file.bytes, 'file.bytes');
  const copy = new Uint8Array(bytes);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', copy));
  check(Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') === pin.file.sha256, 'file.sha256');
  const data = record(JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(copy)), 'snapshot');
  const links = validate(data, pin);
  const registry = createRegistry(data);
  const {options: {consumer: owner}, collection: scope, version, dataset_sha256} = pin;
  return {
    version, dataset_sha256,
    resolve({consumer, collection, local_id}) {
      check(consumer === owner && collection === scope && text(local_id), 'query');
      const candidates = registry.resolveLocal(consumer, local_id, collection).map(entity => {
        const {id, origin, continuity, verification, work_ids, source_ids} = entity;
        const link = links.get(JSON.stringify([consumer, collection, local_id, id]));
        check(link, `unexpected target ${id}`);
        return {id, origin, continuity, verification, work_ids: [...work_ids], source_ids: [...source_ids],
          binding_id: link.binding_id, source: {...link.source}};
      }).sort(byId);
      const edges = new Map<string, Relation>();
      for (const candidate of candidates) {
        for (const {id, from_id, to_id, relationship, verification, source_ids} of registry.relations(candidate.id)) {
          edges.set(id, {id, from_id, to_id, relationship, verification, source_ids: [...source_ids]});
        }
      }
      const status = candidates.length === 0 ? 'unmapped' : candidates.length === 1 ? 'unique' : 'ambiguous';
      return {consumer, collection, local_id, status, candidates, relations: [...edges.values()].sort(byId)};
    },
  };
}
