import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const panel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

test("le violazioni mostrano etichette e ID per i nodi coinvolti", () => {
  assert.match(panel, /ProgressiveList items=\{violation\.nodeIds\} resetKey=\{violation\} label="violation nodes" let:item>\s*<span>\{displayResultNode\(item\)\}<\/span>/);
  assert.match(panel, /function displayResultNode\(nodeId: string\): string\s*\{\s*return displayNodeResultLabel\(nodeId, nodeLabelById, sourceIdByNodeId\);/);
});

test("le proposte che modificano un nodo espongono un nome leggibile senza perdere l'ID", () => {
  assert.match(panel, /Assign \$\{candidate\.attribute\}[\s\S]*?to node \$\{displayResultNode\(candidate\.nodeId\)\}/);
  assert.match(panel, /Replace \$\{candidate\.attribute\} of node \$\{displayResultNode\(candidate\.nodeId\)\}/);
  assert.match(panel, /Correct the type of node \$\{displayResultNode\(candidate\.nodeId\)\}/);
});

test("il pannello integrita riceve le etichette e gli ID del grafo sorgente", () => {
  assert.match(graphApp, /\$:\s*nodeLabelById\s*=\s*Object\.assign\(Object\.create\(null\),\s*Object\.fromEntries\(\(originalData\?\.nodes \?\? \[\]\)\.map/);
  assert.match(graphApp, /<IntegrityPanel[\s\S]*?\{nodeLabelById\}/);
  assert.match(graphApp, /<IntegrityPanel[\s\S]*?\{sourceIdByNodeId\}/);
});
