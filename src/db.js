const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir);
}

const dbPath = path.join(dbDir, 'jobs.sqlite');
const db = new sqlite3.Database(dbPath);

const initDb = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create jobs table
      db.run(`
        CREATE TABLE IF NOT EXISTS jobs (
          id TEXT PRIMARY KEY,
          idempotency_key TEXT UNIQUE,
          status TEXT DEFAULT 'queued',
          result TEXT,
          retries INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  });
};

const getJobByIdempotencyKey = (key) => {
  return new Promise((resolve, reject) => {
    db.get("SELECT * FROM jobs WHERE idempotency_key = ?", [key], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
};

const getJobById = (id) => {
  return new Promise((resolve, reject) => {
    db.get("SELECT * FROM jobs WHERE id = ?", [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
};

const createJob = (id, idempotencyKey) => {
  return new Promise((resolve, reject) => {
    db.run(
      "INSERT INTO jobs (id, idempotency_key, status) VALUES (?, ?, ?)",
      [id, idempotencyKey || null, 'queued'],
      function(err) {
        if (err) return reject(err);
        resolve(id);
      }
    );
  });
};

const updateJobStatus = (id, status, result = null, retries = null) => {
  return new Promise((resolve, reject) => {
    let query = "UPDATE jobs SET status = ?, updated_at = CURRENT_TIMESTAMP";
    let params = [status];

    if (result !== null) {
      query += ", result = ?";
      params.push(result);
    }
    
    if (retries !== null) {
      query += ", retries = ?";
      params.push(retries);
    }
    
    query += " WHERE id = ?";
    params.push(id);

    db.run(query, params, function(err) {
      if (err) return reject(err);
      resolve();
    });
  });
};

module.exports = { 
  initDb, 
  getJobByIdempotencyKey, 
  getJobById, 
  createJob, 
  updateJobStatus 
};
