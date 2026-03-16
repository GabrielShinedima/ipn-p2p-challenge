// src/database/db.web.js
const DB_NAME = 'ipnamibia';
const DB_VERSION = 12; // Increment if you change stores or keys
const STORE_REG = 'CLIENT_REGISTRATION';
const STORE_LOGIN = 'CLIENT_LOGIN';
const STORE_TXN = 'TRANSACTIONS';
const STORE_NOTE = 'NOTIFICATIONS';

let dbInstance = null;

async function getDb() {
  if (dbInstance) return dbInstance;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REG))
        db.createObjectStore(STORE_REG, { keyPath: 'client_id', autoIncrement: true });
      if (!db.objectStoreNames.contains(STORE_LOGIN))
        db.createObjectStore(STORE_LOGIN, { keyPath: 'login_id', autoIncrement: true });
      if (!db.objectStoreNames.contains(STORE_TXN))
        db.createObjectStore(STORE_TXN, { keyPath: 'txn_id', autoIncrement: true });
      if (!db.objectStoreNames.contains(STORE_NOTE))
        db.createObjectStore(STORE_NOTE, { keyPath: 'id', autoIncrement: true });
    };

    req.onsuccess = () => {
      dbInstance = req.result;
      dbInstance.onclose = () => { dbInstance = null; };
      resolve(dbInstance);
    };

    req.onerror = () => reject(req.error);
  });
}

export async function initDatabase() {
  await getDb();
  console.log('Web DB Initialized');
}

/* --------------------------------- NOTES --------------------------------- *
 * All functions below use explicit request-level onerror handlers in addition
 * to transaction-level onerror/oncomplete, so promises ALWAYS settle (resolve/
 * reject) and the UI never hangs silently on web.
 * -------------------------------------------------------------------------- */

// --- Notifications ---

export async function addNotification(clientId, title, message) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_NOTE], 'readwrite');
    const store = t.objectStore(STORE_NOTE);
    const addReq = store.add({
      clientId,
      title,
      message,
      createdAt: new Date().toISOString()
    });

    addReq.onerror = () => reject(addReq.error || new Error('Failed to add notification'));

    t.oncomplete = () => resolve(true);
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function getNotifications(clientId) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_NOTE], 'readonly');
    const store = t.objectStore(STORE_NOTE);
    const req = store.getAll();

    req.onsuccess = () => {
      const history = (req.result || []).filter(n => n.clientId === clientId);
      resolve(history.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    };
    req.onerror = () => reject(req.error || new Error('Failed to read notifications'));
  });
}

// --- Auth & Admin ---

export async function loginUser({ email, password }) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_LOGIN, STORE_REG], 'readonly');
    const loginReq = t.objectStore(STORE_LOGIN).getAll();

    loginReq.onsuccess = () => {
      const auth = (loginReq.result || []).find(u => u.username === email && u.password === password);
      if (!auth) return resolve(null);

      const profileReq = t.objectStore(STORE_REG).get(auth.client_id);
      profileReq.onsuccess = () => resolve({ ...profileReq.result, role: auth.role });
      profileReq.onerror = () => reject(profileReq.error || new Error('Failed to read profile'));
    };

    loginReq.onerror = () => reject(loginReq.error || new Error('Failed to read login store'));
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function registerUser({ name, email, phone, password, bankName, bankAccount }) {
  const db = await getDb();

  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_REG, STORE_LOGIN], 'readwrite');
    const regStore = t.objectStore(STORE_REG);
    const loginStore = t.objectStore(STORE_LOGIN);

    let clientId;
    const accNo = Math.floor(1000000000 + Math.random() * 9000000000);

    // Safety timeout to avoid silent hangs in some browsers
    const timeoutId = setTimeout(() => {
      reject(new Error('Registration timed out'));
    }, 5000);

    const safeResolve = (value) => { clearTimeout(timeoutId); resolve(value); };
    const safeReject  = (err)   => { clearTimeout(timeoutId); reject(err); };

    // 1) Insert client registration
    const regReq = regStore.add({
      full_name: name,
      email,
      phone_number: phone || null,
      bank_name: bankName,
      bank_account: bankAccount,
      sender_account: 'ACC-' + accNo,
      registered_at: new Date().toISOString()
    });

    regReq.onerror = () => {
      safeReject(regReq.error || new Error('Failed to save registration'));
    };

    regReq.onsuccess = () => {
      clientId = regReq.result;

      // 2) Insert login row
      const loginReq = loginStore.add({
        client_id: clientId,
        username: email,
        password,
        role: 'client'
      });

      loginReq.onerror = () => {
        safeReject(loginReq.error || new Error('Failed to save login'));
      };
      // loginReq.onsuccess not required; transaction completion will resolve
    };

    // 3) Transaction-level resolution
    t.oncomplete = () => safeResolve({ clientId });
    t.onerror = () => safeReject(t.error || new Error('Transaction failed'));
    t.onabort = () => safeReject(t.error || new Error('Transaction aborted'));
  });
}

export async function saveTransaction(data) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_TXN], 'readwrite');
    const store = t.objectStore(STORE_TXN);
    const req = store.add({ ...data, created_at: new Date().toISOString() });

    req.onerror = () => reject(req.error || new Error('Failed to save transaction'));
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function getTransactionHistory(clientId) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_TXN], 'readonly');
    const store = t.objectStore(STORE_TXN);
    const req = store.getAll();

    req.onsuccess = () => {
      const history = (req.result || []).filter(tx =>
        tx.client_id === clientId || String(tx.clientId) === String(clientId)
      );
      resolve(history.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    };
    req.onerror = () => reject(req.error || new Error('Failed to read transactions'));
  });
}

export async function getClientsWithRoles() {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_REG, STORE_LOGIN], 'readonly');
    const regReq = t.objectStore(STORE_REG).getAll();
    const logReq = t.objectStore(STORE_LOGIN).getAll();

    logReq.onsuccess = () => {
      const logins = logReq.result || [];
      regReq.onsuccess = () => {
        const regs = regReq.result || [];
        const joined = regs.map(r => {
          const auth = logins.find(l => l.client_id === r.client_id);
          return { ...r, role: auth ? auth.role : 'client' };
        });
        resolve(joined.sort((a, b) => b.client_id - a.client_id));
      };
      regReq.onerror = () => reject(regReq.error || new Error('Failed to read registrations'));
    };

    logReq.onerror = () => reject(logReq.error || new Error('Failed to read logins'));
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function setUserRole(client_id, role) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_LOGIN], 'readwrite');
    const store = t.objectStore(STORE_LOGIN);
    const req = store.getAll();

    req.onsuccess = () => {
      const rows = req.result || [];
      const userLogin = rows.find(u => u.client_id === client_id);
      if (userLogin) {
        userLogin.role = role;
        const putReq = store.put(userLogin);
        putReq.onerror = () => reject(putReq.error || new Error('Failed to update role'));
      }
    };

    req.onerror = () => reject(req.error || new Error('Failed to read login store'));
    t.oncomplete = () => resolve(true);
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function updateClient({ client_id, full_name, phone_number }) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_REG], 'readwrite');
    const store = t.objectStore(STORE_REG);
    const req = store.get(client_id);

    req.onsuccess = () => {
      const data = req.result;
      if (data) {
        data.full_name = full_name;
        data.phone_number = phone_number;
        const putReq = store.put(data);
        putReq.onerror = () => reject(putReq.error || new Error('Failed to update client'));
      }
    };
    req.onerror = () => reject(req.error || new Error('Failed to read client record'));
    t.oncomplete = () => resolve(true);
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function deleteClient(client_id) {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction([STORE_REG, STORE_LOGIN], 'readwrite');
    const regStore = t.objectStore(STORE_REG);
    const loginStore = t.objectStore(STORE_LOGIN);

    const delReq = regStore.delete(client_id);
    delReq.onerror = () => reject(delReq.error || new Error('Failed to delete client'));

    const logReq = loginStore.getAll();
    logReq.onsuccess = () => {
      const auth = (logReq.result || []).find(u => u.client_id === client_id);
      if (auth) {
        const delLoginReq = loginStore.delete(auth.login_id);
        delLoginReq.onerror = () => reject(delLoginReq.error || new Error('Failed to delete login'));
      }
    };
    logReq.onerror = () => reject(logReq.error || new Error('Failed to read login store'));

    t.oncomplete = () => resolve(true);
    t.onerror = () => reject(t.error || new Error('Transaction failed'));
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  });
}

export async function getAllClients() {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction([STORE_REG], 'readonly').objectStore(STORE_REG).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to read clients'));
  });
}