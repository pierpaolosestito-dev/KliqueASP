export type AnalysisErrorPresentation = {
  message: string;
  technicalDetails?: string;
};

/** Keeps solver internals available on demand while making common failures actionable. */
export function presentAnalysisError(value: unknown): AnalysisErrorPresentation {
  if (typeof value !== "string" || !value.trim()) return { message: "" };

  const technicalDetails = value.trim();
  const normalized = technicalDetails.toLocaleLowerCase("en-US");

  if (/cancell?ed|aborted/.test(normalized)) {
    return {
      message: "Computation interrupted. Run it again to get a complete result.",
      technicalDetails
    };
  }

  if (/timeout|time limit exceeded|maximum time|overall limit|overall budget|budget.{0,20}exhausted/.test(normalized)) {
    return {
      message: "The compute limit was reached. Reduce the graph or raise the limit in Data and configuration → Compute options.",
      technicalDetails
    };
  }

  if (/asp program (?:takes|occupies) .*exceeds the (?:prudent|safe) limit .*wasm solver/.test(normalized)) {
    return {
      message: "The selected network exceeds the input limit of the compute engine. Narrow the time window or apply filters, then try again.",
      technicalDetails
    };
  }

  if (/memory access out of bounds|out of memory|wasm.{0,30}memory|memory.{0,30}wasm/.test(normalized)) {
    return {
      message: "The engine ran out of memory during the computation. Narrow the time window or apply filters; no partial result was published.",
      technicalDetails
    };
  }

  if (/no asp facts were generated|projection.{0,60}asp facts/.test(normalized)) {
    return {
      message: "The current projection provides no usable data for this analysis. Check the filters and the mapping.",
      technicalDetails
    };
  }

  if (/worker.{0,30}clingo.{0,30}(?:is )?(?:not available|unavailable)|clingo.{0,30}worker.{0,30}(?:is )?(?:not available|unavailable)/.test(normalized)) {
    return {
      message: "The compute engine is not available. Reload the page and try again.",
      technicalDetails
    };
  }

  if (/coverage is impossible, but (?:the target diagnosis was not verified|the verification of the uncovered nodes)/.test(normalized)) {
    return {
      message: "Coverage is impossible; the list of uncovered nodes was not verified. Open the technical details.",
      technicalDetails
    };
  }

  if (/the path is impossible, but the diagnosis was not verified/.test(normalized)) {
    return {
      message: "No path exists with the constraints set; the detailed explanation was not verified. Open the technical details.",
      technicalDetails
    };
  }

  if (/graphMapping\.edge\.validity\.numericUnit/.test(technicalDetails)) {
    return {
      message: "The unit of numeric times is not set. Specify it in Data and configuration → Optional fields and attributes.",
      technicalDetails
    };
  }

  if (/graphMapping\.(node|edge)\.attributes/.test(technicalDetails)) {
    const element = /graphMapping\.node\.attributes/.test(technicalDetails) ? "node" : "edge";
    return {
      message: `A graph attribute (${element}) required by the analysis is not mapped to the data. Check the mapping in Data and configuration → Optional fields and attributes.`,
      technicalDetails
    };
  }

  if (/graphMapping\.edge\.direction/.test(technicalDetails)) {
    return {
      message: "The edge direction does not match the one required by the analysis. Check it in Data and configuration → Quick mapping.",
      technicalDetails
    };
  }

  if (/graphMapping\.|graphAnalysis\.|(?:motif|schemaVersion)\.[A-Za-z]|schemaVersion\s*:/.test(technicalDetails)) {
    return {
      message: "The configuration required by this analysis is not valid. Open Data and configuration and see the technical details.",
      technicalDetails
    };
  }

  if (/\b(?:was|were|are|is) not shown\b/.test(normalized) && technicalDetails.length <= 240 && !/[\r\n]/.test(technicalDetails)) {
    return { message: technicalDetails };
  }

  if (/^\s*(?:Error|TypeError|SyntaxError|RangeError|ReferenceError|NetworkError|AbortError|DOMException|WasmError)\b|failed to|could not|unable to|cannot|uncaught|script error|out of memory/i.test(technicalDetails)) {
    return {
      message: "The analysis was not completed. Try again or open the technical details.",
      technicalDetails
    };
  }

  if (/\bclingo\b|\bsolver\b|\basp\b|answer set|satisfiable|unsatisfiable|\bunknown\b|why-not|\bwitness\b|\bwalk\b|\bround\b|\bmembership\b|near-match|\bmapping\b|\bpattern\b|core number|\bsource\b|\btarget\b|\binput\b|\boutput\b|\bfeasible\b|\binfeasible\b/.test(normalized)) {
    return {
      message: "The analysis was not completed. Try again or open the technical details.",
      technicalDetails
    };
  }

  if (technicalDetails.length > 240 || /[\r\n]/.test(technicalDetails)) {
    return {
      message: "The analysis was not completed. Open the technical details for the full message.",
      technicalDetails
    };
  }

  return { message: technicalDetails };
}
