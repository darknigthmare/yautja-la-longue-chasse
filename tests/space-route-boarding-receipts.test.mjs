import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Check archived browser observations. These tests do not replay a browser.
const report = async path => JSON.parse(await readFile("production/" + path, "utf8"));

test("SYS02-R1-QA-020 · le blocus produit un seul rapport de défense avant le détour", async () => {
  const block = await report("qa/evidence/space-route-incident-battle-v1-20261205/report.json");
  const trip = await report("qa/evidence/space-travel-boarding-v1-20261205/report.json");
  assert.deepEqual([...block.errors, ...trip.errors], []);
  const incident = block.runs.find(run => run.name === "blockade-boarded");
  assert.equal(incident.incidentId, "SPACE-E34");
  assert.equal(incident.route, "route-vardos-umbra");
  assert.deepEqual(incident.reports, [{outcome:"defeat", dishonour:0, via:"boarding-defence"}]);
  assert.equal(incident.recordedOption, 1);
  assert.equal(incident.delayLegs, 1);
  const contact = trip.runs.find(run => run.name === "defence-from-travel");
  assert.equal(contact.contact.direction, "defence");
  assert.equal(contact.legsDone, "arrived");
  assert.equal(contact.marksBefore - contact.marksAfter, 30);
});

test("SYS02-R1-QA-023 · ouverture contrôlée du sas et confinement de la dépressurisation", async () => {
  const hatch = await report("ship-boarding-v2-20261207/qa-v13/result.json");
  const leak = await report("ship-boarding-v2-20261207/qa-v17/browser/result.json");
  assert.ok(hatch.passed && leak.passed);
  const egress = hatch.results.find(r => r.test.includes("airborne hatch refusal and manual departure"));
  assert.equal(egress.status, "passed");
  assert.equal(egress.armedHoldSeconds, 2.2);
  assert.equal(egress.finalOutcome, "extracted");
  const vacuum = leak.results.find(r => r.test.startsWith("vacuum native disarm"));
  assert.equal(vacuum.status, "passed");
  assert.ok(vacuum.enteredHealth > vacuum.damagedHealth);
  assert.ok(vacuum.damagedHealth > vacuum.reload.health);
  assert.equal(vacuum.reload.archiveVersion, 2);
  const { afterSeal, after } = vacuum.sealed;
  assert.ok(after.elapsed > afterSeal.elapsed);
  assert.equal(after.player.health, afterSeal.player.health);
});
