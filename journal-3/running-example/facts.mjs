/** Prints the ASP facts of the running example (plain and compact). Usage: node --experimental-strip-types journal-3/running-example/facts.mjs */
import { readFileSync } from "node:fs";
import { normalizeGraphData, buildAspFactsFromGraph } from "../../src/lib/kliqueasp/graph/graphModel.ts";
// The running example is distributed with the system (Sandbox: "Running example").
const examples = new URL("../../src/lib/kliqueasp/data/examples/", import.meta.url);
const graph = normalizeGraphData(JSON.parse(readFileSync(new URL("running-example.json", examples), "utf8")), JSON.parse(readFileSync(new URL("running-example.config.json", examples), "utf8")));
for (const compact of [false, true]) {
  const b = buildAspFactsFromGraph(graph, undefined, { compact, includeEdgeProvenance: false });
  console.log(`% ---- compact=${compact} (${b.facts.length} bytes)`);
  console.log(b.facts);
}
