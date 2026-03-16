// src/database/db.native.js
import * as SQLite from 'expo-sqlite';
const db = SQLite.openDatabaseSync('ipnamibia.db');

export async function initDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS CLIENT_REGISTRATION (
      client_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone_number TEXT,
      bank_name TEXT,
      bank_account TEXT,
      sender_account TEXT NOT NULL,
      registered_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS CLIENT_LOGIN (
      login_id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'client'
    );
    CREATE TABLE IF NOT EXISTS TRANSACTIONS (
      txn_id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER,
      client_ref TEXT,
      transaction_id TEXT,
      amount REAL,
      status TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS NOTIFICATIONS (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER,
      title TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// --- Notifications ---

export async function addNotification(clientId, title, message) {
  return db.runSync(
    `INSERT INTO NOTIFICATIONS (client_id, title, message) VALUES (?, ?, ?)`,
    [clientId, title, message]
  );
}

export async function getNotifications(clientId) {
  // Alias created_at -> createdAt for consistency with web/in-memory
  return db.getAllSync(
    `SELECT id, client_id, title, message, created_at AS createdAt 
     FROM NOTIFICATIONS 
     WHERE client_id = ? 
     ORDER BY created_at DESC`,
    [clientId]
  );
}

// --- Transactions ---

export async function saveTransaction(data) {
  // P2P screen passes: clientId, clientReference, transactionId, amount (number), status, message
  return db.runSync(
    `INSERT INTO TRANSACTIONS (client_id, client_ref, transaction_id, amount, status, message) VALUES (?, ?, ?, ?, ?, ?)`,
    [data.clientId, data.clientReference, data.transactionId, data.amount, data.status, data.message]
  );
}

export async function getTransactionHistory(clientId) {
  return db.getAllSync(`SELECT * FROM TRANSACTIONS WHERE client_id = ? ORDER BY created_at DESC`, [clientId]);
}

// --- Auth / Admin ---

export async function loginUser({ email, password }) {
  return db.getFirstSync(`SELECT * FROM CLIENT_LOGIN WHERE username = ? AND password = ?`, [email, password]);
}

export async function registerUser({ name, email, phone, password, bankName, bankAccount }) {
  const accNo = Math.floor(1000000000 + Math.random() * 9000000000);
  const reg = db.runSync(
    `INSERT INTO CLIENT_REGISTRATION (full_name, email, phone_number, bank_name, bank_account, sender_account) VALUES (?, ?, ?, ?, ?, ?)`,
    [name, email, phone, bankName, bankAccount, 'ACC-' + accNo]
  );
  db.runSync(
    `INSERT INTO CLIENT_LOGIN (client_id, username, password, role) VALUES (?, ?, ?, 'client')`,
    [reg.lastInsertRowId, email, password]
  );
  return { clientId: reg.lastInsertRowId };
}

export async function getAllClients() {
  return db.getAllSync(`SELECT * FROM CLIENT_REGISTRATION ORDER BY client_id DESC`);
}

export async function getClientsWithRoles() {
  return db.getAllSync(`
    SELECT r.*, COALESCE(l.role, 'client') AS role 
    FROM CLIENT_REGISTRATION r 
    LEFT JOIN CLIENT_LOGIN l ON l.client_id = r.client_id 
    ORDER BY r.client_id DESC
  `);
}

export async function setUserRole(client_id, role) {
  db.runSync(`UPDATE CLIENT_LOGIN SET role = ? WHERE client_id = ?`, [role, client_id]);
  return true;
}

export async function updateClient({ client_id, full_name, phone_number }) {
  db.runSync(`UPDATE CLIENT_REGISTRATION SET full_name = ?, phone_number = ? WHERE client_id = ?`, [full_name, phone_number, client_id]);
  return true;
}

export async function deleteClient(client_id) {
  db.runSync(`DELETE FROM CLIENT_LOGIN WHERE client_id = ?`, [client_id]);
  db.runSync(`DELETE FROM CLIENT_REGISTRATION WHERE client_id = ?`, [client_id]);
  return true;
}