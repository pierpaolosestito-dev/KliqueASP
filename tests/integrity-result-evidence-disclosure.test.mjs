import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const panel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");

test("integrity results keep highlighting concise and expose complete evidence on demand", () => {
  assert.match(panel, /aria-pressed=\{selectedViolationKey === integrityViolationKey\(violation\)\}/);
  assert.match(panel, /on:click=\{\(\) => highlightViolation\(violation, index\)\}/);
  assert.match(panel, /\{violation\.nodeIds\.length\} \{violation\.nodeIds\.length === 1 \? "node" : "nodes"\} · \{violationEdgeIds\(violation\)\.length\} \{violationEdgeIds\(violation\)\.length === 1 \? "edge" : "edges"\} involved/);
  assert.match(panel, /aria-expanded=\{expandedViolationIndex === index\}/);
  assert.match(panel, /\{#if expandedViolationIndex === index\}[\s\S]*?items=\{violation\.nodeIds\}[\s\S]*?<ResultActions\s+resultName=\{`violation \$\{index \+ 1\}`\}\s+show2D=\{highlightOwner === "violation"\}/);
  assert.match(panel, /items=\{violationEdgeIds\(violation\)\} resetKey=\{violation\} label="violation edges"/);
  assert.match(panel, /if \(violations !== previousViolations\)[\s\S]*?selectedViolationKey = "";[\s\S]*?expandedViolationIndex = null/);
  assert.match(panel, /\.violation\[aria-pressed="true"\]/);
});

test("integrity CSV continues to export every node, edge, and provenance value", () => {
  const exportStart = panel.indexOf("function exportResults()");
  const exportEnd = panel.indexOf("function exportRepairProposal()", exportStart);
  const exporter = panel.slice(exportStart, exportEnd);
  assert.match(exporter, /for \(const violation of violations\)/);
  assert.match(exporter, /violation\.nodeIds\.join\(" \| "\)/);
  assert.match(exporter, /violationEdgeIds\(violation\)\.join\(" \| "\)/);
  assert.match(exporter, /violationEdgeIds\(violation\)/);
  assert.match(exporter, /provenanceForEdges\(violationEdgeIds\(violation\)\)/);
});
