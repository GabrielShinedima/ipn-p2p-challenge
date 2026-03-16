// server/db.js (CommonJS)
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

function bootstrap() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ transactions: [] }, null, 2));
  }
}

function readDb() {
  bootstrap();
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw || '{"transactions":[]}');
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

module.exports = { readDb, writeDb };
``