// server/mock.js (CommonJS)
const express = require('express');
const cors = require('cors');
const { readDb, writeDb } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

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
  const required = [
    'clientReference',
    'senderAccountNumber',
    'receiverAccountNumber',
    'amount',
    'currency',
    'reference'
  ];

  for (const k of required) {
    if (!body[k] || body[k].toString().trim() === '') {
      return { ok: false, errorCode: 'ERR001' };
    }
  }

  if (!isTenDigit(body.senderAccountNumber) || !isTenDigit(body.receiverAccountNumber)) {
    return { ok: false, errorCode: 'ERR002' };
  }

  if (String(body.currency).toUpperCase() !== 'NAD') {
    return { ok: false, errorCode: 'ERR003' };
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, errorCode: 'ERR004' };
  }

  const ref = String(body.reference);
  if (ref.length === 0 || ref.length > 50) {
    return { ok: false, errorCode: 'ERR001' };
  }

  // Deterministic simulation per spec (you can demo ERR005 easily)
  if (amount > 50000) {
    return { ok: false, errorCode: 'ERR005' };
  }

  return { ok: true };
}

function generateTxnId() {
  return "TXN-" + Math.random().toString(36).substring(2, 10).toUpperCase();
}

// Health check
app.get('/health', (_req, res) => res.json({ ok: true }));

// Spec endpoint: POST /api/p2p-payment
app.post('/api/p2p-payment', (req, res) => {
  const body = req.body;
  const now  = new Date().toISOString();
  const v    = validate(body);

  const base = {
    id: Date.now().toString(),
    created_at: now,
    clientReference: body.clientReference,
    senderAccountNumber: body.senderAccountNumber,
    receiverAccountNumber: body.receiverAccountNumber,
    amount: Number(body.amount),
    currency: body.currency,
    reference: body.reference
  };

  if (!v.ok) {
    const def = ERROR_MAP[v.errorCode] || ERROR_MAP.ERR006;
    const failed = { ...base, status: 'FAILED', transactionId: null, message: def.message, errorCode: v.errorCode };
    const db = readDb(); db.transactions.unshift(failed); writeDb(db);

    return res.status(def.httpStatus).json({
      status: "FAILED",
      errorCode: v.errorCode,
      transactionId: null,
      message: def.message
    });
  }

  // Optional: random internal error (1%) for ERR006
  if (Math.random() < 0.01) {
    const def = ERROR_MAP.ERR006;
    const failed = { ...base, status: 'FAILED', transactionId: null, message: def.message, errorCode: 'ERR006' };
    const db = readDb(); db.transactions.unshift(failed); writeDb(db);
    return res.status(def.httpStatus).json({
      status: 'FAILED',
      errorCode: 'ERR006',
      transactionId: null,
      message: def.message
    });
  }

  // SUCCESS
  const txnId = generateTxnId();
  const success = {
    ...base,
    status: "SUCCESS",
    transactionId: txnId,
    errorCode: null,
    message: `P2P payment processed: ${body.clientReference} → ${txnId}`
  };

  const db = readDb(); db.transactions.unshift(success); writeDb(db);

  return res.status(200).json({
    status: "SUCCESS",
    errorCode: null,
    transactionId: txnId,
    message: success.message
  });
});

// View saved calls (SUCCESS and FAILED)
app.get('/api/transactions', (_req, res) => {
  const db = readDb();
  const list = (db.transactions || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json(list);
});

const PORT = 3001;
app.listen(PORT, () => console.log(`Mock API running at http://localhost:${PORT}`));
