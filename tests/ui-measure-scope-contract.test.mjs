import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const structural = await readStructuralPanelSource();
const motifs = await readMotifPanelSource();
const scenarios = await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8");
const integrity = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const workerMemory = await readFile(new URL("../src/lib/kliqueasp/components/WorkerMemoryReadout.svelte", import.meta.url), "utf8");
const solver = await readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8");
const contextual = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");

test("modularity reports its resolution, weighting, and graph population", () => {
  assert.match(structural, /\{ label: "Modularity Qγ", value: formatNumber\(modularity, 4\), emphasis: true, hint: `γ = \$\{communityResolution\}\$\{communityUsesEdgeWeights \? " · weighted" : ""\}`/);
  assert.match(structural, /import \{ formatNumber \} from "\.\.\/\.\.\/graph\/formatNumber\.ts"/);
  // The panel header states the analyzed population for every task, communities included.
  assert.match(structural, /\{graphNodesCount\} \{graphNodesCount === 1 \? "node" : "nodes"\} · \{graphLinksCount\} \{graphLinksCount === 1 \? "edge" : "edges"\} in the filtered graph/);
  assert.match(structural, /Exact modularity maximization with γ = \{communityResolution\}[\s\S]*?weighted with the values mapped onto edges/);
  assert.match(structural, /Qγ is the sum divided by 4·M²·q/);
});

test("triad proportions state which complete classified triads form each denominator", () => {
  // The signed-triad tab is the last tab of the panel: its collapsed method block holds the metric definitions.
  const methodStart = motifs.lastIndexOf("<MethodDetails>");
  const methodEnd = motifs.indexOf("</MethodDetails>", methodStart);
  assert.ok(methodStart >= 0 && methodEnd > methodStart, "triad metric definitions should remain in the method block");
  const disclosure = motifs.slice(methodStart, methodEnd);
  assert.match(disclosure, /The balanced share is computed only over the complete triads classified in the filtered graph/);
  assert.match(motifs, /\{scenario\.commonTriads\} triads classified in all scenarios · balanced share on the common core/);
  assert.match(disclosure, /The first share uses the complete triads classified in each scenario[\s\S]*?The share on the common core uses only the same triad IDs, classified in all scenarios/);
  assert.match(disclosure, /triads absent from the observed union remain unclassified/);
  assert.doesNotMatch(motifs, /\bn\/d\b/, "missing shares read n/a");
  assert.match(disclosure, /\u201cUnclassified\u201d does not mean \u201cunbalanced\u201d/);
});

test("scenario membership counts show their scenario and optimum denominators", () => {
  assert.match(scenarios, /Present in \{membership\.scenarioSupportCount\}\/\{comparison\.scenarioCount\} scenari/);
  assert.match(scenarios, /Present in \{membership\.optimalAnswerSetCount\}\/\{membership\.totalOptimalAnswerSetCount\} maximum cliques computed/);
});

test("displayed duration, memory, and violation quantities include units or explicit count labels", () => {
  assert.match(structural, /\{formatNumber\(timeMs, 1\)\} ms/);
  assert.match(integrity, /\{ label: "Declared violations", value: formatNumber\(violations\.length\)/);
  assert.match(workerMemory, /formatNumber\(bytes \/ \(1024 \* 1024\), 2\)\} MiB/);
  assert.match(workerMemory, /formatNumber\(milliseconds, 2\)\} ms/);
  assert.match(solver, /\{ label: "Time", value: `\$\{formatNumber\(stats\.timeMs, 2\)\} ms` \}/);
  assert.match(solver, /\{formatNumber\(stats\.nodesCount\)\} nodes analyzed/);
  assert.match(solver, /\{formatNumber\(stats\.linksCount\)\} edges analyzed/);
  assert.match(contextual, /\{graphNodesCount\} nodes · \{graphEdgesCount\} edges in the filtered graph · minimum size/);
  assert.match(contextual, /\{ label: "Optimal size", value: formatNumber\(maximumSize, 0\), hint: "selected nodes"/);
});
