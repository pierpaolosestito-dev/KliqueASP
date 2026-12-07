import { parseKliqueAspProject, validateGraphDataset } from "./projectFile.ts";

export type GraphJsonUploadKind = "dataset" | "config" | "project";

export class GraphJsonUploadReadError extends Error {
  readonly technicalDetails: string;

  constructor(message: string, technicalDetails: string) {
    super(message);
    this.name = "GraphJsonUploadReadError";
    this.technicalDetails = technicalDetails;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Reads and validates a JSON upload before the editor applies it to the workspace. */
export async function readGraphJsonUpload(
  file: Pick<File, "text">,
  kind: GraphJsonUploadKind
): Promise<Record<string, unknown>> {
  let text: string;
  try {
    text = await file.text();
  } catch (error) {
    const technicalDetails = error instanceof Error ? error.message : String(error ?? "Unspecified error.");
    throw new GraphJsonUploadReadError(
      "The JSON file could not be read. Select it again or check that it is accessible.",
      technicalDetails
    );
  }

  const parsed: unknown = JSON.parse(text);
  if (!isRecord(parsed)) throw new TypeError("The JSON file must contain an object.");

  if (kind === "dataset") validateGraphDataset(parsed);
  if (kind === "project") return parseKliqueAspProject(parsed);
  return parsed;
}
