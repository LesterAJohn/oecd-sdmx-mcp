# oecd-sdmx API documentation

Official API documentation snapshots, where retrieval succeeded, are stored in `docs/`.
This directory contains documentation only; it is not an MCP server implementation.

Retrieval checked: 2026-12-02

## Official sources

- [OECD SDMX API documentation](https://data-explorer.oecd.org/api-documentation)
  (JavaScript application shell; no static content — see snapshots below)
- [OECD data via API](https://www.oecd.org/en/data/insights/data-explainers/2024/09/api.html)
- [OECD API best practices](https://www.oecd.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html)
- [OECD restricted API parameters](https://www.oecd.org/en/data/insights/data-explainers/2026/03/Restricted-API-parameter.html)
- [OECD swagger specifications](https://sdmx.oecd.org/public/swagger/)
- [OECD Data API documentation (PDF)](https://gitlab.algobank.oecd.org/public-documentation/dotstat-migration/-/raw/main/OECD_Data_API_documentation.pdf)

## Retrieved files

- [`docs/oecd-sdmx-api-documentation.html`](docs/oecd-sdmx-api-documentation.html)
  — Data Explorer API documentation page (SPA shell only)
- [`docs/oecd-data-api-explainer.md`](docs/oecd-data-api-explainer.md)
  — official "OECD data via API" explainer snapshot (query syntax, formats)
- [`docs/oecd-api-best-practices.md`](docs/oecd-api-best-practices.md)
  — rate limits, best practices, and restricted parameters snapshot
- [`docs/sdmx-rest-v1.yaml`](docs/sdmx-rest-v1.yaml)
  — SDMX RESTful API v1.5.0 OpenAPI specification (SDMX 2.1), as served by
  `https://sdmx.oecd.org/public/swagger/v1/sdmx-rest.yaml`
- [`docs/sdmx-rest-v2.yaml`](docs/sdmx-rest-v2.yaml)
  — SDMX RESTful API v2.2.1 OpenAPI specification (SDMX 3.1), as served by
  `https://sdmx.oecd.org/public/swagger/v2/sdmx-rest.yaml`
- [`docs/OECD_Data_API_documentation.pdf`](docs/OECD_Data_API_documentation.pdf)
  — comprehensive OECD Data API documentation (PDF, 9 pages,
  last updated 17 September 2026)
- [`docs/OECD_Data_API_documentation.txt`](docs/OECD_Data_API_documentation.txt)
  — plain-text extraction of the PDF for diff-friendly review
