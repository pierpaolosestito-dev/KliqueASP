// The graph shown when the workspace is asked for an example that does not exist:
// its nodes lie on the strokes of the digits "404" and every edge joins two
// consecutive nodes of the same stroke, so the edges themselves draw the number.

export type NotFoundGraphNode = { id: string; digit: number; x: number; y: number; z: number };
export type NotFoundGraphLink = { source: string; target: string };
export type NotFoundGraph = { nodes: NotFoundGraphNode[]; links: NotFoundGraphLink[] };

type Point = [number, number];

/** Strokes of each glyph on a 6 × 10 grid, y pointing up. */
const FOUR: Point[][] = [
  [[4, 10], [0, 3.5], [6, 3.5]],
  [[4, 10], [4, 0]]
];
const ZERO: Point[][] = [
  Array.from({ length: 23 }, (_, i): Point => {
    const angle = (2 * Math.PI * i) / 22;
    return [3 + 3 * Math.sin(angle), 5 + 5 * Math.cos(angle)];
  })
];
const GLYPHS = [FOUR, ZERO, FOUR];

const GLYPH_ADVANCE = 9;
const STEP = 1.1;
const SCALE = 10;

const key = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** Points along a polyline, one every STEP units, both ends included. */
function sampleStroke(stroke: Point[]): Point[] {
  const points: Point[] = [stroke[0]];
  for (let i = 1; i < stroke.length; i++) {
    const [x0, y0] = stroke[i - 1];
    const [x1, y1] = stroke[i];
    const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / STEP));
    for (let s = 1; s <= steps; s++) points.push([x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps]);
  }
  return points;
}

/** Points where a stroke crosses another one of the same glyph join both strokes. */
function snapToCrossings(points: Point[], others: Point[]): Point[] {
  return points.map((point) => others.find((other) => Math.hypot(other[0] - point[0], other[1] - point[1]) < STEP / 2) ?? point);
}

export function buildNotFoundGraph(): NotFoundGraph {
  const nodes: NotFoundGraphNode[] = [];
  const links: NotFoundGraphLink[] = [];
  const totalWidth = (GLYPHS.length - 1) * GLYPH_ADVANCE + 6;

  GLYPHS.forEach((glyph, digit) => {
    const ids = new Map<string, string>();
    const seenLinks = new Set<string>();
    const sampled: Point[][] = [];
    for (const stroke of glyph) {
      sampled.push(snapToCrossings(sampleStroke(stroke), sampled.flat()));
    }
    for (const stroke of sampled) {
      let previous: string | null = null;
      for (const point of stroke) {
        let id = ids.get(key(point));
        if (!id) {
          // Already in canonical form: the loader rewrites identifiers such as "d0-n1".
          id = `d${digit}_n${ids.size + 1}`;
          ids.set(key(point), id);
          nodes.push({
            id,
            digit,
            x: (digit * GLYPH_ADVANCE + point[0] - totalWidth / 2) * SCALE,
            y: (point[1] - 5) * SCALE,
            z: 0
          });
        }
        if (previous && previous !== id) {
          const linkKey = [previous, id].sort().join("|");
          if (!seenLinks.has(linkKey)) {
            seenLinks.add(linkKey);
            links.push({ source: previous, target: id });
          }
        }
        previous = id;
      }
    }
  });

  return { nodes, links };
}

const DIGIT_GROUPS = ["first-4", "zero", "second-4"];

export type NotFoundExample = {
  config: Record<string, unknown>;
  dataset: Record<string, unknown>;
  /** Where each node is pinned in the 3D view, so the layout keeps the digits readable. */
  positions: Record<string, { x: number; y: number; z: number }>;
};

/**
 * The 404 graph as a workspace example: an ordinary dataset and configuration,
 * so every analysis runs on it like on any other example.
 */
export function buildNotFoundExample(requestedId: string): NotFoundExample {
  const { nodes, links } = buildNotFoundGraph();
  return {
    config: {
      schemaVersion: 2,
      features: { nodeLabelsVisibleByDefault: false, fitGraphToView: true },
      nodeTypes: {
        "digit-4": { color: "#38bdf8" },
        "digit-0": { color: "#facc15" }
      },
      colors: { edgeTypes: { stroke: "#94a3b8" } },
      graphMapping: {
        node: { idField: "$.id", labelField: "$.id", typeField: "$.type", groupFields: ["$.group"] },
        edge: { idField: "$.id", sourceField: "$.source", targetField: "$.target", typeField: "$.type", direction: "undirected", identity: "simple" }
      }
    },
    dataset: {
      metadata: {
        name: "Example not found",
        note: `No example is called "${requestedId}". Each digit of 404 is drawn by its nodes and the edges between consecutive nodes of a stroke.`
      },
      nodes: nodes.map((node) => ({ id: node.id, type: node.digit === 1 ? "digit-0" : "digit-4", group: DIGIT_GROUPS[node.digit] })),
      edges: links.map((link, index) => ({ id: `s${index + 1}`, source: link.source, target: link.target, type: "stroke" }))
    },
    positions: Object.fromEntries(nodes.map((node) => [node.id, { x: node.x, y: node.y, z: node.z }]))
  };
}
