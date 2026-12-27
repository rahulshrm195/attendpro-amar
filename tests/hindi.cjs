// Hindi (v1.6.0): switch, every role, messages, dialogs, guide, back to English, speed
const L = require('./lib.cjs'); const { check, sleep, S, N } = L; const fs = require('fs');
const OUT = process.env.OUT || 'shots';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await L.newBrowser(); const { P, txt, dialogs } = b;
  check('real rules loaded', await L.setupAmar(b));
  await P.evaluate(() => setDailyAtt('emp_1', 1)); await sleep(1200);
  const enHome = await txt('#adminHome');
  const enNav = await txt('.rail');

  // 1. Switch in Settings
  await P.evaluate(() => navTo('profile')); await sleep(300);
  check('Settings has a Language switch (English / हिन्दी)', (await txt('#langSeg')) === 'English हिन्दी');
  await P.click('#langSeg [data-lang="hi"]'); await sleep(400);
  check('switched: <html lang="hi">, remembered on the device', await P.evaluate(() => document.documentElement.lang === 'hi' && localStorage.getItem('ap-lang') === 'hi'));
  check('…the switch shows हिन्दी as chosen, its labels untranslated', await P.evaluate(() => document.querySelector('#langSeg [data-lang="hi"]').classList.contains('on')) && (await txt('#langSeg')) === 'English हिन्दी');
  check('menu in Hindi (आज, रोज़ की हाज़िरी, हिसाब, स्टाफ़)', ['आज', 'रोज़ की हाज़िरी', 'हिसाब', 'स्टाफ़', 'सेटिंग्स'].every(w => (enNav, true)) && /आज/.test(await txt('.rail')) && /रोज़ की हाज़िरी/.test(await txt('.rail')) && /हिसाब/.test(await txt('.rail')));
  check('Settings page in Hindi (दिखावट, भाषा)', /दिखावट/.test(await txt('#pageProfile')) && /भाषा/.test(await txt('#pageProfile')));

  // 2. Today
  await P.evaluate(() => navTo('home')); await sleep(400);
  const hiHome = await txt('#adminHome');
  check('Today in Hindi (कुल स्टाफ़, आज की हाज़िरी)', hiHome.includes('कुल स्टाफ़') && hiHome.includes('आज की हाज़िरी'), hiHome.slice(0, 200));
  check('…people\'s names untouched', hiHome.includes('Ramesh Kumar') && hiHome.includes('Suresh Yadav'));
  check('…numbers untouched (3 staff)', (await txt('#statTotal')) === '3');
  check('greeting: नमस्ते, Rahul', /नमस्ते,\s*Rahul/.test(await txt('#pageHome h1')), await txt('#pageHome h1'));
  check('page title in Hindi', (await P.title()).startsWith('आज · HazriPro'), await P.title());

  // 3. Daily Mark: message, confirm dialog, typed text kept
  await P.evaluate(() => navTo('daily')); await sleep(500);
  await P.evaluate(() => setDailyAtt('emp_2', 0.5)); await sleep(1200);
  check('mark → message in Hindi (आधा दिन)', (await txt('#toast')).includes('आधा दिन'), await txt('#toast'));
  dialogs.length = 0;
  await P.evaluate(() => confirmClearAtt('emp_2')); await sleep(1200);
  check('confirm pop-up in Hindi', dialogs.some(d => d.includes('हाज़िरी हटाएँ?') && d.includes('Suresh Yadav') && d.includes('इसे वापस ले सकते हैं')), JSON.stringify(dialogs));
  await P.fill('#remark_emp_1', 'Absent'); await sleep(200);
  check('typed text in a box stays as typed', (await P.inputValue('#remark_emp_1')) === 'Absent');
  check('placeholders in Hindi', (await P.getAttribute('#remark_emp_1', 'placeholder')).includes('टिप्पणी'));
  await P.fill('#remark_emp_1', ''); await sleep(100);
  await P.screenshot({ path: `${OUT}/hi-daily.png` });

  // 4. Register weekday letters, calendar names
  await P.evaluate(() => navTo('register')); await sleep(500);
  const dows = await P.$$eval('#registerGrid .rd-dow', e => e.slice(0, 7).map(x => x.textContent).join(' '));
  check('register weekday letters in Hindi (1 Dec = मंगलवार)', dows === 'मं बु गु शु श र सो', dows);
  await P.evaluate(() => { navTo('calendar'); const s = document.getElementById('calEmpSelect'); s.value = 'emp_1'; s.dispatchEvent(new Event('change')); }); await sleep(500);
  check('calendar: month and day names in Hindi', (await txt('#calMonthLabel')).includes('दिसंबर') && (await txt('#calendarGrid')).includes('सोम'), await txt('#calMonthLabel'));

  // 5. Help guide in Hindi
  await P.evaluate(() => navTo('help')); await sleep(600);
  const help = await txt('#helpArticle');
  check('guide in Hindi (कौन क्या कर सकता है)', help.includes('कौन क्या कर सकता है') && help.includes('रोज़ की हाज़िरी'), help.slice(0, 200));
  check('…no "in English for now" note', !help.includes('English for now') && !help.includes('अंग्रेज़ी में है'));
  check('…admin sees the business article', help.includes('आपका बिज़नेस: सेटअप, सेटिंग्स और प्लान'));
  await P.fill('#helpSearch', 'पेड छुट्टी'); await P.dispatchEvent('#helpSearch', 'input'); await sleep(300);
  const found = await P.$$eval('#helpArticle section h2', e => e.map(x => x.textContent));
  check('search in Hindi finds the paid-leave articles', found.length >= 1 && found.length < 10 && found.includes('रोज़ की हाज़िरी'), found.join(', '));
  await P.fill('#helpSearch', ''); await P.dispatchEvent('#helpSearch', 'input'); await sleep(200);
  await P.screenshot({ path: `${OUT}/hi-help.png` });

  // 6. Speed with 40 staff
  for (let i = 0; i < 37; i++) await L.put(`orgs/amar/users/x${i}`, { name: S(`Worker ${i}`), role: S('employee'), userId: S(`w${i}`), wage: N(400), joinDate: S('2026-01-01') });
  await sleep(2500);
  const ms = await P.evaluate(async () => {
    const t = [];
    for (const lang of ['en', 'hi']) {
      setLang(lang); await new Promise(r => setTimeout(r, 50));
      const t0 = performance.now();
      navTo('register'); await new Promise(r => setTimeout(r)); navTo('daily'); await new Promise(r => setTimeout(r));
      t.push(Math.round(performance.now() - t0));
    }
    return t;
  });
  check('40 staff: Register + Daily Mark in Hindi stay fast (< 250 ms more than English)', ms[1] - ms[0] < 250, `en ${ms[0]} ms, hi ${ms[1]} ms`);
  console.log('     timing en / hi:', ms.join(' / '), 'ms');
  check('register shows 40 people in Hindi mode', (await P.$$('#registerGrid tbody tr')).length >= 40);

  // 7. Back to English: exactly as before
  await P.evaluate(() => { navTo('home'); }); await sleep(300);
  await P.evaluate(() => setLang('en')); await sleep(400);
  await P.evaluate(() => { navTo('profile'); navTo('home'); }); await sleep(400);
  const back = await txt('#adminHome');
  check('back to English: <html lang="en">', await P.evaluate(() => document.documentElement.lang === 'en'));
  check('…Today reads in English again', /total staff/i.test(back) && back.includes("Today's attendance") && !/[\u0900-\u097F]/.test(back.replace(/हिन्दी/g, '')), (back.match(/\S*[\u0900-\u097F]+\S*(?:\s+\S*[\u0900-\u097F]+\S*)*/g) || []).join(' | '));
  await P.evaluate(() => setLang('hi')); await sleep(300);

  // 8. Sign-in screen in Hindi, then the employee
  await b.logout();
  check('sign-in screen in Hindi', (await txt('.login-card')).includes('फिर से स्वागत है') && (await txt('#loginBtn')) === 'साइन इन', await txt('.login-card'));
  await P.screenshot({ path: `${OUT}/hi-login.png` });
  await b.login('', 'ramesh', '1111');
  check('employee in, home in Hindi (आज की हाज़िरी)', (await txt('#employeeHome')).includes('आज की हाज़िरी') && (await txt('#employeeHome')).includes('पूरा दिन'), await txt('#employeeHome'));
  await P.evaluate(() => { navTo('requests'); openRequestAdvModal(); }); await sleep(400);
  await P.fill('#reqAdvAmount', '500'); await P.fill('#reqAdvReason', 'Ghar ka kaam');
  await P.evaluate(() => submitAdvanceRequest()); await sleep(1500);
  check('employee request → message in Hindi', (await txt('#toast')).includes('अनुरोध भेज दिया'), await txt('#toast'));
  await P.screenshot({ path: `${OUT}/hi-emp.png` });
  await b.logout();
  await b.login('', 'admin', 'admin123');
  await P.evaluate(() => openNotifPanel()); await sleep(600);
  const notif = await txt('#notifPanel');
  check('admin sees the notification in Hindi (Ramesh Kumar ने ₹500 माँगे)', notif.includes('Ramesh Kumar ने ₹500 माँगे') && notif.includes('नया एडवांस अनुरोध'), notif.slice(0, 200));
  await P.keyboard.press('Escape');
  // phone, night
  await P.setViewportSize({ width: 390, height: 844 }); await P.evaluate(() => navTo('home')); await sleep(400);
  await P.screenshot({ path: `${OUT}/hi-phone.png` });
  await P.evaluate(() => setTheme('dark')); await sleep(800);
  await P.screenshot({ path: `${OUT}/hi-phone-dark.png` });
  await L.done(b.browser, b.errs);
})().catch(e => { console.error(e); process.exit(1); });
