// Shared test helpers (see tests/README.md): emulator REST, browser with the Firebase SDK served locally, sign-in
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FS = 'http://127.0.0.1:8085/v1/projects/demo-attendpro/databases/(default)/documents';
const H = { 'Content-Type': 'application/json', Authorization: 'Bearer owner' };
const S = v => ({ stringValue: v }), N = v => ({ doubleValue: v }), B = v => ({ booleanValue: v });
const put = (p, fields) => fetch(`${FS}/${p}`, { method: 'PATCH', headers: H, body: JSON.stringify({ fields }) });
const patch = (p, fields) => fetch(`${FS}/${p}?${Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&')}`, { method: 'PATCH', headers: H, body: JSON.stringify({ fields }) });
const getJ = async p => (await fetch(`${FS}/${p}`, { headers: H })).json();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const setRules = async file => (await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-attendpro:securityRules', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: fs.readFileSync(path.join(__dirname, file === 'firestore.rules' ? '../firestore.rules' : file), 'utf8') }] } }) })).ok;
let pass = 0, fail = 0;
const check = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const done = async (browser, errs) => {
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close(); process.exit(fail ? 1 : 0);
};

// The usual team (before the SaaS: top level, passwords in users → the app secures them)
async function seedTeam() {
  await put('users/admin', { name: S('Rahul'), role: S('admin'), userId: S('admin'), password: S('admin123'), wage: N(0), joinDate: S('2026-01-01') });
  await put('users/emp_1', { name: S('Ramesh Kumar'), role: S('employee'), userId: S('ramesh'), password: S('1111'), wage: N(500), joinDate: S('2026-01-01'), phone: S('9800000001') });
  await put('users/emp_2', { name: S('Suresh Yadav'), role: S('employee'), userId: S('suresh'), password: S('2222'), wage: N(600), joinDate: S('2026-02-01'), phone: S('9800000002') });
  await put('users/emp_m', { name: S('Mohan Manager'), role: S('manager'), userId: S('mohan'), password: S('3333'), wage: N(700), joinDate: S('2026-01-01') });
}

async function newBrowser({ width = 1440, height = 900, time = '2026-12-15T13:20:00+05:30', storage } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, timezoneId: 'Asia/Kolkata', storageState: storage });
  await ctx.route(/gstatic\.com\/firebasejs\/[^/]+\/(firebase-[a-z-]+\.js)$/, (route, req) => {
    const f = req.url().match(/(firebase-[a-z-]+\.js)$/)[1];
    route.fulfill({ body: fs.readFileSync(path.join(__dirname, 'node_modules/firebase', f), 'utf8'), contentType: 'application/javascript' });
  });
  await ctx.route(/fonts\.googleapis|fonts\.gstatic|cdnjs/, r => r.abort());
  const P = await ctx.newPage(); const errs = [], dialogs = [];
  P.on('pageerror', e => errs.push(e.message));
  P.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  if (time) { await P.clock.install({ time: new Date(time) }); await P.clock.resume(); }
  await P.goto('http://127.0.0.1:8099/');
  await P.waitForFunction(() => !document.getElementById('loginBtn').disabled, null, { timeout: 20000 });
  const inApp = () => P.evaluate(() => document.getElementById('appScreen').classList.contains('active'));
  async function login(code, id, pw) {
    await P.fill('#loginBiz', code); await P.fill('#loginId', id); await P.fill('#loginPass', pw); await P.keyboard.press('Enter');
    await P.waitForFunction(() => document.getElementById('appScreen').classList.contains('active') || ((document.getElementById('loginError').textContent || '').length > 3 && getComputedStyle(document.getElementById('loginError')).display !== 'none'), null, { timeout: 30000 });
    await sleep(1200);
  }
  const logout = async () => { await P.evaluate(() => doLogout()); await sleep(500); };
  const txt = s => P.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || '', s);
  return { browser, ctx, P, errs, dialogs, inApp, login, logout, txt };
}

// Admin signs in once (data moves into orgs/amar, logins secured), then the real rules go live
async function setupAmar(b) {
  await seedTeam();
  await b.login('', 'admin', 'admin123');
  await b.P.evaluate(() => migrateAllAccounts()); await sleep(3000);
  const ok = await setRules('firestore.rules');
  await b.P.reload();
  await b.P.waitForFunction(() => document.getElementById('appScreen').classList.contains('active'), null, { timeout: 30000 }); await sleep(1500);
  return ok;
}

module.exports = { FS, S, N, B, put, patch, getJ, sleep, setRules, check, done, seedTeam, newBrowser, setupAmar };
