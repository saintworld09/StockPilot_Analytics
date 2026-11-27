
/**
 * STOCKPILOT
 * Application Caching Management
 *
 * Provides reusable caching functions for application data.
 *
 * IMPORTANT:
 * - Do not cache sensitive information.
 * - Cache only data that can safely be reused.
 * - Invalidate cached data whenever its source changes.
 * - Transaction and stock calculations must remain accurate.
 */


/* =========================================
   1. CACHE CONFIGURATION
========================================= */

const CACHE_CONFIG = {
  DEFAULT_DURATION: 300,       // 5 minutes
  REFERENCE_DURATION: 600,     // 10 minutes
  MAX_DURATION: 21600          // 6 hours
};


/* =========================================
   2. CACHE KEY MANAGEMENT
========================================= */

/**
 * Creates a consistent cache key.
 */
function getAppCacheKey_(key) {
  return "stockpilot_" + String(key);
}


/* =========================================
   3. READ CACHE
========================================= */

/**
 * Retrieves cached data.
 *
 * Returns null when the key does not exist
 * or when cached data cannot be parsed.
 */
function getCachedData_(key) {
  try {
    const cache = CacheService.getScriptCache();

    const cachedValue = cache.get(
      getAppCacheKey_(key)
    );

    if (!cachedValue) {
      return null;
    }

    return JSON.parse(cachedValue);

  } catch (error) {
    console.error(
      "Cache retrieval error: " + error.message
    );

    return null;
  }
}


/* =========================================
   4. WRITE CACHE
========================================= */

/**
 * Stores data in Script Cache.
 */
function setCachedData_(key, data, duration) {
  try {
    const cache = CacheService.getScriptCache();

    const cacheDuration = Math.min(
      Math.max(
        Number(duration) || CACHE_CONFIG.DEFAULT_DURATION,
        1
      ),
      CACHE_CONFIG.MAX_DURATION
    );

    const serializedData = JSON.stringify(data);

    if (serializedData === undefined) {
      return false;
    }

    cache.put(
      getAppCacheKey_(key),
      serializedData,
      cacheDuration
    );

    return true;

  } catch (error) {
    console.error(
      "Cache storage error: " + error.message
    );

    return false;
  }
}


/* =========================================
   5. REMOVE CACHE
========================================= */

/**
 * Removes one cached item.
 */
function removeCachedData_(key) {
  try {
    CacheService.getScriptCache().remove(
      getAppCacheKey_(key)
    );

    return true;

  } catch (error) {
    console.error(
      "Cache removal error: " + error.message
    );

    return false;
  }
}


/* =========================================
   6. REMOVE MULTIPLE CACHE ITEMS
========================================= */

/**
 * Removes multiple cached items.
 */
function removeMultipleCachedData_(keys) {
  if (!Array.isArray(keys) || keys.length === 0) {
    return true;
  }

  try {
    const cache = CacheService.getScriptCache();

    const cacheKeys = keys.map(key =>
      getAppCacheKey_(key)
    );

    cache.removeAll(cacheKeys);

    return true;

  } catch (error) {
    console.error(
      "Multiple cache removal error: " + error.message
    );

    return false;
  }
}


/* =========================================
   7. CACHE OR LOAD
========================================= */

/**
 * Retrieves cached data or executes a
 * function to obtain fresh data.
 *
 * Example:
 *
 * const products = getOrSetCachedData_(
 *   "products",
 *   function() {
 *     return getAllRecords_(SHEET_NAMES.PRODUCTS);
 *   },
 *   CACHE_CONFIG.REFERENCE_DURATION
 * );
 */
function getOrSetCachedData_(key, loader, duration) {
  const cachedData = getCachedData_(key);

  if (cachedData !== null) {
    return cachedData;
  }

  const freshData = loader();

  setCachedData_(
    key,
    freshData,
    duration
  );

  return freshData;
}


/* =========================================
   8. CACHE TEST
========================================= */

/**
 * Tests the caching foundation.
 *
 * Run manually from the Apps Script editor.
 */
function testAppCache() {
  const testKey = "cache_test";

  const testData = {
    application: "StockPilot",
    status: "Working",
    timestamp: new Date().toISOString()
  };

  const stored = setCachedData_(
    testKey,
    testData,
    60
  );

  const retrieved = getCachedData_(testKey);

  const removed = removeCachedData_(testKey);

  const report = {
    success:
      stored &&
      retrieved !== null &&
      retrieved.application === "StockPilot" &&
      removed,
    cacheStored: stored,
    cacheRetrieved: retrieved !== null,
    cacheRemoved: removed
  };

  Logger.log(JSON.stringify(report, null, 2));

  return report;
}
