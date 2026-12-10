import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [graphApp, prompt] = await Promise.all([
  readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/IntegrityCheckPrompt.svelte", import.meta.url), "utf8")
]);

test("the integrity toolbar action opens a centered modal choice above the toolbar", () => {
  assert.match(graphApp, /on:click=\{openIntegrityEntryPrompt\}/);
  assert.match(graphApp, /<IntegrityCheckPrompt[\s\S]*?on:openData=\{openDataFromIntegrityPrompt\}[\s\S]*?on:continue=\{continueToIntegrityPanel\}/);
  assert.match(prompt, /<dialog[\s\S]*?aria-modal="true"/);
  assert.match(prompt, /place-items: center/);
  assert.match(prompt, /\.integrity-entry-dialog \{[\s\S]*?position: relative;[\s\S]*?inset: auto;/);
  assert.match(prompt, /z-index: calc\(var\(--modal-z, 999\) \+ 1\)/);
  assert.match(prompt, />\s*Open Data and configuration\s*</);
  assert.match(prompt, />\s*Continue\s*</);
});

test("the prompt choices open the editor or continue into the integrity panel", () => {
  assert.match(graphApp, /async function openDataFromIntegrityPrompt\(\)[\s\S]*?openDataPanel\(\);[\s\S]*?\}/);
  assert.match(graphApp, /async function continueToIntegrityPanel\(\)[\s\S]*?openAnalysisPanel\("integrity"\);[\s\S]*?\}/);
  assert.match(prompt, /event\.key === "Escape"[\s\S]*?dispatch\("continue"\)/);
});
