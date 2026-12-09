import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { attachGameClientCaptureWriteV1 } from "./helpers/game-client-capture-write-v1.mjs";

// Execute the actual owning callbacks and JSX admission expressions. Only the
// asynchronous checkpoint writer, React setters and clinical boundary are
// controlled here; this does not stand in for the mounted medical journey.
const source = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = new Map(), suspendedProps = [], clinicalDisabledProps = [];
const visit = node => {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) declarations.set(node.name.text, node);
  if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
    const component = node.tagName.getText(ast);
    for (const attribute of node.attributes.properties) {
      if (!ts.isJsxAttribute(attribute) || !attribute.initializer || !ts.isJsxExpression(attribute.initializer)) continue;
      if (component === "ShipInterior25D" && attribute.name.text === "suspended") suspendedProps.push(attribute.initializer.expression);
      if (component === "ProstheticsWorkshopPanelV1" && attribute.name.text === "disabled") clinicalDisabledProps.push(attribute.initializer.expression);
    }
  }
  ts.forEachChild(node, visit);
};
visit(ast);
assert.equal(suspendedProps.length, 1, "One physical ship owns the observed navigation");
assert.equal(clinicalDisabledProps.length, 1, "One physical medical panel owns treatment commands");

const evaluate = (expression, environment) => {
  assert.ok(expression, "The production expression must exist");
  const compiled = ts.transpileModule(`return (${expression.getText(ast)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return new Function(...Object.keys(environment), compiled)(...Object.values(environment));
};
const callback = (name, environment) => {
  const declaration = declarations.get(name);
  assert.ok(declaration && ts.isCallExpression(declaration.initializer), `Actual ${name} callback exists`);
  return evaluate(declaration.initializer.arguments[0], environment);
};

function client(overrides = {}) {
  const owner = "2026-12-09T08:00:00.000Z";
  const catalog = { slots: [{ id: "owned-slot", status: "ready", ownerCreatedAt: owner, revision: 7 }] };
  const pending = [], writes = [], messages = [], busyTransitions = [];
  let checkpointKind = null, legacyBusy = false, clinicalCalls = 0;
  const environment = attachGameClientCaptureWriteV1({
    screen: "deck", badlandsNativePlayingV1: false,
    pendingTrophyCommitRef: { current: null }, sessionAliveRef: { current: true }, hydrated: true,
    campaignOperationRef: { current: false }, archiveTransferBusy: false, pendingHuntResult: null,
    saveFailure: null, nurseryPersistenceHealthyRef: { current: true }, campaignCatalog: catalog,
    entry: { slotId: "owned-slot", ownerCreatedAt: owner }, loadCampaignSlots: () => catalog,
    saveRef: { current: { createdAt: owner, profile: { clanMarks: 80 }, justice: { declaration: null } } },
    campaignLocation: "deck", campaignMenuSceneKey: "ship-deck",
    setCampaignCheckpointKind: kind => { checkpointKind = kind; busyTransitions.push(kind); },
    // Keep the old setter executable so this same behavioral test demonstrates
    // the regression against the prior boolean-only implementation.
    setCampaignSaveBusy: busy => { legacyBusy = busy; busyTransitions.push(busy); },
    setCampaignCatalog: () => {}, setCampaignSaveMessage: message => messages.push(message),
    saveCampaignCheckpoint: (slotId, options) => {
      writes.push({ slotId, options });
      return new Promise((resolve, reject) => pending.push({ resolve, reject }));
    },
    shipStationOpen: false, settingsOpen: false, trophyWorkshop: null, personalLegacyOverlayR2: false,
    archiveRecoveryIssue: null, gameFocusedV89: true,
    resumableHunt: null, activeHuntSessionRef: { current: null },
    rescuePhysicalActivityRefusalR1EE: () => null,
    playerWorkshopPresenceV1: () => ({ kind: "ship", roomId: "medbay", atTreatmentStation: true }),
    transactPlayerProstheticsV1: () => { clinicalCalls++; return { ok: false, message: "Clinical boundary reached" }; },
    playerProstheticsSavePatchV1: () => null,
    persistSocialProgress: () => assert.fail("A clinical write must not run while a checkpoint owns the transaction"),
    ...overrides,
  });
  Object.defineProperties(environment, {
    campaignCheckpointKind: { enumerable: true, get: () => checkpointKind },
    campaignSaveBusy: { enumerable: true, get: () => {
      const derived = declarations.get("campaignSaveBusy")?.initializer;
      return derived ? evaluate(derived, { campaignCheckpointKind: checkpointKind }) : legacyBusy;
    } },
    save: { enumerable: true, get: () => environment.saveRef.current },
  });
  return {
    environment, catalog, pending, writes, messages, busyTransitions,
    begin: callback("saveManagedCheckpoint", environment),
    suspended: change => Boolean(evaluate(suspendedProps[0], { ...environment, ...change })),
    clinicalDisabled: () => Boolean(evaluate(clinicalDisabledProps[0], environment)),
    treat: () => callback("commitPlayerProstheticsV1", { ...environment, screen: "medbay" })({ action: "restore", slot: "torso" }),
    clinicalCalls: () => clinicalCalls,
    finish: (ok = true) => pending.at(-1).resolve({ ok, catalog, message: ok ? "Stored" : "Storage refused" }),
  };
}

test("a pending background checkpoint preserves the real physical navigation admission while owning the write lock", async () => {
  const c = client();
  assert.equal(c.suspended(), false);
  const save = c.begin("auto");
  assert.equal(c.writes.length, 1);
  assert.equal(c.writes[0].options.kind, "auto");
  assert.equal(c.environment.campaignOperationRef.current, true);
  assert.equal(c.environment.campaignSaveBusy, true, "Background persistence still blocks concurrent mutations");
  assert.equal(c.suspended(), false, "Autosave must not trigger the native stop() that discards the current path");
  c.finish();
  assert.equal(await save, true);
  assert.equal(c.suspended(), false);
});

test("a pending manual checkpoint still suspends physical navigation", async () => {
  const c = client(), save = c.begin("manual", 2);
  assert.equal(c.environment.campaignSaveBusy, true);
  assert.equal(c.suspended(), true);
  assert.equal(c.writes[0].options.index, 2);
  assert.equal(c.writes[0].options.expectedRevision, 7);
  c.finish();
  assert.equal(await save, true);
  assert.equal(c.suspended(), false);
});

test("background persistence never overrides an overlay, archive transaction, recovery or lost focus", async () => {
  const c = client(), save = c.begin("auto");
  for (const blocker of [
    { shipStationOpen: true }, { settingsOpen: true }, { trophyWorkshop: {} },
    { personalLegacyOverlayR2: true }, { archiveTransferBusy: true },
    { archiveRecoveryIssue: "pending recovery" }, { gameFocusedV89: false },
  ]) assert.equal(c.suspended(blocker), true, JSON.stringify(blocker));
  c.finish();
  await save;
});

for (const kind of ["auto", "manual"]) {
  test(`${kind}: both medical UI and actual clinical callback refuse a pending checkpoint without a write`, async () => {
    const c = client(), save = c.begin(kind);
    assert.equal(c.clinicalDisabled(), true);
    assert.equal(c.treat().ok, false);
    assert.equal(c.clinicalCalls(), 0, "The clinical transaction cannot begin under the checkpoint lock");
    assert.equal(await c.begin("auto"), false, "The actual in-flight callback cannot begin another checkpoint");
    assert.equal(c.writes.length, 1);
    c.finish();
    assert.equal(await save, true);
    assert.equal(c.environment.campaignSaveBusy, false);
    assert.equal(c.environment.campaignOperationRef.current, false);
    assert.equal(c.clinicalDisabled(), false);
    assert.equal(c.treat().ok, false, "The controlled clinical boundary intentionally refuses treatment");
    assert.equal(c.clinicalCalls(), 1, "The real callback becomes available only after checkpoint completion");
  });

  for (const failure of ["refused", "rejected"]) test(`${kind}: ${failure} checkpoint releases busy and ownership in finally`, async () => {
    const c = client(), save = c.begin(kind);
    assert.equal(c.environment.campaignSaveBusy, true);
    if (failure === "rejected") c.pending[0].reject(new Error("Storage promise rejected"));
    else c.finish(false);
    assert.equal(await save, false);
    assert.equal(c.environment.campaignSaveBusy, false);
    assert.equal(c.environment.campaignOperationRef.current, false);
    assert.equal(c.suspended(), false);
    assert.match(c.messages.at(-1), /Storage/);
  });
}

test("a checkpoint with a changed campaign owner cannot enter the busy state or write", async () => {
  const c = client();
  c.environment.saveRef.current.createdAt = "2026-12-09T09:00:00.000Z";
  assert.equal(await c.begin("auto"), false);
  assert.equal(c.writes.length, 0);
  assert.equal(c.busyTransitions.length, 0);
  assert.equal(c.environment.campaignSaveBusy, false);
  assert.equal(c.suspended(), false);
});
