import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const home = await readFile(new URL("../src/routes/+page.svelte", import.meta.url), "utf8");
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const exportPanel = await readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8");

test("home section labels use ordinary English casing and restrained tracking", () => {
  assert.match(home, /<p class="eyebrow"><span><\/span> Network analysis<\/p>/);
  assert.match(home, /<p class="case-study-eyebrow">Case study<\/p>/);
  assert.match(home, /<p class="case-study-eyebrow">Examples<\/p>/);
  assert.doesNotMatch(home, /\b(?:CATALOG|NETWORK ANALYSIS|CASE STUDY)\b/);
  assert.match(home, /\.eyebrow \{[^}]*letter-spacing: \.01em/);
  assert.match(home, /\.case-study-eyebrow \{[^}]*letter-spacing: \.01em/);
});

test("workspace labels stay sentence-case and analysis navigation does not simulate all-caps headings", () => {
  assert.match(graphApp, /KliqueASP · Network analysis/);
  assert.match(graphApp, /\.toolbar-menu \.menu-group > span \{[^}]*letter-spacing: \.01em/);
  assert.doesNotMatch(graphApp, /\.toolbar-menu \.menu-group > span \{[^}]*text-transform: uppercase/);
  assert.match(exportPanel, /<p class="eyebrow">Export in 2D<\/p>/);
  assert.doesNotMatch(exportPanel, /<p class="eyebrow">EXPORT<\/p>/);
});
