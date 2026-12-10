import assert from "node:assert/strict";
import ts from "typescript";

/** Execute the production callback verbatim without mounting the entire campaign
 * coordinator. Its storage and React publication refs are supplied by the harness. */
export function nativeMimicryWriterModuleV276(source) {
  const file = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [], reconciliation = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isCallExpression(node.initializer) && node.initializer.arguments.length > 0 &&
        ts.isArrowFunction(node.initializer.arguments[0])) {
      if (node.name.getText(file) === "commitMimicryProgramV276") found.push(node.initializer.arguments[0].getText(file));
      if (node.name.getText(file) === "reconcileMimicryAttemptV276") reconciliation.push(node.initializer.arguments[0].getText(file));
    }
    ts.forEachChild(node, visit);
  }
  visit(file); assert.equal(found.length, 1, "one real campaign programming writer");
  assert.equal(reconciliation.length, 1, "one real campaign programming reconciliation boundary");
  return `
import {createMimicryProfileV276} from './systems/mimicryProfileV276';
import {mimicryCapturedGoalsV276} from './systems/mimicryCapturedGoalsV276';
import {availableMimicryClipsV275} from './systems/mimicryTrapsV275';
import {retainUnchangedSaveReferencesV276} from './systems/mimicrySaveReferencesV276';
import {writeSaveWithStatus as nativeWrite,reconcileSaveWrite as nativeReconcile} from './save';
export function createNativeMimicryWriterV276(host) {
  const sessionAliveRef=host.sessionAliveRef??{current:true},campaignOperationRef=host.campaignOperationRef??{current:null};
  const pendingTrophyCommitRef={current:null},nurseryWriteAttemptRef={current:null};
  const pendingSocialWriteRef={current:null},pendingTerminalRunRef={current:null};
  const reserveCapturePendingUpdateRefV1=host.reserveCapturePendingUpdateRefV1??{current:null};
  const activeHuntSessionRef={current:null},saveRef=host.saveRef,entry={ownerCreatedAt:host.owner};
  const mimicryWriteAttemptRefV276=host.writeAttemptRef??{current:null};
  const setSave=host.setSave,setSaveFailure=host.setSaveFailure;
  const writeSaveWithStatus=next=>nativeWrite(next,host.storage,host.key);
  const reconcileSaveWrite=(attempt,owner)=>nativeReconcile(attempt,owner,host.storage,host.key);
  const reconcileMimicryAttemptV276=${reconciliation[0]};
  const outsideScope=()=>{throw new Error('Managed exploration admission is outside this isolated writer fixture');};
  const isExplorationMission=outsideScope,explorationWriteFailure=outsideScope,reconcileHuntWrite=outsideScope;
  return ${found[0]};
}
`;
}

export function nativeMimicryProgramActionV276(source) {
  const file = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [];
  function visit(node) {
    if (ts.isBinaryExpression(node) && node.left.getText(file) === "mimicryProgramActionRefV275.current" &&
        ts.isArrowFunction(node.right) && node.right.getText(file).includes("normalizeMimicryProgramV275"))
      found.push(node.right.getText(file));
    ts.forEachChild(node, visit);
  }
  visit(file); assert.equal(found.length, 1, "one real native pause programming action");
  return `export function createNativeMimicryProgramActionV276(host) {
    const game=host.game,mission=host.mission,mimicryWriterRefV276={current:host.writer};
    const pendingMimicryProgramRefV276=host.pendingRef;
    const setMimicryPersistenceErrorV276=host.setError,setUi=host.setUi??(()=>{});
    return ${found[0]};
  }`;
}
