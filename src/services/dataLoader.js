/**
 * ARARA GLOBAL 2.0 — On-Demand Sharded /data/* Loader
 * Loads only core first-paint shards on boot; lazily fetches Residency, Tax, Cities, Business, Risk on demand.
 * API hook placeholder included without embedding any API keys in client code.
 */

export const APP_VERSION = '4.1.0';
const shardCache = new Map();

export async function loadShard(relPath) {
  if (shardCache.has(relPath)) return shardCache.get(relPath);
  const url = new URL(`../../data/${relPath}?v=${APP_VERSION}`, import.meta.url).href;
  const promise = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Failed loading shard ${relPath} (HTTP ${res.status})`);
    return res.json();
  });
  shardCache.set(relPath, promise);
  return promise;
}

export function clearShardCache() {
  shardCache.clear();
}

export async function loadCoreBootstrapShards() {
  const [countriesIndex, profilesMap, visaCore, scoresMeta, fxFallback, citizenshipRules] = await Promise.all([
    loadShard('countries/index.json'),
    loadShard('countries/profiles.json'),
    loadShard('visas/matrix_core50.json'),
    loadShard('scores/meta.json'),
    loadShard('fx_fallback.json'),
    loadShard('citizenship/rules.json'),
  ]);
  return { countriesIndex, profilesMap, visaCore, scoresMeta, fxFallback, citizenshipRules };
}

/**
 * Future Backend API Integration Hook (non-active static placeholder; zero client secrets)
 */
export const API_ENDPOINTS_PLACEHOLDER = Object.freeze({
  auditFeed: null,
  liveVisaDiff: null,
  entitlementCheckout: null,
});
