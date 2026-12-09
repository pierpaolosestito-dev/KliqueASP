import { readFile } from "node:fs/promises";

/**
 * The relational-analysis panel is split into a shell (MotifAnalysisPanel) and one component per
 * tab. Source contracts read it as one component: scripts first, then the markup of every file in
 * panel order, then the styles, so "</script>" and "<style>" still delimit markup.
 */
const motifPanelFiles = [
  "MotifAnalysisPanel.svelte",
  "motif/MotifTab.svelte",
  "motif/SignedTriadTab.svelte"
];

function splitComponent(source) {
  const scriptEnd = source.indexOf("</script>");
  const styleStart = source.indexOf("<style>");
  const styleEnd = source.lastIndexOf("</style>");
  return {
    script: scriptEnd >= 0 ? source.slice(0, scriptEnd) : "",
    markup: source.slice(scriptEnd >= 0 ? scriptEnd + "</script>".length : 0, styleStart >= 0 ? styleStart : undefined),
    style: styleStart >= 0 ? source.slice(styleStart + "<style>".length, styleEnd >= 0 ? styleEnd : undefined) : ""
  };
}

export async function readMotifPanelSource() {
  const parts = (await Promise.all(motifPanelFiles.map((file) =>
    readFile(new URL(`../../src/lib/kliqueasp/components/${file}`, import.meta.url), "utf8")
  ))).map(splitComponent);
  return [
    parts.map(({ script }) => script).join("\n"),
    "</script>",
    parts.map(({ markup }) => markup).join("\n"),
    "<style>",
    parts.map(({ style }) => style).join("\n"),
    "</style>\n"
  ].join("\n");
}
