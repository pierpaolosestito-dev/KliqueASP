import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const component = await readMotifPanelSource();

function disclosureAfter(marker) {
  const start = component.indexOf(marker);
  assert.ok(start >= 0, `missing scenario disclosure: ${marker}`);
  const end = component.indexOf("</details>", start);
  assert.ok(end > start, `scenario disclosure is not closed: ${marker}`);
  return component.slice(start, end + "</details>".length);
}

test("typed-motif scenario comparison is secondary until requested", () => {
  const block = disclosureAfter(
    '<details class="scenario-comparison-options" open={scenarioComparison !== null || pendingScenarioComparison === "motif"}>'
  );
  assert.match(block, /<summary>[\s\S]*?Scenario comparison[\s\S]*?scenario-comparison-status/);
  assert.match(block, /provenanceScenarioCount === 0 \? "not configured"/);
  assert.match(block, /Compare instances across scenarios/);
  assert.match(block, /Define at least one scenario to compare instances/);
  assert.match(block, /dispatch\("openData"\)/);
});

test("signed-triad scenario comparison keeps its own requirements inside the disclosure", () => {
  const block = disclosureAfter(
    '<details class="scenario-comparison-options" open={signedTriadScenarioComparison !== null || pendingScenarioComparison === "signedTriads"}>'
  );
  assert.match(block, /Scenario comparison/);
  assert.match(block, /Compare triads across scenarios/);
  assert.match(block, /Define at least two scenarios to compare triads/);
  assert.match(block, /dispatch\("openData"\)/);
});

test("scenario disclosures retain a visible keyboard focus indicator", () => {
  assert.match(component, /\.scenario-comparison-options > summary:focus-visible\s*\{[^}]*outline: 2px solid var\(--kq-focus\)/);
});

test("scenario comparisons are follow-up analyses placed after the result of each tab", () => {
  for (const [resultHeading, furtherHeading, marker] of [
    ['id="motif-result-heading"', 'id="motif-further-heading"', 'open={scenarioComparison !== null || pendingScenarioComparison === "motif"}'],
    ['id="signed-triad-result-heading"', 'id="signed-triad-further-heading"', 'open={signedTriadScenarioComparison !== null || pendingScenarioComparison === "signedTriads"}']
  ]) {
    const result = component.indexOf(resultHeading);
    const further = component.indexOf(furtherHeading);
    const disclosure = component.indexOf(marker);
    assert.ok(result >= 0 && further > result && disclosure > further, `${marker} must sit in Go further, after the result`);
  }
});
