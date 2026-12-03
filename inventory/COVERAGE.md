# OECD SDMX API endpoint coverage

This deterministic report is generated from `src/services/oecdSdmxSpec.js`.
Base URL: `https://sdmx.oecd.org/public/rest/` (public dissemination space; no upstream authentication required).

**Coverage:** 6/6 required documented operations are mapped to dedicated MCP tools. 39 generic SDMX-REST operations are explicitly recorded as not-required because the OECD Data API documentation states that only its listed syntax is guaranteed to be supported.

Official references:
- docs/OECD_Data_API_documentation.txt (official PDF extraction, 2026-09-17)
- docs/oecd-data-api-explainer.md
- docs/oecd-api-best-practices.md
- docs/sdmx-rest-v1.yaml (SDMX-REST v1.5.0 as served by the OECD instance)
- docs/sdmx-rest-v2.yaml (SDMX-REST v2.2.1 as served by the OECD instance)

## Endpoint-to-tool coverage (required operations)

| Version | Method | Path | Operation | MCP tool | Classification | Rate limit | Status | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v1 | GET | `/data/{agencyId},{dataflowId},{dataflowVersion}/{filter}` | getData | `oecd_v1_get_data` | read-only | 60/hour data limit | complete | tests/oecd-sdmx.test.js |
| v2 | GET | `/v2/data/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}/{filter}` | getData | `oecd_v2_get_data` | read-only | 60/hour data limit | complete | tests/oecd-sdmx.test.js |
| v1 | GET | `/dataflow/all` | listDataflows | `oecd_v1_list_dataflows` | read-only | — | complete | tests/oecd-sdmx.test.js |
| v1 | GET | `/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}` | getDataflow | `oecd_v1_get_dataflow` | read-only | — | complete | tests/oecd-sdmx.test.js |
| v2 | GET | `/v2/structure/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}` | getDataflow | `oecd_v2_get_dataflow` | read-only | — | complete | tests/oecd-sdmx.test.js |
| v1 | GET | `/contentconstraint/{agencyId}/{constraintId}` | getContentConstraint | `oecd_v1_get_content_constraint` | read-only | — | complete | tests/oecd-sdmx.test.js |

## Operation parameters

Bold path parameters are required. Header parameters map to the documented `Accept` and `Accept-Language` headers.

| Version | Operation | MCP tool | Path parameters | Query parameters | Header parameters |
| --- | --- | --- | --- | --- | --- |
| v1 | getData | `oecd_v1_get_data` | **agencyId**, **dataflowId**, dataflowVersion, filter | startPeriod, endPeriod, lastNObservations, dimensionAtObservation, detail, updatedAfter, format | accept, acceptLanguage |
| v2 | getData | `oecd_v2_get_data` | **agencyId**, **dataflowId**, dataflowVersion, filter | c[TIME_PERIOD], lastNObservations, dimensionAtObservation, attributes, measures, updatedAfter, format | accept, acceptLanguage |
| v1 | listDataflows | `oecd_v1_list_dataflows` | — | references, detail, format, formatVersion | accept, acceptLanguage |
| v1 | getDataflow | `oecd_v1_get_dataflow` | **agencyId**, **dataflowId**, dataflowVersion | references, detail, format, formatVersion | accept, acceptLanguage |
| v2 | getDataflow | `oecd_v2_get_dataflow` | **agencyId**, **dataflowId**, dataflowVersion | references, detail | accept, acceptLanguage |
| v1 | getContentConstraint | `oecd_v1_get_content_constraint` | **agencyId**, **constraintId** | references, format, formatVersion | accept, acceptLanguage |

## Not-required generic SDMX-REST operations

| Version | Path | Status | Reason |
| --- | --- | --- | --- |
| v1 | `/availableconstraint/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/datastructure/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/codelist/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/conceptscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/categoryscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/categorisation/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/agencyscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/hierarchicalcodelist/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/metadatastructure/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/metadataflow/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/provisionagreement/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/structureset/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/process/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/actualconstraint/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/allowedconstraint/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/attachmentconstraint/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/organisationscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/dataproviderscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/dataconsumerscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/organisationunitscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/transformationscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/rulesetscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/userdefinedoperatorscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/customtypescheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/namepersonalisationscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/namealiasscheme/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/structure/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v1 | `/schema/…` | not-required | Generic SDMX-REST v1.5.0 operation not guaranteed by the OECD Data API documentation. Structural artefacts are retrieved via the guaranteed dataflow structure query with references=all&detail=referencepartial. |
| v2 | `/v2/availability/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/schema/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/structure (non-dataflow structureType)/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/structure item queries/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/metadata/structure/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/metadata/metadataflow/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/metadata/metadataset/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/registration/id/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/registration/provider/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v2 | `/v2/registration (context)/…` | not-required | Generic SDMX-REST v2.2.1 operation not guaranteed by the OECD Data API documentation; only the v2 data and structure/dataflow syntax is documented as supported. Reference metadata is returned through the guaranteed v2 data query (attributes=msd). |
| v1 | `/data/… (firstNObservations parameter)` | not-required | firstNObservations is not listed in the OECD Data API documentation; OECD documents it only as a blocked parameter for very large dataflows (HTTP 413). |

All required operations are read-only GET requests. Data queries count toward the documented limit of 60 data downloads per hour. `lastNObservations` returns HTTP 413 for the 12 documented very large dataflows listed in the machine-readable inventory. No upstream credential is required; an optional Vault-scoped bearer token is attached only when provisioned.
