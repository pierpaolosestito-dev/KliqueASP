import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "svelte/compiler";

const sourceRoot = fileURLToPath(new URL("../src/", import.meta.url));

const italianCopy = /\b(?:nodo|nodi|arco|archi|grafo|grafi|comunit\u00e0|comunita|cammino|cammini|testimone|testimoni|motivo|motivi|proiezione|controfattuale|controfattuali|risultato|risultati|calcolo|errore|nessun|nessuna|della|delle|degli|dello|nella|nelle|sono|anche|pi\u00f9|apri|chiudi|scarica|cerca|salva|mostra|nascondi|torna|dati|gruppo|gruppi|valore|valori|soglia|tutti|tutte|oppure|senza|quando|dopo|prima|ogni)\b|[\u00e0\u00e8\u00ec\u00f2\u00f9]/i;

async function findSvelteFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findSvelteFiles(entryPath);
    return entry.name.endsWith(".svelte") ? [entryPath] : [];
  }));
  return nested.flat();
}

function collectVisibleCopy(node, file, hits, inDetails = false) {
  if (!node || typeof node !== "object") return;
  const insideDetails = inDetails || (node.type === "Element" && node.name === "details");

  // The interface is English-only: any residual Italian word or accented Italian vowel in visible copy is a regression.

  if (node.type === "Text" && node.data?.trim() && italianCopy.test(node.data)) {
    hits.push(`${file}: ${node.data.trim().replace(/\s+/g, " ")}`);
  }

  if (node.type === "Attribute") {
    if (["aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "aria-placeholder", "title", "placeholder", "alt", "data-tooltip"].includes(node.name) && Array.isArray(node.value)) {
      const value = node.value.filter((part) => part.type === "Text").map((part) => part.data).join("").trim();
      if (value && italianCopy.test(value)) hits.push(`${file} [${node.name}]: ${value}`);
    }
    return;
  }

  for (const [key, value] of Object.entries(node)) {
    if (["parent", "loc", "metadata"].includes(key)) continue;
    if (Array.isArray(value)) {
      for (const child of value) collectVisibleCopy(child, file, hits, insideDetails);
    } else if (value && typeof value === "object") {
      collectVisibleCopy(value, file, hits, insideDetails);
    }
  }
}

function collectDynamicCopy(node, source, file, hits) {
  if (!node || typeof node !== "object") return;
  const value = node.type === "Literal"
    ? node.value
    : node.type === "TemplateElement" ? node.value?.raw : undefined;
  if (typeof value === "string" && italianCopy.test(value)) {
    const line = source.slice(0, node.start).split("\n").length;
    hits.push(`${file}:${line}: ${value.trim().replace(/\s+/g, " ")}`);
  }

  for (const [key, child] of Object.entries(node)) {
    if (["loc", "parent"].includes(key)) continue;
    if (Array.isArray(child)) {
      for (const entry of child) collectDynamicCopy(entry, source, file, hits);
    } else if (child && typeof child === "object") {
      collectDynamicCopy(child, source, file, hits);
    }
  }
}

test("static interface text and accessible labels are English, with no residual Italian copy", async () => {
  const files = await findSvelteFiles(sourceRoot);
  const hits = [];

  for (const file of files) {
    const source = await readFile(file, "utf8");
    const relativeFile = path.relative(sourceRoot, file);
    const ast = parse(source);
    collectVisibleCopy(ast.html, relativeFile, hits);
    for (const script of [ast.instance?.content, ast.module?.content]) {
      if (script) collectDynamicCopy(script, source, relativeFile, hits);
    }
  }

  assert.deepEqual(hits, [], `residual Italian visible text:\n${hits.join("\n")}`);
});
