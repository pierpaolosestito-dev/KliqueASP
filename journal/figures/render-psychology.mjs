/**
 * Graph panels of Figure fig:psychology (use case 1, Section 9.1). Results are computed with the
 * system's builders on the Psychology KG, with the same projections as
 * evaluation/use-cases/run-use-cases.mjs; drawings use the engine of the "Export 2D" action in
 * witness mode (only the nodes of a result and the records among them).
 *
 * Usage (repository root):
 *   node --experimental-strip-types journal/figures/render-psychology.mjs
 * Output: journal/figures/psychology-{cliques,splex,contextual,separator}.{svg,pdf}
 */
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { normalizeGraphData, normalizeGraphId, buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildMaximumKPlexProgram, buildPathEdgeFacts, buildMinimumHopPathProgram, buildMinimumNodeSeparatorProgram, getStructuralEdgeIdentity } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { buildCliqueRequiredNodeConstraint } from "../../src/lib/kliqueasp/graph/cliqueMembershipDiagnosis.ts";
import { buildGraph2DScene, buildGraph2DSvg, buildGraph2DAbsenceLinks, buildGraph2DPathAnnotations, countGraph2DNodeLabelOverlaps } from "../../src/lib/kliqueasp/graph/graph2dExport.ts";
import { atoms, solve, shutdownSolver } from "../../evaluation/lib/solver.mjs";
import { ROOT, project, facts } from "../../evaluation/lib/common.mjs";

const out = new URL("./", import.meta.url);
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
const raw = json("src/lib/kliqueasp/data/my-dataset.json");
const config = json("src/lib/kliqueasp/config/graph.config.json");
const legacy = normalizeGraphData(raw);
const v2 = normalizeGraphData(raw, config);
const rawById = new Map(raw.nodes.map((n) => [normalizeGraphId(n.id ?? n.label), n]));
const typeOf = (id) => rawById.get(id)?.type;
const label = (id) => rawById.get(id)?.label ?? id;
const groupsOf = (node) => {
  const n = rawById.get(node.id ?? node);
  return [...new Set(n.type === "person" ? (n.data?.roles ?? []).map((r) => r.macro_area).filter(Boolean) : [n.data?.macro_area].filter(Boolean))];
};
const GROUP = "Psicologia";
const graph = project(legacy, (n) => typeOf(n.id) === "person");
const bundle = facts(graph, groupsOf);
const domain = graph.nodes.filter((n) => groupsOf(n).includes(GROUP)).map((n) => n.id);
const decode = (w, pred = "in", b = bundle) => atoms(w, pred).map(([i]) => b.reverseIndex[Number(i)]);
const key = (s) => [...s].sort().join(",");
const HUB = "sante_de_sanctis";
const expect = (cond, what) => { if (!cond) throw new Error(`psychology: ${what} differs from Section 9.1`); };

// ---------------------------------------------------------------- results
// (a) maximum cliques, all optima
const a = await solve(`${bundle.facts}\n${buildCliqueProgram("maximum", GROUP)}\n`, getCliqueModeOptions("maximum"), { timeoutMs: 60_000 });
const cliques = [...new Map(a.optimalWitnesses.map((w) => decode(w)).map((s) => [key(s), s.sort()])).values()];
expect(a.optimumProven && a.complete && cliques.length === 2 && cliques.every((c) => c.length === 4), "maximum cliques");
const brave = new Set(cliques.flat());
const cautious = cliques[0].filter((v) => cliques.every((c) => c.includes(v)));

// (b) why-not for the hub, and the maximum 3-plex that joins him to the Gestalt members
const why = await solve(`${bundle.facts}\n${buildCliqueProgram("maximum", GROUP)}\n${buildCliqueRequiredNodeConstraint(bundle.indexByNodeId.get(HUB))}\n`, ["--opt-mode=opt"], { timeoutMs: 60_000 });
const bestWithHub = decode(why.optimalWitnesses.at(-1));
expect(why.optimumProven && bestWithHub.length === 3, "why-not clique");
const plex = await solve(`${bundle.facts}\n${buildMaximumKPlexProgram(3, GROUP)}\n`, ["--opt-mode=optN"], { timeoutMs: 180_000 });
const plexes = [...new Map(plex.optimalWitnesses.map((w) => [key(decode(w)), w])).values()];
const withHub = plexes.filter((w) => decode(w).includes(HUB));
expect(plex.optimumProven && plex.complete && plexes.length === 53 && withHub.length === 10, "maximum 3-plexes");
const plexW = withHub.find((w) => ["ferruccio_banissoni", "gaetano_kanizsa", "fabio_metelli"].every((v) => decode(w).includes(v)));
const plexMembers = decode(plexW).sort();
const plexMissing = atoms(plexW, "missing_tie").map(([u, v]) => [bundle.reverseIndex[Number(u)], bundle.reverseIndex[Number(v)]]);
expect(plexMissing.length === 4, "missing ties of the 3-plex");

// (c) maximum contextual clique in the person+place view
const b2 = facts(v2, groupsOf);
const ctx = await solve(`${b2.facts}\n${buildContextualCliqueProgram(config.graphAnalysis.contextualClique, "undirected", { selectedGroup: GROUP })}\n`, ["--opt-mode=optN"], { timeoutMs: 120_000 });
const ctxW = ctx.optimalWitnesses.at(-1);
const ctxMembers = decode(ctxW, "in", b2).sort();
const pairs = new Set(atoms(ctxW, "contextual_pair_context").map(([x, y]) => `${x},${y}`)).size;
const support = new Map();
for (const [, , p] of atoms(ctxW, "contextual_pair_context")) { const id = b2.reverseIndex[Number(p)]; support.set(id, (support.get(id) ?? 0) + 1); }
const [society, societyPairs] = [...support].sort((x, y) => y[1] - x[1])[0];
expect(ctx.optimumProven && ctxMembers.length === 10 && pairs === 45 && societyPairs === 45, "contextual clique");

// (d) shortest paths and minimum node separators between the two schools
const [S, T] = ["max_wertheimer", "gaetano_kanizsa"];
const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
const sp = await solve(`${bundle.facts}\n${pathFacts.facts}\n${buildMinimumHopPathProgram(bundle.indexByNodeId.get(S), bundle.indexByNodeId.get(T), 6, "", "undirected", true)}\n`, [], { timeoutMs: 120_000 });
const paths = sp.witnesses.map((w) => atoms(w, "at").sort((x, y) => x[0] - y[0]).map(([, v]) => bundle.reverseIndex[Number(v)]));
expect(sp.complete && paths.length === 1 && paths[0].length === 3, "shortest path");
const sep = await solve(`${bundle.facts}\n${buildMinimumNodeSeparatorProgram(bundle.indexByNodeId.get(S), bundle.indexByNodeId.get(T))}\n`, ["--opt-mode=optN"], { timeoutMs: 120_000 });
const separators = [...new Map(sep.optimalWitnesses.map((w) => { const x = decode(w, "removed").sort(); return [key(x), x]; })).values()];
expect(sep.optimumProven && sep.complete && separators.length === 2 && separators[0].length === 5, "node separators");
await shutdownSolver();
const sepCautious = separators[0].filter((v) => separators.every((s) => s.includes(v)));
const sepBrave = [...new Set(separators.flat())].filter((v) => !sepCautious.includes(v));

// ---------------------------------------------------------------- drawing
const WIDTH = 440, HEIGHT = 330, TOP_GAP = 30;
const recordsAmong = (g, ids) => { const m = new Set(ids); return g.links.filter((l) => m.has(l.source) && m.has(l.target)).map((l) => getStructuralEdgeIdentity(l)); };
const relabel = (g) => ({ ...g, nodes: g.nodes.map((n) => ({ ...n, label: label(n.id) })) });
const short = (id) => label(id).replace(/^Luigi \(Gino\) /, "").split(" ").slice(-1)[0];

function render(name, g, { highlightedNodeIds, highlightedEdgeIds, links = g.links, nodeColors = {}, nodeAnnotations = {}, edgeAnnotations = {}, title, scopeLabel, resultLabel, completionLabel }) {
  // The layout seed is the one, among the first 100, with the fewest overlapping labels and then
  // the largest distance between two nodes (a label crossing a node is the most common clash).
  const build = (seed) => buildGraph2DScene(relabel(g).nodes, links, {
    mode: "witness", width: WIDTH, height: HEIGHT, graphDirection: "undirected",
    highlightedNodeIds, highlightedEdgeIds, nodeColors, nodeAnnotations, edgeAnnotations,
    nodeTypeStyles: config.nodeTypes ?? {}, seed
  });
  const score = (sc) => {
    let near = Infinity;
    for (const p of sc.nodes) for (const q of sc.nodes) if (p !== q) near = Math.min(near, Math.hypot(p.x - q.x, (p.y - q.y) * 3));
    return countGraph2DNodeLabelOverlaps(sc) * 1000 - near;
  };
  let scene = build(1), seed = 1;
  for (let k = 2; k <= 100; k += 1) { const sc = build(k); if (score(sc) < score(scene)) { scene = sc; seed = k; } }
  for (const node of scene.nodes) node.y += TOP_GAP;
  scene.height = HEIGHT + TOP_GAP;
  const svg = buildGraph2DSvg(scene, {
    title, scopeLabel, showLabels: true, showNodeIds: false, showLegend: false,
    showAnnotations: Object.keys(nodeAnnotations).length > 0, resultLabel, completionLabel
  });
  // as in render-2d.mjs: drop the count summary of the top-right corner
  const paperSvg = svg.replace(/<text x="\d+(?:\.\d+)?" y="[^"]+" text-anchor="end" fill="#64748b"[^>]*>[^<]*<\/text>/, "");
  if (paperSvg === svg) throw new Error(`${name}: count summary not found; check graph2dExport.ts`);
  writeFileSync(new URL(`${name}.svg`, out), paperSvg);
  toPdf(name, paperSvg);
  console.log(`${name}: ${scene.nodes.length} nodes, ${scene.links.length} links, seed ${seed}, ${countGraph2DNodeLabelOverlaps(scene)} label overlaps`);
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

const BLUE = "#2563eb", ORANGE = "#d97706", GREY = "#94a3b8", RED = "#b4233c";
const SCOPE_PSY = `Witness view · person projection, Psychology (${domain.length} persons)`;

// (a) the two optima, one colour each
render("psychology-cliques", graph, {
  highlightedNodeIds: [...brave],
  highlightedEdgeIds: recordsAmong(graph, [...brave]),
  nodeColors: Object.fromEntries(cliques.flatMap((c, i) => c.map((v) => [v, i === 0 ? BLUE : ORANGE]))),
  title: "Maximum cliques",
  scopeLabel: SCOPE_PSY,
  resultLabel: `${cliques.length} optima of size ${cliques[0].length} · ${brave.size} brave, ${cautious.length} cautious`,
  completionLabel: "Optimum proven · all optima"
});

// (b) a maximum 3-plex containing the hub, with its missing ties
render("psychology-splex", graph, {
  links: [...graph.links, ...buildGraph2DAbsenceLinks(plexMissing, { scope: "kplex", description: "Missing tie" })],
  highlightedNodeIds: plexMembers,
  highlightedEdgeIds: recordsAmong(graph, plexMembers),
  nodeColors: { ...Object.fromEntries(plexMembers.map((v) => [v, BLUE])), [HUB]: RED },
  title: "Maximum 3-plex with De Sanctis",
  scopeLabel: SCOPE_PSY,
  resultLabel: `${plexMissing.length} missing ties · ${withHub.length} of ${plexes.length} optima contain De Sanctis`,
  completionLabel: `Best clique with him: ${bestWithHub.length} (gap ${cliques[0].length - bestWithHub.length})`
});

// (c) the contextual clique and the place that supports all its pairs
render("psychology-contextual", v2, {
  highlightedNodeIds: [...ctxMembers, society],
  highlightedEdgeIds: v2.links.filter((l) => (l.source === society && ctxMembers.includes(l.target)) || (l.target === society && ctxMembers.includes(l.source))).map((l) => getStructuralEdgeIdentity(l)),
  nodeColors: { ...Object.fromEntries(ctxMembers.map((v) => [v, BLUE])), [society]: ORANGE },
  title: "Maximum contextual clique",
  scopeLabel: `Witness view · person+place projection, Psychology`,
  resultLabel: `${ctxMembers.length} persons · ${pairs} pairs, all through this place`,
  completionLabel: "Optimum proven · unique"
});

// (d) the shortest path and the two minimum separators between the schools
const nbS = [...new Set(graph.links.flatMap((l) => (l.source === S ? [l.target] : l.target === S ? [l.source] : [])))];
const shown = [...new Set([S, T, ...nbS, ...separators.flat(), ...paths.flat()])];
const pathEdges = paths[0].slice(1).map((v, i) => graph.links.filter((l) => (l.source === v && l.target === paths[0][i]) || (l.target === v && l.source === paths[0][i])).map((l) => getStructuralEdgeIdentity(l)));
const pathAnn = buildGraph2DPathAnnotations(paths[0], pathEdges);
render("psychology-separator", graph, {
  highlightedNodeIds: shown,
  highlightedEdgeIds: recordsAmong(graph, shown),
  nodeColors: { ...Object.fromEntries(sepCautious.map((v) => [v, RED])), ...Object.fromEntries(sepBrave.map((v) => [v, "#f2a3b3"])), ...Object.fromEntries(shown.filter((v) => !separators.flat().includes(v)).map((v) => [v, GREY])), [S]: BLUE, [T]: BLUE },
  edgeAnnotations: pathAnn.edgeAnnotations,
  title: "Path and minimum separators",
  scopeLabel: `Witness view · whole person projection (${graph.nodes.length} persons)`,
  resultLabel: `${separators.length} separators of size ${separators[0].length} · ${sepCautious.length} members in both`,
  completionLabel: "Optimum proven · all optima"
});

console.log("cliques:", cliques.map((c) => c.map(short).join(", ")).join(" | "));
console.log("3-plex:", plexMembers.map(short).join(", "), "missing:", plexMissing.map((p) => p.map(short).join("–")).join(", "));
console.log("contextual:", ctxMembers.map(short).join(", "), "place:", label(society));
console.log("path:", paths[0].map(short).join("–"), "separators:", separators.map((s) => s.map(short).join(", ")).join(" | "), "shown:", shown.map(short).join(", "));
