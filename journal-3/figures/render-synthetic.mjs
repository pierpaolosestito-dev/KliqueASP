/**
 * Graph panels of Figure fig:synthetic (use case 3, Section 8.3): the two optimal partitions of the
 * ten active persons of cohort-01 by exact modularity, computed with the system's builders as in
 * evaluation/use-cases/run-use-cases.mjs and drawn with the engine of the "Export 2D" action, with
 * the same layout in both panels. Persons are numbered within the cohort, as in the text.
 *
 * Usage (repository root):
 *   node --experimental-strip-types journal-3/figures/render-synthetic.mjs
 * Output: journal-3/figures/synthetic-teams-{1,2}.{svg,pdf}
 */
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildModularityFacts, buildMaximumModularityProgram } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildGraph2DScene, buildGraph2DSvg, buildGraph2DCommunityPresentation, countGraph2DNodeLabelOverlaps } from "../../src/lib/kliqueasp/graph/graph2dExport.ts";
import { atoms, solve, shutdownSolver } from "../../evaluation/lib/solver.mjs";
import { ROOT, project, facts } from "../../evaluation/lib/common.mjs";
import { modularity } from "../../evaluation/lib/references.mjs";

const out = new URL("./", import.meta.url);
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
const base = "src/lib/kliqueasp/data/examples/";
const config = json(base + "synthetic-graph.config.json");
const graph = normalizeGraphData(json(base + "synthetic-graph.json"), config);

// cohort-01 and its active persons, exactly as in the use-case runner
const persons = graph.nodes.filter((n) => n.analysis?.type === "person");
const cohortIds = persons.filter((n) => n.analysis.groups?.includes("cohort-01")).map((n) => n.id).slice(0, 10);
const g = project(graph, (n) => cohortIds.includes(n.id));
const edges = [...new Map(g.links.map((l) => [[l.source, l.target].sort().join("|"), { source: l.source, target: l.target }])).values()];
const g1 = { ...g, links: g.links.filter((l, i, arr) => arr.findIndex((x) => [x.source, x.target].sort().join("|") === [l.source, l.target].sort().join("|")) === i) };
const bc = facts(g1);
const active = cohortIds.filter((id) => edges.some((e) => e.source === id || e.target === id));
const idx = (id) => bc.indexByNodeId.get(id);
const mf = buildModularityFacts(active.map(idx), edges.map((e) => ({ source: idx(e.source), target: idx(e.target) })));
const run = await solve(`${bc.facts}\n${mf.facts}\n${buildMaximumModularityProgram({})}\n`, ["--opt-mode=optN"], { timeoutMs: 300_000 });
await shutdownSolver();
const parts = [...new Map(run.optimalWitnesses.map((w) => {
  const c = new Map(atoms(w, "community").map(([v, k]) => [bc.reverseIndex[Number(v)], k]));
  return [JSON.stringify([...c].sort()), c];
})).values()];
const number = new Map(active.map((id, i) => [id, i + 1]));
const blocks = (c) => [...new Set(active.map((id) => c.get(id)))].map((k) => active.filter((id) => c.get(id) === k).map((id) => number.get(id)));
// the team of person 1 first, so that it keeps its colour in both panels
const ordered = parts.map((c) => blocks(c).sort((x, y) => Number(y.includes(1)) - Number(x.includes(1))));
const q = parts.map((c) => modularity(active, edges, c));
if (!(run.optimumProven && run.complete && parts.length === 2 && q.every((x) => Math.abs(x - 0.1866) < 5e-5) && active.length === 10)) {
  throw new Error(`synthetic: result differs from Section 8.3: ${JSON.stringify({ ordered, q })}`);
}
const expected = [["1,2,3,4,5,6", "7,8,9,10"], ["1,2,3,4", "5,6,7,8,9,10"]];
for (const want of expected) if (!ordered.some((p) => p.map((b) => b.join(",")).join("|") === want.join("|"))) throw new Error(`synthetic: partition ${want.join(" | ")} not found`);

// ---------------------------------------------------------------- drawing
const WIDTH = 440, HEIGHT = 330, TOP_GAP = 30;
const nodes = g1.nodes.filter((n) => active.includes(n.id)).map((n) => ({ ...n, label: String(number.get(n.id)) }));
const links = g1.links.filter((l) => active.includes(l.source) && active.includes(l.target));
let layout = null;

function render(name, partition, title, resultLabel) {
  const presentation = buildGraph2DCommunityPresentation(partition.map((b) => b.map((k) => active[k - 1])));
  const build = (seed) => buildGraph2DScene(nodes, links, {
    mode: "projection", width: WIDTH, height: HEIGHT, graphDirection: "undirected",
    nodeColors: presentation.nodeColors, communityByNodeId: presentation.communityByNodeId,
    edgeColors: config.colors?.edgeTypes ?? {}, seed
  });
  let scene = build(1);
  if (!layout) {
    for (let k = 2; k <= 100 && countGraph2DNodeLabelOverlaps(scene) > 0; k += 1) scene = build(k);
    layout = new Map(scene.nodes.map((n) => [n.id, { x: n.x, y: n.y + TOP_GAP }]));
  }
  for (const n of scene.nodes) Object.assign(n, layout.get(n.id));
  scene.height = HEIGHT + TOP_GAP;
  const svg = buildGraph2DSvg(scene, {
    title, scopeLabel: `Cohort-01 · ${active.length} active persons · ${edges.length} adjacencies`,
    showLabels: true, showNodeIds: false, showLegend: false, resultLabel, completionLabel: "Optimum proven · all optima"
  });
  const paperSvg = svg.replace(/<text x="\d+(?:\.\d+)?" y="[^"]+" text-anchor="end" fill="#64748b"[^>]*>[^<]*<\/text>/, "");
  if (paperSvg === svg) throw new Error(`${name}: count summary not found; check graph2dExport.ts`);
  writeFileSync(new URL(`${name}.svg`, out), paperSvg);
  toPdf(name, paperSvg);
  console.log(`${name}: ${partition.map((b) => `{${b.join(",")}}`).join(" | ")}`);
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
  const r = spawnSync(browser, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, fileURLToPath(html)], { stdio: "ignore" });
  rmSync(html);
  if (r.status !== 0) console.warn(`  ${name}.pdf: the browser exited with status ${r.status}`);
}

// the partition with the larger first team first, as in the text
const byText = [...ordered].sort((x, y) => y[0].length - x[0].length);
byText.forEach((p, i) => render(`synthetic-teams-${i + 1}`, p, `Optimal teams, ${i + 1} of 2`, `Q = ${q[0].toFixed(4)} · ${p.map((b) => `{${b.length > 3 ? `${b[0]}–${b.at(-1)}` : b.join(",")}}`).join(" | ")}`));
