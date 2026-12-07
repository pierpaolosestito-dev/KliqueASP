import test from "node:test";
import assert from "node:assert/strict";
import { presentAnalysisError } from "../src/lib/kliqueasp/graph/analysisErrorPresentation.ts";

test("solver failures have a concise user message and retain technical detail", () => {
  const presentation = presentAnalysisError("clingo did not complete the enumeration (UNKNOWN)");
  assert.equal(presentation.message, "The analysis was not completed. Try again or open the technical details.");
  assert.equal(presentation.technicalDetails, "clingo did not complete the enumeration (UNKNOWN)");
});

test("graph-analysis jargon in diagnostics stays behind technical details", () => {
  for (const detail of [
    "The why-not certificate was not completed.",
    "The witness walk repeats a round.",
    "Membership error in the near-match."
  ]) {
    const presentation = presentAnalysisError(detail);
    assert.equal(presentation.message, "The analysis was not completed. Try again or open the technical details.");
    assert.equal(presentation.technicalDetails, detail);
  }
});

test("short mixed-language graph diagnostics keep their source text in technical details", () => {
  const sourceMessage = "The mapping of the required attribute is missing";
  const presentation = presentAnalysisError(sourceMessage);
  assert.equal(presentation.message, "The analysis was not completed. Try again or open the technical details.");
  assert.equal(presentation.technicalDetails, sourceMessage);
});

test("timeouts suggest a useful next step", () => {
  const presentation = presentAnalysisError("Time limit exceeded (60 s): the computation was interrupted.");
  assert.match(presentation.message, /Reduce the graph/);
  assert.match(presentation.message, /Data and configuration → Compute options/);
  assert.equal(presentation.technicalDetails, "Time limit exceeded (60 s): the computation was interrupted.");
});

test("cancelled calculations are described as incomplete", () => {
  assert.match(presentAnalysisError("Count cancelled; the partial total was discarded.").message, /Computation interrupted/);
});

test("empty projection and unavailable engine errors avoid internal terms", () => {
  const empty = presentAnalysisError("No ASP facts were generated from the current visible projection.");
  assert.match(empty.message, /Check the filters and the mapping/);
  assert.doesNotMatch(empty.message, /ASP/);

  const unavailable = presentAnalysisError("The clingo worker is not available.");
  assert.match(unavailable.message, /compute engine is not available/);
  assert.doesNotMatch(unavailable.message, /clingo|worker/i);
});

test("configuration errors give a user-facing next step and preserve the JSON detail", () => {
  const temporal = "motif.temporal.maximumSpan is not applicable: declare graphMapping.edge.validity.numericUnit for numeric timestamps";
  const temporalPresentation = presentAnalysisError(temporal);
  assert.match(temporalPresentation.message, /unit of numeric times/);
  assert.match(temporalPresentation.message, /Data and configuration → Optional fields and attributes/);
  assert.equal(temporalPresentation.technicalDetails, temporal);
  assert.doesNotMatch(temporalPresentation.message, /graphMapping|motif\.temporal/);

  const attributeDetail = "The attribute 'polarity' is not mapped in graphMapping.edge.attributes.";
  const attribute = presentAnalysisError(attributeDetail);
  assert.match(attribute.message, /graph attribute \(edge\)/);
  assert.match(attribute.message, /Data and configuration → Optional fields and attributes/);
  assert.equal(attribute.technicalDetails, attributeDetail);

  const invalidConfig = "graphAnalysis.signedTriads.edgeTypes must contain non-empty values.";
  const invalidAnalysis = presentAnalysisError(invalidConfig);
  assert.match(invalidAnalysis.message, /configuration required by this analysis is not valid/);
  assert.match(invalidAnalysis.message, /Data and configuration/);
  assert.doesNotMatch(invalidAnalysis.message, /graphAnalysis/);
  assert.equal(invalidAnalysis.technicalDetails, invalidConfig);
});

test("an impossible dominating set is distinct from an unverified target diagnosis", () => {
  const presentation = presentAnalysisError(
    "Coverage is impossible, but the target diagnosis was not verified: the why-not certificate was not completed (UNKNOWN)."
  );
  assert.equal(
    presentation.message,
    "Coverage is impossible; the list of uncovered nodes was not verified. Open the technical details."
  );
  assert.match(presentation.technicalDetails ?? "", /why-not/);
});

test("localized covering-diagnosis failures keep their technical detail behind a clear summary", () => {
  const detail = "Coverage is impossible, but the verification of the uncovered nodes failed the independent check on the current graph.";
  const presentation = presentAnalysisError(detail);
  assert.equal(
    presentation.message,
    "Coverage is impossible; the list of uncovered nodes was not verified. Open the technical details."
  );
  assert.equal(presentation.technicalDetails, detail);
});

test("an impossible path is distinct from an unverified optional explanation", () => {
  const presentation = presentAnalysisError(
    "The path is impossible, but the diagnosis was not verified: the bounded-reachability certificate was not completed (UNKNOWN)."
  );
  assert.equal(
    presentation.message,
    "No path exists with the constraints set; the detailed explanation was not verified. Open the technical details."
  );
  assert.match(presentation.technicalDetails ?? "", /UNKNOWN/);
});

test("plain prerequisite messages stay intact and long errors remain inspectable", () => {
  assert.deepEqual(presentAnalysisError("Select at least one group."), { message: "Select at least one group." });
  for (const detail of [
    "TypeError: Cannot read properties of undefined (reading 'id')",
    "Failed to fetch",
    "Script error."
  ]) {
    const presentation = presentAnalysisError(detail);
    assert.equal(presentation.message, "The analysis was not completed. Try again or open the technical details.");
    assert.equal(presentation.technicalDetails, detail);
  }

  const longError = "Unexpected error: " + "x".repeat(250);
  const presentation = presentAnalysisError(longError);
  assert.match(presentation.message, /technical details/);
  assert.equal(presentation.technicalDetails, longError);
  assert.deepEqual(presentAnalysisError(" "), { message: "" });
});

test("structural counterfactual fallback messages stay concise in the visible error state", () => {
  for (const message of [
    "The result is not interpretable and was not shown.",
    "Could not verify all minimum-cost changes to include the selected node in the k-core; partial results are not shown.",
    "The proposal was not verified and was not shown."
  ]) {
    assert.deepEqual(presentAnalysisError(message), { message });
  }
});

test("oversized solver input suggests reducing the selected graph projection", () => {
  const detail = "The ASP program occupies 7,143,927 bytes and exceeds the safe limit of 1,000,000 bytes of the WASM solver. Reduce the graph or apply filters before the analysis.";
  const presentation = presentAnalysisError(detail);

  assert.match(presentation.message, /Narrow the time window or apply filters/);
  assert.doesNotMatch(presentation.message, /ASP|WASM|solver/);
  assert.equal(presentation.technicalDetails, detail);
});

test("WASM memory exhaustion gives a next step and never implies a partial result", () => {
  const detail = "RuntimeError: memory access out of bounds\n    at clingo-web-worker.js:1:44677";
  const presentation = presentAnalysisError(detail);

  assert.match(presentation.message, /The engine ran out of memory/);
  assert.match(presentation.message, /Narrow the time window or apply filters/);
  assert.match(presentation.message, /no partial result/);
  assert.doesNotMatch(presentation.message, /WASM|out of bounds|clingo/);
  assert.equal(presentation.technicalDetails, detail);
});
