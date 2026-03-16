// src/api/p2pPaymentDual.js
// Fan-out strategy: call HTTP mock and local mock "at the same time"
// - Prefer HTTP result if it returns a valid spec object
// - Always return a spec-shaped result to the UI
// - Never block UI if server is slow/offline

// ----- 1) HTTP call (to the mock server) -----
async function postP2PPaymentHttp(body, { baseUrl = 'http://localhost:3001', timeoutMs = 2500 } = {}) {
  // IMPORTANT:
  // If testing from a physical device (Expo Go), replace localhost with your PC's LAN IP:
  //   e.g., baseUrl = 'http://192.168.1.50:3001'
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/p2p-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    return json; // { status, errorCode, transactionId, message }
  } finally {
    clearTimeout(timer);
  }
}

// ----- 2) Local in-app mock (your existing function) -----
import { postP2PPayment as postP2PPaymentLocal } from './p2pPayment';

/**
 * Dual writer: tries to post to server AND local mock.
 * It resolves with the best-available response:
 *   - If server responds with a spec-like object (contains 'status'), return it.
 *   - Else return the local mock's response.
 * It never throws; always returns a spec-shaped object to your UI.
 *
 * @param {object} body Spec request: { clientReference, senderAccountNumber, receiverAccountNumber, amount, currency, reference }
 * @param {object} opts Optional { baseUrl, timeoutMs, forceLocal }
 * @returns {Promise<{status:string, errorCode:string|null, transactionId:string|null, message:string}>}
 */
export async function postP2PPaymentDual(body, opts = {}) {
  const { forceLocal = false } = opts;

  // Kick both in parallel (unless forced to local)
  const localPromise = postP2PPaymentLocal(body)
    .catch(() => null); // swallow local errors, return null

  let httpPromise = Promise.resolve(null);
  if (!forceLocal) {
    httpPromise = postP2PPaymentHttp(body, opts)
      .catch(() => null); // swallow HTTP errors, return null
  }

  // Wait for both to settle
  const [httpRes, localRes] = await Promise.all([httpPromise, localPromise]);

  // Prefer HTTP if it has the expected shape
  if (httpRes && typeof httpRes === 'object' && 'status' in httpRes) {
    return normalizeSpecResponse(httpRes);
  }
  // Otherwise fallback to local mock response
  if (localRes && typeof localRes === 'object' && 'status' in localRes) {
    return normalizeSpecResponse(localRes);
  }

  // If both failed or returned unexpected shapes, return a synthetic ERR006
  return {
    status: 'FAILED',
    errorCode: 'ERR006',
    transactionId: null,
    message: 'Internal processing error'
  };
}

// Ensure the returned object strictly follows the spec fields
function normalizeSpecResponse(res) {
  return {
    status: res.status || 'FAILED',
    errorCode: res.errorCode ?? null,
    transactionId: res.transactionId ?? null,
    message: res.message || (res.status === 'SUCCESS' ? 'OK' : 'Error')
  };
}