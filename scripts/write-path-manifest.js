import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const existing = new Set([
  "API-DOCS.md",
  "docs/OECD_Data_API_documentation.pdf",
  "docs/OECD_Data_API_documentation.txt",
  "docs/oecd-api-best-practices.md",
  "docs/oecd-data-api-explainer.md",
  "docs/oecd-sdmx-api-documentation.html",
  "docs/sdmx-rest-v1.yaml",
  "docs/sdmx-rest-v2.yaml"
]);
function list(directory = "") {
  return readdirSync(directory || ".", { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (path === "node_modules" || path === ".git") return [];
      return entry.isDirectory() ? list(path) : [path];
    });
}
const files = new Set([...list(), "CHANGED-PATHS.md"]);
const added = [...files].filter((path) => !existing.has(path)).sort();
writeFileSync("CHANGED-PATHS.md", [
  "# Added target paths",
  "",
  "All paths below are relative to the target directory. The pre-existing",
  "OECD API documentation files (API-DOCS.md and docs/ snapshots) were not",
  "changed. npm ci additionally populated ignored `node_modules/` dependency",
  "files, not enumerated individually here.",
  "",
  ...added.map((path) => `- \`${path}\``),
  ""
].join("\n"));
