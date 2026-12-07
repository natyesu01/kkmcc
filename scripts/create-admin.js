'use strict';
/* Usage: node scripts/create-admin.js <username>   (asks for a password of 12+ characters) */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const bcrypt = require('bcryptjs');
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
fs.mkdirSync(DATA, { recursive: true });
const user = process.argv[2];
if (!/^[a-z0-9._-]{3,30}$/.test(user || '')) {
  console.log('Usage: node scripts/create-admin.js <username>  (3-30 characters: a-z 0-9 . _ -)');
  process.exit(1);
}
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let muted = false;
rl._writeToOutput = (s) => { if (!muted) rl.output.write(s); };
const ask = (q) => new Promise((resolve) => {
  rl.output.write(q); muted = true;
  rl.question('', (a) => { muted = false; rl.output.write('\n'); resolve(a); });
});
(async () => {
  let pw = process.env.ADMIN_PASSWORD;
  if (!pw) {
    pw = await ask('Password (12+ characters): ');
    if (pw !== (await ask('Repeat password: '))) { console.log('Passwords do not match.'); process.exit(1); }
  }
  if (pw.length < 12) { console.log('Password must be at least 12 characters.'); process.exit(1); }
  const f = path.join(DATA, 'users.json');
  let users = [];
  try { users = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* first account */ }
  users = users.filter((u) => u.username !== user).concat({ username: user, hash: bcrypt.hashSync(pw, 12) });
  fs.writeFileSync(f, JSON.stringify(users, null, 2), { mode: 0o600 });
  console.log('Saved account: ' + user);
  process.exit(0);
})();
