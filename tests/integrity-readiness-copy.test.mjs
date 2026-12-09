import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the integrity readiness copy gives user actions and keeps JSON keys out of primary blockers", async () => {
  const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const start = graphApp.indexOf("$: integrityDataReadiness = (() => {");
  const end = graphApp.indexOf("\n  $: typedPathStaticRequirements", start);
  assert.ok(start >= 0 && end > start, "integrity readiness block must remain discoverable");
  const readiness = graphApp.slice(start, end);
  const userMessages = [...readiness.matchAll(/reasons\.push\("([^"\\]*(?:\\.[^"\\]*)*)"\)/g)]
    .map(([, message]) => message);

  assert.ok(userMessages.some((message) => message.includes("schema 2") && message.includes("mapping of the fields")));
  assert.ok(userMessages.some((message) => message.includes("data-quality rule in the advanced JSON editor")));
  assert.ok(userMessages.some((message) => message.includes("valid JSON object")));
  assert.ok(userMessages.some((message) => message.includes("at least one data-quality rule")));
  assert.ok(userMessages.every((message) => !/graphIntegrity|schemaVersion|graphMapping\./.test(message)),
    "primary blockers must not expose internal configuration keys");
  assert.match(graphApp, /class="menu-data-action" aria-label="Open Data and configuration" on:click=\{openDataPanel\}>Open Data and configuration<\/button>/);

  const repairStart = graphApp.indexOf("$: integrityRepairDataReadiness = (() => {");
  const repairEnd = graphApp.indexOf("\n  let query =", repairStart);
  const repairReadiness = graphApp.slice(repairStart, repairEnd);
  assert.match(repairReadiness, /Add at least one candidate repair action in the advanced JSON editor/);
  assert.doesNotMatch(repairReadiness, /reasons\.push\("[^"]*graphIntegrity\.repairSuggestions/);
  assert.match(graphApp, /<p class="menu-requirement">\{integrityDataReadiness\.reasons\[0\]\}<\/p>/);
});

test("the repair panel keeps the exact JSON path available only in an optional disclosure", async () => {
  const panel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
  const unconfigured = panel.indexOf('<strong>Minimum proposal not configured</strong>');
  const unconfiguredEnd = panel.indexOf("</div>", unconfigured);
  const method = panel.indexOf("<MethodDetails>");
  const methodEnd = panel.indexOf("</MethodDetails>", method);
  assert.ok(unconfigured >= 0 && unconfiguredEnd > unconfigured && method > unconfiguredEnd && methodEnd > method);

  const primaryState = panel.slice(unconfigured, unconfiguredEnd);
  assert.match(primaryState, /add candidate actions in the advanced JSON editor/);
  assert.doesNotMatch(primaryState, /graphIntegrity\.repairSuggestions/);
  assert.equal((panel.match(/graphIntegrity\.repairSuggestions/g) ?? []).length, 1);
  assert.match(panel.slice(method, methodEnd), /<code>graphIntegrity\.repairSuggestions<\/code>/);
  assert.match(panel, /on:click=\{onOpenData\}>Open Data and configuration/);
});

test("integrity readiness actions direct both checks to data and configuration", async () => {
  const panel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
  const checkAction = panel.match(/id="integrity-check-readiness"[\s\S]*?<button[^>]*on:click=\{onOpenData\}>(.*?)<\/button>/)?.[1];
  const repairAction = panel.match(/id="integrity-repair-readiness"[\s\S]*?<button[^>]*on:click=\{onOpenData\}>(.*?)<\/button>/)?.[1];

  assert.equal(checkAction, "Open Data and configuration");
  assert.equal(repairAction, "Open Data and configuration");
});
