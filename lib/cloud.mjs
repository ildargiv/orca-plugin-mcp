// Optional Orca Cloud plugin catalog access.
// The catalog API requires an Orca Cloud bearer token; without one we return
// instructions instead of failing opaquely.

const DEFAULT_API = "https://api.orcaslicer.com";
const HUB_URL = "https://cloud.orcaslicer.com/app/plugins/plugin-hub";

function apiBase() {
  return (process.env.ORCA_API_URL || DEFAULT_API).replace(/\/+$/, "");
}

function pickItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["data", "items", "plugins", "list", "results"]) {
    if (Array.isArray(payload[key])) return payload[key];
    if (payload[key] && typeof payload[key] === "object") {
      const nested = pickItems(payload[key]);
      if (nested.length) return nested;
    }
  }
  return [];
}

function normalizeItem(item) {
  if (!item || typeof item !== "object") return item;
  return {
    uuid: item.uuid || item.id || item.plugin_id || item.pluginId || "",
    name: item.name || item.display_name || item.title || "",
    description: item.description || item.summary || "",
    author: item.author || item.author_name || item.creator || "",
    version: item.version || item.latest_version || "",
    types: item.types || item.plugin_types || item.labels || [],
    downloads: item.downloads ?? item.download_count ?? null,
    updated: item.updated_time || item.updated_at || item.update_time || null,
    ...item,
    hubUrl: item.uuid || item.id ? `${HUB_URL}?search=${encodeURIComponent(item.name || item.uuid || item.id)}` : HUB_URL,
  };
}

/**
 * Search the Orca Cloud plugin hub. Requires a bearer token
 * (argument or ORCA_API_TOKEN). Mirrors the request the web hub makes:
 * GET /api/v1/plugins/explore?limit&offset&sort&search&tags&os&types
 */
export async function searchCloudPlugins({
  query = "",
  limit = 20,
  offset = 0,
  sort = "updated-desc",
  tags = [],
  types = [],
  os: platforms = [],
  token = "",
} = {}) {
  const auth = token || process.env.ORCA_API_TOKEN || "";
  if (!auth) {
    return {
      ok: false,
      needsToken: true,
      hubUrl: HUB_URL,
      error:
        "The Orca Cloud plugin catalog requires an Orca Cloud bearer token. " +
        "Set ORCA_API_TOKEN (or pass token) to browse it from the agent, " +
        "or open the plugin hub in a browser: " + HUB_URL,
    };
  }
  const url = new URL(`${apiBase()}/api/v1/plugins/explore`);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || 0)));
  url.searchParams.set("limit", String(clamp(limit, 1, 100)));
  url.searchParams.set("offset", String(Math.max(0, Math.floor(Number(offset) || 0))));
  url.searchParams.set("sort", sort || "updated-desc");
  if (query) url.searchParams.set("search", String(query).trim());
  const csv = (value) =>
    (Array.isArray(value) ? value : String(value || "").split(","))
      .map((v) => String(v).trim().toLowerCase())
      .filter(Boolean)
      .join(",");
  for (const [key, value] of [["tags", tags], ["os", platforms], ["types", types]]) {
    const joined = csv(value);
    if (joined) url.searchParams.set(key, joined);
  }

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${auth}`,
        Accept: "application/json",
        "User-Agent": "orca-plugin-mcp/0.1",
      },
    });
  } catch (err) {
    return { ok: false, hubUrl: HUB_URL, error: `Cannot reach ${url.host}: ${err.message}` };
  }

  const text = await response.text();
  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      needsToken: true,
      hubUrl: HUB_URL,
      status: response.status,
      error: "The token was rejected by Orca Cloud (unauthorized). Sign in to Orca Cloud and use a fresh token.",
    };
  }
  if (!response.ok) {
    return { ok: false, hubUrl: HUB_URL, status: response.status, error: `Orca Cloud API error: HTTP ${response.status} ${text.slice(0, 300)}` };
  }
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    return { ok: false, hubUrl: HUB_URL, error: `Unexpected response from Orca Cloud: ${text.slice(0, 300)}` };
  }
  const items = pickItems(payload).map(normalizeItem);
  const nextOffset =
    typeof payload?.next_offset === "number" && Number.isFinite(payload.next_offset)
      ? Math.max(0, Math.floor(payload.next_offset))
      : null;
  const totalCount =
    typeof payload?.total_count === "number" && Number.isFinite(payload.total_count)
      ? Math.max(0, Math.floor(payload.total_count))
      : null;
  return {
    ok: true,
    count: items.length,
    items: items.slice(0, limit),
    nextOffset,
    totalCount,
    hubUrl: HUB_URL,
    raw: items.length ? undefined : payload,
  };
}
