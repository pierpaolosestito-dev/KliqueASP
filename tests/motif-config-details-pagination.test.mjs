import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const panel = await readMotifPanelSource();

test("user-configured motif attribute constraints are summarized and progressively disclosed", () => {
  assert.match(panel, /import ProgressiveList from "\.\.?\/ProgressiveList\.svelte"/);
  assert.match(panel, /const templateConstraintPageSize = 20/);
  assert.match(panel, /selectedTemplateEdgeAttributeSummaries = selectedTemplate\?\.edges[\s\S]*?\.map\(\(edge\) =>/);
  assert.match(panel, /selectedTemplateNodeAttributeSummaries = selectedTemplate[\s\S]*?Object\.entries\(selectedTemplate\.roles\)/);
  assert.match(panel, /items=\{selectedTemplateEdgeAttributeSummaries\}[\s\S]*?resetKey=\{selectedTemplate\}[\s\S]*?label="edge constraints"/);
  assert.match(panel, /items=\{selectedTemplateNodeAttributeSummaries\}[\s\S]*?resetKey=\{selectedTemplate\}[\s\S]*?label="node constraints"/);
  assert.match(panel, /Exact filters on mapped edge attributes · \{selectedTemplateEdgeAttributeSummaries\.length\}/);
  assert.match(panel, /Exact filters on mapped node attributes · \{selectedTemplateNodeAttributeSummaries\.length\}/);
  assert.match(panel, /<summary>Attribute filters of this motif · \{selectedTemplateAttributeFilterCount\}<\/summary>/,
    "configured attribute filters stay collapsed in the Configure section");
  assert.match(panel, /<summary>Role assignment · \{scenarioComparison\.roleNames\.length\}<\/summary>[\s\S]*?items=\{scenarioComparison\.roleNames\} resetKey=\{membership\} label="assigned roles"/);
  assert.doesNotMatch(panel, /#each selectedTemplate\.edges\.filter|#each Object\.entries\(selectedTemplate\.roles\)/,
    "large user-provided motif configurations should not mount every attribute constraint at once");
  assert.doesNotMatch(panel, /#each scenarioComparison\.roleNames as/,
    "large configured motifs should disclose role assignments without creating an unbounded row");
});
