# OECD API best practices and restrictions (snapshot)

Sources:
- https://www.oecd.org/en/data/insights/data-explainers/2024/11/Api-best-practices-and-recommendations.html
- https://www.oecd.org/en/data/insights/data-explainers/2026/03/Restricted-API-parameter.html

Retrieved: 2026-12-02

## Rate limiting

- The OECD Data Explorer API is limited to **60 data downloads per hour**.
  Requests exceeding this limit are temporarily blocked. The limit also
  applies to CSV downloads from the Data Explorer web interface.
- Requests from VPNs or anonymised sources are not permitted. Requests from
  IP addresses identified as potentially automated may trigger a bot
  challenge.

## Best practices

1. **Use the `contentconstraint` query** to detect dataset updates before
   downloading data. It provides a `ValidFrom` timestamp (last update time)
   and an annotation with the total observation count.
   Example:
   `https://sdmx.oecd.org/public/rest/contentconstraint/OECD.ELS.SPD/CR_A_DSD_SOCX_AGG@DF_SOCX_AGG/`
   Pattern: `{host}/contentconstraint/{AGENCY_ID}/CR_A_{DATASET_ID}`
2. **Cache results locally** to avoid redundant requests and rate limits.
3. **Optimise query sizes** — prefer larger consolidated queries; split very
   large datasets (10M+ records) into smaller slices.

## Restricted query parameters

`lastNObservations` and `firstNObservations` are blocked:

- for the entire **TiVA (sti-public)** and **CRS (dcd-public)** dedicated
  dissemination spaces, and
- in the main `public` dissemination space, for these large dataflows
  (20M+ observations):

| Agency ID | Dataset |
| --- | --- |
| OECD.SDD.TPS | DSD_BATIS@DF_BATIS |
| OECD.ENV.EPI | DSD_ECH@EXT_TEMP_P |
| OECD.STI.PIE | DSD_TIM_2023@DF_TIM_2023 |
| OECD.SDD.STES | DSD_STES_REVISIONS@DF_STES_REVISIONS |
| OECD.STI.PIE | DSD_TIM_2021@DF_TIM_2021 |
| OECD.SDD.TPS | DSD_BIMTS@DF_BIMTS_HS2017_2D |
| OECD.SDD.TPS | DSD_BIMTS@DF_BIMTS_CPA_2_1 |
| OECD.CFE.EDS | DSD_LA_EXTREME_TEMP_DDOWN@DF_EXTREME_TEMP_DDOWN |
| OECD.STI.PIE | DSD_TIMBC_2023@DF_TIMBC_2023 |
| OECD.EDU.IMEP | DSD_EAG_UOE_FIN@DF_UOE_FIN_INDIC_SOURCE_NATURE |
| OECD.CFE.EDS | DSD_LA_DEMO_POP_AGE_DDOWN@DF_POP_AGE_DDOWN |
| OECD.SDD.TPS | DSD_SDBSBSC_ISIC4@DF_SDBS_ISIC4 |

Requests containing these parameters for the affected datasets return
**413 Request Entity Too Large**.
