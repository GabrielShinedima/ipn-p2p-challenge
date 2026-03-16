// src/api/p2pPayment.js
// Simulates: POST /api/p2p-payment
// Content-Type: application/json
//
// Request (all fields required):
// {
//   clientReference: string,
//   senderAccountNumber: string (10 digits),
//   receiverAccountNumber: string (10 digits),
//   amount: number (>0),
//   currency: "NAD",
//   reference: string
// }
//
// Success Response:
// { status: "SUCCESS", errorCode: null, transactionId: "string", message: "string" }
//
// Failure Response:
// { status: "FAILED", errorCode: "ERR00X", transactionId: null, message: "string" }

const ERROR_MAP = {
  ERR001: { httpStatus: 400, message: "Missing required field" },
  ERR002: { httpStatus: 400, message: "Invalid account number format" },
  ERR003: { httpStatus: 400, message: "Invalid currency" },
  ERR004: { httpStatus: 400, message: "Invalid amount" },
  ERR005: { httpStatus: 402, message: "Insufficient funds" },
  ERR006: { httpStatus: 500, message: "Internal processing error" }
};

function isTenDigit(num) {
  return typeof num === 'string' && /^\d{10}$/.test(num);
}

function validate(body) {
  // ERR001 — missing required field
  const required = [
    'clientReference',
    'senderAccountNumber',
    'receiverAccountNumber',
    'amount',
    'currency',
    'reference'
  ];
  for (const k of required) {
    if (
      !(k in body) ||
      body[k] === null ||
      body[k] === undefined ||
      (typeof body[k] === 'string' && body[k].trim() === '')
    ) {
      return { ok: false, errorCode: 'ERR001' };
    }
  }

  // ERR002 — invalid account format
  if (!isTenDigit(body.senderAccountNumber) || !isTenDigit(body.receiverAccountNumber)) {
    return { ok: false, errorCode: 'ERR002' };
  }

  // ERR003 — invalid currency
  if (String(body.currency).toUpperCase() !== 'NAD') {
    return { ok: false, errorCode: 'ERR003' };
  }

  // ERR004 — invalid amount (must be number > 0)
  const amount = typeof body.amount === 'string' ? parseFloat(body.amount) : body.amount;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, errorCode: 'ERR004' };
  }

  // ERR005 — Insufficient funds (simulated rule: > 50000)
  if (amount > 50000) {
    return { ok: false, errorCode: 'ERR005' };
  }

  return { ok: true };
}

function generateTxnId() {
  return 'TXN-' + Math.random().toString(36).slice(2, 11).toUpperCase();
}

export async function postP2PPayment(body) {
  // Simulate minimal network delay
  await new Promise((r) => setTimeout(r, 300));

  const v = validate(body);
  if (!v.ok) {
    const def = ERROR_MAP[v.errorCode] || ERROR_MAP.ERR006;
    return {
      status: 'FAILED',
      errorCode: v.errorCode,
      transactionId: null,
      message: def.message
    };
  }

  // Rare simulated internal error
  if (Math.random() < 0.01) {
    return {
      status: 'FAILED',
      errorCode: 'ERR006',
      transactionId: null,
      message: ERROR_MAP.ERR006.message
    };
  }

  const transactionId = generateTxnId();
  return {
    status: 'SUCCESS',
    errorCode: null,
    transactionId,
    message: `P2P payment processed: ${body.clientReference} → ${transactionId}`
  };
}
