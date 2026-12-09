import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { createIntegratedShipBoardingV14 } = qa.load("app/game/systems/shipBoardingLayoutV14.ts");
const { createShipBoardingV1, shipBoardingClassIdsV1 } = qa.load("app/game/systems/shipBoardingV1.ts");
const { huntCustomLevelBindingV1, huntCustomLevelResumeIssueV1 } = qa.load("app/game/systems/huntCustomLevelV1.ts");

test("new boardings use detailed interiors while old native checkpoints retain their exact terrain", () => {
  for (const shipClassId of shipBoardingClassIdsV1()) {
    const request = { direction: "attack", shipClassId, seed: 42, approach: "stealth" };
    const deep = createIntegratedShipBoardingV14(request);
    assert.ok(deep.interior?.rooms.length >= 7, shipClassId);
    assert.deepEqual(deep.errors, []);
    const deepBinding = { customLevelV1: huntCustomLevelBindingV1(deep.level) };
    assert.equal(huntCustomLevelResumeIssueV1(deepBinding.customLevelV1,
      createIntegratedShipBoardingV14(request, deepBinding).level), null);
    const old = createShipBoardingV1(request);
    const checkpoint = { customLevelV1: huntCustomLevelBindingV1(old.level) };
    const resumed = createIntegratedShipBoardingV14(request, checkpoint);
    assert.equal(resumed.interior, null);
    assert.equal(huntCustomLevelResumeIssueV1(checkpoint.customLevelV1, resumed.level), null);
    const tampered = { customLevelV1: { ...checkpoint.customLevelV1, fingerprint: "foreign-world" } };
    assert.equal(huntCustomLevelResumeIssueV1(tampered.customLevelV1,
      createIntegratedShipBoardingV14(request, tampered).level), "custom-level-mismatch");
  }
});

test("changing the approach cannot reuse a differently tuned cached mission", () => {
  const request = { direction: "attack", shipClassId: shipBoardingClassIdsV1()[0], seed: 42 };
  const assault = createIntegratedShipBoardingV14({ ...request, approach: "assault" });
  const stealth = createIntegratedShipBoardingV14({ ...request, approach: "stealth" });
  assert.notEqual(assault, stealth);
  assert.equal(stealth, createIntegratedShipBoardingV14({ ...request, approach: "stealth" }));
  assert.equal(createIntegratedShipBoardingV14(request, undefined, true).interior, null);
});
