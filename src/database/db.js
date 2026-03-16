// src/database/db.js

let users = [
  {
    client_id: '1',
    full_name: 'Gabriel Shinedima',
    email: 'admin@ipn.com',
    password: 'password123',
    role: 'admin',
    sender_account: '1000000001'
  }
];

let transactions = [];
let notifications = [];

export const initDatabase = async () => true;

export const loginUser = async ({ email, password }) => {
  const user = users.find(u => u.email === email && u.password === password);
  return user || null;
};

export const registerUser = async (formData) => {
  const exists = users.find(u => u.email === formData.email);
  if (exists) throw new Error('User already exists');
  const newUser = {
    client_id: String(users.length + 1),
    full_name: formData.name,
    email: formData.email,
    password: formData.password,
    role: 'client',
    sender_account: formData.bankAccount || "1000000000",
  };
  users.push(newUser);
  return newUser;
};

export const saveTransaction = async (txData) => {
  const newTx = { 
    ...txData, 
    id: String(transactions.length + 1), 
    timestamp: new Date().toISOString() 
  };
  transactions.unshift(newTx);
  return newTx;
};

export const getTransactionHistory = async (clientId) => {
  const idToMatch = String(clientId);
  return transactions.filter(tx => String(tx.clientId) === idToMatch || String(tx.client_id) === idToMatch);
};

export const addNotification = async (clientId, title, message) => {
  const newNote = {
    id: String(Date.now()), 
    clientId: String(clientId),
    title,
    message,
    createdAt: new Date().toISOString()
  };
  notifications.unshift(newNote);
  console.log(`[Audit Log Created]: ${title} for Client ${clientId}`);
  return newNote;
};

export const getNotifications = async (clientId) => {
  const idToMatch = String(clientId);
  return notifications.filter(n => String(n.clientId) === idToMatch);
};