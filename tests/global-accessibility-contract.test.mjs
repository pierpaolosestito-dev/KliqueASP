import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getCliqueTaskLabel } from "../src/lib/kliqueasp/graph/cliqueTaskCopy.ts";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const layout = await readFile(new URL("../src/routes/+layout.svelte", import.meta.url), "utf8");
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const graph2DExportPanel = await readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8");
const workerMemoryReadout = await readFile(new URL("../src/lib/kliqueasp/components/WorkerMemoryReadout.svelte", import.meta.url), "utf8");
const solverPanel = await readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8");
const solverDiagnostics = await readFile(new URL("../src/lib/kliqueasp/components/SolverDiagnosticsDetails.svelte", import.meta.url), "utf8");
const structuralPanel = await readStructuralPanelSource();
const structuralCompletionPanel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url), "utf8");
const typedPathCounterfactualPanel = await readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8");
const motifPanel = await readMotifPanelSource();
const integrityPanel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const contextualPanel = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");

function hexRgb(hex) {
  const value = hex.replace(/^#/, "");
  return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16));
}

function composite(foreground, background, opacity) {
  return foreground.map((value, index) => value * opacity + background[index] * (1 - opacity));
}

function relativeLuminance(rgb) {
  const [red, green, blue] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test("the shared layout gives every common keyboard control a visible focus indicator", () => {
  for (const selector of [
    "button:focus-visible",
    "a:focus-visible",
    "input:focus-visible",
    "select:focus-visible",
    "textarea:focus-visible",
    "summary:focus-visible",
    "[tabindex]:focus-visible"
  ]) {
    assert.ok(layout.includes(selector), `manca l'indicatore di focus per ${selector}`);
  }
  assert.match(layout, /outline:\s*3px solid #0c4a6e/);
  assert.match(layout, /box-shadow:\s*0 0 0 1px #fff/);
});

test("the active export dialog keeps a visible focus indicator", () => {
  assert.match(layout, /dialog\[open\]:focus/);
  assert.match(layout, /outline-offset:\s*3px/);
});

test("the 2D export dialog restores focus to its opener when it is still available", () => {
  assert.match(graph2DExportPanel, /let dialogTrigger: HTMLElement \| null = null/);
  assert.match(graph2DExportPanel, /if \(open && !wasOpen\) \{\s*const activeElement = document\.activeElement;\s*dialogTrigger = activeElement instanceof HTMLElement && activeElement !== document\.body/);
  assert.match(graph2DExportPanel, /function closeDialog\(\) \{\s*const trigger = dialogTrigger;\s*onClose\(\);\s*setTimeout\(\(\) => \{\s*if \(trigger\?\.isConnected\) trigger\.focus\(\);\s*else document\.querySelector<HTMLElement>\("\.export-action"\)\?\.focus\(\);/);
});

test("analysis menu controls include accessible naming markup for their visible labels", () => {
  const start = graphApp.indexOf('<details class="toolbar-menu" bind:this={analysisMenuElement}>');
  const end = graphApp.indexOf('    {#if clingoWorkerStatus === "error"}', start);
  assert.ok(start >= 0 && end > start, "menu Analisi della toolbar non trovato");
  const menu = graphApp.slice(start, end);
  const controls = [...menu.matchAll(/<(?:button|summary)\b[^>]*>/g)].map(([tag]) => tag);
  assert.ok(controls.length > 0, "il menu Analisi non contiene controlli");
  for (const control of controls) {
    assert.match(control, /aria-(?:label|labelledby)=/, `nome accessibile mancante: ${control}`);
  }
  assert.match(menu, /aria-labelledby="analysis-menu-label"[\s\S]*?<span id="analysis-menu-label">Analysis<\/span>/);
  assert.match(menu, /aria-labelledby="analysis-clique-label"[\s\S]*?<span id="analysis-clique-label">\{solverRunning \?/);
  for (const label of ["Analysis", "Computing…", "Restart analysis", "Structural analysis…", "Integrity check and repair…", "Missing requirements", "Repair requirements", "Compare maximum cliques", "Comparing…", "Open Data and configuration", "Configure scenarios"]) {
    assert.ok(menu.includes(label), `etichetta visibile mancante: ${label}`);
  }
  assert.deepEqual(["maximal", "all", "maximum"].map(getCliqueTaskLabel), [
    "Maximal cliques",
    "All cliques",
    "Maximum-size clique"
  ]);
});

test("scenario menu starts the clique comparison and explains blocking requirements", () => {
  assert.match(graphApp, /provenanceCliqueComparisonBlocker = provenanceScenarios\.length < 2/);
  assert.match(graphApp, /disabled=\{solverRunning \|\| provenanceCliqueComparisonBlocker !== ""\}\s*class:running=\{solverRunning && lastGraph2DAnalysisKind === "provenanceClique"\}\s*on:click=\{runProvenanceScenarioCliqueComparison\}/);
  assert.match(graphApp, /Declare at least two scenarios to compare the maximum cliques/);
  assert.match(graphApp, /The clique comparison requires an undirected graph/);
  assert.match(graphApp, /Comparing…\" : \"Compare maximum cliques/);
});

test("closed toolbar menus are removed from keyboard access and open menus stay above the graph", () => {
  assert.match(graphApp, /\.toolbar-menu:not\(\[open\]\) > \.menu-content\s*\{\s*display:\s*none;/);
  assert.match(graphApp, /\.toolbar:has\(\.toolbar-menu\[open\]\)\s*\{\s*z-index:\s*80;/);
});

test("view menu actions use visible labels and name the icon-only zoom buttons", () => {
  const start = graphApp.indexOf('<details class="toolbar-menu desktop-toolbar-control" bind:this={viewMenuElement}>');
  const end = graphApp.indexOf('\n  </details>\n\n  {#if (data?.nodes?.length ?? 0) > 0}\n    <details class="toolbar-menu graph-node-directory', start);
  assert.ok(start >= 0 && end > start, "menu Vista della toolbar non trovato");
  const menu = graphApp.slice(start, end);
  const controls = [...menu.matchAll(/<(?:button|summary)\b[^>]*>/g)].map(([tag]) => tag);
  assert.ok(controls.length > 0, "il menu Vista non contiene controlli");
  assert.doesNotMatch(menu, /aria-label="(?:View|Hide labels|Show labels|Fit to network|Remove highlighting|Reset filters and view)"/);
  assert.match(menu, /aria-label="Zoom out"/);
  assert.match(menu, /aria-label="Zoom in"/);
  for (const label of ["View", "Hide labels", "Show labels", "Fit to network", "Remove highlighting", "Reset filters and view"]) {
    assert.ok(menu.includes(label), `etichetta visibile mancante: ${label}`);
  }
  assert.ok(controls.length >= 7, "mancano controlli del menu Vista");
});

test("node-label visibility remains user-controllable when a graph config omits the capability", () => {
  assert.match(graphApp, /features:\s*\{\s*filters:\s*true,\s*timeline:\s*false,\s*labelVisibilityToggle:\s*true/);
  assert.match(graphApp, /const labelVisibilityToggleEnabled = GRAPH_CONFIG\.features\?\.labelVisibilityToggle === true/);
});

test("the shared layout respects the reduced-motion preference", () => {
  assert.match(layout, /prefers-reduced-motion:\s*reduce/);
  assert.match(layout, /scroll-behavior:\s*auto\s*!important/);
  assert.match(layout, /animation-duration:\s*0\.01ms\s*!important/);
  assert.match(layout, /transition-duration:\s*0\.01ms\s*!important/);
});

test("graph navigation hints and status text meet AA contrast on their surfaces", () => {
  const navigationRule = graphApp.match(/:global\(\.app-root \.scene-container \.scene-nav-info\)\s*\{([^}]+)\}/);
  assert.ok(navigationRule, "manca la regola di contrasto per le istruzioni di navigazione 3D");
  const navigationColor = navigationRule[1].match(/color:\s*(#[0-9a-f]{6})/i)?.[1];
  const navigationOpacity = Number(navigationRule[1].match(/opacity:\s*([0-9.]+)/)?.[1]);
  const navigationBackground = navigationRule[1].match(/background:\s*rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/i);
  assert.ok(navigationColor, "manca il colore leggibile delle istruzioni 3D");
  assert.equal(navigationOpacity, 1, "le istruzioni 3D non devono essere sbiadite");
  assert.ok(navigationBackground, "le istruzioni 3D devono avere uno sfondo indipendente dal grafo");
  assert.match(navigationRule[1], /width:\s*fit-content/);
  assert.match(navigationRule[1], /max-width:\s*calc\(100vw\s*-\s*24px\)/);
  assert.match(graphApp, /graphNavigationInfo\.textContent\s*=\s*"Drag to rotate · Use View to zoom"/);
  assert.match(graphApp, /:global\(\.app-root \.scene-container \.scene-nav-info\)\s*\{[^}]*left:\s*0;[^}]*right:\s*0;[^}]*margin:\s*0 auto;/s);
  const mobileNavigationRule = graphApp.match(/@media \(max-width:\s*600px\)\s*\{\s*:global\(\.app-root \.scene-container \.scene-nav-info\)\s*\{([^}]+)\}/);
  assert.ok(mobileNavigationRule, "le istruzioni devono restare nella zona libera della toolbar mobile");
  assert.match(mobileNavigationRule[1], /top:\s*calc\(var\(--toolbar-top\)\s*\+\s*var\(--toolbar-height,\s*48px\)\s*\+\s*var\(--mobile-status-reserve,\s*48px\)\s*\+\s*5px\)/);
  assert.match(mobileNavigationRule[1], /bottom:\s*auto/);
  const pillColor = navigationBackground.slice(1, 4).map(Number);
  const pillOpacity = Number(navigationBackground[4]);
  for (const canvasColor of ["#020617", "#ffffff"]) {
    const pillBackground = composite(pillColor, hexRgb(canvasColor), pillOpacity);
    assert.ok(contrastRatio(hexRgb(navigationColor), pillBackground) >= 4.5);
  }

  const statusRule = graphApp.match(/(?:^|\n)\s*\.graph-status-bar\s*\{\s*position:\s*absolute;([^}]+)\}/);
  assert.ok(statusRule, "manca la regola della barra di stato del grafo");
  const statusColor = statusRule[1].match(/color:\s*(#[0-9a-f]{6})/i)?.[1];
  assert.ok(statusColor, "manca il colore della barra di stato del grafo");
  const statusBackground = composite(hexRgb("#ffffff"), hexRgb("#020617"), 0.88);
  assert.ok(contrastRatio(hexRgb(statusColor), statusBackground) >= 4.5);
});

test("worker memory notes retain AA contrast when shown in analysis details", () => {
  const rule = workerMemoryReadout.match(/\.worker-memory\s*\{([^}]+)\}/)?.[1];
  const smallRule = workerMemoryReadout.match(/\.worker-memory small\s*\{([^}]+)\}/)?.[1];
  assert.ok(rule, "manca lo stile dei dettagli memoria");
  assert.ok(smallRule, "manca lo stile delle note memoria");
  const mutedColor = rule.match(/color:\s*var\(--text-muted,\s*(#[0-9a-f]{6})\)/i)?.[1];
  assert.ok(mutedColor, "manca il colore di testo secondario usato dalla nota");
  assert.doesNotMatch(smallRule, /opacity:/, "le note non devono perdere contrasto per opacità");
  assert.ok(contrastRatio(hexRgb(mutedColor), hexRgb("#ffffff")) >= 4.5);
});

test("clique filters and actions use the shared panel control styling", () => {
  assert.match(solverPanel, /<label class="solver-filter-field">\s*Group to analyze/);
  assert.match(solverPanel, /<label class="solver-filter-field">\s*Minimum size/);
  assert.match(solverPanel, /<label class="solver-toggle">\s*<input type="checkbox"/);
  assert.match(solverPanel, /class="solver-export-action"/);
  assert.match(solverPanel, /<SearchableNodeSelect[\s\S]*?id="clique-analysis-group"/);
  assert.match(solverPanel, /\.solver-controls input\[type="number"\]\s*\{[^}]*min-height:\s*32px;[^}]*border:\s*1px solid var\(--kq-border-strong\);[^}]*background:\s*var\(--kq-surface\);/);
  assert.match(solverPanel, /\.solver-filter-field :global\(\.searchable-node-select\)\s*\{[^}]*min-width:\s*132px;[^}]*margin-left:\s*auto;/);
  assert.match(solverPanel, /\.solver-toggle input\[type="checkbox"\]\s*\{[^}]*accent-color:\s*var\(--kq-accent\);/);
  assert.match(solverPanel, /\.clique-item\[aria-pressed="true"\]\s*\{[^}]*outline:\s*2px solid var\(--kq-selected-border\);/);
  assert.ok(contrastRatio(hexRgb("#334155"), hexRgb("#ffffff")) >= 4.5);
});

test("expanded calculation details explain when a reopened result has no diagnostics", () => {
  assert.match(solverDiagnostics, /workerWasmMemoryStats \|\| \(showClingoTiming && clingoTiming\) \|\| \(showClingoStats && clingoStats\)/);
  assert.match(solverDiagnostics, /Technical details are not available for this result\./);
  assert.match(solverDiagnostics, /\.diagnostics-unavailable\s*\{[^}]*color:\s*#475569;[^}]*line-height:\s*1\.4;/);
  assert.ok(contrastRatio(hexRgb("#475569"), hexRgb("#f8fafc")) >= 4.5);
});

test("structural filters use readable fields and distinguish the primary run action", () => {
  // The shell styles its own fields and those of the result components under structural/ via :global().
  assert.match(structuralPanel, /input:not\(\[type="checkbox"\]\)\),\s*\.structural-panel :global\(select\)\s*\{[^}]*min-height:\s*34px;/);
  assert.match(structuralPanel, /:global\(input\),\s*\.structural-panel :global\(select\)\s*\{[^}]*box-sizing:\s*border-box;/);
  assert.match(structuralPanel, /:global\(input\),\s*\.structural-panel :global\(select\)\s*\{[^}]*border:\s*1px solid var\(--kq-border-strong\);[^}]*border-radius:\s*var\(--kq-radius-md\);[^}]*background:\s*var\(--kq-surface\);/);
  assert.match(structuralPanel, /input\[type="checkbox"\]\)\s*\{[^}]*accent-color:\s*var\(--kq-accent\);/);
  assert.match(structuralPanel, /:global\(\.run\)\s*\{[^}]*background:\s*var\(--kq-accent\);[^}]*color:\s*var\(--kq-accent-ink\);/);
  assert.match(structuralPanel, /\.run:hover:not\(:disabled\)/);
  assert.ok(contrastRatio(hexRgb("#ffffff"), hexRgb("#1e645d")) >= 4.5);
});

test("community count labels keep a readable width beside their inputs", () => {
  assert.match(structuralPanel, /<label class="community-count-field">\s*Minimum number of communities/);
  assert.match(structuralPanel, /<label class="community-count-field">\s*Maximum number of communities/);
  assert.match(structuralPanel, /\.community-count-field\s*\{\s*grid-template-columns:\s*minmax\(120px,\s*132px\)\s+1fr;/);
});

test("primary actions in structural, motif, integrity, and contextual analysis share AA styling", () => {
  for (const [name, source] of [
    ["strutturale", structuralPanel],
    ["motivi e triadi", motifPanel],
    ["integrità", integrityPanel],
    ["gruppo contestuale", contextualPanel]
  ]) {
    const rule = source.match(/\.run\)?\s*\{([^}]+)\}/)?.[1];
    assert.ok(rule, `manca lo stile dell'azione principale nel pannello ${name}`);
    assert.match(rule, /background:\s*(?:#1e645d|var\(--kq-accent\));/);
    assert.match(rule, /color:\s*(?:#fff|var\(--kq-accent-ink\));/);
    assert.match(source, /\.run:hover:not\(:disabled\)/);
  }
  assert.ok(contrastRatio(hexRgb("#ffffff"), hexRgb("#1e645d")) >= 4.5);
});

test("scenario comparison has a clear primary action and visible running state", () => {
  const rule = graphApp.match(/\.provenance-analysis-run\s*\{([^}]+)\}/)?.[1];
  assert.ok(rule, "manca lo stile primario del confronto tra scenari");
  assert.match(rule, /min-height:\s*36px/);
  assert.match(rule, /background:\s*#1e645d/);
  assert.match(rule, /color:\s*#fff/);
  assert.match(graphApp, /\.provenance-analysis-run:hover:not\(:disabled\)/);
  assert.match(graphApp, /solverRunning && lastGraph2DAnalysisKind === "provenanceClique" \? "Comparing…" : "Compare maximum cliques"/);
  assert.match(graphApp, /class:running=\{solverRunning && lastGraph2DAnalysisKind === "provenanceClique"\}/);
  assert.ok(contrastRatio(hexRgb("#ffffff"), hexRgb("#1e645d")) >= 4.5);
});

test("scenario comparisons stay secondary and name the active comparison", () => {
  assert.equal((structuralPanel.match(/class:running=\{pendingScenarioComparison ===/g) ?? []).length, 4);
  assert.equal((motifPanel.match(/class:running=\{pendingScenarioComparison ===/g) ?? []).length, 2);
  for (const source of [structuralPanel, motifPanel]) {
    assert.match(source, /pendingScenarioComparison:.*\| null/);
    assert.match(source, /!running && pendingScenarioComparison !== null/);
    assert.match(source, /"Comparison in progress…"/);
    assert.match(source, /\.scenario-run\)?\s*\{[^}]*background:\s*(?:#fff|var\(--kq-surface\));[^}]*color:\s*(?:#174d47|var\(--kq-accent-hover\));/);
    assert.match(source, /\.scenario-run:hover:not\(:disabled\)/);
  }
});

test("counterfactual search actions announce their running state", () => {
  assert.match(structuralCompletionPanel, /running && searchPending \? "Search in progress…" : "Compute minimum completion"/);
  assert.match(typedPathCounterfactualPanel, /running && searchPending \? "Search in progress…" : "Compute minimum additions"/);
  for (const source of [structuralCompletionPanel, typedPathCounterfactualPanel]) {
    assert.match(source, /disabled=\{running \|\|/);
    assert.match(source, /searchPending = true/);
    assert.match(source, /!running && searchPending/);
  }
  assert.match(motifPanel, /running && activeAnalysisKind === "motifCount" \? "Counting in progress…"/);
  assert.match(motifPanel, /running && activeAnalysisKind === "typedMotif" \? "Search in progress…"/);
  assert.match(motifPanel, /running && activeAnalysisKind === "motifNearMatch" \? "Search in progress…"/);
  assert.match(motifPanel, /running && activeAnalysisKind === "motifCounterfactual" \? "Search in progress…"/);
  assert.match(motifPanel, /running && activeAnalysisKind === "signedTriads" \? "Classification in progress…"/);
});

test("counterfactual criteria stay fixed while their solver query is running", () => {
  assert.match(structuralCompletionPanel, /if \(running \|\| !candidateEnabled/);
  assert.match(structuralCompletionPanel, /<input type="number"[^\n]*disabled=\{running\}/);
  assert.match(structuralCompletionPanel, /bind:checked=\{enumerateAllOptima\}[^\n]*disabled=\{running\}/);
  assert.match(typedPathCounterfactualPanel, /if \(running \|\| !enabled/);
  assert.match(typedPathCounterfactualPanel, /bind:checked=\{enumerateAllOptima\}[^\n]*disabled=\{running\}/);
});

test("structural panel children keep their height inside the scrollable panel", () => {
  assert.match(structuralPanel, /\.structural-panel\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*max-height:\s*var\(--solver-max-height\);[^}]*overflow:\s*auto;/);
  assert.match(structuralPanel, /\.structural-panel\s*>\s*\*\s*\{\s*flex-shrink:\s*0;/);
});

test("the 3D graph responds to reduced motion without changing default camera timing", () => {
  assert.match(graphApp, /window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(graphApp, /addEventListener\("change", motionPreferenceChangeHandler\)/);
  assert.match(graphApp, /removeEventListener\("change", motionPreferenceChangeHandler\)/);
  assert.match(graphApp, /\.warmupTicks\(motionSettings\.warmupTicks\)/);
  assert.match(graphApp, /\.cooldownTicks\(motionSettings\.cooldownTicks\)/);

  const cameraCalls = graphApp.match(/\.cameraPosition\([\s\S]*?\);/g) ?? [];
  const fitCalls = graphApp.match(/\.zoomToFit\([^;]*\);/g) ?? [];
  assert.ok(cameraCalls.length > 0);
  assert.ok(fitCalls.length > 0);
  assert.ok(cameraCalls.every((call) => call.includes("graphTransitionDuration(")));
  assert.ok(fitCalls.every((call) => call.includes("graphTransitionDuration(")));
});
