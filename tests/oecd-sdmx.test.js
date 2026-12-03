import assert from "node:assert/strict";
import test from "node:test";

import {
  OECD_API_BASE_URL,
  OECD_NOT_REQUIRED_OPERATIONS,
  OECD_OPERATION_DEFINITIONS,
  OECD_RESTRICTED_PARAMETER_DATAFLOWS,
  getOecdDiscoveryData,
  getOecdOperation
} from "../src/services/oecdSdmxSpec.js";
import { OecdSdmxClient, oecdCredentialPath } from "../src/services/oecdSdmx.js";
import { createMcpServer } from "../src/mcp/server.js";
import { withAuthenticatedContext } from "../src/auth/context.js";

const alice = { tenantId: "tenant-a", principalType: "user", principalId: "alice" };
const bob = { tenantId: "tenant-a", principalType: "user", principalId: "bob" };

function vaultMock(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    async setSecret(path, value) { values.set(path, value); },
    async getSecret(path) { return values.get(path) ?? null; },
    async deleteSecret(path) { values.delete(path); }
  };
}

function jsonResponse(body = { data: { dataSets: [] } }, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/vnd.sdmx.data+json; charset=utf-8; version=2" }
  });
}

function xmlResponse(body = "<Structure/>", status = 200) {
  return new Response(body, {
    status,
    headers: { "content-type": "application/vnd.sdmx.structure+xml; charset=utf-8; version=2.1" }
  });
}

test("OECD credentials use exact principal scope and never fall back", async () => {
  const vaultService = vaultMock();
  const client = new OecdSdmxClient({ vaultService, serverName: "oecd-sdmx-mcp" });
  assert.notEqual(oecdCredentialPath("oecd-sdmx-mcp", alice), oecdCredentialPath("oecd-sdmx-mcp", bob));
  assert.notEqual(
    oecdCredentialPath("oecd-sdmx-mcp", { ...alice, principalId: "a.b" }),
    oecdCredentialPath("oecd-sdmx-mcp", { ...alice, principalId: "a-b" })
  );
  assert.match(oecdCredentialPath("oecd-sdmx-mcp", alice), /^oecd-sdmx-mcp\/oecd\/credentials\/[0-9a-f]{64}$/);
  await client.setCredential(alice, "placeholder-token");
  assert.equal((await client.credential(alice)).apiToken, "placeholder-token");
  assert.equal(await client.credential(bob), null);
  await client.deleteCredential(alice);
  assert.equal(await client.credential(alice), null);
});

test("guaranteed operation inventory is complete, read-only, and versioned", () => {
  assert.equal(OECD_OPERATION_DEFINITIONS.length, 6);
  const tools = OECD_OPERATION_DEFINITIONS.map((operation) => operation.tool).sort();
  assert.deepEqual(tools, [
    "oecd_v1_get_content_constraint",
    "oecd_v1_get_data",
    "oecd_v1_get_dataflow",
    "oecd_v1_list_dataflows",
    "oecd_v2_get_data",
    "oecd_v2_get_dataflow"
  ]);
  for (const operation of OECD_OPERATION_DEFINITIONS) {
    assert.equal(operation.method, "GET");
    assert.equal(operation.classification, "read-only");
    assert.ok(operation.source.startsWith("https://"));
  }
  assert.equal(getOecdOperation("v1", "getData").path, "/data/{agencyId},{dataflowId},{dataflowVersion}/{filter}");
  assert.equal(getOecdOperation("v2", "getData").path, "/v2/data/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}/{filter}");
  assert.equal(getOecdOperation("v2", "getDataflow").path, "/v2/structure/dataflow/{agencyId}/{dataflowId}/{dataflowVersion}");
  assert.equal(getOecdOperation("v1", "getContentConstraint").path, "/contentconstraint/{agencyId}/{constraintId}");
  assert.equal(getOecdOperation("v1", "listDataflows").path, "/dataflow/all");
  // Data queries are rate limited (60 downloads/hour) and lastNObservations is restricted.
  assert.ok(getOecdOperation("v1", "getData").rateLimited);
  assert.ok(getOecdOperation("v2", "getData").restrictedParameters.includes("lastNObservations"));
  assert.equal(OECD_RESTRICTED_PARAMETER_DATAFLOWS.length, 12);
  assert.ok(OECD_NOT_REQUIRED_OPERATIONS.length >= 30);
  assert.ok(OECD_NOT_REQUIRED_OPERATIONS.every((entry) => entry.status === "not-required" && entry.reason));
});

test("v1 and v2 requests build documented URLs and send negotiated headers", async () => {
  const vaultService = vaultMock();
  let observed;
  const client = new OecdSdmxClient({
    vaultService,
    serverName: "oecd-sdmx-mcp",
    fetchImpl: async (url, options) => {
      observed = { url: String(url), options };
      return String(url).includes("format=jsondata") || /\/v2\/data\//.test(String(url))
        ? jsonResponse()
        : xmlResponse();
    }
  });

  const v1 = await client.request(alice, "v1", "getData", {
    agencyId: "OECD.SDD.NAD",
    dataflowId: "DSD_NAAG@DF_NAAG_I",
    dataflowVersion: "1.0",
    filter: "AUS+BEL..A",
    startPeriod: "2015",
    endPeriod: "2021-Q4",
    dimensionAtObservation: "AllDimensions",
    format: "jsondata"
  });
  assert.equal(
    observed.url,
    `${OECD_API_BASE_URL}data/OECD.SDD.NAD,DSD_NAAG@DF_NAAG_I,1.0/AUS+BEL..A?startPeriod=2015&endPeriod=2021-Q4&dimensionAtObservation=AllDimensions&format=jsondata`
  );
  assert.equal(observed.options.redirect, "error");
  assert.equal(observed.options.headers.Authorization, undefined);
  assert.equal(typeof v1.data, "object");

  // Omitted v1 version and filter fall back to the documented defaults.
  await client.request(alice, "v1", "getData", {
    agencyId: "OECD.SDD.NAD",
    dataflowId: "DSD_NAAG@DF_NAAG_I"
  });
  assert.equal(observed.url, `${OECD_API_BASE_URL}data/OECD.SDD.NAD,DSD_NAAG@DF_NAAG_I/all`);

  await client.request(alice, "v2", "getData", {
    agencyId: "OECD.ENV.EPI",
    dataflowId: "DSD_ECH@EXT_DROUGHT",
    filter: "AFG.A.ED_CROP_IND.*.*.*.*.*",
    "c[TIME_PERIOD]": "ge:1981+le:2021",
    attributes: "dsd",
    measures: "all"
  });
  assert.equal(
    observed.url,
    `${OECD_API_BASE_URL}v2/data/dataflow/OECD.ENV.EPI/DSD_ECH@EXT_DROUGHT/+/AFG.A.ED_CROP_IND.*.*.*.*.*?c[TIME_PERIOD]=ge:1981+le:2021&attributes=dsd&measures=all`
  );

  await client.request(alice, "v1", "getDataflow", {
    agencyId: "OECD.ENV.EPI",
    dataflowId: "DSD_ECH@EXT_DROUGHT",
    dataflowVersion: "1.0",
    references: "all",
    detail: "referencepartial",
    acceptLanguage: "en"
  });
  assert.equal(
    observed.url,
    `${OECD_API_BASE_URL}dataflow/OECD.ENV.EPI/DSD_ECH@EXT_DROUGHT/1.0?references=all&detail=referencepartial`
  );
  assert.equal(observed.options.headers["Accept-Language"], "en");

  await client.request(alice, "v1", "listDataflows", {});
  assert.equal(observed.url, `${OECD_API_BASE_URL}dataflow/all`);

  await client.request(alice, "v2", "getDataflow", {
    agencyId: "OECD.ENV.EPI",
    dataflowId: "DSD_ECH@EXT_DROUGHT",
    references: "all",
    detail: "referencepartial"
  });
  assert.equal(
    observed.url,
    `${OECD_API_BASE_URL}v2/structure/dataflow/OECD.ENV.EPI/DSD_ECH@EXT_DROUGHT/+?references=all&detail=referencepartial`
  );

  await client.request(alice, "v1", "getContentConstraint", {
    agencyId: "OECD.ELS.SPD",
    constraintId: "CR_A_DSD_SOCX_AGG@DF_SOCX_AGG",
    accept: "application/vnd.sdmx.structure+json; charset=utf-8; version=1.0"
  });
  assert.equal(
    observed.url,
    `${OECD_API_BASE_URL}contentconstraint/OECD.ELS.SPD/CR_A_DSD_SOCX_AGG@DF_SOCX_AGG`
  );
  assert.equal(observed.options.headers.Accept, "application/vnd.sdmx.structure+json; charset=utf-8; version=1.0");
});

test("optional Vault bearer token is attached when configured and redacted from output", async () => {
  const vaultService = vaultMock();
  let observed;
  const client = new OecdSdmxClient({
    vaultService,
    serverName: "oecd-sdmx-mcp",
    fetchImpl: async (url, options) => {
      observed = { url: String(url), options };
      return jsonResponse({ header: { note: "token placeholder-token echoed" } });
    }
  });
  await client.setCredential(alice, "placeholder-token");
  const result = await client.request(alice, "v1", "getData", {
    agencyId: "OECD.SDD.NAD",
    dataflowId: "DSD_NAAG@DF_NAAG_I",
    format: "jsondata"
  });
  assert.equal(observed.options.headers.Authorization, "Bearer placeholder-token");
  assert.equal(JSON.stringify(result).includes("placeholder-token"), false);

  client.fetchImpl = async () => { throw new Error("socket to placeholder-token failed"); };
  await assert.rejects(
    () => client.request(alice, "v1", "listDataflows", {}),
    (error) => !error.message.includes("placeholder-token") && error.status === 502
  );
});

test("request validation rejects undocumented operations, parameters, and syntax", async () => {
  const client = new OecdSdmxClient({
    vaultService: vaultMock(),
    serverName: "oecd-sdmx-mcp",
    fetchImpl: async () => jsonResponse()
  });
  await assert.rejects(
    () => client.request(alice, "v1", "getAvailability", {}),
    /Unsupported OECD SDMX API version or operation/
  );
  await assert.rejects(
    () => client.request(alice, "v2", "listDataflows", {}),
    /Unsupported OECD SDMX API version or operation/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", attributes: "dsd" }),
    /attributes is not supported/
  );
  await assert.rejects(
    () => client.request(alice, "v2", "getData", { agencyId: "OECD", dataflowId: "DF", startPeriod: "2015" }),
    /startPeriod is not supported/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { dataflowId: "DF" }),
    /agencyId is required/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", startPeriod: "15" }),
    /startPeriod does not match/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", filter: ".." }),
    /only of dots/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", filter: "../etc" }),
    /filter does not match/
  );
  await assert.rejects(
    () => client.request(alice, "v2", "getData", { agencyId: "OECD", dataflowId: "DF", filter: "A+B.C" }),
    /filter does not match/
  );
  await assert.rejects(
    () => client.request(alice, "v2", "getData", {
      agencyId: "OECD", dataflowId: "DF", "c[TIME_PERIOD]": "2018"
    }),
    /c\[TIME_PERIOD\] does not match/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", format: "xlsx" }),
    /format must be one of/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", {
      agencyId: "OECD", dataflowId: "DF",
      format: "jsondata",
      accept: "application/vnd.sdmx.data+json; charset=utf-8; version=2"
    }),
    /either the format parameter or the accept header/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getDataflow", { agencyId: "OECD", dataflowId: "DF", references: "everything" }),
    /references must be one of/
  );
  await assert.rejects(
    () => client.request(alice, "v1", "getData", {
      agencyId: "OECD", dataflowId: "DF", accept: "text/html\r\nX-Injected: 1"
    }),
    /accept does not match/
  );
});

test("transient upstream failures retry once; 413/429/404 return actionable errors", async () => {
  const vaultService = vaultMock();
  let calls = 0;
  const client = new OecdSdmxClient({
    vaultService,
    serverName: "oecd-sdmx-mcp",
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) {
        return new Response("busy", { status: 503, headers: { "retry-after": "0" } });
      }
      return jsonResponse();
    }
  });
  await client.request(alice, "v1", "getData", {
    agencyId: "OECD.SDD.NAD", dataflowId: "DSD_NAAG@DF_NAAG_I", format: "jsondata"
  });
  assert.equal(calls, 2);

  client.fetchImpl = async () => new Response("too large", { status: 413 });
  await assert.rejects(
    () => client.request(alice, "v1", "getData", {
      agencyId: "OECD.SDD.TPS", dataflowId: "DSD_BATIS@DF_BATIS", lastNObservations: "1"
    }),
    (error) => error.status === 413 && /lastNObservations/.test(error.message) && /slice/.test(error.message)
  );

  client.fetchImpl = async () => new Response("limited", { status: 429 });
  await assert.rejects(
    () => client.request(alice, "v1", "listDataflows", {}),
    (error) => error.status === 429 && /60 data downloads per hour/.test(error.message)
  );

  client.fetchImpl = async () => new Response("missing", { status: 404 });
  await assert.rejects(
    () => client.request(alice, "v1", "getDataflow", { agencyId: "OECD", dataflowId: "DF_UNKNOWN" }),
    (error) => error.status === 404 && /oecd_v1_list_dataflows/.test(error.message)
  );
});

test("oversized responses are rejected with slicing guidance", async () => {
  const client = new OecdSdmxClient({
    vaultService: vaultMock(),
    serverName: "oecd-sdmx-mcp",
    maxResponseBytes: 16,
    fetchImpl: async () => new Response("x".repeat(64), { status: 200, headers: { "content-type": "text/csv" } })
  });
  await assert.rejects(
    () => client.request(alice, "v1", "getData", { agencyId: "OECD", dataflowId: "DF", format: "csv" }),
    (error) => error.status === 502 && /narrow the dimension filter/.test(error.message)
  );
});

test("discovery data exposes documented schemas without calling the API", () => {
  const discovery = getOecdDiscoveryData();
  assert.equal(discovery.length, 6);
  const v2Data = discovery.find((operation) => operation.tool === "oecd_v2_get_data");
  assert.equal(v2Data.baseUrl, OECD_API_BASE_URL);
  assert.ok(v2Data.queryParameters.some((parameter) => parameter.name === "c[TIME_PERIOD]"));
  assert.ok(v2Data.queryParameters.find((parameter) => parameter.name === "attributes").enum.includes("msd"));
  assert.equal(v2Data.rateLimit.dataDownloadsPerHour, 60);
  const constraint = discovery.find((operation) => operation.tool === "oecd_v1_get_content_constraint");
  assert.match(constraint.summary, /ValidFrom/);
});

test("OECD MCP tools are registered, discoverable, admin-gated for credentials, and kept out of agent memory", async () => {
  const previousKey = process.env.MCP_ADMIN_AUTH_KEY;
  const previousFetch = globalThis.fetch;
  process.env.MCP_ADMIN_AUTH_KEY = "admin-placeholder";
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return jsonResponse();
  };
  const vaultState = vaultMock();
  const agentService = {
    scopeFromAuth: (context) => context?.metadata ?? alice,
    async getConfig() { return { enabled: false }; }
  };
  const server = createMcpServer({
    name: "oecd-sdmx-mcp", version: "test", serviceClient: {},
    configStore: { defaultScope: alice }, vaultService: vaultState, agentService
  });
  const invoke = async (name, args, identity = alice) => {
    const result = await withAuthenticatedContext(
      { metadata: identity },
      () => server._registeredTools[name].handler(args)
    );
    return JSON.parse(result.content[0].text);
  };
  try {
    for (const operation of OECD_OPERATION_DEFINITIONS) {
      assert.ok(server._registeredTools[operation.tool], `missing ${operation.tool}`);
      assert.equal(server._toolRegistry.tools.has(operation.tool), false, `${operation.tool} must stay out of agent capabilities`);
    }
    for (const name of ["oecd_discover_operations", "oecd_suggest_query", "oecd_credential_set", "oecd_credential_delete", "oecd_credential_status"]) {
      assert.ok(server._registeredTools[name], `missing ${name}`);
    }
    assert.equal(server._toolRegistry.tools.has("oecd_credential_set"), false);

    const discovered = await invoke("oecd_discover_operations", { version: "v2" });
    assert.equal(discovered.data.length, 2);
    const suggestion = await invoke("oecd_suggest_query", { version: "v1", operationId: "getData" });
    assert.equal(suggestion.data.tool, "oecd_v1_get_data");
    assert.equal(suggestion.data.arguments.parameters.agencyId, "<agencyId>");
    assert.equal(suggestion.data.arguments.parameters.format, "jsondata");
    assert.equal(suggestion.data.authorizationKeyRequired, false);
    const structureSuggestion = await invoke("oecd_suggest_query", { version: "v2", operationId: "getDataflow" });
    assert.equal(structureSuggestion.data.arguments.parameters.references, "all");
    assert.equal(structureSuggestion.data.arguments.parameters.detail, "referencepartial");

    // Public data queries need no credential and no admin key.
    const data = await invoke("oecd_v1_get_data", {
      parameters: { agencyId: "OECD.SDD.NAD", dataflowId: "DSD_NAAG@DF_NAAG_I", format: "jsondata" }
    });
    assert.equal(data.ok, true);
    assert.equal(fetchCalls, 1);

    // Credential administration fails closed without the admin key.
    const denied = await invoke("oecd_credential_set", { apiToken: "placeholder-token" });
    assert.equal(denied.status, 401);
    const allowed = await invoke("oecd_credential_set", {
      apiToken: "placeholder-token", authorizationKey: "admin-placeholder"
    });
    assert.equal(allowed.ok, true);
    const status = await invoke("oecd_credential_status", {});
    assert.deepEqual(status.data, { configured: true, requiredForPublicApi: false });
    assert.equal(JSON.stringify(status).includes("placeholder-token"), false);
    const deniedDelete = await invoke("oecd_credential_delete", {});
    assert.equal(deniedDelete.status, 401);
    const deleted = await invoke("oecd_credential_delete", { authorizationKey: "admin-placeholder" });
    assert.equal(deleted.ok, true);
    assert.deepEqual((await invoke("oecd_credential_status", {})).data.configured, false);

    // Tenant isolation: bob's credential status is independent of alice's.
    const allowedAgain = await invoke("oecd_credential_set", {
      apiToken: "placeholder-token", authorizationKey: "admin-placeholder"
    });
    assert.equal(allowedAgain.ok, true);
    const bobStatus = await invoke("oecd_credential_status", {}, bob);
    assert.equal(bobStatus.data.configured, false);
  } finally {
    await server.close();
    if (previousKey === undefined) delete process.env.MCP_ADMIN_AUTH_KEY;
    else process.env.MCP_ADMIN_AUTH_KEY = previousKey;
    globalThis.fetch = previousFetch;
  }
});
