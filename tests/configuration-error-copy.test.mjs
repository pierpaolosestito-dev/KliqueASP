import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getUserFacingConfigurationError } from "../src/lib/kliqueasp/graph/configurationErrorCopy.ts";

test("configuration errors replace internal JSON paths with the supplied action", () => {
  const fallback = "Open Data and configuration and check the candidate edges.";

  assert.equal(
    getUserFacingConfigurationError(
      new TypeError("edgeAdditions[2].sourceNodeId must specify a node ID."),
      fallback
    ),
    fallback
  );
  assert.equal(
    getUserFacingConfigurationError(
      new TypeError("Replacements require graphMapping.edge.typeField."),
      fallback
    ),
    fallback
  );
  assert.equal(
    getUserFacingConfigurationError(new Error("The computation was interrupted."), fallback),
    "The computation was interrupted."
  );
});

test("primary configuration messages use graph terms and direct users to the correction area", async () => {
  const app = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const integrityReadiness = app.slice(
    app.indexOf("$: integrityRepairDataReadiness = (() => {"),
    app.indexOf("\n  let query =")
  );

  assert.match(integrityReadiness, /map a field to the type in the data mapping/);
  assert.doesNotMatch(integrityReadiness, /reasons\.push\([^\n]*(?:graphMapping|graphIntegrity|graphAnalysis)\./);
  assert.match(app, /Add candidate edges with source, target and cost in Data and configuration/);
  assert.match(app, /getUserFacingConfigurationError\(\s*error,\s*"The candidate-edge configuration is not valid/);
  assert.doesNotMatch(app, /(?:structural\w+Error|integrityRepairError)\s*=\s*"[^"]*(?:graphMapping|graphIntegrity|graphAnalysis)\./);
  assert.doesNotMatch(app, /(?:structural\w+Error|integrityRepairError)\s*=\s*"[^"]*edgeAdditions/);
});
