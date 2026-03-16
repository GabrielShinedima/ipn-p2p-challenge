// src/services/api.js

export async function simulateP2PPayment(payload) {
  // Simulate network latency (1.2 seconds)
  await new Promise(resolve => setTimeout(resolve, 1200));

  const { senderAccountNumber, receiverAccountNumber, amount, currency, reference } = payload;

  // 1. Validation Rules (per IPN Namibia Spec)
  if (!senderAccountNumber || !/^\d+$/.test(senderAccountNumber) || senderAccountNumber.length < 10) {
    return { status: 'FAILED', errorCode: 'ERR002', message: 'Invalid sender account format' };
  }
  if (!receiverAccountNumber || !/^\d+$/.test(receiverAccountNumber) || receiverAccountNumber.length < 10) {
    return { status: 'FAILED', errorCode: 'ERR002', message: 'Invalid receiver account format' };
  }
  if (amount <= 0) {
    return { status: 'FAILED', errorCode: 'ERR004', message: 'Amount must be greater than 0' };
  }
  if (currency !== 'NAD') {
    return { status: 'FAILED', errorCode: 'ERR003', message: 'Invalid currency (Must be NAD)' };
  }
  if (!reference || reference.length > 50) {
    return { status: 'FAILED', errorCode: 'ERR001', message: 'Reference required (max 50 chars)' };
  }

  // 2. Mock Logic (Insufficient funds demo)
  if (amount > 10000) {
    return { status: 'FAILED', errorCode: 'ERR005', message: 'Insufficient funds' };
  }

  return {
    status: 'SUCCESS',
    errorCode: null,
    transactionId: 'TXN' + Math.random().toString(36).toUpperCase().substring(2, 10),
    message: 'Payment processed successfully'
  };
}