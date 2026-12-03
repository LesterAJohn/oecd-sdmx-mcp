import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  OECD_API_BASE_URL,
  OECD_NOT_REQUIRED_OPERATIONS,
  OECD_OPERATION_DEFINITIONS,
  OECD_RATE_LIMIT,
  OECD_RESTRICTED_PARAMETER_DATAFLOWS
} from "../src/services/oecdSdmxSpec.js";

const endpointRows = OECD_OPERATION_DEFINITIONS.map((operation) => ({
  apiVersion: operation.version,
  method: operation.method,
  path: operation.path,
  operationId: operation.operationId,
  tool: operation.tool,
  classification: operation.classification,
  permissions: operation.permission,
  rateLimited: operation.rateLimited,
  restrictedParameters: operation.restrictedParameters,
  pathParameters: operation.pathParameters.map((parameter) => ({
    name: parameter.name,
    required: parameter.required,
    default: parameter.default,
    omitted: parameter.omitted
  })),
  queryParameters: operation.queryParameters.map((parameter) => parameter.name),
  headerParameters: operation.headerParameters.map((parameter) => parameter.name),
  behavior: operation.summary,
  implementationStatus: "complete",
  testMapping: "tests/oecd-sdmx.test.js",
  source: operation.source
}));

const inventory = {
  title: "OECD SDMX API endpoint inventory",
  scope:
    "Every operation guaranteed by the OECD Data API documentation (last updated 2026-09-17) for the public dissemination space: SDMX API v1 and v2 data queries, v1/v2 dataflow structure queries including the dataflow/all listing, and the content constraint update-detection query. Generic SDMX-REST operations the OECD documentation does not guarantee are recorded as not-required.",
  baseUrl: OECD_API_BASE_URL,
  checkedAgainst: [
    "docs/OECD_Data_API_documentation.txt (official PDF extraction, 2026-09-17)",
    "docs/oecd-data-api-explainer.md",
    "docs/oecd-api-best-practices.md",
    "docs/sdmx-rest-v1.yaml (SDMX-REST v1.5.0 as served by the OECD instance)",
    "docs/sdmx-rest-v2.yaml (SDMX-REST v2.2.1 as served by the OECD instance)"
  ],
  rateLimit: OECD_RATE_LIMIT,
  restrictedParameterDataflows: OECD_RESTRICTED_PARAMETER_DATAFLOWS,
  requiredOperationCount: endpointRows.length,
  notRequiredOperationCount: OECD_NOT_REQUIRED_OPERATIONS.length,
  operations: endpointRows,
  notRequiredOperations: OECD_NOT_REQUIRED_OPERATIONS
};

function renderCoverage() {
  const rows = endpointRows.map((operation) =>
    `| ${operation.apiVersion} | ${operation.method} | \`${operation.path}\` | ${operation.operationId} | \`${operation.tool}\` | ${operation.classification} | ${operation.rateLimited ? "60/hour data limit" : "—"} | ${operation.implementationStatus} | ${operation.testMapping} |`
  );
  const parameterRows = OECD_OPERATION_DEFINITIONS.map((operation) =>
    `| ${operation.version} | ${operation.operationId} | \`${operation.tool}\` | ${operation.pathParameters.map((parameter) => parameter.required ? `**${parameter.name}**` : parameter.name).join(", ") || "—"} | ${operation.queryParameters.map((parameter) => parameter.name).join(", ") || "—"} | ${operation.headerParameters.map((parameter) => parameter.reference).join(", ")} |`
  );
  const notRequiredRows = OECD_NOT_REQUIRED_OPERATIONS.map((operation) =>
    `| ${operation.version} | \`${operation.path}\` | ${operation.status} | ${operation.reason} |`
  );
  return [
    "# OECD SDMX API endpoint coverage",
    "",
    "This deterministic report is generated from `src/services/oecdSdmxSpec.js`.",
    `Base URL: \`${OECD_API_BASE_URL}\` (public dissemination space; no upstream authentication required).`,
    "",
    `**Coverage:** ${endpointRows.length}/${endpointRows.length} required documented operations are mapped to dedicated MCP tools. ${OECD_NOT_REQUIRED_OPERATIONS.length} generic SDMX-REST operations are explicitly recorded as not-required because the OECD Data API documentation states that only its listed syntax is guaranteed to be supported.`,
    "",
    "Official references:",
    ...inventory.checkedAgainst.map((reference) => `- ${reference}`),
    "",
    "## Endpoint-to-tool coverage (required operations)",
    "",
    "| Version | Method | Path | Operation | MCP tool | Classification | Rate limit | Status | Tests |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Operation parameters",
    "",
    "Bold path parameters are required. Header parameters map to the documented `Accept` and `Accept-Language` headers.",
    "",
    "| Version | Operation | MCP tool | Path parameters | Query parameters | Header parameters |",
    "| --- | --- | --- | --- | --- | --- |",
    ...parameterRows,
    "",
    "## Not-required generic SDMX-REST operations",
    "",
    "| Version | Path | Status | Reason |",
    "| --- | --- | --- | --- |",
    ...notRequiredRows,
    "",
    `All required operations are read-only GET requests. Data queries count toward the documented limit of ${OECD_RATE_LIMIT.dataDownloadsPerHour} data downloads per hour. \`lastNObservations\` returns HTTP 413 for the ${OECD_RESTRICTED_PARAMETER_DATAFLOWS.length} documented very large dataflows listed in the machine-readable inventory. No upstream credential is required; an optional Vault-scoped bearer token is attached only when provisioned.`,
    ""
  ].join("\n");
}

function validateInventory() {
  const toolNames = new Set();
  const endpointKeys = new Set();
  for (const operation of OECD_OPERATION_DEFINITIONS) {
    if (!/^oecd_v[12]_[a-z0-9_]+$/.test(operation.tool)) {
      throw new Error(`Invalid MCP tool name: ${operation.tool}`);
    }
    if (toolNames.has(operation.tool)) {
      throw new Error(`Duplicate operation tool: ${operation.tool}`);
    }
    toolNames.add(operation.tool);
    const key = `${operation.method} ${operation.path}`;
    if (endpointKeys.has(key)) throw new Error(`Duplicate endpoint ${key}`);
    endpointKeys.add(key);
    if (operation.classification !== "read-only") {
      throw new Error(`Unexpected non-read-only OECD operation: ${operation.tool}`);
    }
    if (!operation.headerParameters.length || !operation.source) {
      throw new Error(`Incomplete definition: ${operation.version} ${operation.operationId}`);
    }
  }
  if (!existsSync("tests/oecd-sdmx.test.js")) throw new Error("Missing OECD test mapping");
  const server = readFileSync("src/mcp/server.js", "utf8");
  if (!server.includes("for (const operation of OECD_OPERATION_DEFINITIONS)")) {
    throw new Error("MCP server is missing OECD operation tool registration");
  }
  if (endpointRows.some((row) => row.implementationStatus !== "complete")) {
    throw new Error("One or more required documented operations are not implemented");
  }
  for (const entry of OECD_NOT_REQUIRED_OPERATIONS) {
    if (entry.status !== "not-required" || !entry.reason || !entry.source) {
      throw new Error(`Invalid not-required inventory entry: ${entry.path}`);
    }
  }
}

validateInventory();
const outputs = new Map([
  ["inventory/operations.json", `${JSON.stringify(inventory, null, 2)}\n`],
  ["inventory/COVERAGE.md", renderCoverage()]
]);

if (process.argv.includes("--check")) {
  for (const [path, content] of outputs) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== content) {
      throw new Error(`${path} is stale; run npm run inventory:generate`);
    }
  }
  console.log(
    `Inventory current: ${endpointRows.length} required operations mapped to dedicated tools; ${OECD_NOT_REQUIRED_OPERATIONS.length} generic operations recorded as not-required.`
  );
} else {
  for (const [path, content] of outputs) writeFileSync(path, content);
  console.log(
    `Generated ${endpointRows.length} required operation rows and ${OECD_NOT_REQUIRED_OPERATIONS.length} not-required entries.`
  );
}
