import { createHash } from "node:crypto";
import {
  OECD_API_BASE_URL,
  OECD_RATE_LIMIT,
  getOecdOperation
} from "./oecdSdmxSpec.js";

const RETRYABLE_HTTP_STATUSES = new Set([429, 502, 503, 504]);
const DEFAULT_MAX_RESPONSE_BYTES = 10 * 1024 * 1024;

// Hash exact identifiers instead of normalizing them into collision-prone paths.
export function oecdCredentialPath(serverName, scope) {
  const digest = createHash("sha256")
    .update(JSON.stringify([scope.tenantId, scope.principalType, scope.principalId]))
    .digest("hex");
  return `${serverName}/oecd/credentials/${digest}`;
}

function scrubText(value, token) {
  if (!token) return value;
  return String(value)
    .replaceAll(token, "[REDACTED]")
    .replaceAll(encodeURIComponent(token), "[REDACTED]");
}

function scrub(value, token) {
  if (typeof value === "string") return scrubText(value, token);
  if (Array.isArray(value)) return value.map((entry) => scrub(entry, token));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      scrubText(key, token),
      scrub(entry, token)
    ]));
  }
  return value;
}

function parseRetryAfter(value) {
  if (!value) return 0;
  const seconds = Number(value);
  const milliseconds = Number.isFinite(seconds)
    ? seconds * 1000
    : Date.parse(value) - Date.now();
  return Math.min(Math.max(milliseconds, 0), 2000);
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function validationError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function validateAgainstDefinition(definition, label, value) {
  if (typeof value !== "string") {
    throw validationError(`${label} must be a string`);
  }
  if (definition.maxLength && value.length > definition.maxLength) {
    throw validationError(`${label} must be at most ${definition.maxLength} characters`);
  }
  if (definition.enum) {
    const match = definition.caseInsensitive
      ? definition.enum.includes(value.toLowerCase())
      : definition.enum.includes(value);
    if (!match) {
      throw validationError(`${label} must be one of: ${definition.enum.join(", ")}`);
    }
    return;
  }
  if (definition.pattern && !new RegExp(definition.pattern).test(value)) {
    throw validationError(`${label} does not match the documented OECD syntax`);
  }
}

export function normalizeOecdParameters(operation, parameters = {}) {
  if (!parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
    throw validationError("parameters must be an object");
  }
  const known = new Map();
  for (const entry of operation.pathParameters) known.set(entry.name, { kind: "path", entry });
  for (const entry of operation.queryParameters) known.set(entry.name, { kind: "query", entry });
  for (const entry of operation.headerParameters) known.set(entry.reference, { kind: "header", entry });
  for (const [key, value] of Object.entries(parameters)) {
    const definition = known.get(key);
    if (!definition) {
      throw validationError(`Parameter ${key} is not supported by ${operation.tool}`);
    }
    validateAgainstDefinition(definition.entry, key, value);
  }
  for (const entry of operation.pathParameters) {
    if (entry.required && !parameters[entry.name]) {
      throw validationError(`${entry.name} is required for ${operation.tool}`);
    }
    const value = parameters[entry.name];
    if (entry.name === "filter" && typeof value === "string" && /^\.*$/.test(value)) {
      throw validationError(
        "filter values consisting only of dots are not supported; use 'all' (SDMX API v1) or '*' (SDMX API v2) for unfiltered content"
      );
    }
  }
  if (parameters.format && parameters.accept) {
    throw validationError("Use either the format parameter or the accept header, not both");
  }
  return parameters;
}

function buildPath(operation, parameters) {
  // Validated charsets are URL-safe; documented SDMX separators (',', '+',
  // '*', '@', '.') must appear literally in the path.
  let path = operation.path;
  for (const entry of operation.pathParameters) {
    const raw = parameters[entry.name] ?? entry.default ?? "";
    path = path.replace(`{${entry.name}}`, raw);
  }
  // v1 flow references omit the version (and its comma) entirely when empty.
  path = path.replace(/,+\//, "/").replace(/,+$/, "");
  // v1 data query filter defaults are applied above; collapse an empty final
  // segment left by an omitted optional path parameter.
  return path.replace(/\/+$/, "").replace(/^\//, "");
}

function buildQuery(operation, parameters) {
  const pairs = [];
  for (const entry of operation.queryParameters) {
    const value = parameters[entry.name];
    if (value === undefined) continue;
    if (entry.name === "c[TIME_PERIOD]") {
      // OECD documents literal 'ge:…+le:…' values with bracketed keys.
      pairs.push(`${entry.name}=${encodeURIComponent(value).replaceAll("%2B", "+").replaceAll("%3A", ":")}`);
    } else {
      pairs.push(`${encodeURIComponent(entry.name)}=${encodeURIComponent(value)}`);
    }
  }
  return pairs.length ? `?${pairs.join("&")}` : "";
}

async function readLimitedBody(response, controller, maxBytes) {
  const chunks = [];
  let bytes = 0;
  if (!response.body) return Buffer.alloc(0);
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > maxBytes) {
      controller.abort();
      throw Object.assign(
        new Error(`OECD response exceeds ${maxBytes} bytes; narrow the dimension filter, time period, or use updatedAfter to slice the query`),
        { status: 502 }
      );
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function upstreamError(status, operation) {
  if (status === 413) {
    return Object.assign(
      new Error(
        "OECD returned HTTP 413 (request entity too large). lastNObservations/firstNObservations are blocked for documented very large dataflows, and oversized selections are rejected; remove the restricted parameter or slice the query by dimension filter and time period"
      ),
      { status: 413 }
    );
  }
  if (status === 429) {
    return Object.assign(
      new Error(
        `OECD returned HTTP 429; the public API is limited to ${OECD_RATE_LIMIT.dataDownloadsPerHour} data downloads per hour. Cache results locally and retry after the window resets`
      ),
      { status: 429 }
    );
  }
  if (status === 404) {
    return Object.assign(
      new Error(
        "OECD returned HTTP 404; the agency identifier, dataflow identifier, version, or constraint identifier was not found. Use oecd_v1_list_dataflows to discover valid dataflows"
      ),
      { status: 404 }
    );
  }
  return Object.assign(new Error(`OECD returned HTTP ${status} for ${operation.tool}`), { status: 502 });
}

export class OecdSdmxClient {
  constructor({
    vaultService,
    serverName,
    timeoutMs = 30000,
    maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES,
    fetchImpl = fetch
  }) {
    this.vaultService = vaultService;
    this.serverName = serverName;
    this.timeoutMs = timeoutMs;
    this.maxResponseBytes = maxResponseBytes;
    this.fetchImpl = fetchImpl;
  }

  path(scope) {
    return oecdCredentialPath(this.serverName, scope);
  }

  // The OECD public dissemination space requires no credential. The optional
  // upstream bearer token exists for parity with sibling builds and for
  // deployments that front OECD requests with an authenticated gateway.
  async setCredential(scope, apiToken) {
    try {
      await this.vaultService.setSecret(this.path(scope), { apiToken });
    } catch {
      throw Object.assign(new Error("Unable to write OECD credential to Vault"), { status: 503 });
    }
    return { configured: true };
  }

  async deleteCredential(scope) {
    try {
      await this.vaultService.deleteSecret(this.path(scope));
    } catch {
      throw Object.assign(new Error("Unable to delete OECD credential from Vault"), { status: 503 });
    }
    return { configured: false };
  }

  async credential(scope) {
    try {
      return await this.vaultService.getSecret(this.path(scope));
    } catch (error) {
      if (Number(error?.statusCode ?? error?.response?.statusCode) === 404) return null;
      throw Object.assign(new Error("Unable to read OECD credential from Vault"), { status: 503 });
    }
  }

  async request(scope, version, operationId, parameters = {}) {
    const operation = getOecdOperation(version, operationId);
    if (!operation) {
      throw validationError("Unsupported OECD SDMX API version or operation");
    }
    normalizeOecdParameters(operation, parameters);
    const apiToken = (await this.credential(scope))?.apiToken;

    const requestUrl = new URL(
      `${buildPath(operation, parameters)}${buildQuery(operation, parameters)}`,
      OECD_API_BASE_URL
    );
    const headers = {};
    if (parameters.accept) headers.Accept = parameters.accept;
    if (parameters.acceptLanguage) headers["Accept-Language"] = parameters.acceptLanguage;
    if (typeof apiToken === "string" && apiToken) {
      headers.Authorization = `Bearer ${apiToken}`;
    }
    const init = { method: operation.method, headers, redirect: "error" };

    // Every documented OECD operation is read-only, so one bounded retry on
    // transient upstream failures is safe. Retry-After is honored up to 2 s.
    const attempts = 2;
    let response;
    let content;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        response = await this.fetchImpl(requestUrl, { ...init, signal: controller.signal });
        if (!response.ok) {
          const canRetry = attempt + 1 < attempts && RETRYABLE_HTTP_STATUSES.has(response.status);
          const retryDelay = parseRetryAfter(response.headers?.get?.("retry-after"));
          if (canRetry) {
            await response.body?.cancel().catch(() => undefined);
            await wait(retryDelay);
            continue;
          }
          throw upstreamError(response.status, operation);
        }
        content = await readLimitedBody(response, controller, this.maxResponseBytes);
        break;
      } catch (error) {
        if (error?.status) throw error;
        if (attempt + 1 < attempts) {
          await wait(100);
          continue;
        }
        throw Object.assign(
          new Error(scrubText("OECD request failed or timed out", apiToken)),
          { status: 502 }
        );
      } finally {
        clearTimeout(timer);
      }
    }

    const contentType = response?.headers?.get?.("content-type") ?? "";
    let data = scrubText(content.toString("utf8"), apiToken);
    if (/json/i.test(contentType) || parameters.format === "jsondata") {
      try {
        data = scrub(JSON.parse(content.toString("utf8")), apiToken);
      } catch {
        throw Object.assign(new Error("OECD returned invalid JSON"), { status: 502 });
      }
    }

    return {
      version,
      operationId,
      method: operation.method,
      url: scrubText(requestUrl.href, apiToken),
      contentType: contentType || null,
      rateLimited: operation.rateLimited,
      data
    };
  }
}
