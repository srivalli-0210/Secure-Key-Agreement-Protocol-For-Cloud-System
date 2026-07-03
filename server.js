const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const qrcode = require('qrcode');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure file uploads for profile pictures
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Setup middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
  secret: 'secure-key-agreement-secret-key-12345',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Provide session to all templates
app.use((req, res, next) => {
  res.locals.session = req.session;
  res.locals.success_msg = req.session.success_msg || null;
  res.locals.error_msg = req.session.error_msg || null;
  delete req.session.success_msg;
  delete req.session.error_msg;
  next();
});

// Cryptography Helpers
const AES_KEY = Buffer.from('ef50a0ef2c3e3a5f', 'utf8'); // 16 bytes key

function encryptAES(text) {
  try {
    const cipher = crypto.createCipheriv('aes-128-ecb', AES_KEY, null);
    let encrypted = cipher.update(text, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    return encrypted;
  } catch (err) {
    console.error('Encryption error:', err);
    return text;
  }
}

function decryptAES(ciphertext) {
  try {
    const decipher = crypto.createDecipheriv('aes-128-ecb', AES_KEY, null);
    let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption error:', err);
    return null;
  }
}

function sha1Hash(text) {
  return crypto.createHash('sha1').update(text).digest('hex');
}

// ------------------- Home Route -------------------
app.get('/', (req, res) => {
  res.render('index', { title: 'Home', activeTab: 'home' });
});

// ------------------- Authentication Routes -------------------
app.get('/login/:role', (req, res) => {
  const role = req.params.role;
  res.render('login', { title: 'Login', activeTab: role, role: role });
});

app.post('/login/:role', (req, res) => {
  const role = req.params.role;
  const { username, password } = req.body;

  if (role === 'csp') {
    db.get('SELECT * FROM cloud WHERE user = ? AND pass = ?', [username, password], (err, row) => {
      if (row) {
        req.session.tempUser = { username: username, role: 'csp', mobile: '9999999999' };
        req.session.success_msg = 'Authentication Successful. Verification required.';
        res.redirect('/otp');
      } else {
        req.session.error_msg = 'Invalid CSP credentials.';
        res.redirect(`/login/${role}`);
      }
    });
  } else if (role === 'kgc') {
    db.get('SELECT * FROM kdc WHERE user = ? AND pass = ?', [username, password], (err, row) => {
      if (row) {
        req.session.tempUser = { username: username, role: 'kgc', mobile: '8888888888' };
        req.session.success_msg = 'Authentication Successful. Verification required.';
        res.redirect('/otp');
      } else {
        req.session.error_msg = 'Invalid KGC credentials.';
        res.redirect(`/login/${role}`);
      }
    });
  } else if (role === 'owner') {
    db.get('SELECT * FROM owner WHERE name = ? AND pass = ?', [username, password], (err, row) => {
      if (row) {
        req.session.tempUser = { id: row.id, username: row.name, role: 'owner', mobile: row.mobile };
        req.session.success_msg = 'Authentication Successful. Verification required.';
        res.redirect('/otp');
      } else {
        req.session.error_msg = 'Invalid Data Owner credentials.';
        res.redirect(`/login/${role}`);
      }
    });
  } else if (role === 'user') {
    db.get('SELECT * FROM user WHERE name = ? AND pass = ?', [username, password], (err, row) => {
      if (row) {
        req.session.tempUser = { id: row.id, username: row.name, role: 'user', mobile: row.mobile };
        req.session.success_msg = 'Authentication Successful. Verification required.';
        res.redirect('/otp');
      } else {
        req.session.error_msg = 'Invalid User credentials.';
        res.redirect(`/login/${role}`);
      }
    });
  } else {
    res.redirect('/');
  }
});

// Registration Routes
app.get('/register/:role', (req, res) => {
  const role = req.params.role;
  res.render('register', { title: 'Register', activeTab: role, role: role });
});

app.post('/register/:role', upload.single('pic'), (req, res) => {
  const role = req.params.role;
  const { username, password, email, mobile, address, dob, gender, location } = req.body;
  const pic = req.file ? req.file.buffer : null;

  const table = role === 'owner' ? 'owner' : 'user';

  db.run(`
    INSERT INTO ${table} (name, pass, email, mobile, addr, dob, gender, location, imagess)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [username, password, email, mobile, address, dob, gender, location, pic], (err) => {
    if (err) {
      console.error(err);
      req.session.error_msg = 'Username already exists or registration failed.';
      res.redirect(`/register/${role}`);
    } else {
      req.session.success_msg = 'Registered successfully. Please log in.';
      res.redirect(`/login/${role}`);
    }
  });
});

// OTP Verification Flow
app.get('/otp', (req, res) => {
  if (!req.session.tempUser) return res.redirect('/');
  res.render('otp', { title: 'OTP Request', activeTab: req.session.tempUser.role });
});

app.post('/otp/send', (req, res) => {
  if (!req.session.tempUser) return res.redirect('/');
  const mobile = req.body.mobile;

  if (req.session.tempUser.mobile !== mobile) {
    req.session.error_msg = 'Mobile number does not match registered details.';
    return res.redirect('/otp');
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  req.session.tempUser.otp = otp;

  // Save OTP in database
  const table = req.session.tempUser.role === 'owner' ? 'owner' : (req.session.tempUser.role === 'user' ? 'user' : null);
  if (table) {
    db.run(`UPDATE ${table} SET otp = ? WHERE mobile = ?`, [otp, mobile]);
  }

  req.session.success_msg = 'Simulated OTP code generated.';
  res.render('otp-verify', { title: 'Verify OTP', activeTab: req.session.tempUser.role, otp: otp, mobile: mobile });
});

app.post('/otp/verify', (req, res) => {
  if (!req.session.tempUser) return res.redirect('/');
  const { otp } = req.body;

  if (req.session.tempUser.otp === otp) {
    req.session.user = req.session.tempUser.username;
    req.session.role = req.session.tempUser.role;
    req.session.userId = req.session.tempUser.id;
    delete req.session.tempUser;

    req.session.success_msg = 'Successfully logged in!';
    if (req.session.role === 'owner') res.redirect('/owner/dashboard');
    else if (req.session.role === 'user') res.redirect('/user/dashboard');
    else if (req.session.role === 'csp') res.redirect('/csp/dashboard');
    else if (req.session.role === 'kgc') res.redirect('/kgc/dashboard');
  } else {
    req.session.error_msg = 'Invalid OTP code. Access denied.';
    res.redirect('/otp');
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ------------------- Data Owner Routes -------------------
function checkOwner(req, res, next) {
  if (req.session && req.session.role === 'owner') next();
  else res.redirect('/login/owner');
}

app.get('/owner/dashboard', checkOwner, (req, res) => {
  db.get('SELECT * FROM owner WHERE name = ?', [req.session.user], (err, owner) => {
    db.get('SELECT COUNT(*) as count FROM ownerfiles WHERE owner = ?', [req.session.user], (err, countRow) => {
      res.render('owner/dashboard', {
        title: 'Owner Dashboard',
        activeTab: 'owner',
        owner: owner,
        fileCount: countRow ? countRow.count : 0
      });
    });
  });
});

app.get('/owner/upload', checkOwner, (req, res) => {
  res.render('owner/upload', { title: 'Upload File', activeTab: 'owner' });
});

app.post('/owner/upload', checkOwner, (req, res) => {
  const { filename, content } = req.body;

  // Encryption performance statistics simulation
  const startTime = Date.now();
  
  // Encrypt content
  const ciphertext = encryptAES(content);
  const encodedFilename = Buffer.from(filename).toString('base64');
  const hash = sha1Hash(content);

  const endTime = Date.now();
  const delay = Math.max(1, endTime - startTime); // minimum 1ms
  const throughput = Math.round((content.length / delay) * 1024);

  res.render('owner/upload-confirm', {
    title: 'Verify Cryptography',
    activeTab: 'owner',
    filename: filename,
    encodedFilename: encodedFilename,
    ciphertext: ciphertext,
    plaintext: content,
    hash: hash,
    delay: delay,
    throughput: throughput
  });
});

app.post('/owner/upload/confirm', checkOwner, (req, res) => {
  const { filename, encodedFilename, ciphertext, plaintext, delay, throughput } = req.body;
  const datetime = new Date().toLocaleString();

  db.run(`
    INSERT INTO ownerfiles (fname, owner, ct, dt)
    VALUES (?, ?, ?, ?)
  `, [filename, req.session.user, plaintext, datetime], (err) => {
    if (err) console.error(err);

    // Save encrypted form to cloudserver table
    const encOwner = Buffer.from(req.session.user).toString('base64');
    db.run(`
      INSERT INTO cloudserver (fname, owner, ct, dt)
      VALUES (?, ?, ?, ?)
    `, [encodedFilename, encOwner, ciphertext, datetime], (err) => {
      if (err) console.error(err);

      // Log transaction
      db.run(`
        INSERT INTO transaction_log (user, fname, task, dt)
        VALUES (?, ?, 'Upload', ?)
      `, [req.session.user, filename, datetime]);

      // Log results
      db.run(`
        INSERT INTO results (fname, tdelay, tpt)
        VALUES (?, ?, ?)
      `, [filename, delay, throughput]);

      req.session.success_msg = 'Data uploaded and encrypted on Cloud Server successfully!';
      res.redirect('/owner/files');
    });
  });
});

app.get('/owner/files', checkOwner, (req, res) => {
  db.all('SELECT * FROM ownerfiles WHERE owner = ?', [req.session.user], (err, rows) => {
    res.render('owner/files', {
      title: 'Uploaded Files',
      activeTab: 'owner',
      files: rows || []
    });
  });
});

app.get('/owner/keys', checkOwner, (req, res) => {
  db.all('SELECT * FROM request WHERE owner = ?', [req.session.user], (err, rows) => {
    res.render('owner/keys', {
      title: 'View Keys',
      activeTab: 'owner',
      requests: rows || []
    });
  });
});

app.get('/owner/update-cipher', checkOwner, (req, res) => {
  const selectedFname = req.query.filename;

  db.all('SELECT * FROM ownerfiles WHERE owner = ?', [req.session.user], (err, files) => {
    if (selectedFname) {
      db.get('SELECT * FROM ownerfiles WHERE owner = ? AND fname = ?', [req.session.user, selectedFname], (err, file) => {
        res.render('owner/update-cipher', {
          title: 'Update Cipher',
          activeTab: 'owner',
          files: files || [],
          selectedFile: file,
          plaintext: file ? file.ct : ''
        });
      });
    } else {
      res.render('owner/update-cipher', {
        title: 'Update Cipher',
        activeTab: 'owner',
        files: files || [],
        selectedFile: null,
        plaintext: ''
      });
    }
  });
});

app.post('/owner/update-cipher', checkOwner, (req, res) => {
  const { filename, content } = req.body;
  const datetime = new Date().toLocaleString();

  // Update original content in ownerfiles
  db.run('UPDATE ownerfiles SET ct = ?, dt = ? WHERE fname = ? AND owner = ?', [content, datetime, filename, req.session.user], (err) => {
    // Encrypt content and update cloudserver
    const ciphertext = encryptAES(content);
    const encodedFilename = Buffer.from(filename).toString('base64');
    const encOwner = Buffer.from(req.session.user).toString('base64');

    db.run('UPDATE cloudserver SET ct = ?, dt = ? WHERE fname = ? AND owner = ?', [ciphertext, datetime, encodedFilename, encOwner], (err) => {
      // Log transaction
      db.run(`
        INSERT INTO transaction_log (user, fname, task, dt)
        VALUES (?, ?, 'Update Cipher', ?)
      `, [req.session.user, filename, datetime]);

      req.session.success_msg = 'Ciphertext updated dynamically on Storage Server!';
      res.redirect('/owner/files');
    });
  });
});

// ------------------- Key Authority / KGC Routes -------------------
function checkKgc(req, res, next) {
  if (req.session && req.session.role === 'kgc') next();
  else res.redirect('/login/kgc');
}

app.get('/kgc/dashboard', checkKgc, (req, res) => {
  const section = req.query.section || 'overview';

  db.all('SELECT * FROM request', (err, requests) => {
    db.all('SELECT * FROM user', (err, users) => {
      db.all('SELECT * FROM attacker', (err, attackers) => {
        db.get('SELECT COUNT(*) as count FROM request WHERE sk = "Requested"', (err, countRow) => {
          res.render('kgc-dashboard', {
            title: 'KGC Main',
            activeTab: 'kgc',
            activeSection: section,
            requests: requests || [],
            users: users || [],
            attackers: attackers || [],
            pendingCount: countRow ? countRow.count : 0,
            attackerCount: attackers ? attackers.length : 0
          });
        });
      });
    });
  });
});

app.post('/kgc/approve/:id', checkKgc, (req, res) => {
  const reqId = req.params.id;

  // Generate a random RSA-like key agreement secret
  const agreementKey = 'SEC-' + crypto.randomBytes(8).toString('hex').toUpperCase();

  db.run('UPDATE request SET sk = ? WHERE id = ?', [agreementKey, reqId], (err) => {
    req.session.success_msg = 'Key Agreement completed and key distributed successfully.';
    res.redirect('/kgc/dashboard?section=keys');
  });
});

// ------------------- End User Routes -------------------
function checkUser(req, res, next) {
  if (req.session && req.session.role === 'user') next();
  else res.redirect('/login/user');
}

app.get('/user/dashboard', checkUser, (req, res) => {
  const section = req.query.section || 'overview';

  db.all('SELECT * FROM cloudserver', (err, dbFiles) => {
    db.all('SELECT * FROM request WHERE user = ?', [req.session.user], (err, userRequests) => {
      // Decode filenames for display
      const files = (dbFiles || []).map(f => {
        return {
          id: f.id,
          fname: Buffer.from(f.fname, 'base64').toString('utf8'),
          owner: Buffer.from(f.owner, 'base64').toString('utf8'),
          dt: f.dt
        };
      });

      res.render('user-dashboard', {
        title: 'User Dashboard',
        activeTab: 'user',
        activeSection: section,
        files: files,
        userRequests: userRequests || []
      });
    });
  });
});

app.post('/user/request-key', checkUser, (req, res) => {
  const { filename, owner } = req.body;

  db.run(`
    INSERT INTO request (user, owner, fname, sk)
    VALUES (?, ?, ?, 'Requested')
  `, [req.session.user, owner, filename], (err) => {
    req.session.success_msg = 'Secret Key requested from KGC successfully!';
    res.redirect('/user/dashboard?section=search');
  });
});

app.get('/user/download', checkUser, (req, res) => {
  const { filename, owner } = req.query;

  // Construct UPI payments url or transaction note for QR Code
  const note = `FileKeyAgreement_${req.session.user}_${filename}`;
  const upiID = 'keyagreement@ybl';
  const qrPayload = `upi://pay?pa=${upiID}&cu=INR&tn=${note}`;

  qrcode.toDataURL(qrPayload, (err, url) => {
    res.render('user-dashboard', {
      title: 'Authorize Download',
      activeTab: 'user',
      activeSection: 'download',
      filename: filename,
      owner: owner,
      qrCodeUrl: url || ''
    });
  });
});

app.post('/user/download', checkUser, (req, res) => {
  const { filename, owner, sk } = req.body;
  const datetime = new Date().toLocaleString();

  db.get('SELECT * FROM request WHERE user = ? AND owner = ? AND fname = ?', [req.session.user, owner, filename], (err, requestRow) => {
    if (requestRow && requestRow.sk === sk) {
      // Key Matches! Successful Download.
      const encodedFilename = Buffer.from(filename).toString('base64');
      const encodedOwner = Buffer.from(owner).toString('base64');

      db.get('SELECT * FROM cloudserver WHERE fname = ? AND owner = ?', [encodedFilename, encodedOwner], (err, fileRow) => {
        if (fileRow) {
          // Decrypt Ciphertext
          const plaintext = decryptAES(fileRow.ct);

          // Log transaction
          db.run(`
            INSERT INTO transaction_log (user, fname, task, dt)
            VALUES (?, ?, 'Download', ?)
          `, [req.session.user, filename, datetime]);

          res.render('user-dashboard', {
            title: 'File Content',
            activeTab: 'user',
            activeSection: 'decrypted',
            filename: filename,
            plaintext: plaintext || 'Error decrypting file contents.'
          });
        } else {
          req.session.error_msg = 'File not found on Cloud Storage Server.';
          res.redirect('/user/dashboard?section=search');
        }
      });
    } else {
      // Key mismatch -> Log Attacker!
      db.run(`
        INSERT INTO attacker (user, fname, sk, dt)
        VALUES (?, ?, ?, ?)
      `, [req.session.user, filename, sk, datetime], (err) => {
        if (err) console.error(err);

        // Log transaction as blocked
        db.run(`
          INSERT INTO transaction_log (user, fname, task, dt)
          VALUES (?, ?, 'Attack Attempt', ?)
        `, [req.session.user, filename, datetime]);

        req.session.error_msg = 'Security Alert: Incorrect Secret Key. Intrusion has been logged by CSP!';
        res.redirect('/user/dashboard?section=search');
      });
    }
  });
});

// ------------------- CSP Routes -------------------
function checkCsp(req, res, next) {
  if (req.session && req.session.role === 'csp') next();
  else res.redirect('/login/csp');
}

app.get('/csp/dashboard', checkCsp, (req, res) => {
  const section = req.query.section || 'overview';

  db.all('SELECT * FROM cloudserver', (err, files) => {
    db.all('SELECT * FROM owner', (err, owners) => {
      db.all('SELECT * FROM user', (err, users) => {
        db.all('SELECT * FROM request', (err, requests) => {
          db.all('SELECT * FROM transaction_log', (err, transactions) => {
            db.all('SELECT * FROM attacker', (err, attackers) => {
              db.all('SELECT * FROM results', (err, results) => {
                // Decode names for display
                const decodedFiles = (files || []).map(f => {
                  return {
                    id: f.id,
                    fname: Buffer.from(f.fname, 'base64').toString('utf8'),
                    owner: Buffer.from(f.owner, 'base64').toString('utf8'),
                    ct: f.ct,
                    dt: f.dt
                  };
                });

                res.render('csp-dashboard', {
                  title: 'CSP Main',
                  activeTab: 'csp',
                  activeSection: section,
                  files: decodedFiles,
                  owners: owners || [],
                  users: users || [],
                  requests: requests || [],
                  transactions: transactions || [],
                  attackers: attackers || [],
                  results: results || [],
                  fileCount: files ? files.length : 0,
                  ownerCount: owners ? owners.length : 0,
                  userCount: users ? users.length : 0,
                  attackerCount: attackers ? attackers.length : 0
                });
              });
            });
          });
        });
      });
    });
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
