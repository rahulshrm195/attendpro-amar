// Core flows in English under the real rules (harness check + regression for wide changes)
const L = require('./lib.cjs'); const { check, sleep, getJ } = L;
(async () => {
  const b = await L.newBrowser(); const { P, txt } = b;
  check('real rules loaded', await L.setupAmar(b));
  check('admin in, 3 staff', await b.inApp() && (await txt('#statTotal')) === '3', await txt('#statTotal'));
  check('Today greets the admin', (await txt('#welcomeName')) === 'Rahul');
  // Daily Mark
  await P.evaluate(() => navTo('daily')); await sleep(500);
  check('Daily Mark lists 3 people', (await P.$$('#dailyAttList .admin-att-row')).length === 3);
  await P.evaluate(() => setDailyAtt('emp_1', 1)); await sleep(1200);
  const a1 = (await getJ('orgs/amar/attendance/emp_1')).fields || {};
  check('mark Ramesh full day → saved', a1['2026-12-15']?.integerValue === '1' || a1['2026-12-15']?.doubleValue === 1, JSON.stringify(a1));
  await P.evaluate(() => bulkMark(0.5)); await sleep(1500);
  const a2 = (await getJ('orgs/amar/attendance/emp_2')).fields || {};
  check('mark everyone not marked → Suresh half', a2['2026-12-15']?.doubleValue === 0.5, JSON.stringify(a2));
  check('Ramesh stays full', ((await getJ('orgs/amar/attendance/emp_1')).fields || {})['2026-12-15']?.integerValue === '1');
  // Register, calendar, Hisab, staff, requests, settings render
  for (const [k, sel] of [['register', '#registerGrid'], ['report', '#pageAttendance'], ['staff', '#staffList'], ['requests', '#pageRequests'], ['profile', '#pageProfile'], ['help', '#pageHelp']]) {
    await P.evaluate(k => navTo(k), k); await sleep(400);
    check(`page "${k}" shows`, (await txt(sel)).length > 10);
  }
  check('register shows P and ½', /P/.test(await txt('#registerGrid')) && (await txt('#registerGrid')).includes('½'));
  await b.logout();
  // Employee
  await b.login('', 'ramesh', '1111');
  check('employee in, own home', await b.inApp() && await P.evaluate(() => document.body.classList.contains('role-emp')));
  check('employee sees today is marked (Full day)', /full day/i.test(await txt('#alreadyMarkedCard')), await txt('#employeeHome'));
  await P.evaluate(() => navTo('calendar')); await sleep(400);
  check('employee calendar shows', (await txt('#empCalendarGrid')).length > 10);
  await b.logout();
  await b.login('', 'mohan', '3333');
  check('manager in', await b.inApp() && (await txt('#statTotal')) === '3');
  await L.done(b.browser, b.errs);
})().catch(e => { console.error(e); process.exit(1); });
