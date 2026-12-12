/**
 * Data figures of the paper, generated from the repository data (SVG + PDF).
 *   node journal-5/figures/charts.mjs
 *
 *   rq5-input.{svg,pdf}  Figure fig:rq5-input, from evaluator_rq5/results/frontier_matrix.csv
 *                        (program size only: the outcome per backend is Table tab:rq5)
 *   invs-timeline.{svg,pdf}  Figure fig:invs, from the shipped InVS window and the hypotheses of
 *                            evaluation/use-cases/run-use-cases.mjs (use case B)
 *
 * The PDF is printed by headless Chrome/Edge, as in render-2d.mjs.
 */
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../../", import.meta.url);
const out = new URL("./", import.meta.url);
const FONT = "Arial, Helvetica, sans-serif";
const INK = "#1e293b";
const MUTED = "#64748b";
const GRID = "#e2e8f0";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (x, y, s, { size = 10, anchor = "start", fill = INK, weight = "normal", extra = "" } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${extra}>${s}</text>`;
const svgDoc = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}"><rect width="${w}" height="${h}" fill="#ffffff"/>${body}</svg>`;

function emit(name, svg) {
  writeFileSync(new URL(`${name}.svg`, out), svg);
  toPdf(name, svg);
  console.log(`${name}: written`);
}

function toPdf(name, svg) {
  const [w, h] = (svg.match(/<svg[^>]*\bwidth="(\d+)"\s+height="(\d+)"/) ?? []).slice(1).map(Number);
  const html = new URL(`${name}.print.html`, out);
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;padding:0}svg{display:block}</style></head><body>${svg}</body></html>`);
  const browser = [process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  if (!browser) { console.warn(`  no Chrome/Edge found: ${name}.pdf not written (the SVG is)`); rmSync(html); return; }
  const pdf = fileURLToPath(new URL(`${name}.pdf`, out));
  const run = spawnSync(browser, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, fileURLToPath(html)], { stdio: "ignore" });
  rmSync(html);
  if (run.status !== 0) console.warn(`  ${name}.pdf: the browser exited with status ${run.status}`);
}

/** Minimal RFC-4180 reader (task names contain quoted commas). */
function readCsv(file) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const s = readFileSync(file, "utf8");
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i += 1; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i += 1;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

// =====================================================================================
// fig:rq5-input
// =====================================================================================
function rq5Input() {
  const matrix = readCsv(fileURLToPath(new URL("evaluator_rq5/results/frontier_matrix.csv", root)));
  // Rows of Table tab:rq5, in its order (the enumeration of all cliques is not in the table).
  const TASKS = [
    ["clique | maximum (optN)", "Maximum clique (optN)"],
    ["clique | maximal (certificate)", "Maximal cliques, certificate"],
    ["kcore | #maximize", "k-core (#maximize)"],
    ["components | reach + #min root", "Components"],
    ["shortest-path | all shortest + certificate", "All shortest paths + certificate"],
    ["contextual-clique | optN", "Contextual clique"],
    ["typed-motif | #count (static)", "Typed motif count, static"],
    ["typed-motif | #count (orderedByStart)", "Typed motif count, ordered"],
    ["signed-triads | stable dyads", "Signed triads"],
    ["integrity | diagnosis, 8 injected faults", "Integrity diagnosis"],
    ["node-separator | minimum cardinality", "Minimum node separator"],
    ["edge-separator | minimum cardinality", "Minimum edge separator"],
    ["kplex-maximum | #maximize", "Maximum 2-plex (#maximize)"],
    ["dominating-set | #minimize (usc)", "Minimum dominating set"]
  ];
  const SIZES = [48, 96, 192, 384, 768, 1536, 3072];
  const LIMIT = 1_000_000;
  const cell = (task, persons) => matrix.find((r) => r.task === task && Number(r.persons) === persons);
  for (const [task] of TASKS) for (const p of SIZES) if (!cell(task, p)) throw new Error(`rq5: missing ${task} @ ${p}`);

  // Outcome classes; "x2"/"x3" suffixes count the queries of a cell, which must all agree.
  const outcome = (s) => {
    if (s.includes(";")) throw new Error(`rq5: mixed outcomes in one cell: ${s}`);
    const o = s.replace(/ x\d+$/, "");
    if (o === "solved" || o === "solved (unchecked)") return "solved";
    if (o === "input limit") return "limit";
    if (o === "timeout (incumbent)") return "incumbent";
    if (o === "timeout") return "timeout";
    if (o === "not run") return "none";
    throw new Error(`rq5: unknown outcome ${s}`);
  };

  // Fact families: program size at 3,072 persons separates them (adjacency facts, records, paths).
  const family = (task) => {
    const b = Number(cell(task, 3072).max_program_bytes);
    return b < 3.6e6 ? "adj" : b < 4.4e6 ? "path" : "rec";
  };
  const FAMILY = {
    adj: { color: "#2a6fdb", label: "Tasks on adjacency facts" },
    path: { color: "#1b998b", label: "All shortest paths" },
    rec: { color: "#d1495b", label: "Tasks on record facts" }
  };
  const familyCount = (f) => TASKS.filter(([t]) => family(t) === f).length;

  // journal-5 keeps only the program-size panel; the outcome per backend and size is
  // already given by Table tab:rq5. Set RQ5_OUTCOME_PANEL=1 to draw both panels.
  const withOutcome = process.env.RQ5_OUTCOME_PANEL === "1";
  const W = withOutcome ? 660 : 272, H = 322;
  let body = "";

  // ---- panel (a): program size, log-log
  const A = { x0: 58, x1: 258, y0: 30, y1: 238 };
  const lx = (p) => A.x0 + (Math.log2(p / 48) / Math.log2(3072 / 48)) * (A.x1 - A.x0);
  const Y_MIN = 4e4, Y_MAX = 6e6;
  const ly = (b) => A.y1 - ((Math.log10(b) - Math.log10(Y_MIN)) / (Math.log10(Y_MAX) - Math.log10(Y_MIN))) * (A.y1 - A.y0);
  body += text(8, 16, withOutcome ? "(a) Program size" : "Program size", { size: 11, weight: "bold" });
  // region refused by the WASM build
  body += `<rect x="${A.x0}" y="${A.y0}" width="${A.x1 - A.x0}" height="${(ly(LIMIT) - A.y0).toFixed(1)}" fill="#f1f5f9"/>`;
  for (const [b, label] of [[5e4, "50 kB"], [1e5, "100 kB"], [2e5, "200 kB"], [5e5, "500 kB"], [1e6, "1 MB"], [2e6, "2 MB"], [5e6, "5 MB"]]) {
    body += `<line x1="${A.x0}" x2="${A.x1}" y1="${ly(b).toFixed(1)}" y2="${ly(b).toFixed(1)}" stroke="${GRID}" stroke-width="0.8"/>`;
    body += text(A.x0 - 5, ly(b) + 3.5, label, { size: 9, anchor: "end", fill: MUTED });
  }
  for (const p of SIZES) {
    body += `<line x1="${lx(p).toFixed(1)}" x2="${lx(p).toFixed(1)}" y1="${A.y0}" y2="${A.y1}" stroke="${GRID}" stroke-width="0.8"/>`;
    body += text(lx(p), A.y1 + 13, p.toLocaleString("en-US"), { size: 9, anchor: "middle", fill: MUTED });
  }
  body += text((A.x0 + A.x1) / 2, A.y1 + 27, "Persons in the synthetic KG", { size: 9.5, anchor: "middle", fill: MUTED });
  body += `<line x1="${A.x0}" x2="${A.x1}" y1="${A.y1}" y2="${A.y1}" stroke="${MUTED}" stroke-width="0.8"/>`;
  body += `<line x1="${A.x0}" x2="${A.x0}" y1="${A.y0}" y2="${A.y1}" stroke="${MUTED}" stroke-width="0.8"/>`;
  // limit line
  body += `<line x1="${A.x0}" x2="${A.x1}" y1="${ly(LIMIT).toFixed(1)}" y2="${ly(LIMIT).toFixed(1)}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="5 3"/>`;
  body += text(A.x0 + 4, A.y0 + 11, "Above 1 MB: refused by clingo-WASM", { size: 9, fill: INK });
  // one line per task, coloured by fact family (lines of one family overlap)
  for (const [task] of TASKS) {
    const pts = SIZES.map((p) => `${lx(p).toFixed(1)},${ly(Number(cell(task, p).max_program_bytes)).toFixed(1)}`).join(" ");
    body += `<polyline points="${pts}" fill="none" stroke="${FAMILY[family(task)].color}" stroke-width="1.6" stroke-opacity="0.85" stroke-linejoin="round"/>`;
  }
  // legend under the panel
  let ly0 = A.y1 + 44;
  for (const f of ["rec", "path", "adj"]) {
    body += `<line x1="${A.x0 - 40}" x2="${A.x0 - 24}" y1="${ly0 - 3.5}" y2="${ly0 - 3.5}" stroke="${FAMILY[f].color}" stroke-width="2"/>`;
    body += text(A.x0 - 19, ly0, `${FAMILY[f].label}${familyCount(f) > 1 ? ` (${familyCount(f)})` : ""}`, { size: 9.5 });
    ly0 += 14;
  }

  // ---- panel (b): outcome per backend
  if (!withOutcome) {
    emit("rq5-input", svgDoc(W, H, body));
    return;
  }
  const B = { x0: 452, top: 30, row: 14.6, col: 29 };
  body += text(288, 16, "(b) Outcome: clingo-WASM (left) and native clingo (right)", { size: 11, weight: "bold" });
  const cx = (j) => B.x0 + j * B.col + B.col / 2;
  for (let j = 0; j < SIZES.length; j += 1) {
    body += text(cx(j), B.top + 6, SIZES[j].toLocaleString("en-US"), { size: 9, anchor: "middle", fill: MUTED });
    body += text(cx(j) - 6, B.top + 17, "W", { size: 7, anchor: "middle", fill: MUTED });
    body += text(cx(j) + 6, B.top + 17, "N", { size: 7, anchor: "middle", fill: MUTED });
  }
  const C = { solved: "#1e293b", limit: "#64748b", timeout: "#c2410c", incumbent: "#c2410c" };
  const glyph = (kind, x, y) => {
    switch (kind) {
      case "solved": return `<circle cx="${x}" cy="${y}" r="3.4" fill="${C.solved}"/>`;
      case "limit": return `<rect x="${x - 3.2}" y="${y - 3.2}" width="6.4" height="6.4" fill="#ffffff" stroke="${C.limit}" stroke-width="1.2"/>`;
      case "timeout": return `<path d="M${x - 3.2} ${y - 3.2}L${x + 3.2} ${y + 3.2}M${x - 3.2} ${y + 3.2}L${x + 3.2} ${y - 3.2}" stroke="${C.timeout}" stroke-width="1.5"/>`;
      case "incumbent": return `<path d="M${x} ${y - 3.8}L${x + 3.8} ${y + 3}L${x - 3.8} ${y + 3}Z" fill="#ffffff" stroke="${C.incumbent}" stroke-width="1.2"/>`;
      default: return `<line x1="${x - 2}" x2="${x + 2}" y1="${y}" y2="${y}" stroke="#cbd5e1" stroke-width="1"/>`;
    }
  };
  const rowsTop = B.top + 30;
  TASKS.forEach(([task, label], i) => {
    const y = rowsTop + i * B.row;
    if (i % 2 === 0) body += `<rect x="288" y="${(y - B.row / 2).toFixed(1)}" width="${B.x0 + SIZES.length * B.col - 288}" height="${B.row}" fill="#f8fafc"/>`;
    body += `<rect x="290" y="${(y - 3).toFixed(1)}" width="6" height="6" fill="${FAMILY[family(task)].color}"/>`;
    body += text(300, y + 3.4, esc(label), { size: 9.5 });
    SIZES.forEach((p, j) => {
      const r = cell(task, p);
      body += glyph(outcome(r.wasm), cx(j) - 6, y) + glyph(outcome(r.native_t1), cx(j) + 6, y);
    });
  });
  // glyph legend
  const gy = rowsTop + TASKS.length * B.row + 8;
  const items = [["solved", "Solved"], ["limit", "Input limit"], ["timeout", "Timeout"], ["incumbent", "Timeout, incumbent kept"], ["none", "Not run"]];
  let gx = 290;
  for (const [k, label] of items) {
    body += glyph(k, gx + 4, gy) + text(gx + 12, gy + 3.4, label, { size: 9.5 });
    gx += 24 + label.length * 4.7;
  }
  emit("rq5-input", svgDoc(W, H, body));
}

// =====================================================================================
// fig:invs
// =====================================================================================
function invsTimeline() {
  const data = JSON.parse(readFileSync(new URL("src/lib/kliqueasp/data/examples/sociopatterns-invs-100-minute.json", root), "utf8"));
  const links = data.links ?? data.edges;
  const S = "15", T = "80";
  // Rows: the static path 15-95-80 in the middle, the walk of Step 2 above, the other neighbours of 80 below.
  const ROWS = ["123", "205", "311", "15", "95", "80", "118", "253"];
  const inRows = new Set(ROWS);
  const contacts = links
    .filter((l) => inRows.has(String(l.source)) && inRows.has(String(l.target)))
    .map((l) => ({ id: l.id, u: String(l.source), v: String(l.target), from: l.validFrom, to: l.validTo }));
  // Step 2 (longest time-respecting walk from 15) and the static path, as reported in Section 8.2.
  const WALK = [["15", "95", 33540], ["95", "205", 34000], ["205", "311", 34020], ["311", "95", 34040], ["95", "123", 34160]];
  const STATIC = [["80", "95", 30360], ["15", "95", 33540]];
  // Hypotheses of run-use-cases.mjs (use case B, step 3).
  const HYP = [
    { id: "h1", u: "95", v: "80", from: 33600, cost: 2, chosen: true },
    { id: "h2", u: "15", v: "118", from: 33560, cost: 1 },
    { id: "h3", u: "118", v: "80", from: 33700, cost: 2 },
    { id: "h4", u: "15", v: "80", from: 34200, cost: 4 }
  ];
  const has = ([a, b, t]) => contacts.some((c) => c.from === t && ((c.u === a && c.v === b) || (c.u === b && c.v === a)));
  for (const step of [...WALK, ...STATIC]) if (!has(step)) throw new Error(`invs: contact ${step.join("-")} not in the data`);
  const first15 = Math.min(...links.filter((l) => [l.source, l.target].map(String).includes(S)).map((l) => l.validFrom));
  const last80 = Math.max(...links.filter((l) => [l.source, l.target].map(String).includes(T)).map((l) => l.validTo));
  if (!(last80 < first15)) throw new Error("invs: 80 should have no contact after 15's first one");

  const clock = (t) => `${String(Math.floor(t / 3600)).padStart(2, "0")}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}`;
  const W = 620, H = 360;
  const LEFT = 52;
  // Two zoomed segments, each with its own scale (pixels per second); a contact is drawn at the
  // middle of its 20-second slot, and contacts sharing a slot are spread across it.
  const SEG = [{ a: 30240, b: 30500, px: 0.8 }, { a: 33520, b: 34280, px: 0.4 }];
  SEG[0].x = LEFT + 6;
  SEG[1].x = SEG[0].x + (SEG[0].b - SEG[0].a) * SEG[0].px + 34;
  const tx = (t) => { const s = SEG.find((g) => t >= g.a && t <= g.b); if (!s) throw new Error(`invs: ${t} outside the segments`); return s.x + (t - s.a) * s.px; };
  const segEnd = (s) => s.x + (s.b - s.a) * s.px;
  const SLOT = 20;
  const pairKey = (a, b, t) => `${t}|${[a, b].sort().join("-")}`;
  const slotX = new Map();
  for (const t of new Set(contacts.map((c) => c.from))) {
    const same = contacts.filter((c) => c.from === t).sort((p, q) => ROWS.indexOf(p.u) + ROWS.indexOf(p.v) - ROWS.indexOf(q.u) - ROWS.indexOf(q.v));
    const step = Math.min(4, (SLOT * 0.8 * (SEG.find((g) => t >= g.a && t <= g.b)?.px ?? 0.5)) / Math.max(1, same.length - 1));
    same.forEach((c, k) => slotX.set(pairKey(c.u, c.v, t), tx(t + SLOT / 2) + (k - (same.length - 1) / 2) * step));
  }
  const cxOf = (a, b, t) => slotX.get(pairKey(a, b, t)) ?? tx(t + SLOT / 2);

  let body = "";
  // ---- overview strip: the whole window, one tick per record
  const O = { x0: LEFT + 6, x1: W - 16, y: 22 };
  const W0 = 8 * 3600, W1 = 9 * 3600 + 40 * 60;
  const ox = (t) => O.x0 + ((t - W0) / (W1 - W0)) * (O.x1 - O.x0);
  body += text(8, O.y + 3, "Window", { size: 9, fill: MUTED });
  body += `<line x1="${O.x0}" x2="${O.x1}" y1="${O.y + 6}" y2="${O.y + 6}" stroke="${MUTED}" stroke-width="0.8"/>`;
  for (const g of SEG) body += `<rect x="${ox(g.a).toFixed(1)}" y="${O.y - 7}" width="${(ox(g.b) - ox(g.a)).toFixed(1)}" height="13" fill="#e0ecff"/>`;
  for (const l of links) body += `<line x1="${ox(l.validFrom).toFixed(1)}" x2="${ox(l.validFrom).toFixed(1)}" y1="${O.y - 5}" y2="${O.y + 4}" stroke="#94a3b8" stroke-width="0.7"/>`;
  for (let m = 0; m <= 100; m += 20) {
    const t = W0 + m * 60;
    body += `<line x1="${ox(t).toFixed(1)}" x2="${ox(t).toFixed(1)}" y1="${O.y + 6}" y2="${O.y + 9}" stroke="${MUTED}" stroke-width="0.8"/>`;
    body += text(ox(t), O.y + 18, clock(t), { size: 8.5, anchor: "middle", fill: MUTED });
  }
  body += text(O.x1, O.y - 10, `${links.length} records, ${new Set(links.flatMap((l) => [l.source, l.target])).size} participants`, { size: 8.5, anchor: "end", fill: MUTED });

  // ---- main panel
  const rowTop = 104, rowGap = 26;
  const ry = (p) => rowTop + ROWS.indexOf(p) * rowGap;
  const rowBottom = ry(ROWS.at(-1));
  // zoom guides from the overview to the segments
  for (const g of SEG) {
    body += `<path d="M${ox(g.a).toFixed(1)} ${O.y + 7}L${g.x.toFixed(1)} ${rowTop - 40}M${ox(g.b).toFixed(1)} ${O.y + 7}L${segEnd(g).toFixed(1)} ${rowTop - 40}" stroke="#bfd3f5" stroke-width="0.8" fill="none"/>`;
    body += `<rect x="${g.x.toFixed(1)}" y="${rowTop - 40}" width="${(segEnd(g) - g.x).toFixed(1)}" height="${rowBottom - rowTop + 52}" fill="#f8fbff" stroke="#e0ecff"/>`;
  }
  // break between the segments
  const bx = (segEnd(SEG[0]) + SEG[1].x) / 2;
  body += text(bx, rowBottom + 24, "≈ 50 min", { size: 8.5, anchor: "middle", fill: MUTED });
  // rows
  for (const p of ROWS) {
    const y = ry(p);
    const key = p === S || p === T;
    body += text(LEFT - 4, y + 3.5, p, { size: 10, anchor: "end", weight: key ? "bold" : "normal", fill: key ? INK : MUTED });
    for (const g of SEG) body += `<line x1="${g.x}" x2="${segEnd(g).toFixed(1)}" y1="${y}" y2="${y}" stroke="${key ? "#94a3b8" : GRID}" stroke-width="${key ? 1 : 0.8}"/>`;
  }
  // time axis per segment
  const axisY = rowBottom + 12;
  for (const g of SEG) {
    for (let t = Math.ceil(g.a / 60) * 60; t <= g.b; t += 60) {
      const minute = Math.floor((t % 3600) / 60);
      const major = g === SEG[0] ? minute % 2 === 0 : minute % 2 === 0;
      body += `<line x1="${tx(t).toFixed(1)}" x2="${tx(t).toFixed(1)}" y1="${axisY - 4}" y2="${axisY - (major ? 0 : 2)}" stroke="${MUTED}" stroke-width="0.8"/>`;
      if (major) body += text(tx(t), axisY + 10, clock(t), { size: 8.5, anchor: "middle", fill: MUTED });
    }
  }

  const isStep = (list, c) => list.some(([a, b, t]) => c.from === t && ((c.u === a && c.v === b) || (c.u === b && c.v === a)));
  const BLUE = "#2563eb", AMBER = "#d97706", HYP_C = "#dc2626";
  const contactLine = (x, y1, y2, color, width, extra = "") =>
    `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y1}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  // ordinary contacts
  for (const c of contacts) {
    if (isStep(WALK, c) || isStep(STATIC, c)) continue;
    const x = cxOf(c.u, c.v, c.from);
    body += contactLine(x, ry(c.u), ry(c.v), "#a3b1c2", 1);
    body += `<circle cx="${x.toFixed(1)}" cy="${ry(c.u)}" r="1.8" fill="#a3b1c2"/><circle cx="${x.toFixed(1)}" cy="${ry(c.v)}" r="1.8" fill="#a3b1c2"/>`;
  }
  // hypotheses: rejected in light grey, the selected one dashed red
  for (const h of HYP) {
    const x = tx(h.from + SLOT / 2), color = h.chosen ? HYP_C : "#b8c2cf";
    body += contactLine(x, ry(h.u), ry(h.v), color, h.chosen ? 1.8 : 1.2, `stroke-dasharray="${h.chosen ? "4 2.5" : "2.5 2.5"}"`);
    body += `<circle cx="${x.toFixed(1)}" cy="${ry(h.u)}" r="2.4" fill="#ffffff" stroke="${color}" stroke-width="1.2"/><circle cx="${x.toFixed(1)}" cy="${ry(h.v)}" r="2.4" fill="#ffffff" stroke="${color}" stroke-width="1.2"/>`;
  }
  // static path contacts (amber underlay)
  for (const [a, b, t] of STATIC) body += contactLine(cxOf(a, b, t), ry(a), ry(b), AMBER, 5, `stroke-opacity="0.45"`) + contactLine(cxOf(a, b, t), ry(a), ry(b), AMBER, 1.6);
  // walk of Step 2: arrows, forward in time
  body += `<defs><marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${BLUE}"/></marker></defs>`;
  for (const [a, b, t] of WALK) {
    const x = cxOf(a, b, t), y1 = ry(a), y2 = ry(b), dir = Math.sign(y2 - y1);
    body += `<circle cx="${x.toFixed(1)}" cy="${y1}" r="2.2" fill="${BLUE}"/>`;
    body += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y1}" y2="${(y2 - dir * 2.5).toFixed(1)}" stroke="${BLUE}" stroke-width="1.6" marker-end="url(#arr)"/>`;
  }
  // hypothesis labels above the rows, aligned with their lines
  const hy = rowTop - 26;
  for (const h of [...HYP].sort((p, q) => p.from - q.from)) {
    const dx = h.id === "h2" ? -4 : h.id === "h1" ? 4 : 0;
    body += text(tx(h.from + SLOT / 2) + dx, hy + (h.id === "h2" ? 10 : 0), `h<tspan font-size="7" dy="2">${h.id.slice(1)}</tspan>`, { size: 10, anchor: "middle", fill: h.chosen ? HYP_C : MUTED, weight: h.chosen ? "bold" : "normal" });
    body += `<line x1="${tx(h.from + SLOT / 2).toFixed(1)}" x2="${tx(h.from + SLOT / 2).toFixed(1)}" y1="${hy + (h.id === "h2" ? 14 : 4)}" y2="${ry(h.u) - 4}" stroke="${h.chosen ? HYP_C : "#cbd5e1"}" stroke-width="0.6" stroke-dasharray="1 2"/>`;
  }
  // annotation on the static contact, in the empty rows above it
  const ax = cxOf("80", "95", 30360), amid = (SEG[0].x + segEnd(SEG[0])) / 2;
  body += text(amid, ry("123") - 2, "80–95 at 08:26:", { size: 8.5, fill: "#92400e", anchor: "middle" });
  body += text(amid, ry("123") + 9, "before 15 meets 95", { size: 8.5, fill: "#92400e", anchor: "middle" });
  body += `<line x1="${ax.toFixed(1)}" x2="${ax.toFixed(1)}" y1="${ry("123") + 14}" y2="${ry("95") - 2}" stroke="${AMBER}" stroke-width="0.8" stroke-dasharray="1.5 2"/>`;

  // ---- legend
  let gy = H - 30;
  let gx = 8;
  const swatch = (draw, label) => { body += draw(gx) + text(gx + 20, gy + 3.5, label, { size: 9.5 }); gx += 34 + label.length * 4.9; };
  const newRow = () => { gy += 16; gx = 8; };
  swatch((x) => `<line x1="${x}" x2="${x + 14}" y1="${gy}" y2="${gy}" stroke="${AMBER}" stroke-width="5" stroke-opacity="0.45"/><line x1="${x}" x2="${x + 14}" y1="${gy}" y2="${gy}" stroke="${AMBER}" stroke-width="1.6"/>`, "Static path 15–95–80");
  swatch((x) => `<line x1="${x}" x2="${x + 12}" y1="${gy}" y2="${gy}" stroke="${BLUE}" stroke-width="1.6" marker-end="url(#arr)"/>`, "Longest time-respecting walk from 15");
  newRow();
  swatch((x) => `<line x1="${x}" x2="${x + 14}" y1="${gy}" y2="${gy}" stroke="${HYP_C}" stroke-width="1.8" stroke-dasharray="4 2.5"/>`, "Selected hypothesis");
  swatch((x) => `<line x1="${x}" x2="${x + 14}" y1="${gy}" y2="${gy}" stroke="#b8c2cf" stroke-width="1.2" stroke-dasharray="2.5 2.5"/>`, "Other hypotheses");
  swatch((x) => `<line x1="${x}" x2="${x + 14}" y1="${gy}" y2="${gy}" stroke="#a3b1c2" stroke-width="1"/>`, "Other contacts");
  emit("invs-timeline", svgDoc(W, H, body));
}

rq5Input();
invsTimeline();
