import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const contextualClique = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");
const historyPanel = await readFile(new URL("../src/lib/kliqueasp/components/HistoryPanel.svelte", import.meta.url), "utf8");
const jsonEditor = await readFile(new URL("../src/lib/kliqueasp/components/JsonEditor.svelte", import.meta.url), "utf8");
const structuralPanel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralAnalysisPanel.svelte", import.meta.url), "utf8");

test("result clearing and analysis archive actions name what they remove", () => {
  assert.match(contextualClique, /on:click=\{clear\}>Clear results<\/button>/);
  assert.doesNotMatch(contextualClique, /on:click=\{clear\}>Clear<\/button>/);
  assert.match(historyPanel, /on:click=\{onClearAnalysisArchive\} title="Clear analysis archive">\s*Clear archive\s*<\/button>/);
  assert.doesNotMatch(historyPanel, /on:click=\{onClearAnalysisArchive\}[\s\S]{0,120}>\s*Clear\s*</);
});

test("repeated mapping and path-step actions name the object they change", () => {
  assert.ok(jsonEditor.includes('on:click={() => addAttributeMapping("node")} disabled={Boolean(nodeAttributeAddBlocker)}>Add node attribute</button>'));
  assert.ok(jsonEditor.includes('on:click={() => addAttributeMapping("edge")} disabled={Boolean(edgeAttributeAddBlocker)}>Add edge attribute</button>'));
  assert.doesNotMatch(jsonEditor, /addAttributeMapping\("(?:node|edge)"\)[^\n]*>Add<\/button>/);
  assert.ok(structuralPanel.includes('aria-label={`Remove step ${index + 1}`} title={`Remove step ${index + 1}`} on:click={() => removePathTypeStep(index)}>Remove step</button>'));
  assert.doesNotMatch(structuralPanel, /on:click=\{\(\) => removePathTypeStep\(index\)\}>Remove<\/button>/);
});
