// OECD SDMX API operation specification.
//
// Grounded in the official OECD documentation snapshots in docs/:
// - docs/OECD_Data_API_documentation.txt (PDF extraction, last updated
//   2026-09-17): the authoritative scope. OECD states that "only the syntax
//   listed in this document is guaranteed to be supported".
// - docs/oecd-data-api-explainer.md: dataflow listing and query syntax.
// - docs/oecd-api-best-practices.md: rate limit (60 data downloads/hour),
//   contentconstraint update detection, restricted parameters (413).
// - docs/sdmx-rest-v1.yaml and docs/sdmx-rest-v2.yaml: the generic SDMX-REST
//   OpenAPI specifications served by the OECD instance, used only to ground
//   parameter enumerations and to enumerate not-required generic operations.

export const OECD_API_BASE_URL = "https://sdmx.oecd.org/public/rest/";

const DOC_PDF =
  "https://gitlab.algobank.oecd.org/public-documentation/dotstat-migration/-/raw/main/OECD_Data_API_documentation.pdf";
const DOC_EXPLAINER =
  "https://www.oecd.org/en/data/insights/data-explainers/2024/09/api.html";
const DOC_BEST_PRACTICES =
  "https://www.oecd.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html";
const DOC_RESTRICTED =
  "https://www.oecd.org/en/data/insights/data-explainers/2026/03/Restricted-API-parameter.html";
const SPEC_V1 = "https://sdmx.oecd.org/public/swagger/v1/sdmx-rest.yaml";
const SPEC_V2 = "https://sdmx.oecd.org/public/swagger/v2/sdmx-rest.yaml";

// SDMX reporting period / Gregorian period / dateTime (documented examples:
// 2015, 2015-A1, 2015-S1, 2015-Q1, 2015-M01, 2015-01, 2015-01-01,
// 2015-01-01T00:00:00).
const PERIOD_PATTERN =
  "\\d{4}(-(A1|S[12]|Q[1-4]|M(0[1-9]|1[0-2])|W(0[1-9]|[1-4]\\d|5[0-3])|(0[1-9]|1[0-2])(-(0[1-9]|[12]\\d|3[01])(T\\d{2}:\\d{2}:\\d{2})?)?))?";
const UPDATED_AFTER_PATTERN =
  "\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,6})?(Z|[+-]\\d{2}:\\d{2})?";

export const OECD_DATA_FORMATS = [
  "genericdata",
  "structurespecificdata",
  "jsondata",
  "csv",
  "csvfile",
  "csvfilewithlabels"
];
export const OECD_STRUCTURE_FORMATS = ["structure"];
export const OECD_STRUCTURE_FORMAT_VERSIONS = ["2.0", "2.1"];

const V1_STRUCTURE_REFERENCES = [
  "none", "parents", "parentsandsiblings", "children", "descendants", "all",
  "datastructure", "conceptscheme", "codelist", "categoryscheme",
  "contentconstraint", "actualconstraint", "dataflow", "categorisation",
  "agencyscheme"
];
const V1_CONSTRAINT_REFERENCES = [
  "none", "all", "datastructure", "conceptscheme", "codelist",
  "dataproviderscheme", "dataflow"
];
const V2_STRUCTURE_REFERENCES = [
  "none", "parents", "parentsandsiblings", "ancestors", "children",
  "descendants", "all", "datastructure", "conceptscheme", "codelist",
  "categoryscheme", "dataflow", "categorisation", "agencyscheme"
];
const STRUCTURE_DETAILS = [
  "allstubs", "referencestubs", "referencepartial", "allcompletestubs",
  "referencecompletestubs", "full"
];
const V2_STRUCTURE_DETAILS = [...STRUCTURE_DETAILS, "raw"];

// Shared parameter dictionary: pattern/enum validation plus documentation.
export const OECD_PARAMETERS = {
  agencyId: {
    in: "path",
    pattern: "^[A-Za-z0-9_$-]+(\\.[A-Za-z0-9_$-]+)*$",
    maxLength: 255,
    description: "Agency owning the artefact, e.g. OECD.SDD.NAD or OECD.ELS.SPD."
  },
  dataflowId: {
    in: "path",
    pattern: "^[A-Za-z0-9_$@-]+$",
    maxLength: 255,
    description: "Dataflow identifier, e.g. DSD_NAAG@DF_NAAG_I."
  },
  constraintId: {
    in: "path",
    pattern: "^[A-Za-z0-9_$@-]+$",
    maxLength: 255,
    description: "Content constraint identifier; the documented pattern for dataset update detection is CR_A_{DATASET_ID}, e.g. CR_A_DSD_SOCX_AGG@DF_SOCX_AGG."
  },
  dataflowVersion: {
    in: "path",
    pattern: "^[0-9]+(\\.[0-9]+)*$",
    maxLength: 32,
    description: "Dataflow version, e.g. 1.0. Omit (v1) or use '+' (v2) for the latest version. New versions may contain non-backward-compatible structural changes."
  },
  dataflowVersionV2: {
    in: "path",
    pattern: "^(\\+|[0-9]+(\\.[0-9]+)*)$",
    maxLength: 32,
    description: "Dataflow version, e.g. 1.0, or '+' for the latest version."
  },
  filter: {
    in: "path",
    pattern: "^(all|[A-Za-z0-9_$@+-]*(\\.[A-Za-z0-9_$@+-]*)*)$",
    maxLength: 2000,
    description: "SDMX API v1 data selection: dimension value identifiers separated by '.', multiple values per dimension separated by '+', an empty position meaning all values, or 'all' for unfiltered content. Example: ABC+DEF..A"
  },
  filterV2: {
    in: "path",
    pattern: "^(\\*|(\\*|[A-Za-z0-9_$@-]+)(\\.(\\*|[A-Za-z0-9_$@-]+))*)$",
    maxLength: 2000,
    description: "SDMX API v2 data selection: one value per dimension separated by '.', '*' to wildcard a dimension, or '*' alone for unfiltered content. Example: ABC.*.A"
  },
  startPeriod: {
    in: "query",
    pattern: `^${PERIOD_PATTERN}$`,
    maxLength: 32,
    description: "Inclusive start period (SDMX API v1 only), e.g. 2015, 2015-Q1, 2015-M01, 2015-01-01."
  },
  endPeriod: {
    in: "query",
    pattern: `^${PERIOD_PATTERN}$`,
    maxLength: 32,
    description: "Inclusive end period (SDMX API v1 only); same value types as startPeriod."
  },
  "c[TIME_PERIOD]": {
    in: "query",
    pattern: `^(ge|le):${PERIOD_PATTERN}(\\+(ge|le):${PERIOD_PATTERN})?$`,
    maxLength: 80,
    description: "SDMX API v2 time filter using 'ge' and 'le' comparison operators, e.g. ge:2018+le:2024."
  },
  lastNObservations: {
    in: "query",
    pattern: "^[1-9]\\d{0,8}$",
    maxLength: 10,
    description: "Maximum number of most recent observations per matching series. Blocked (HTTP 413) for documented very large dataflows; see the restricted-parameter documentation."
  },
  dimensionAtObservation: {
    in: "query",
    pattern: "^[A-Za-z0-9_$@-]+$",
    maxLength: 255,
    description: "Dimension presented at observation level, or 'AllDimensions' for a flat representation."
  },
  detail: {
    in: "query",
    enum: ["full", "dataonly", "serieskeysonly", "nodata"],
    caseInsensitive: true,
    description: "SDMX API v1 data detail: Full (default), DataOnly, SeriesKeysOnly, or NoData."
  },
  attributes: {
    in: "query",
    enum: ["all", "none", "dsd", "msd"],
    description: "SDMX API v2 attribute selection: all, none, dsd (normal attributes), or msd (reference metadata attributes)."
  },
  measures: {
    in: "query",
    enum: ["all", "none"],
    description: "SDMX API v2 measure selection: whether observation values are returned."
  },
  updatedAfter: {
    in: "query",
    pattern: `^${UPDATED_AFTER_PATTERN}$`,
    maxLength: 40,
    description: "Return only observations inserted, updated or deleted since this dateTime (include the client time zone), e.g. 2015-12-31T23:59:59.9999-01:00. Deleted-observation reporting requires SDMX-CSV v2 responses."
  },
  format: {
    in: "query",
    enum: OECD_DATA_FORMATS,
    description: "Non-SDMX-standard response format for data queries: genericdata (SDMX-ML v2.1 generic, obsolete), structurespecificdata (SDMX-ML v2.1), jsondata (SDMX-JSON v2), csv (SDMX-CSV v1), csvfile, or csvfilewithlabels."
  },
  structureFormat: {
    in: "query",
    name: "format",
    enum: OECD_STRUCTURE_FORMATS,
    description: "Non-SDMX-standard response format for structure queries: 'structure' (SDMX-ML)."
  },
  formatVersion: {
    in: "query",
    enum: OECD_STRUCTURE_FORMAT_VERSIONS,
    description: "Non-SDMX-standard SDMX-ML structure format version: 2.0 or 2.1."
  },
  references: {
    in: "query",
    enum: V1_STRUCTURE_REFERENCES,
    description: "Referenced artefacts to include; OECD documents references=all together with detail=referencepartial for full dataflow structures (codelists, concepts, DSD)."
  },
  referencesV2: {
    in: "query",
    name: "references",
    enum: V2_STRUCTURE_REFERENCES,
    description: "Referenced artefacts to include (SDMX API v2); OECD documents references=all together with detail=referencepartial."
  },
  constraintReferences: {
    in: "query",
    name: "references",
    enum: V1_CONSTRAINT_REFERENCES,
    description: "Referenced artefacts to include with the content constraint."
  },
  structureDetail: {
    in: "query",
    name: "detail",
    enum: STRUCTURE_DETAILS,
    description: "Structure detail; OECD documents detail=referencepartial (referenced item schemes limited to items actually used)."
  },
  structureDetailV2: {
    in: "query",
    name: "detail",
    enum: V2_STRUCTURE_DETAILS,
    description: "Structure detail (SDMX API v2); OECD documents detail=referencepartial."
  },
  accept: {
    in: "header",
    name: "Accept",
    pattern: "^application/vnd\\.sdmx\\.[a-z]+(\\+[a-z]+)?(\\s*;\\s*[A-Za-z0-9=_.\\- ]+)*$",
    maxLength: 200,
    description: "Documented SDMX Accept header for content negotiation, e.g. 'application/vnd.sdmx.data+json; charset=utf-8; version=2' or 'application/vnd.sdmx.data+csv; charset=utf-8; labels=both'. Use either this header or the format parameter."
  },
  acceptLanguage: {
    in: "header",
    name: "Accept-Language",
    pattern: "^[A-Za-z]{1,8}(-[A-Za-z0-9]{1,8})?(\\s*;\\s*q=(0(\\.\\d{1,3})?|1(\\.0{1,3})?))?(\\s*,\\s*[A-Za-z]{1,8}(-[A-Za-z0-9]{1,8})?(\\s*;\\s*q=(0(\\.\\d{1,3})?|1(\\.0{1,3})?))?)*$",
    maxLength: 200,
    description: "Language preferences, e.g. 'ru, en-gb;q=0.8, en;q=0.7'."
  }
};

const HEADER_PARAMETERS = ["accept", "acceptLanguage"];

// Required callable operations guaranteed by the OECD documentation.
const OPERATION_SPECS = [
  {
    version: "v1",
    operationId: "getData",
    tool: "oecd_v1_get_data",
    method: "GET",
    path: "/data/{agencyId},{dataflowId},{dataflowVersion}/{filter}",
    pathParameters: [
      { name: "agencyId", required: true },
      { name: "dataflowId", required: true },
      { name: "dataflowVersion", required: false, omitted: "latest version" },
      { name: "filter", required: false, default: "all" }
    ],
    queryParameters: [
      "startPeriod", "endPeriod", "lastNObservations",
      "dimensionAtObservation", "detail", "updatedAfter", "format"
    ],
    rateLimited: true,
    restrictedParameters: ["lastNObservations"],
    summary: "SDMX API v1 data query for a dataflow with a dot-separated dimension filter.",
    source: DOC_PDF
  },
  {
    version: "v2",
    operationId: "getData",
    tool: "oecd_v2_get_data",
    method: "GET",
    path: "/v2/data/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}/{filter}",
    pathParameters: [
      { name: "agencyId", required: true },
      { name: "dataflowId", required: true },
      { name: "dataflowVersion", parameter: "dataflowVersionV2", required: false, default: "+" },
      { name: "filter", parameter: "filterV2", required: false, default: "*" }
    ],
    queryParameters: [
      "c[TIME_PERIOD]", "lastNObservations", "dimensionAtObservation",
      "attributes", "measures", "updatedAfter", "format"
    ],
    rateLimited: true,
    restrictedParameters: ["lastNObservations"],
    summary: "SDMX API v2 data query; supports reference metadata attributes (attributes=msd).",
    source: DOC_PDF
  },
  {
    version: "v1",
    operationId: "listDataflows",
    tool: "oecd_v1_list_dataflows",
    method: "GET",
    path: "/dataflow/all",
    pathParameters: [],
    queryParameters: ["references", "structureDetail", "structureFormat", "formatVersion"],
    rateLimited: false,
    restrictedParameters: [],
    summary: "List every public OECD dataflow (dataset), per the official explainer.",
    source: DOC_EXPLAINER
  },
  {
    version: "v1",
    operationId: "getDataflow",
    tool: "oecd_v1_get_dataflow",
    method: "GET",
    path: "/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}",
    pathParameters: [
      { name: "agencyId", required: true },
      { name: "dataflowId", required: true },
      { name: "dataflowVersion", required: false, omitted: "latest version" }
    ],
    queryParameters: ["references", "structureDetail", "structureFormat", "formatVersion"],
    rateLimited: false,
    restrictedParameters: [],
    summary: "SDMX API v1 structure query; references=all&detail=referencepartial returns the full documented structure (dimensions, codelists, concepts).",
    source: DOC_PDF
  },
  {
    version: "v2",
    operationId: "getDataflow",
    tool: "oecd_v2_get_dataflow",
    method: "GET",
    path: "/v2/structure/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}",
    pathParameters: [
      { name: "agencyId", required: true },
      { name: "dataflowId", required: true },
      { name: "dataflowVersion", parameter: "dataflowVersionV2", required: false, default: "+" }
    ],
    queryParameters: ["referencesV2", "structureDetailV2"],
    rateLimited: false,
    restrictedParameters: [],
    summary: "SDMX API v2 structure query for a dataflow.",
    source: DOC_PDF
  },
  {
    version: "v1",
    operationId: "getContentConstraint",
    tool: "oecd_v1_get_content_constraint",
    method: "GET",
    path: "/contentconstraint/{agencyId}/{constraintId}",
    pathParameters: [
      { name: "agencyId", required: true },
      { name: "constraintId", required: true }
    ],
    queryParameters: ["constraintReferences", "structureFormat", "formatVersion"],
    rateLimited: false,
    restrictedParameters: [],
    summary: "Content constraint query for dataset update detection: the response carries a ValidFrom timestamp (last update time) and a total observation count annotation. Documented pattern: CR_A_{DATASET_ID}.",
    source: DOC_BEST_PRACTICES
  }
];

function resolveParameter(reference) {
  const definition = OECD_PARAMETERS[reference];
  if (!definition) throw new Error(`Unknown OECD parameter reference: ${reference}`);
  return { reference, name: definition.name ?? reference, ...definition };
}

export const OECD_OPERATION_DEFINITIONS = OPERATION_SPECS.map((spec) => ({
  ...spec,
  classification: "read-only",
  permission:
    "None — OECD public dissemination space; an optional Vault-scoped upstream bearer token is attached when configured.",
  pathParameters: spec.pathParameters.map((entry) => ({
    ...resolveParameter(entry.parameter ?? entry.name),
    name: entry.name,
    required: Boolean(entry.required),
    default: entry.default ?? null,
    omitted: entry.omitted ?? null
  })),
  queryParameters: spec.queryParameters.map((reference) => resolveParameter(reference)),
  headerParameters: HEADER_PARAMETERS.map((reference) => resolveParameter(reference))
}));

export const OECD_OPERATION_BY_KEY = new Map(
  OECD_OPERATION_DEFINITIONS.map((operation) => [
    `${operation.version}:${operation.operationId}`,
    operation
  ])
);

export function getOecdOperation(version, operationId) {
  return OECD_OPERATION_BY_KEY.get(`${version}:${operationId}`) ?? null;
}

// Rate limit documented by OECD: 60 data downloads per hour; requests above
// the limit are temporarily blocked. Structure queries are not documented as
// counting toward this limit, but all requests implement bounded retries.
export const OECD_RATE_LIMIT = {
  dataDownloadsPerHour: 60,
  source: DOC_BEST_PRACTICES
};

// Dataflows for which lastNObservations/firstNObservations are blocked in the
// main public dissemination space (HTTP 413 Request Entity Too Large).
export const OECD_RESTRICTED_PARAMETER_DATAFLOWS = [
  { agencyId: "OECD.SDD.TPS", dataflowId: "DSD_BATIS@DF_BATIS" },
  { agencyId: "OECD.ENV.EPI", dataflowId: "DSD_ECH@EXT_TEMP_P" },
  { agencyId: "OECD.STI.PIE", dataflowId: "DSD_TIM_2023@DF_TIM_2023" },
  { agencyId: "OECD.SDD.STES", dataflowId: "DSD_STES_REVISIONS@DF_STES_REVISIONS" },
  { agencyId: "OECD.STI.PIE", dataflowId: "DSD_TIM_2021@DF_TIM_2021" },
  { agencyId: "OECD.SDD.TPS", dataflowId: "DSD_BIMTS@DF_BIMTS_HS2017_2D" },
  { agencyId: "OECD.SDD.TPS", dataflowId: "DSD_BIMTS@DF_BIMTS_CPA_2_1" },
  { agencyId: "OECD.CFE.EDS", dataflowId: "DSD_LA_EXTREME_TEMP_DDOWN@DF_EXTREME_TEMP_DDOWN" },
  { agencyId: "OECD.STI.PIE", dataflowId: "DSD_TIMBC_2023@DF_TIMBC_2023" },
  { agencyId: "OECD.EDU.IMEP", dataflowId: "DSD_EAG_UOE_FIN@DF_UOE_FIN_INDIC_SOURCE_NATURE" },
  { agencyId: "OECD.CFE.EDS", dataflowId: "DSD_LA_DEMO_POP_AGE_DDOWN@DF_POP_AGE_DDOWN" },
  { agencyId: "OECD.SDD.TPS", dataflowId: "DSD_SDBSBSC_ISIC4@DF_SDBS_ISIC4" }
];

// Generic SDMX-REST operations served by the OpenAPI specifications that the
// OECD Data API documentation does NOT guarantee. They are recorded here as
// not-required/unsupported instead of being silently ignored. Structural
// artefacts (DSDs, codelists, concept schemes) are retrieved through the
// guaranteed dataflow structure queries with references=all.
export const OECD_NOT_REQUIRED_OPERATIONS = [
  ...[
    "availableconstraint", "datastructure", "codelist", "conceptscheme",
    "categoryscheme", "categorisation", "agencyscheme", "hierarchicalcodelist",
    "metadatastructure", "metadataflow", "provisionagreement", "structureset",
    "process", "actualconstraint", "allowedconstraint", "attachmentconstraint",
    "organisationscheme", "dataproviderscheme", "dataconsumerscheme",
    "organisationunitscheme", "transformationscheme", "rulesetscheme",
    "userdefinedoperatorscheme", "customtypescheme",
    "namepersonalisationscheme", "namealiasscheme", "structure", "schema"
  ].map((resource) => ({
    version: "v1",
    method: "GET",
    path: `/${resource}/…`,
    status: "not-required",
    reason:
      "Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial.",
    source: SPEC_V1
  })),
  ...[
    "availability", "schema", "structure (non-dataflow structureType)",
    "structure item queries", "metadata/structure", "metadata/metadataflow",
    "metadata/metadataset", "registration/id", "registration/provider",
    "registration (context)"
  ].map((resource) => ({
    version: "v2",
    method: "GET",
    path: `/v2/${resource}/…`,
    status: "not-required",
    reason:
      "Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd).",
    source: SPEC_V2
  })),
  {
    version: "v1",
    method: "GET",
    path: "/data/… (firstNObservations parameter)",
    status: "not-required",
    reason:
      "firstNObservations is not listed in the OECD Data API documentation; OECD documents it only as a blocked parameter for very large dataflows (HTTP 413).",
    source: DOC_RESTRICTED
  }
];

export function getOecdDiscoveryData() {
  return OECD_OPERATION_DEFINITIONS.map((operation) => ({
    version: operation.version,
    operationId: operation.operationId,
    tool: operation.tool,
    method: operation.method,
    path: operation.path,
    baseUrl: OECD_API_BASE_URL,
    classification: operation.classification,
    permission: operation.permission,
    rateLimited: operation.rateLimited,
    rateLimit: operation.rateLimited ? OECD_RATE_LIMIT : null,
    restrictedParameters: [...operation.restrictedParameters],
    summary: operation.summary,
    pathParameters: operation.pathParameters.map((parameter) => ({
      name: parameter.name,
      required: parameter.required,
      default: parameter.default,
      omitted: parameter.omitted,
      pattern: parameter.pattern ?? null,
      enum: parameter.enum ?? null,
      description: parameter.description
    })),
    queryParameters: operation.queryParameters.map((parameter) => ({
      name: parameter.name,
      pattern: parameter.pattern ?? null,
      enum: parameter.enum ?? null,
      description: parameter.description
    })),
    headerParameters: operation.headerParameters.map((parameter) => ({
      name: parameter.reference,
      header: parameter.name,
      description: parameter.description
    })),
    source: operation.source
  }));
}
