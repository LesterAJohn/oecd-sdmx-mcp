# OECD data via API (snapshot)

Source: https://www.oecd.org/en/data/insights/data-explainers/2024/09/api.html
Retrieved: 2026-12-02

The OECD provides programmatic access to OECD data through an API based on the
SDMX standard. The APIs are free of charge, subject to OECD Terms and
Conditions, and rate limited.

## Host URL

Public data dissemination space:

```
https://sdmx.oecd.org/public/rest
```

## Syntax of the API data query

```
{Host URL}/data/{Agency identifier},{Dataset identifier},{Dataset version}/{Data selection}?{optional parameters}
```

Required parameters:

| Parameter | Use |
| --- | --- |
| Host URL | Fixed part of the request related to the host site |
| Agency identifier | The identifier of the agency owning the dataset to be queried |
| Dataset identifier | The identifier of the dataset to be queried |

Optional parameters:

- **Dataset version** — version of the structural definition of the dataset.
  If left empty, the latest dataset version is used. New dataflow versions may
  contain non-backward-compatible structural changes.
- **Data selection** — dimension value identifiers separated by a dot (`.`);
  multiple values for one dimension separated by `+`. Empty position = all
  values for that dimension. `all` = unfiltered content.
  Example: `AUS+BEL..A` (first dimension AUS and BEL, all values for the
  second, `A` for the third).
  Example: `https://sdmx.oecd.org/public/rest/data/OECD.SDD.NAD,DSD_NAAG@DF_NAAG_I/all`
- **startPeriod / endPeriod** — inclusive time bounds. Values may be dateTime,
  Gregorian periods or SDMX reporting periods, e.g. `2015`, `2015-A1`,
  `2015-S1`, `2015-Q1`, `2015-M01`, `2015-01`, `2015-01-01`,
  `2015-01-01T00:00:00`.

## Syntax of the API structure query

```
{Host URL}/{structure type}/{Agency identifier}/{Dataset identifier}/{Dataset version}?{structure parameters}
```

Full list of datasets (dataflows):

```
https://sdmx.oecd.org/public/rest/dataflow/all
```

## Response formats

- XML: `format=genericdata`
- JSON: `format=jsondata` (e.g. with `dimensionAtObservation=AllDimensions`)
- CSV: `format=csvfile`, or `format=csvfilewithlabels` for codes plus labels

Example (CSV with labels):

```
https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI/.M.LI...AA...H?startPeriod=2023-02&dimensionAtObservation=AllDimensions&format=csvfilewithlabels
```

## Further official resources

- Comprehensive API documentation (PDF): https://gitlab.algobank.oecd.org/public-documentation/dotstat-migration/-/raw/main/OECD_Data_API_documentation.pdf
  (snapshot: `OECD_Data_API_documentation.pdf`)
- API best practices: https://www.oecd.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html
  (snapshot: `oecd-api-best-practices.md`)
- SDMX RESTful cheat sheet (SIS-CC .Stat Suite): https://sis-cc.gitlab.io/dotstatsuite-documentation/using-api/restful/
- OECD swagger specifications: https://sdmx.oecd.org/public/swagger/
  (snapshots: `sdmx-rest-v1.yaml`, `sdmx-rest-v2.yaml`)
