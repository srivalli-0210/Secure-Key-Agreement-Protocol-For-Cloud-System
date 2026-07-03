const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir);
}

const dbPath = path.join(dbDir, 'project.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Initialize database schema
db.serialize(() => {
  // Create Owner table
  db.run(`
    CREATE TABLE IF NOT EXISTS owner (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      pass TEXT,
      email TEXT,
      mobile TEXT,
      addr TEXT,
      dob TEXT,
      gender TEXT,
      location TEXT,
      imagess BLOB,
      otp TEXT
    )
  `);

  // Create User table
  db.run(`
    CREATE TABLE IF NOT EXISTS user (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      pass TEXT,
      email TEXT,
      mobile TEXT,
      addr TEXT,
      dob TEXT,
      gender TEXT,
      location TEXT,
      imagess BLOB,
      otp TEXT
    )
  `);

  // Create Cloud table
  db.run(`
    CREATE TABLE IF NOT EXISTS cloud (
      user TEXT UNIQUE,
      pass TEXT
    )
  `);

  // Create KDC table
  db.run(`
    CREATE TABLE IF NOT EXISTS kdc (
      user TEXT UNIQUE,
      pass TEXT
    )
  `);

  // Create CloudServer table
  db.run(`
    CREATE TABLE IF NOT EXISTS cloudserver (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fname TEXT,
      owner TEXT,
      ct TEXT,
      dt TEXT
    )
  `);

  // Create OwnerFiles table
  db.run(`
    CREATE TABLE IF NOT EXISTS ownerfiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fname TEXT,
      owner TEXT,
      ct TEXT,
      dt TEXT
    )
  `);

  // Create Request table
  db.run(`
    CREATE TABLE IF NOT EXISTS request (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT,
      owner TEXT,
      fname TEXT,
      sk TEXT
    )
  `);

  // Create Results table
  db.run(`
    CREATE TABLE IF NOT EXISTS results (
      fname TEXT,
      tdelay TEXT,
      tpt TEXT
    )
  `);

  // Create Transaction table
  db.run(`
    CREATE TABLE IF NOT EXISTS transaction_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT,
      fname TEXT,
      task TEXT,
      dt TEXT
    )
  `);

  // Create Attacker table
  db.run(`
    CREATE TABLE IF NOT EXISTS attacker (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT,
      fname TEXT,
      sk TEXT,
      dt TEXT
    )
  `);

  // Insert seed data
  db.run(`INSERT OR IGNORE INTO cloud (user, pass) VALUES ('cloud', 'cloud')`);
  db.run(`INSERT OR IGNORE INTO kdc (user, pass) VALUES ('kgc', 'kgc')`);
  
  // Seed sample owner for convenience
  db.run(`
    INSERT OR IGNORE INTO owner (id, name, pass, email, mobile, addr, dob, gender, location)
    VALUES (1, 'Ashok', 'Ashok', 'ashok@gmail.com', '9535866270', 'Bangalore', '05/06/1987', 'MALE', 'India')
  `);
  db.run(`
    INSERT OR IGNORE INTO owner (id, name, pass, email, mobile, addr, dob, gender, location)
    VALUES (3, 'Manjunath', 'Manjunath', 'manju@gmail.com', '9535866271', 'Bangalore', '05/06/1987', 'MALE', 'India')
  `);
});

module.exports = db;
