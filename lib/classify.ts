import type { LinkStatus } from './types';

/**
 * Classify an HTTP status code or error type into a LinkStatus.
 * Every code 100-599 and every known error maps to exactly one status.
 * 
 * Classification rules:
 * - alive: 2xx, 3xx
 * - dead: 404, 410, 5xx, DNS errors, connection errors, TLS errors, timeouts
 * - restless: 401, 403, 429, other 4xx, 1xx
 * 
 * @param httpCode Optional HTTP status code (100-599)
 * @param error Optional error code string (e.g., 'ENOTFOUND', 'ETIMEDOUT')
 * @returns One of 'alive' | 'dead' | 'restless'
 */
export function classifyResponse(
  httpCode?: number,
  error?: string
): LinkStatus {
  // Handle errors first (DNS, connection, TLS, timeout)
  if (error) {
    // DNS errors → dead
    if (error === 'ENOTFOUND' || error === 'EAI_AGAIN') {
      return 'dead';
    }
    
    // Connection errors → dead
    if (error === 'ECONNREFUSED' || error === 'ECONNRESET') {
      return 'dead';
    }
    
    // Timeout errors → dead
    if (error === 'ETIMEDOUT') {
      return 'dead';
    }
    
    // TLS errors → dead
    const tlsErrors = [
      'CERT_HAS_EXPIRED',
      'CERT_NOT_YET_VALID',
      'DEPTH_ZERO_SELF_SIGNED_CERT',
      'SELF_SIGNED_CERT_IN_CHAIN',
      'UNABLE_TO_GET_ISSUER_CERT',
      'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
      'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    ];
    
    if (tlsErrors.includes(error)) {
      return 'dead';
    }
    
    // Unknown error → dead (safe default)
    return 'dead';
  }
  
  // Handle HTTP status codes
  if (httpCode !== undefined) {
    // 2xx → alive
    if (httpCode >= 200 && httpCode < 300) {
      return 'alive';
    }
    
    // 3xx → alive (redirects are considered alive)
    if (httpCode >= 300 && httpCode < 400) {
      return 'alive';
    }
    
    // 404, 410 → dead
    if (httpCode === 404 || httpCode === 410) {
      return 'dead';
    }
    
    // 5xx → dead
    if (httpCode >= 500 && httpCode < 600) {
      return 'dead';
    }
    
    // 401, 403, 429 → restless (authentication, permission, rate limiting)
    if (httpCode === 401 || httpCode === 403 || httpCode === 429) {
      return 'restless';
    }
    
    // 1xx (informational) → restless
    if (httpCode >= 100 && httpCode < 200) {
      return 'restless';
    }
    
    // Other 4xx → restless
    if (httpCode >= 400 && httpCode < 500) {
      return 'restless';
    }
  }
  
  // Should never reach here if httpCode is in 100-599, but provide a safe default
  return 'dead';
}
