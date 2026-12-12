export type WorkspaceExampleId =
  | "running-example"
  | "karate-club"
  | "davis-southern-women"
  | "gahuku-gama-signed"
  | "temporal-edge-projection"
  | "sociopatterns-invs-100-minute"
  | "sociopatterns-invs-full"
  | "synthetic-graph"
  | "synthetic-graph-directed"
  | "asp-mini-synthetic"
  | "enterprise-network"
  | "bitcoin-otc";

export type GraphExampleCatalogEntry = {
  id: WorkspaceExampleId | "psychology-case-study";
  title: string;
  description: string;
  href: string;
  opensWorkspaceExample: boolean;
};

/** Shared catalogue for the home page and the workspace's isolated example tabs. */
export function getGraphExampleCatalog(base = ""): GraphExampleCatalogEntry[] {
  const workspaceHref = `${base}/Sandbox/`;
  return [
    {
      id: "running-example",
      title: "Running example",
      description: "5 nodes · 7 records · the example used in the paper",
      href: `${workspaceHref}?start=example&example=running-example`,
      opensWorkspaceExample: true
    },
    {
      id: "karate-club",
      title: "Karate Club",
      description: "34 nodes · classic social network",
      href: `${workspaceHref}?start=example&example=karate-club`,
      opensWorkspaceExample: true
    },
    {
      id: "davis-southern-women",
      title: "Davis Southern Women",
      description: "32 nodes · bipartite event–person network",
      href: `${workspaceHref}?start=example&example=davis-southern-women`,
      opensWorkspaceExample: true
    },
    {
      id: "gahuku-gama-signed",
      title: "Gahuku-Gama",
      description: "Signed relationships and signed triads",
      href: `${workspaceHref}?start=example&example=gahuku-gama-signed`,
      opensWorkspaceExample: true
    },
    {
      id: "temporal-edge-projection",
      title: "Temporal network",
      description: "4 nodes · validity intervals on edges",
      href: `${workspaceHref}?start=example&example=temporal-edge-projection`,
      opensWorkspaceExample: true
    },
    {
      id: "sociopatterns-invs-100-minute",
      title: "SocioPatterns InVS · 100 minutes",
      description: "45 nodes · contacts in a time window",
      href: `${workspaceHref}?start=example&example=sociopatterns-invs-100-minute`,
      opensWorkspaceExample: true
    },
    {
      id: "sociopatterns-invs-full",
      title: "SocioPatterns InVS · full",
      description: "92 nodes · all available contacts",
      href: `${workspaceHref}?start=example&example=sociopatterns-invs-full`,
      opensWorkspaceExample: true
    },
    {
      id: "synthetic-graph",
      title: "Synthetic Graph",
      description: "162 nodes · relationships, attributes, and integrity",
      href: `${workspaceHref}?start=example&example=synthetic-graph`,
      opensWorkspaceExample: true
    },
    {
      id: "synthetic-graph-directed",
      title: "Synthetic Graph · directed",
      description: "Same data · original direction of the records",
      href: `${workspaceHref}?start=example&example=synthetic-graph-directed`,
      opensWorkspaceExample: true
    },
    {
      id: "asp-mini-synthetic",
      title: "ASP Mini Graph",
      description: "7 nodes · 15 edges · patterns, time, provenance, and counterfactuals",
      href: `${workspaceHref}?start=example&example=asp-mini-synthetic`,
      opensWorkspaceExample: true
    },
    {
      id: "enterprise-network",
      title: "Enterprise network",
      description: "59 nodes · 66 links · firewalls, zones, CMDB vs network scan",
      href: `${workspaceHref}?start=example&example=enterprise-network`,
      opensWorkspaceExample: true
    },
    {
      id: "bitcoin-otc",
      title: "Bitcoin OTC · SNAP",
      description: "35,592 ratings · most active initial 30-day window",
      href: `${workspaceHref}?start=example&example=bitcoin-otc`,
      opensWorkspaceExample: true
    },
    {
      id: "psychology-case-study",
      title: "Italian psychologists",
      description: "Historical case study already included in the project",
      href: `${base}/PsychologyHistoryGraph/`,
      opensWorkspaceExample: false
    }
  ];
}

/** True when value names an example that the workspace can open. */
export function isWorkspaceExampleId(value: string | null | undefined): value is WorkspaceExampleId {
  return value === "karate-club" || (value != null && parseWorkspaceExampleId(value) === value);
}

export function parseWorkspaceExampleId(value: string | null | undefined): WorkspaceExampleId {
  switch (value) {
    case "running-example":
    case "davis-southern-women":
    case "gahuku-gama-signed":
    case "temporal-edge-projection":
    case "sociopatterns-invs-100-minute":
    case "sociopatterns-invs-full":
    case "synthetic-graph":
    case "synthetic-graph-directed":
    case "asp-mini-synthetic":
    case "enterprise-network":
    case "bitcoin-otc":
      return value;
    case "karate-club":
    default:
      return "karate-club";
  }
}
