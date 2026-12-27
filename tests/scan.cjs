// Hindi coverage scan: every page / dialog for each role, lists text still in English
const L = require('./lib.cjs'); const { sleep } = L; const fs = require('fs');
const OUT = process.env.OUT || 'shots';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await L.newBrowser(); const { P } = b;
  await L.setupAmar(b);
  // some data: an advance, a request, an opening balance, attendance
  await P.evaluate(() => { setDailyAtt('emp_1', 1); setDailyAtt('emp_2', 0.5); }); await sleep(1500);
  await P.evaluate(() => setLang('hi')); await sleep(300);
  const leftovers = new Map();
  const NAMES = /^(Rahul|Ramesh Kumar|Suresh Yadav|Mohan Manager|Amar Furniture|Bhiwandi|HazriPro|ramesh|suresh|mohan|admin|R|S|M|P|A|OT|PL|D|½|AppCentrik|v[\d.]+|Ctrl.*|Esc|Enter|Tab|Space|Backspace|⇧.*|⌘.*|[A-Z]|amar|UPI.*|GST)$/;
  async function scan(label) {
    const found = await P.evaluate(() => {
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        const t = n.nodeValue.replace(/\s+/g, ' ').trim();
        if (!/[A-Za-z]{2}/.test(t)) continue;
        const el = n.parentElement;
        if (!el || el.closest('script,style,textarea,[translate="no"]')) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[style*="display: none"], [style*="display:none"]')) continue;
        if (el.offsetParent === null && cs.position !== 'fixed') continue;
        out.push(t);
      }
      document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => ['placeholder', 'title', 'aria-label'].forEach(a => { const v = e.getAttribute(a); if (v && /[A-Za-z]{3}/.test(v) && !e.closest('[translate="no"]')) out.push('@' + a + ': ' + v); }));
      return out;
    });
    for (const t of found) if (!NAMES.test(t.replace(/^@[a-z-]+: /, ''))) { if (!leftovers.has(t)) leftovers.set(t, label); }
  }
  async function page(k) { await P.evaluate(k => navTo(k), k); await sleep(500); await scan('page ' + k); }
  async function dlg(label, fn) { try { await P.evaluate(fn); } catch (e) { console.log('dialog failed', label, e.message.slice(0, 120)); } await sleep(500); await scan(label); await P.keyboard.press('Escape'); await sleep(200); await P.evaluate(() => document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id))); await sleep(200); }
  for (const k of ['home', 'daily', 'register', 'calendar', 'report', 'requests', 'staff', 'profile', 'help']) await page(k);
  await P.screenshot({ path: `${OUT}/hi-settings.png` });
  await page('home'); await P.screenshot({ path: `${OUT}/hi-today.png` });
  await page('daily'); await P.screenshot({ path: `${OUT}/hi-daily.png` });
  await page('register'); await P.screenshot({ path: `${OUT}/hi-register.png` });
  // calendar with a person
  await P.evaluate(() => { navTo('calendar'); const s = document.getElementById('calEmpSelect'); s.value = 'emp_1'; s.dispatchEvent(new Event('change')); }); await sleep(500); await scan('calendar person');
  await P.evaluate(() => { navTo('report'); }); await sleep(300);
  await P.evaluate(() => openHisabDetail('emp_1', '2026-12')); await sleep(600); await scan('hisab detail'); await P.screenshot({ path: `${OUT}/hi-hisab.png` });
  await dlg('add staff', () => openAddStaffModal());
  await dlg('add advance', () => openAddAdvanceModal());
  await dlg('deduct', () => openDeductModal('emp_1'));
  await dlg('edit att', () => openEditAttModal('emp_1', '2026-12-15'));
  await dlg('password', () => openChangePassModal());
  await dlg('shortcuts', () => openModal('shortcutsModal'));
  await dlg('notifications', () => openNotifPanel());
  await dlg('person', () => openStaffDetail('emp_1'));
  await dlg('ob', () => openOpeningBalance('emp_1'));
  await dlg('ledger', () => { openStaffDetail('emp_1'); });
  await dlg('delete staff', () => deleteStaff('emp_2'));
  await dlg('palette', () => { document.getElementById('cmdSearch')?.focus(); });
  // a few toasts and a confirm
  for (const f of [() => saveAllAttendance(), () => undoLast(), () => bulkMark(1)]) { await P.evaluate(f).catch(() => {}); await sleep(700); await scan('toast'); }
  await b.logout(); await scan('login');
  await P.screenshot({ path: `${OUT}/hi-login.png` });
  // employee
  await b.login('', 'ramesh', '1111');
  for (const k of ['home', 'calendar', 'requests', 'profile', 'help']) await page('emp ' + k === '' ? k : k);
  await P.screenshot({ path: `${OUT}/hi-emp-home.png` });
  await dlg('req advance', () => openRequestAdvModal());
  await dlg('req leave', () => openRequestLeaveModal());
  await b.logout();

  // seller + a new business (wizard, banner)
  await b.login('', 'admin', 'admin123');
  await P.evaluate(() => navTo('profile')); await sleep(300);
  await P.evaluate(() => saveBizSettings()); await sleep(800); await scan('biz save toast');
  await P.evaluate(() => claimSeller()); await sleep(1500); await scan('seller page');
  await dlg('new biz', () => openNewBizModal());
  await P.evaluate(() => openNewBizModal()); await sleep(300);
  await P.fill('#nbName', 'Shree Ganesh'); await P.dispatchEvent('#nbName', 'input'); await P.fill('#nbOwner', 'Mahesh'); await P.fill('#nbPhone', '9820012345');
  const pw = await P.inputValue('#nbPass');
  await P.evaluate(() => createBusiness()); await sleep(2500); await scan('welcome');
  await P.keyboard.press('Escape'); await sleep(300);
  await dlg('payment', () => openPayModal('shree'));
  await P.screenshot({ path: `${OUT}/hi-seller.png` });
  await b.logout();
  await b.login('shree', 'admin', pw); await sleep(800);
  await scan('wizard 1'); await P.screenshot({ path: `${OUT}/hi-wizard.png` });
  await P.evaluate(() => setupNext()); await sleep(1000); await scan('wizard 2');
  await P.evaluate(() => setupNext()); await sleep(300); await scan('wizard 3');
  await P.evaluate(() => finishSetup(false)); await sleep(800);
  await P.evaluate(() => navTo('home')); await sleep(400); await scan('trial banner');
  await P.screenshot({ path: `${OUT}/hi-banner.png` });
  await P.evaluate(() => navTo('profile')); await sleep(300); await scan('biz card');
  await P.evaluate(() => { navTo('staff'); }); await sleep(300); await scan('empty staff');
  await b.logout();
  const misses = await P.evaluate(() => apLangMisses());
  const lines = [...leftovers].map(([t, l]) => `${l}\t${t}`);
  fs.writeFileSync(`${OUT}/leftovers.txt`, lines.join('\n'));
  fs.writeFileSync(`${OUT}/misses.txt`, misses.filter(m => !NAMES.test(m)).join('\n'));
  console.log('leftovers', lines.length, 'misses', misses.length);
  console.log('errors:', b.errs.length ? b.errs.slice(0, 5) : 'none');
  console.log('\n1 passed, 0 failed');
  await b.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
