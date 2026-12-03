"use client";
import { useEffect, useLayoutEffect, useState } from 'react';
import Mausoleum from '../game/Mausoleum';
import type { SaveGame } from '../game/types';
import { advanceHeritageLineageV152, receiveHeritageV152, sealHeritageTestamentV152, type HeritageLineageAttemptV152 } from '../game/systems/heritageV152';
import { defaultSave, loadSaveWithStatus, replaceSaveWithStatus, writeSaveWithStatus } from '../game/save';
import { CHRONICLE_EVIDENCE, CHRONICLE_RITES, normalizeClanChronicle } from "../game/systems/clanChronicle";
import { createNurseryCampaign } from "../game/systems/nurseryCampaign";
import type { MausoleumProgress } from '../game/systems/mausoleum';

type Event = { kind: 'write' | 'refused' | 'sound' | 'exit'; value?: unknown };
type Audit = {
  events: Event[];
  failWrites: boolean;
  reset(preview?: boolean, ancient?: boolean, heir?: boolean): void;
  suspend(value: boolean): void;
  rerender(): void;
};
declare global { interface Window { __mausoleumAuditV94: Audit } }
const fresh = (): SaveGame => {
  const save = defaultSave('2026-10-16T00:00:00.000Z');
  return { ...save, settings: { ...save.settings, controlBindings: {
    ...save.settings.controlBindings,
    'hunt.moveLeft': ['KeyQ'], 'hunt.moveRight': ['KeyE', 'ArrowRight'],
    'hunt.interact': ['KeyF'], 'hunt.pause': ['KeyP'],
  } } };
};
const lineageFixture = () => {
  const ancestor = defaultSave('2026-10-15T00:00:00.000Z');
  ancestor.profile = { ...ancestor.profile, hunterName: 'Kha’ra', rankId: 'elder', honor: 1900 };
  ancestor.appearance = { ...ancestor.appearance, biomaskId: 'wolf' };
  ancestor.trophies.push({ id: 'test-vey', missionId: 'jungle-vey', definitionId: 'trophy-vey',
    targetName: 'Commandante Vey', targetKind: 'human', partId: 'insignia', condition: 'intact', quality: 'worthy',
    difficultyId: 'hunter', score: 100, claimedAt: '2026-10-15T01:00:00.000Z' });
  const sealed = sealHeritageTestamentV152(ancestor, { trigger: 'elder-retirement', weaponId: 'combistick' }, '2026-10-15T02:00:00.000Z');
  if (!sealed.ok) throw new Error(sealed.reason);
  const heir = receiveHeritageV152(fresh(), sealed.state.testament, new Set(), '2026-10-16T00:00:00.000Z');
  if (!heir.ok) throw new Error(heir.reason);
  return heir.save;
};
const auditSaveKey = 'mausoleum-archive-playwright';
const ancientFixtureKey = 'mausoleum-ancient-view-fixture';
// Story receipts stand in for the entry rank in this browser fixture. They never enter the campaign writer.
const ancientChronicle = normalizeClanChronicle({ version: 1,
  evidence: CHRONICLE_EVIDENCE.map(({ id, sourceId }) => ({ id, sourceId })),
  rites: CHRONICLE_RITES.filter(rite => rite.grantsRankId).map(({ id, sourceId }) => ({ id, sourceId })),
  legacyRecognition: null,
});
const loadCampaign = () => {
  const result = loadSaveWithStatus(window.localStorage, auditSaveKey);
  return result.loaded ? result.save : fresh();
};
const idle = () => {};
const audit: Audit = { events: [], failWrites: false, reset: idle, suspend: idle, rerender: idle };
export default function MausoleumDlcQa20261203() {
  const [save, setSave] = useState<SaveGame>(fresh), [epoch, setEpoch] = useState(0);
  const [preview, setPreview] = useState(false), [suspended, setSuspended] = useState(false);
  const [ancient, setAncient] = useState(false), [ready, setReady] = useState(false);
  const [, update] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setSave(loadCampaign());
      setAncient(sessionStorage.getItem(ancientFixtureKey) === 'yes');
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useLayoutEffect(() => {
    if (!ready) return;
    window.__mausoleumAuditV94 = audit;
    // Register after commit, before the browser can observe the mounted scene.
    // Each cleanup owns only its callbacks, including StrictMode's replay.
    const controls: Pick<Audit, 'reset' | 'suspend' | 'rerender'> = {
      reset(nextPreview = false, nextAncient = false, heir = false) {
        setAncient(nextAncient);
        if (nextAncient) sessionStorage.setItem(ancientFixtureKey, 'yes');
        else sessionStorage.removeItem(ancientFixtureKey);
        audit.events = []; audit.failWrites = false;
        const result = replaceSaveWithStatus(heir ? lineageFixture() : fresh(), window.localStorage, auditSaveKey);
        if (!result.persisted) throw new Error('Fixture save initialization refused');
        setSave(result.save); setPreview(nextPreview); setSuspended(false); setEpoch(value => value + 1);
      },
      suspend: setSuspended,
      rerender: () => update(value => value + 1),
    };
    Object.assign(audit, controls);
    return () => {
      for (const name of ['reset', 'suspend', 'rerender'] as const) {
        if (audit[name] === controls[name]) audit[name] = idle;
      }
    };
  }, [ready]);
  const persist = (progress: MausoleumProgress) => {
    const result = audit.failWrites ? null : writeSaveWithStatus(
      { ...save, homeworld: { ...save.homeworld, mausoleum: progress } }, window.localStorage, auditSaveKey,
    );
    audit.events.push({ kind: result?.persisted ? 'write' : 'refused', value: progress });
    if (!result?.persisted) return false;
    setSave(result.save);
    return true;
  };
  const recordLineage = (attempt: HeritageLineageAttemptV152) => {
    const change = advanceHeritageLineageV152(save, attempt);
    if (!change.ok) return { ok: false, message: change.reason };
    const result = audit.failWrites ? null : writeSaveWithStatus({ ...save, heritageV152: change.state }, window.localStorage, auditSaveKey);
    if (!result?.persisted) return { ok: false, message: 'Écriture refusée.' };
    setSave(result.save);
    return { ok: true, message: change.message };
  };
  // Mausoleum captures its return ticket on mount. Restore both the campaign
  // and its view prerequisites before mounting it or exposing the audit controls.
  if (!ready) return null;
  const viewSave = ancient ? { ...save, prologue: { ...createNurseryCampaign(), chronicle: ancientChronicle } } : save;
  return <Mausoleum key={epoch} save={preview ? null : viewSave} suspended={suspended} source="menu"
    onProgress={persist} onLineage={recordLineage} onSound={value => audit.events.push({ kind: 'sound', value })}
    onExit={() => audit.events.push({ kind: 'exit' })}/>;
}
