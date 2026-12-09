/**
 * Renders the 2D figures of the paper from the running example distributed with the system
 * (src/lib/kliqueasp/data/examples/running-example*.json). Results are computed with the
 * system's own builders and native clingo; drawings use the engine of the "Export 2D" action
 * (buildGraph2DScene / buildGraph2DSvg), so each figure is what the application exports.
 *
 * Usage (repository root):
 *   node --experimental-strip-types journal/figures/render-2d.mjs
 * Requirements: `python -m clingo` and Chrome or Edge for the SVG -> PDF conversion
 * (set CHROME_PATH if the browser is not in its default location).
 * Output: journal/figures/<name>.svg and <name>.pdf
 */
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeGraphData, buildAspFactsFromGraph, buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildKPlexCompletionCounterfactualProgram, getStructuralEdgeIdentity } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { filterLinksByProvenanceScenario } from "../../src/lib/kliqueasp/graph/provenance.ts";
import { summarizeProvenanceScenarioMaximumCliques } from "../../src/lib/kliqueasp/graph/provenanceScenarioAnalysis.ts";
import {
  buildGraph2DScene, buildGraph2DSvg, buildGraph2DAbsenceLinks,
  buildGraph2DHypotheticalLinks, buildGraph2DHypotheticalEdgeAnnotations
} from "../../src/lib/kliqueasp/graph/graph2dExport.ts";

const examples = new URL("../../src/lib/kliqueasp/data/examples/", import.meta.url);
const out = new URL("./", import.meta.url);
const data = JSON.parse(readFileSync(new URL("running-example.json", examples), "utf8"));
const config = JSON.parse(readFileSync(new URL("running-example.config.json", examples), "utf8"));
const graph = normalizeGraphData(data, config);
if (!graph.valid) throw new Error(`The running example is not valid: ${JSON.stringify(graph.diagnostics)}`);

// Compact canvases: the figures are typeset two per row, so the legend is left out (the captions
// state the encoding) and the text keeps a readable size once scaled to half the text width.
const WIDTH = 440;
const HEIGHT = 330;
const TOP_GAP = 30;
const SEED = 7;
const direction = "undirected";

const layout = new Map();

/** Facts as the application builds them (provenance is used only for scenario projections). */
function facts(g) {
  return buildAspFactsFromGraph(g, undefined, { includeEdgeProvenance: false });
}

function solve(program, options) {
  const run = spawnSync("python", ["-m", "clingo", "--outf=2", "--models=0", ...options], { input: program, maxBuffer: 1 << 26 });
  if (run.status === null || !run.stdout.length) throw new Error(`clingo failed: ${run.stderr}`);
  const result = JSON.parse(run.stdout.toString());
  const witnesses = result.Call.flatMap((call) => call.Witnesses ?? []);
  const best = Array.isArray(result.Models?.Costs) ? JSON.stringify(result.Models.Costs) : null;
  return (best ? witnesses.filter((w) => JSON.stringify(w.Costs) === best) : witnesses).map((w) => w.Value);
}

function maximumCliques(g) {
  const built = facts(g);
  const sets = solve(`${built.facts}\n${buildCliqueProgram("maximum", "")}`, getCliqueModeOptions("maximum"))
    .map((atoms) => atoms.filter((a) => a.startsWith("in(")).map((a) => built.reverseIndex[Number(a.slice(3, -1))]).sort());
  return [...new Map(sets.map((s) => [s.join(","), s])).values()].sort((x, y) => x.join(",").localeCompare(y.join(",")));
}

function recordsAmong(g, nodeIds) {
  const members = new Set(nodeIds);
  return g.links.filter((l) => members.has(l.source) && members.has(l.target)).map((l) => getStructuralEdgeIdentity(l));
}

function render(name, { mode = "projection", links = graph.links, highlightedNodeIds = [], highlightedEdgeIds = [], nodeAnnotations = {}, edgeAnnotations = {}, title, scopeLabel, resultLabel = "", completionLabel = "" }) {
  const scene = buildGraph2DScene(graph.nodes, links, {
    mode,
    width: WIDTH,
    height: HEIGHT,
    graphDirection: direction,
    highlightedNodeIds,
    highlightedEdgeIds,
    edgeColors: config.colors?.edgeTypes ?? {},
    nodeTypeStyles: config.nodeTypes ?? {},
    nodeAnnotations,
    edgeAnnotations,
    seed: SEED
  });
  // Every figure reuses the layout of the whole graph, so the reader can compare them node by node.
  for (const node of scene.nodes) {
    if (!layout.has(node.id)) layout.set(node.id, { x: node.x, y: node.y + TOP_GAP });
    Object.assign(node, layout.get(node.id));
  }
  scene.height = HEIGHT + TOP_GAP;
  const svg = buildGraph2DSvg(scene, {
    title,
    scopeLabel,
    showLabels: true,
    showNodeIds: false,
    showLegend: false,
    showAnnotations: Object.keys(nodeAnnotations).length > 0,
    resultLabel,
    completionLabel
  });
  // The node/edge count drawn in the top-right corner is dropped: on a half-width canvas it collides
  // with the title, and the captions of the paper give the same information.
  const paperSvg = svg.replace(/<text x="\d+(?:\.\d+)?" y="[^"]+" text-anchor="end" fill="#64748b"[^>]*>[^<]*<\/text>/, "");
  if (paperSvg === svg) throw new Error(`${name}: count summary not found; check graph2dExport.ts`);
  writeFileSync(new URL(`${name}.svg`, out), paperSvg);
  toPdf(name, paperSvg);
  console.log(`${name}: ${scene.nodes.length} nodes, ${scene.links.length} links`);
}

function toPdf(name, svg) {
  const [w, h] = (svg.match(/<svg[^>]*\bwidth="(\d+)"\s+height="(\d+)"/) ?? []).slice(1).map(Number);
  const html = new URL(`${name}.print.html`, out);
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;padding:0}svg{display:block}</style></head><body>${svg}</body></html>`);
  const browser = [process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  if (!browser) { console.warn(`  no Chrome/Edge found: ${name}.pdf not written (the SVG is)`); rmSync(html); return; }
  const pdf = fileURLToPath(new URL(`${name}.pdf`, out));
  const run = spawnSync(browser, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, fileURLToPath(html)], { stdio: "ignore" });
  rmSync(html);
  if (run.status !== 0) console.warn(`  ${name}.pdf: the browser exited with status ${run.status}`);
}

// Figure 2 (Section 3): the running example as the system exports it, and its maximum cliques.
const cliques = maximumCliques(graph);
render("running-graph", {
  title: "Running example",
  scopeLabel: `Whole graph · ${graph.nodes.length} nodes · ${graph.links.length} records`
});
render("running-max-clique", {
  highlightedNodeIds: cliques[0],
  highlightedEdgeIds: recordsAmong(graph, cliques[0]),
  title: "Maximum clique",
  scopeLabel: "Whole graph",
  resultLabel: `Maximum clique {${cliques[0].join(", ")}} · 1 of ${cliques.length} optima`,
  completionLabel: "Optimum proven"
});

// Figure (Section 7): the same task in each declared provenance world.
const scenarioConfig = config.graphAnalysis.provenanceScenarios;
const worlds = scenarioConfig.scenarios.map((scenario) => {
  const links = filterLinksByProvenanceScenario(graph.links, { ...scenario, referenceMatching: scenarioConfig.referenceMatching, unattributedEdges: scenarioConfig.unattributedEdges });
  const projected = { ...graph, links };
  return { scenario, links, projected, cliques: maximumCliques(projected) };
});
const comparison = summarizeProvenanceScenarioMaximumCliques(worlds.map(({ scenario, projected, cliques: c }) => ({
  scenarioId: scenario.id, scenarioLabel: scenario.label, nodesCount: projected.nodes.length, linksCount: projected.links.length, timeMs: 0, maximumCliques: c
})), scenarioConfig.worldAssumption);
const status = Object.fromEntries(graph.nodes.map((n) => {
  const m = comparison.memberships.find((x) => x.nodeId === n.id);
  const label = !m || m.optimalAnswerSetCount === 0 ? "not brave" : m.stableAcrossEveryOptimalAnswerSet ? "cautious" : "brave only";
  return [n.id, label];
}));
for (const world of worlds) {
  const clique = world.cliques[0];
  render(`worlds-${world.scenario.id}`, {
    links: world.links,
    highlightedNodeIds: clique,
    highlightedEdgeIds: recordsAmong(world.projected, clique),
    nodeAnnotations: status,
    title: `World “${world.scenario.label}”`,
    scopeLabel: `Records attested by ${world.scenario.sources.join(", ")} · ${world.links.length} of ${graph.links.length}`,
    resultLabel: `Maximum clique {${clique.join(", ")}}${world.cliques.length > 1 ? ` · 1 of ${world.cliques.length} optima` : ""}`,
    completionLabel: "Labels: status across worlds"
  });
}
console.log("worlds:", worlds.map((w) => `${w.scenario.id}=${JSON.stringify(w.cliques)}`).join(" "), "status:", JSON.stringify(status));

// Figure (Section 6): the missing ties of a cohort and the cheapest counterfactual completion.
const cohort = ["a", "b", "c", "d"];
const adjacent = new Set(graph.links.flatMap((l) => [`${l.source}|${l.target}`, `${l.target}|${l.source}`]));
const missing = cohort.flatMap((u, i) => cohort.slice(i + 1).filter((v) => !adjacent.has(`${u}|${v}`)).map((v) => [u, v]));
const cohortRecords = recordsAmong(graph, cohort);
render("witness-missing-ties", {
  mode: "witness",
  links: [...graph.links, ...buildGraph2DAbsenceLinks(missing, { scope: "kplex-cohort", description: "Missing tie in the cohort" })],
  highlightedNodeIds: cohort,
  highlightedEdgeIds: cohortRecords,
  title: "Missing ties",
  scopeLabel: "Witness view · cohort {a, b, c, d}",
  resultLabel: `Not a 2-plex: missing ${missing.map(([u, v]) => `${u}–${v}`).join(", ")}`,
  completionLabel: "d misses two members"
});
const built = facts(graph);
const candidates = config.graphAnalysis.counterfactuals.edgeAdditions.map((edge, index) => ({
  ...edge, sourceNode: built.indexByNodeId.get(edge.sourceNodeId), targetNode: built.indexByNodeId.get(edge.targetNodeId), recordIndex: 100 + index
}));
const chosen = solve(`${built.facts}\n${buildKPlexCompletionCounterfactualProgram(2, cohort.map((x) => built.indexByNodeId.get(x)), candidates).program}`, ["--opt-mode=optN"])
  .map((atoms) => atoms.filter((a) => a.startsWith("cf_add_edge(")).map((a) => a.slice(12, -1)));
const added = candidates.filter((c) => chosen[0].some((atom) => atom === String(c.recordIndex) || atom === c.id || atom === `"${c.id}"`));
const addedPairs = new Set(added.flatMap((c) => [`${c.sourceNodeId}|${c.targetNodeId}`, `${c.targetNodeId}|${c.sourceNodeId}`]));
const stillMissing = missing.filter(([u, v]) => !addedPairs.has(`${u}|${v}`));
render("witness-counterfactual", {
  mode: "witness",
  links: [...graph.links, ...buildGraph2DHypotheticalLinks("kplex-completion", added, direction),
    ...buildGraph2DAbsenceLinks(stillMissing, { scope: "kplex-cohort", description: "Missing tie in the cohort" })],
  edgeAnnotations: buildGraph2DHypotheticalEdgeAnnotations("kplex-completion", added),
  highlightedNodeIds: cohort,
  highlightedEdgeIds: cohortRecords,
  title: "2-plex completion",
  scopeLabel: "Witness view · cohort {a, b, c, d}",
  resultLabel: `Add ${added.map((c) => `${c.sourceNodeId}–${c.targetNodeId}`).join(", ")} · total cost ${added.reduce((s, c) => s + c.cost, 0)}`,
  completionLabel: "Optimum proven"
});
console.log("counterfactual answer sets:", JSON.stringify(chosen), "added:", added.map((c) => c.id).join(","));
