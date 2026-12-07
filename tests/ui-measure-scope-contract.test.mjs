import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const structural = await readFile(new URL("../src/lib/kliqueasp/components/StructuralAnalysisPanel.svelte", import.meta.url), "utf8");
const motifs = await readFile(new URL("../src/lib/kliqueasp/components/MotifAnalysisPanel.svelte", import.meta.url), "utf8");
const scenarios = await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8");
const integrity = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const workerMemory = await readFile(new URL("../src/lib/kliqueasp/components/WorkerMemoryReadout.svelte", import.meta.url), "utf8");
const solver = await readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8");
const contextual = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");

test("modularity reports its resolution, weighting, and graph population", () => {
  assert.match(structural, /Qγ = \{formatItalianNumber\(modularity, 4\)\}/);
  assert.match(structural, /import \{ formatItalianNumber \} from "\.\.\/graph\/formatItalianNumber\.ts"/);
  assert.match(structural, /communities on the undirected projection of \{graphNodesCount \?\? 0\} \{countForm\(graphNodesCount \?\? 0, "node", "nodes"\)\} and \{graphLinksCount \?\? 0\} \{countForm\(graphLinksCount \?\? 0, "edge", "edges"\)\}/);
  assert.match(structural, /Exact modularity maximization with γ=\{communityResolution\}[\s\S]*?weighted with the values mapped onto edges/);
  assert.match(structural, /Qγ = \{partition\.scaledScore\} \/ \(4·\{communityUsesEdgeWeights \? "M_s" : "M"\}²·q\)/);
});

test("triad proportions state which complete classified triangles form each denominator", () => {
  assert.match(motifs, /The share is computed only over the complete triangles classified in the current projection/);
  assert.match(motifs, /\{scenario\.commonTriads\} triangles classified in all scenarios · balanced share on the common core/);
  const summary = "<summary>How to read shares and classifications</summary>";
  const summaryStart = motifs.indexOf(summary);
  const disclosureStart = motifs.lastIndexOf('<details class="scenario-interpretation">', summaryStart);
  const disclosureEnd = motifs.indexOf("</details>", summaryStart);
  assert.ok(disclosureStart >= 0 && disclosureEnd > summaryStart, "triad metric definitions should remain in a disclosure");
  const disclosure = motifs.slice(disclosureStart, disclosureEnd + "</details>".length);
  assert.match(disclosure, /The first share uses the complete triangles classified in each scenario[\s\S]*?The share on the common core uses only the same triad IDs, classified in all scenarios/);
  assert.match(disclosure, /Triads absent from the observed union remain unclassified/);
  assert.match(motifs, /<small>\u201cUnclassified\u201d does not mean \u201cunbalanced\u201d\.<\/small>/);
});

test("scenario membership counts show their scenario and optimum denominators", () => {
  assert.match(scenarios, /Present in \{membership\.scenarioSupportCount\}\/\{comparison\.scenarioCount\} scenari/);
  assert.match(scenarios, /Present in \{membership\.optimalAnswerSetCount\}\/\{membership\.totalOptimalAnswerSetCount\} maximum cliques computed/);
});

test("displayed duration, memory, and violation quantities include units or explicit count labels", () => {
  assert.match(structural, /\{formatItalianNumber\(timeMs, 1\)\} ms/);
  assert.match(integrity, /\{violations\.length\}<\/strong> declared violations found/);
  assert.match(workerMemory, /formatItalianNumber\(bytes \/ \(1024 \* 1024\), 2\)\} MiB/);
  assert.match(workerMemory, /formatItalianNumber\(milliseconds, 2\)\} ms/);
  assert.match(solver, /Computation time:<\/strong> \{formatItalianNumber\(stats\.timeMs, 2\)\} ms/);
  assert.match(solver, /Nodes analyzed:<\/strong> \{stats\.nodesCount\}/);
  assert.match(solver, /Edges analyzed:<\/strong> \{stats\.linksCount\}/);
  assert.match(contextual, /\{graphNodesCount\} nodes · \{graphEdgesCount\} visible edges · minimum size/);
  assert.match(contextual, /optimal size: <strong>\{maximumSize\}<\/strong> focal nodes/);
});
