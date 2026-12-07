/** Prints the ASP facts of the running example (plain and compact). Usage: node --experimental-strip-types journal/running-example/facts.mjs */
import { readFileSync } from "node:fs";
import { normalizeGraphData, buildAspFactsFromGraph } from "../../src/lib/kliqueasp/graph/graphModel.ts";
const here = new URL(".", import.meta.url);
const graph = normalizeGraphData(JSON.parse(readFileSync(new URL("data.json", here), "utf8")), JSON.parse(readFileSync(new URL("config.json", here), "utf8")));
for (const compact of [false, true]) {
  const b = buildAspFactsFromGraph(graph, undefined, { compact });
  console.log(`% ---- compact=${compact} (${b.facts.length} bytes)`);
  console.log(b.facts);
}
