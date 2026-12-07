const INTEGRITY_VIOLATION_LABELS: Record<string, string> = {
  edge_endpoint_type: "Incompatible endpoint type",
  missing_endpoint_node_type: "Node type missing on an endpoint",
  missing_node_type: "Required node type is absent",
  missing_edge_type: "Required edge type is absent",
  node_type_out_of_domain: "Node type outside the declared vocabulary",
  edge_type_out_of_domain: "Edge type outside the declared vocabulary",
  missing_node_attribute: "Required node attribute is absent",
  missing_edge_attribute: "Required edge attribute is absent",
  node_attribute_out_of_domain: "Node attribute outside the declared domain",
  edge_attribute_out_of_domain: "Edge attribute outside the declared domain",
  missing_edge_interval: "Temporal interval endpoint is absent",
  invalid_edge_interval_value: "Uninterpretable temporal value",
  invalid_edge_interval: "Inverted temporal interval",
  duplicate_node_attribute: "Duplicate unique value",
  duplicate_edge_attribute: "Duplicate unique edge value",
  cardinality_min: "Minimum cardinality not met",
  cardinality_max: "Maximum cardinality exceeded"
};

export function getIntegrityViolationLabel(kind: string): string {
  return INTEGRITY_VIOLATION_LABELS[kind] ?? `Unrecognized violation (${kind.replaceAll("_", " ")})`;
}
