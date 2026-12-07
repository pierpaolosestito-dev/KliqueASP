import { mkdirSync, writeFileSync, appendFileSync, existsSync } from "node:fs";
import path from "node:path";

function cell(value) {
  if (value === null || value === undefined) return "";
  const text = Array.isArray(value) ? value.join(" | ") : typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Writes rows with the union of their keys as header (stable first-seen order). */
export function writeCsv(file, rows) {
  mkdirSync(path.dirname(file), { recursive: true });
  const header = [];
  for (const row of rows) for (const key of Object.keys(row)) if (!header.includes(key)) header.push(key);
  const lines = [header.join(","), ...rows.map((row) => header.map((key) => cell(row[key])).join(","))];
  writeFileSync(file, `${lines.join("\n")}\n`, "utf8");
}

/** Incremental CSV with a fixed header (used by long-running loops). */
export function createCsvAppender(file, header) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${header.join(",")}\n`, "utf8");
  return (row) => appendFileSync(file, `${header.map((key) => cell(row[key])).join(",")}\n`, "utf8");
}

export function ensureDir(dir) { if (!existsSync(dir)) mkdirSync(dir, { recursive: true }); }
