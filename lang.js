// ══════════════════════════════════════════
// HazriPro — language (v1.6.0)
// The app is written in English. When a person picks हिन्दी (Settings → Language, or the switch on the sign-in
// screen; remembered per device in localStorage ap-lang) everything on screen is shown in Hindi:
//   • every text node, and the placeholder / title / aria-label of every element, is looked up in HI
//     (exact English text → Hindi; leading emoji / punctuation are kept), then in HI_RX (patterns for text
//     with numbers or names), then split on " · " / " — " and looked up part by part, then date words.
//   • a MutationObserver does the same for everything the app draws later (lists, toasts, dialogs), before
//     the screen is painted. confirm() / alert() messages are translated line by line.
//   • anything not found stays in English, so a new feature never breaks — add its text to HI.
//   • never translated: <script>/<style>/<textarea>, and anything inside translate="no" / .notranslate
//     (use it for people's own text when it could look like an app word).
//   • a short or ambiguous text can name its key: data-tk="key" on the parent element (e.g. weekday letters).
// window.T(s) translates a string for code; window.setLang('hi' | 'en'); window.apLang(); window.apLangMisses().
// ══════════════════════════════════════════
(function () {
  var LANG = 'en';
  try { LANG = localStorage.getItem('ap-lang') === 'hi' ? 'hi' : 'en'; } catch (e) {}
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var SKIP = 'script,style,[translate="no"],.notranslate';   // nothing inside is translated
  var NOTEXT = 'textarea';                                    // its text is what the person typed; placeholder still is
  var ORIG = new WeakMap(), SHOWN = new WeakMap(), AREC = new WeakMap();
  var memo = new Map(), MISS = new Set();
  var LETTER = /[A-Za-z]/;

  // ── Looking a string up ─────────────────────
  function dateWords(s) {
    var words = s.match(/[A-Za-z]+/g); if (!words) return null;
    for (var i = 0; i < words.length; i++) if (!(words[i] in HI_DATE)) return null;
    return s.replace(/[A-Za-z]+/g, function (w) { return HI_DATE[w]; });
  }
  function exact(s) { return Object.prototype.hasOwnProperty.call(HI, s) ? HI[s] : null; }
  function pattern(s) {
    for (var i = 0; i < HI_RX.length; i++) {
      var r = HI_RX[i], m = s.match(r[0]);
      if (m) return typeof r[1] === 'function' ? r[1].apply(null, m) : s.replace(r[0], r[1]);
    }
    return null;
  }
  function split(s) {
    var seps = [' · ', ' — ', ' – '];
    for (var j = 0; j < seps.length; j++) {
      if (s.indexOf(seps[j]) > 0) {
        var parts = s.split(seps[j]), out = parts.map(tr), changed = out.some(function (p, k) { return p !== parts[k]; });
        if (changed) return out.join(seps[j]);
      }
    }
    return null;
  }
  // Exact phrase first (as shown, then without the emoji / punctuation around it), then patterns, then part by part
  function look(body) {
    var p = body.match(/^([^A-Za-z0-9(]*)([\s\S]*?)([^A-Za-z0-9)]*)$/), pre = '', mid = body, post = '', r;
    if (p && (p[1] || p[3]) && p[2]) { pre = p[1]; mid = p[2]; post = p[3]; }
    var wrap = function (x) { return x === null ? null : pre + x + post; };
    if ((r = exact(body)) !== null) return r;
    if (mid !== body && (r = exact(mid)) !== null) return wrap(r);
    if ((r = pattern(body)) !== null) return r;
    if (mid !== body && (r = pattern(mid)) !== null) return wrap(r);
    if ((r = split(mid)) !== null) return wrap(r);
    return wrap(dateWords(mid));
  }
  // Translate one string; keeps leading / trailing spaces
  function tr(s) {
    if (LANG !== 'hi' || !s || !LETTER.test(s)) return s;
    if (memo.has(s)) return memo.get(s);
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), body = m[2].replace(/\s+/g, ' '), out = look(body);
    if (out === null) { out = body; if (MISS.size < 5000) MISS.add(body); }
    out = m[1] + out + m[3];
    if (memo.size > 20000) memo.clear();
    memo.set(s, out);
    return out;
  }
  function trLines(s) { return LANG === 'hi' ? String(s).split('\n').map(tr).join('\n') : s; }

  // ── Applying it to the page ─────────────────
  function skipped(el) { return !el || (el.closest && el.closest(SKIP)); }
  // checked = reached by walk(), which already left out skipped parts
  function textNode(n, again, checked) {
    var cur = n.nodeValue, orig;
    if (SHOWN.get(n) === cur) { if (!again) return; orig = ORIG.get(n); } else orig = cur;
    var el = n.parentElement;
    if (!el || (!checked && (skipped(el) || el.closest(NOTEXT)))) return;
    if (!LETTER.test(orig) && !SHOWN.has(n)) return;   // numbers, symbols
    var out = orig;
    if (LANG === 'hi') {
      var key = el.getAttribute && el.getAttribute('data-tk');
      out = key && Object.prototype.hasOwnProperty.call(HI, key) ? HI[key] : tr(orig);
    }
    ORIG.set(n, orig); SHOWN.set(n, out);
    if (out !== cur) n.nodeValue = out;
  }
  function attrs(el, again) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute(a)) continue;
      var cur = el.getAttribute(a), rec = AREC.get(el) || {}, r = rec[a], orig;
      if (r && r[1] === cur) { if (!again) continue; orig = r[0]; } else orig = cur;
      var out = LANG === 'hi' ? tr(orig) : orig;
      rec[a] = [orig, out]; AREC.set(el, rec);
      if (out !== cur) el.setAttribute(a, out);
    }
  }
  function walk(root, again) {
    if (root.nodeType === 3) { textNode(root, again); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) { if (skipped(root)) return; attrs(root, again); }
    if (root.nodeType === 1 && root.closest(NOTEXT)) { attrs(root, again); return; }
    var w = document.createTreeWalker(root, 5, { acceptNode: function (n) {
      if (n.nodeType === 3) return n.parentNode.nodeName === 'TEXTAREA' ? 2 : 1;
      return n.matches(SKIP) ? 2 : 1;   // 2 = leave out the whole subtree
    } });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n, again, true); else attrs(n, again); }
  }
  var mo = new MutationObserver(function (list) {
    if (LANG !== 'hi') return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') textNode(m.target);
      else if (m.type === 'attributes') { if (!skipped(m.target)) attrs(m.target); }
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  });
  function start() {
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function mark() {
    document.documentElement.setAttribute('lang', LANG);
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lang') === LANG); });
  }

  window.T = tr;
  window.apLang = function () { return LANG; };
  window.apLangMisses = function () { return Array.from(MISS); };
  window.setLang = function (v) {
    LANG = v === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('ap-lang', LANG); } catch (e) {}
    memo.clear();
    walk(document.documentElement, true);
    mark();
    try { window.dispatchEvent(new Event('ap-lang')); } catch (e) {}
  };
  // Native dialogs
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var orig = window[f]; if (!orig) return;
    window[f] = function (msg) { var a = Array.prototype.slice.call(arguments); a[0] = trLines(msg == null ? '' : msg); return orig.apply(window, a); };
  });
  start();   // from the <head>: what the parser adds is translated before it is painted
  document.addEventListener('DOMContentLoaded', function () { mark(); if (LANG === 'hi') walk(document.documentElement, true); });
  if (LANG === 'hi') document.documentElement.setAttribute('lang', 'hi');
})();

// ══════════════════════════════════════════
// Hindi words for dates (calendar headings, the clock, "Tuesday, 15 December 2026")
// ══════════════════════════════════════════
var HI_DATE = {
  Sunday: 'रविवार', Monday: 'सोमवार', Tuesday: 'मंगलवार', Wednesday: 'बुधवार', Thursday: 'गुरुवार', Friday: 'शुक्रवार', Saturday: 'शनिवार',
  Sun: 'रवि', Mon: 'सोम', Tue: 'मंगल', Wed: 'बुध', Thu: 'गुरु', Fri: 'शुक्र', Sat: 'शनि',
  January: 'जनवरी', February: 'फ़रवरी', March: 'मार्च', April: 'अप्रैल', May: 'मई', June: 'जून', July: 'जुलाई',
  August: 'अगस्त', September: 'सितंबर', October: 'अक्टूबर', November: 'नवंबर', December: 'दिसंबर',
  Jan: 'जन', Feb: 'फ़र', Mar: 'मार्च', Apr: 'अप्रै', Jun: 'जून', Jul: 'जुला', Aug: 'अग', Sep: 'सित', Sept: 'सित', Oct: 'अक्टू', Nov: 'नव', Dec: 'दिस',
  am: 'am', pm: 'pm', AM: 'AM', PM: 'PM'
};

// ══════════════════════════════════════════
// Hindi — exact English text (as it appears on screen, without leading emoji / trailing punctuation) → Hindi.
// Keep words people actually say (एडवांस, स्टाफ़, पासवर्ड, PDF, OT). Keys, codes and names stay as they are.
// ══════════════════════════════════════════
var HI = {
  // ── Sign in ──
  'Welcome back': 'फिर से स्वागत है',
  'Sign in with your business code, User ID and password': 'अपने बिज़नेस कोड, यूज़र आईडी और पासवर्ड से साइन इन करें',
  'Business code': 'बिज़नेस कोड', 'User ID': 'यूज़र आईडी', 'Password': 'पासवर्ड',
  'Loading': 'लोड हो रहा है', 'Sign In': 'साइन इन', 'Signing in': 'साइन इन हो रहा है',
  'Invalid user ID or password': 'यूज़र आईडी या पासवर्ड ग़लत है',
  'Invalid business code, user ID or password': 'बिज़नेस कोड, यूज़र आईडी या पासवर्ड ग़लत है',
  'Please enter your user ID and password': 'अपनी यूज़र आईडी और पासवर्ड डालें',
  'Too many attempts. Please wait a few minutes and try again.': 'बहुत बार कोशिश हुई। कुछ मिनट रुककर फिर कोशिश करें।',
  'No internet connection. Please check and try again.': 'इंटरनेट नहीं है। जाँचकर फिर कोशिश करें।',
  'Login failed. Please try again.': 'लॉगिन नहीं हुआ। फिर कोशिश करें।',
  'This login is not linked to a staff record. Please contact admin.': 'यह लॉगिन किसी स्टाफ़ रिकॉर्ड से जुड़ा नहीं है। एडमिन से बात करें।',
  'Your account has been deactivated. Please contact admin.': 'आपका खाता बंद कर दिया गया है। एडमिन से बात करें।',
  'Staff record not found. Please contact admin.': 'स्टाफ़ रिकॉर्ड नहीं मिला। एडमिन से बात करें।',
  'Could not load data. Check your internet and try again.': 'डेटा लोड नहीं हुआ। इंटरनेट जाँचकर फिर कोशिश करें।',
  'Your session has ended. Please log in again.': 'आपका सत्र ख़त्म हो गया। फिर से लॉग इन करें।',
  'This login has been removed. Please contact admin.': 'यह लॉगिन हटा दिया गया है। एडमिन से बात करें।',
  'Your role was changed — please log in again.': 'आपकी भूमिका बदल दी गई — फिर से लॉग इन करें।',
  'This business account is paused. Please contact your admin.': 'इस बिज़नेस का खाता रोका गया है। अपने एडमिन से बात करें।',
  'Moving your data into its own business space… This takes a minute — please keep the app open.': 'आपका डेटा उसकी अपनी बिज़नेस जगह में ले जाया जा रहा है… एक मिनट लगेगा — ऐप खुला रखें।',
  'Your admin is moving the data into its own business space. This takes a minute…': 'आपके एडमिन डेटा को उसकी अपनी बिज़नेस जगह में ले जा रहे हैं। एक मिनट लगेगा…',
  'e.g. shree — from your welcome message': 'जैसे shree — आपके स्वागत संदेश में', 'Your password': 'आपका पासवर्ड',
  'Language': 'भाषा', 'Choose the language for this device': 'इस डिवाइस की भाषा चुनें',

  // ── Menu, top bar ──
  'Live': 'लाइव', 'Daily': 'रोज़ का काम', 'Today': 'आज', 'today': 'आज', 'Daily Mark': 'रोज़ की हाज़िरी', 'Register': 'रजिस्टर',
  'Calendar': 'कैलेंडर', 'Requests': 'अनुरोध', 'Month end': 'महीने का अंत', 'Hisab': 'हिसाब', 'Add advance': 'एडवांस जोड़ें',
  'Setup': 'सेटअप', 'Staff': 'स्टाफ़', 'Settings': 'सेटिंग्स', 'Help & guide': 'मदद और गाइड', 'Seller': 'सेलर',
  'Seller dashboard': 'सेलर डैशबोर्ड', 'Attendance': 'हाज़िरी', 'Mark attendance': 'हाज़िरी लगाएँ', 'More': 'और',
  'Administrator': 'एडमिन', 'Admin': 'एडमिन', 'admin': 'एडमिन', 'Manager': 'मैनेजर', 'manager': 'मैनेजर', 'Employee': 'कर्मचारी', 'employee': 'कर्मचारी',
  'Advance': 'एडवांस', 'advance': 'एडवांस', 'add advance': 'एडवांस जोड़ें', 'Main menu': 'मुख्य मेनू', 'Open menu': 'मेनू खोलें',
  'Search staff or jump to…': 'स्टाफ़ ढूँढें या किसी पेज पर जाएँ…', 'Switch light / dark': 'लाइट / डार्क बदलें',
  'Notifications': 'सूचनाएँ', 'No notifications': 'कोई सूचना नहीं', 'New': 'नया', 'Undo': 'वापस लें', 'Go to': 'यहाँ जाएँ',
  'No staff yet': 'अभी कोई स्टाफ़ नहीं', 'No one with that name': 'इस नाम का कोई नहीं', 'No matches': 'कुछ नहीं मिला',
  'add advance for a person': 'किसी व्यक्ति का एडवांस जोड़ें', 'letter +': 'अक्षर +', 'go to a page': 'किसी पेज पर जाएँ',
  'New version': 'नया वर्ज़न', 'is ready': 'तैयार है', 'Update now': 'अभी अपडेट करें', 'Updating': 'अपडेट हो रहा है',
  'Updates as soon as you finish what you are doing': 'आपका काम पूरा होते ही अपडेट होगा',

  // ── Greeting (Good <morning>, name) ──
  'Good': '', 'morning': 'सुप्रभात', 'afternoon': 'नमस्ते', 'evening': 'शुभ संध्या', 'day': 'दिन',

  // ── Today (admin / manager) ──
  'Total staff': 'कुल स्टाफ़', 'active today': 'आज सक्रिय', 'Present today': 'आज हाज़िर', 'Absent': 'ग़ैरहाज़िर',
  'not marked': 'हाज़िरी नहीं लगी', 'Pending requests': 'बाक़ी अनुरोध', 'advance & leave': 'एडवांस और छुट्टी',
  'Advances this month': 'इस महीने के एडवांस', "Today's attendance": 'आज की हाज़िरी', 'Open Daily Mark': 'रोज़ की हाज़िरी खोलें',
  'Status': 'स्थिति', 'Remark': 'टिप्पणी', 'All requests': 'सभी अनुरोध', 'This month': 'यह महीना', 'Mark': 'लगाएँ',
  'Total advances today': 'आज के कुल एडवांस', 'Nothing waiting': 'कुछ बाक़ी नहीं',
  'New advance and leave requests show up here': 'नए एडवांस और छुट्टी के अनुरोध यहाँ दिखेंगे',
  'Days worked (all staff)': 'काम के दिन (सारा स्टाफ़)', 'Wages earned': 'कमाई गई मज़दूरी', 'Advances given': 'दिए गए एडवांस',
  'Salary paid (settlements)': 'दी गई तनख़्वाह (भुगतान)', 'Open Hisab': 'हिसाब खोलें', 'No staff added yet': 'अभी कोई स्टाफ़ नहीं जोड़ा',
  'Go to Staff to add employees': 'कर्मचारी जोड़ने के लिए स्टाफ़ पेज पर जाएँ', 'No staff for this month': 'इस महीने कोई स्टाफ़ नहीं',
  'entries': 'एंट्री', 'entry': 'एंट्री', 'No staff': 'कोई स्टाफ़ नहीं', 'Clear today\'s attendance': 'आज की हाज़िरी हटाएँ',
  'Present': 'हाज़िर', 'present today': 'आज हाज़िर', 'No staff added': 'कोई स्टाफ़ नहीं जोड़ा',

  // ── Attendance values ──
  'Full day': 'पूरा दिन', 'Full Day': 'पूरा दिन', 'Half day': 'आधा दिन', 'Half Day': 'आधा दिन', 'Overtime': 'ओवरटाइम',
  'Double': 'डबल', 'Full': 'पूरा', 'Half': 'आधा', 'Paid leave': 'पेड छुट्टी', 'paid leave': 'पेड छुट्टी',
  'Not marked': 'नहीं लगी', 'Not Marked': 'नहीं लगी', 'Overtime 1.5': 'ओवरटाइम 1.5', 'Overtime (1.5)': 'ओवरटाइम (1.5)', 'Double (2)': 'डबल (2)',
  'Absent / holiday': 'ग़ैरहाज़िर / छुट्टी', 'Unmarked': 'नहीं लगी', 'Leave': 'छुट्टी', 'Inactive': 'निष्क्रिय', '(Inactive)': '(निष्क्रिय)',
  'Weekly off': 'साप्ताहिक छुट्टी',

  // ── Employee home ──
  "Mark today's attendance": 'आज की हाज़िरी लगाएँ',
  'Select your attendance for today — you can mark it once, before': 'आज की अपनी हाज़िरी चुनें — दिन में एक बार लगा सकते हैं, आख़िरी समय:',
  'Confirm attendance': 'हाज़िरी पक्की करें', 'Attendance window closed': 'हाज़िरी का समय ख़त्म',
  'Attendance can only be marked before': 'हाज़िरी सिर्फ़ इस समय से पहले लग सकती है:',
  'Please contact admin to update it': 'इसे बदलवाने के लिए एडमिन से बात करें',
  'Days this month': 'इस महीने के दिन', 'Advance balance': 'एडवांस बैलेंस', 'Quick actions': 'जल्दी के काम',
  'My calendar': 'मेरा कैलेंडर', 'Days worked and earnings this month': 'इस महीने काम के दिन और कमाई',
  'Request an advance': 'एडवांस माँगें', 'Admin gets a notification straight away': 'एडमिन को तुरंत सूचना मिलती है',
  'Request leave': 'छुट्टी माँगें', 'Pick the dates and a reason': 'तारीख़ें और वजह चुनें',
  'Please select an attendance value': 'हाज़िरी की वैल्यू चुनें', 'Attendance marked': 'हाज़िरी लग गई',
  'Your attendance this month and what you\'ve earned.': 'इस महीने आपकी हाज़िरी और कमाई।',
  'This month\'s salary': 'इस महीने की तनख़्वाह', 'Earned this month minus advance balance': 'इस महीने की कमाई में से एडवांस बैलेंस घटाकर',
  'No transactions yet': 'अभी कोई लेन-देन नहीं', 'Advance history': 'एडवांस का इतिहास',
  'midnight': 'आधी रात',

  // ── Daily Mark ──
  'Tap a value for each person — it saves straight away. Add advances or remarks, then Save all.': 'हर व्यक्ति के लिए एक वैल्यू दबाएँ — यह तुरंत सेव हो जाती है। एडवांस या टिप्पणी लिखें, फिर ‘सब सेव करें’ दबाएँ।',
  'Save all': 'सब सेव करें', 'save all': 'सब सेव करें', 'Mark everyone not marked yet': 'जिनकी हाज़िरी नहीं लगी, सबकी लगाएँ',
  '+ key': '+ बटन', 'Clear all': 'सब हटाएँ', 'Advance (₹ · note)': 'एडवांस (₹ · नोट)', 'mark & next': 'लगाएँ और अगला',
  '+ key everyone': '+ बटन: सबके लिए', 'value': 'वैल्यू', 'choose': 'चुनें', 'next field': 'अगला ख़ाना', 'person': 'व्यक्ति',
  'find': 'ढूँढें', 'undo': 'वापस लें', 'All shortcuts': 'सभी शॉर्टकट', 'Find person': 'व्यक्ति ढूँढें', 'Find a person': 'व्यक्ति ढूँढें',
  'Previous day': 'पिछला दिन', 'Next day': 'अगला दिन', 'Keyboard shortcuts': 'कीबोर्ड शॉर्टकट',
  '⇧1 or ⇧P': '⇧1 या ⇧P', '⇧0 or ⇧A': '⇧0 या ⇧A', '⇧2 or ⇧D': '⇧2 या ⇧D',
  'Paid leave for everyone — e.g. a festival holiday (⇧L)': 'सबके लिए पेड छुट्टी — जैसे त्योहार की छुट्टी (⇧L)',
  'Clear (Backspace)': 'हटाएँ (Backspace)', '₹ Advance': '₹ एडवांस', 'Delete this advance': 'यह एडवांस हटाएँ',
  'Paid leave — no work that day, paid at this value (L)': 'पेड छुट्टी — उस दिन काम नहीं, इसी वैल्यू पर भुगतान (L)',
  'Total advances': 'कुल एडवांस', 'not saved yet — Save all': 'अभी सेव नहीं — सब सेव करें', '1 person': '1 व्यक्ति',
  'None given on this day': 'इस दिन कोई नहीं दिया', 'this employee': 'यह कर्मचारी',
  'Reason for paid leave (required)': 'पेड छुट्टी की वजह (ज़रूरी)', 'Remark (e.g. no work, came late)': 'टिप्पणी (जैसे काम नहीं था, देर से आए)',
  'Note': 'नोट', 'note': 'नोट', 'Remarks': 'टिप्पणियाँ', 'remark': 'टिप्पणी', 'remarks': 'टिप्पणियाँ', '(no paid leave)': '(कोई पेड छुट्टी नहीं)',
  'Nothing to save': 'सेव करने को कुछ नहीं', 'Nothing to undo': 'वापस लेने को कुछ नहीं', 'Nothing to change': 'बदलने को कुछ नहीं',
  'Nobody is marked for this day': 'इस दिन किसी की हाज़िरी नहीं लगी', 'Everyone is already on paid leave': 'सब पहले से पेड छुट्टी पर हैं',
  'Attendance cleared': 'हाज़िरी हट गई', 'Attendance updated': 'हाज़िरी बदल गई', 'Advance deleted': 'एडवांस हट गया',
  'Could not delete advance': 'एडवांस नहीं हटा', 'Write the reason for the paid leave': 'पेड छुट्टी की वजह लिखें',
  'Could not save — check internet and try again': 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें',
  'Could not save everything — check internet and try again': 'सब कुछ सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें',
  'Could not undo — check internet and try again': 'वापस नहीं हो सका — इंटरनेट जाँचकर फिर कोशिश करें',
  'Could not clear — check internet and try again': 'हट नहीं सका — इंटरनेट जाँचकर फिर कोशिश करें',
  'Could not save — check internet': 'सेव नहीं हुआ — इंटरनेट जाँचें', 'Could not update — check internet': 'अपडेट नहीं हुआ — इंटरनेट जाँचें',
  'Could not delete': 'हट नहीं सका', 'Could not save': 'सेव नहीं हुआ',

  // ── Register, calendar ──
  'Attendance register': 'हाज़िरी रजिस्टर', 'The whole month for everyone — tap a day to mark or fix it.': 'सबका पूरा महीना — हाज़िरी लगाने या ठीक करने के लिए दिन पर दबाएँ।',
  'Tap a day to mark or fix attendance': 'हाज़िरी लगाने या ठीक करने के लिए दिन पर दबाएँ', 'scroll sideways for more days': 'और दिन देखने के लिए बगल में खिसकाएँ',
  'One person\'s month at a glance — tap a day to change it.': 'एक व्यक्ति का पूरा महीना — बदलने के लिए दिन पर दबाएँ।',
  'Select Employee': 'कर्मचारी चुनें', 'Previous month': 'पिछला महीना', 'Next month': 'अगला महीना', 'Total': 'कुल',
  'Month summary': 'महीने का सार', 'Days worked': 'काम के दिन', 'Earned': 'कमाई', 'Absent days': 'ग़ैरहाज़िर दिन',
  'Paid leave days': 'पेड छुट्टी के दिन', 'Wage today': 'आज की मज़दूरी',
  'dow1:0': 'र', 'dow1:1': 'सो', 'dow1:2': 'मं', 'dow1:3': 'बु', 'dow1:4': 'गु', 'dow1:5': 'शु', 'dow1:6': 'श',

  // ── Hisab, ledger ──
  'Month by month: days, wage, earnings, advances and the final balance.': 'महीनेवार: दिन, मज़दूरी, कमाई, एडवांस और आख़िरी बैलेंस।',
  'balance': 'बैलेंस', 'Back to hisab': 'हिसाब पर वापस', 'Pick a person': 'व्यक्ति चुनें',
  'Choose someone from the list to see their hisab': 'हिसाब देखने के लिए सूची से किसी को चुनें',
  'Ledger': 'खाता', 'Summary PDF': 'सार PDF', 'Save wages': 'मज़दूरी सेव करें', 'Total days': 'कुल दिन', 'Total Days': 'कुल दिन',
  'Total earned': 'कुल कमाई', 'Total advance': 'कुल एडवांस', 'Final balance': 'आख़िरी बैलेंस', 'pending salary': 'बाक़ी तनख़्वाह',
  'Month by month': 'महीनेवार', 'Change a month\'s wage and press Save wages to keep it': 'किसी महीने की मज़दूरी बदलें और रखने के लिए ‘मज़दूरी सेव करें’ दबाएँ',
  'Month': 'महीना', 'Days': 'दिन', 'Ledger entries': 'खाते की एंट्री', 'No entries for this month': 'इस महीने कोई एंट्री नहीं',
  'info only': 'सिर्फ़ जानकारी', 'Month Net': 'महीने का कुल', 'Export month PDF': 'महीने का PDF निकालें', 'Month detail': 'महीने का ब्योरा',
  'You owe them': 'आपको उन्हें देना है', 'They owe you': 'उन्हें आपको देना है', 'You owe him': 'आपको उसे देना है', 'He owes you': 'उसे आपको देना है',
  'Opening Balance': 'शुरुआती बैलेंस', 'Opening balance': 'शुरुआती बैलेंस', 'Opening Balance (Pending Salary)': 'शुरुआती बैलेंस (बाक़ी तनख़्वाह)',
  'Opening Balance (Advance)': 'शुरुआती बैलेंस (एडवांस)', 'No entries in this date range': 'इन तारीख़ों में कोई एंट्री नहीं',
  'Description': 'विवरण', 'Credit': 'जमा', 'Debit': 'नामे', 'Total Earned': 'कुल कमाई', 'Total Advances': 'कुल एडवांस',
  'Total Settlements Paid': 'कुल भुगतान', 'Closing Balance': 'आख़िरी बैलेंस', 'View': 'देखें', 'Export PDF': 'PDF निकालें',
  'Record settlement (salary paid)': 'भुगतान दर्ज करें (तनख़्वाह दी)', 'Record settlement': 'भुगतान दर्ज करें',
  'Settlement': 'भुगतान', 'Deduction': 'कटौती', 'DEDUCTION': 'कटौती', 'SETTLEMENT': 'भुगतान',
  'No wage changes to save': 'सेव करने को मज़दूरी में कोई बदलाव नहीं', 'Wages saved': 'मज़दूरी सेव हो गई',
  'Preparing PDF': 'PDF बन रहा है', 'PDF downloaded': 'PDF डाउनलोड हो गया', 'Preparing month PDF': 'महीने का PDF बन रहा है',
  'Month PDF downloaded': 'महीने का PDF डाउनलोड हो गया', 'Settlement recorded': 'भुगतान दर्ज हो गया',
  'Please enter a valid amount': 'सही रक़म डालें', 'Please select a date': 'तारीख़ चुनें', 'Amount exceeds balance': 'रक़म बैलेंस से ज़्यादा है',
  'Pending salary — you owe them': 'बाक़ी तनख़्वाह — आपको उन्हें देना है', 'Advance — they owe you': 'एडवांस — उन्हें आपको देना है',

  // ── Requests ──
  'Advance and leave requests from staff. Approving an advance adds it to their ledger.': 'स्टाफ़ के एडवांस और छुट्टी के अनुरोध। एडवांस मंज़ूर करने पर वह उनके खाते में जुड़ जाता है।',
  'Ask for an advance or leave — you\'ll get a notification when it\'s answered.': 'एडवांस या छुट्टी माँगें — जवाब आने पर आपको सूचना मिलेगी।',
  'Request advance': 'एडवांस माँगें', 'Advances': 'एडवांस', 'Leaves': 'छुट्टियाँ', 'Advance requests': 'एडवांस के अनुरोध',
  'Outstanding advance': 'बाक़ी एडवांस', 'My advance requests': 'मेरे एडवांस अनुरोध', 'Leave requests': 'छुट्टी के अनुरोध',
  'My leave requests': 'मेरे छुट्टी अनुरोध', 'Approve': 'मंज़ूर करें', 'Reject': 'नामंज़ूर करें',
  'No advance requests': 'कोई एडवांस अनुरोध नहीं', 'No leave requests': 'कोई छुट्टी अनुरोध नहीं',
  'No advance requests yet': 'अभी कोई एडवांस अनुरोध नहीं', 'No leave requests yet': 'अभी कोई छुट्टी अनुरोध नहीं',
  'pending': 'बाक़ी', 'approved': 'मंज़ूर', 'rejected': 'नामंज़ूर', 'PENDING': 'बाक़ी', 'APPROVED': 'मंज़ूर', 'REJECTED': 'नामंज़ूर', 'Pending': 'बाक़ी', 'Approved': 'मंज़ूर', 'Rejected': 'नामंज़ूर',
  'Reason': 'वजह', 'Send request': 'अनुरोध भेजें', 'From': 'से', 'To': 'तक', 'Why do you need this advance?': 'यह एडवांस क्यों चाहिए?',
  'Reason for leave…': 'छुट्टी की वजह…', 'Request submitted': 'अनुरोध भेज दिया', 'Leave request submitted': 'छुट्टी का अनुरोध भेज दिया',
  'Please enter an amount': 'रक़म डालें', 'Please select dates': 'तारीख़ें चुनें', 'Advance Request': 'एडवांस अनुरोध',
  'Leave Request': 'छुट्टी अनुरोध', 'New Advance Request': 'नया एडवांस अनुरोध', 'New Leave Request': 'नया छुट्टी अनुरोध',
  'Advance Added': 'एडवांस जोड़ा गया', 'Reminder': 'याद दिलाना', 'Request approved': 'अनुरोध मंज़ूर', 'Request rejected': 'अनुरोध नामंज़ूर',

  // ── Staff ──
  'Everyone on the team — click a person for details, ledger and actions.': 'टीम के सभी लोग — ब्योरा, खाता और काम के लिए किसी व्यक्ति पर दबाएँ।',
  'Add staff': 'स्टाफ़ जोड़ें', 'Name': 'नाम', 'Login ID': 'लॉगिन आईडी', 'Wage / day': 'मज़दूरी / दिन', 'Joined': 'जुड़े',
  'Use "+ Add staff" to add your first employee': 'पहला कर्मचारी जोड़ने के लिए "+ स्टाफ़ जोड़ें" दबाएँ',
  'click a person for details, ledger and actions': 'ब्योरा, खाता और काम के लिए किसी व्यक्ति पर दबाएँ', 'Phone': 'फ़ोन', 'Advance Balance': 'एडवांस बैलेंस', 'Edit': 'बदलें', 'Delete': 'हटाएँ', 'Deduct': 'काटें', 'None': 'कोई नहीं',
  'Add one if they owed or were owed money when they joined.': 'अगर जुड़ते समय उन पर या उनका कोई पैसा बाक़ी था, तो जोड़ें।',
  'Add opening balance': 'शुरुआती बैलेंस जोड़ें', 'Edit opening balance': 'शुरुआती बैलेंस बदलें', 'Advance / expense history': 'एडवांस / ख़र्च का इतिहास',
  'No records yet': 'अभी कोई रिकॉर्ड नहीं', 'This will permanently erase': 'यह हमेशा के लिए मिटा देगा', 'This will permanently erase:': 'यह हमेशा के लिए मिटा देगा:',
  'day of attendance': 'दिन की हाज़िरी', 'days of attendance': 'दिनों की हाज़िरी', 'ledger entry (advances, deductions, settlements)': 'खाते की एंट्री (एडवांस, कटौती, भुगतान)',
  'ledger entries (advances, deductions, settlements)': 'खाते की एंट्री (एडवांस, कटौती, भुगतान)', 'leave/advance request': 'छुट्टी/एडवांस अनुरोध', 'leave/advance requests': 'छुट्टी/एडवांस अनुरोध',
  'Their hisab, ledger and PDFs can never be produced again.': 'उनका हिसाब, खाता और PDF फिर कभी नहीं बन सकेंगे।', 'Recommended:': 'सुझाव:',
  "deactivate instead. They'll be hidden from Daily Mark and the staff list, but their attendance and ledger stay available.": 'इसकी जगह निष्क्रिय करें। वे रोज़ की हाज़िरी और स्टाफ़ सूची से छिप जाएँगे, पर उनकी हाज़िरी और खाता बचे रहेंगे।',
  'Deactivate instead': 'इसकी जगह निष्क्रिय करें', 'Unknown': 'पता नहीं', 'Reactivate': 'फिर चालू करें', 'Deactivate': 'निष्क्रिय करें',
  'Edit (E)': 'बदलें (E)', 'Add advance (A)': 'एडवांस जोड़ें (A)', 'Deduct (D)': 'काटें (D)', 'Ledger (L)': 'खाता (L)',
  'Add opening balance (O)': 'शुरुआती बैलेंस जोड़ें (O)', 'Edit Staff Member': 'स्टाफ़ सदस्य बदलें', 'Remove': 'हटाएँ',
  'Add Staff Member': 'स्टाफ़ सदस्य जोड़ें', 'Full name': 'पूरा नाम', 'Phone number': 'फ़ोन नंबर', 'Daily wage (₹)': 'रोज़ की मज़दूरी (₹)',
  'Role': 'भूमिका', 'User ID (for login)': 'यूज़र आईडी (लॉगिन के लिए)', 'Join date': 'जुड़ने की तारीख़',
  'Opening balance (₹)': 'शुरुआती बैलेंस (₹)', '— 0 if none': '— न हो तो 0', 'Opening balance type': 'शुरुआती बैलेंस का प्रकार',
  'Advance (employee owes the company)': 'एडवांस (कर्मचारी पर कंपनी का बाक़ी)', 'Pending salary (company owes the employee)': 'बाक़ी तनख़्वाह (कंपनी पर कर्मचारी का बाक़ी)',
  'Wage history': 'मज़दूरी का इतिहास', '— past wage periods': '— पिछली मज़दूरी की अवधियाँ', 'Add new wage period': 'नई मज़दूरी की अवधि जोड़ें',
  'Add': 'जोड़ें', 'Sets the wage from the selected date onwards. The daily wage above updates too.': 'चुनी गई तारीख़ से आगे की मज़दूरी तय करता है। ऊपर की रोज़ की मज़दूरी भी बदल जाती है।',
  'Cancel': 'रद्द करें', 'Save': 'सेव करें', 'Set a password': 'पासवर्ड रखें', '₹ Wage': '₹ मज़दूरी', 'Wage': 'मज़दूरी',
  'Name, User ID and Password are required': 'नाम, यूज़र आईडी और पासवर्ड ज़रूरी हैं', 'Password must be at least 4 characters': 'पासवर्ड कम से कम 4 अक्षर का हो',
  'Invalid role': 'ग़लत भूमिका', 'User ID already exists': 'यह यूज़र आईडी पहले से है', 'Staff updated': 'स्टाफ़ बदल गया', 'Staff added': 'स्टाफ़ जुड़ गया',
  'Please enter a valid wage amount': 'सही मज़दूरी डालें', 'Please select a from date': '‘से’ तारीख़ चुनें',
  'Entry removed — save staff to confirm': 'एंट्री हटी — पक्का करने के लिए स्टाफ़ सेव करें', 'Could not deactivate': 'निष्क्रिय नहीं हुआ',
  'Could not reactivate': 'फिर चालू नहीं हुआ', 'All logins are already secured': 'सभी लॉगिन पहले से सुरक्षित हैं',
  'Opening balance updated': 'शुरुआती बैलेंस बदल गया', 'Opening balance added': 'शुरुआती बैलेंस जुड़ गया', 'Opening balance deleted': 'शुरुआती बैलेंस हट गया',
  'Type': 'प्रकार', 'As of': 'किस तारीख़ का', '— their join date unless you change it': '— जब तक आप न बदलें, उनके जुड़ने की तारीख़',
  'e.g. Ramesh Kumar': 'जैसे Ramesh Kumar', 'Phone number (optional)': 'फ़ोन नंबर (ज़रूरी नहीं)', 'Joined on': 'जुड़ने की तारीख़',

  // ── Add advance / deduct / settlement / password dialogs ──
  'Add advance / expense': 'एडवांस / ख़र्च जोड़ें', 'Amount (₹)': 'रक़म (₹)', 'Date': 'तारीख़', 'Type a name': 'नाम लिखें',
  'amount': 'रक़म', 'saves': 'सेव करता है', 'Save advance': 'एडवांस सेव करें', 'Deduct advance': 'एडवांस काटें',
  'Records that part of the advance was recovered from salary. It doesn\'t change the final balance.': 'यह दर्ज करता है कि एडवांस का कुछ हिस्सा तनख़्वाह से वसूल हुआ। इससे आख़िरी बैलेंस नहीं बदलता।',
  'Deduction amount (₹)': 'कटौती की रक़म (₹)', 'Type a name…': 'नाम लिखें…', 'e.g. Food, festival advance…': 'जैसे खाना, त्योहार का एडवांस…',
  'Amount to deduct': 'काटने की रक़म', 'e.g. Monthly salary deduction': 'जैसे महीने की तनख़्वाह से कटौती', 'Amount paid': 'दी गई रक़म',
  'Note (optional)': 'नोट (ज़रूरी नहीं)', 'Choose the employee': 'कर्मचारी चुनें', 'Enter the amount': 'रक़म डालें', 'Choose the date': 'तारीख़ चुनें',
  'Enter amount': 'रक़म डालें', 'Deduction saved': 'कटौती सेव हो गई', 'Current password': 'मौजूदा पासवर्ड', 'New password': 'नया पासवर्ड',
  'Confirm new password': 'नया पासवर्ड दोबारा', 'Update password': 'पासवर्ड बदलें', 'Type it again': 'दोबारा लिखें',
  'Please fill all fields': 'सारे ख़ाने भरें', 'New passwords do not match': 'नए पासवर्ड मेल नहीं खाते', 'Please log in again': 'फिर से लॉग इन करें',
  'Could not update password': 'पासवर्ड नहीं बदला', 'Password updated': 'पासवर्ड बदल गया', 'Current password is incorrect': 'मौजूदा पासवर्ड ग़लत है',
  'Too many attempts, try later': 'बहुत बार कोशिश हुई, बाद में करें', 'Only admin can change passwords': 'सिर्फ़ एडमिन पासवर्ड बदल सकता है',
  'Edit attendance': 'हाज़िरी बदलें', '— no work that day, paid at the value above': '— उस दिन काम नहीं, ऊपर की वैल्यू पर भुगतान',
  'Paid leave — reason': 'पेड छुट्टी — वजह', '— required, saved as the day\'s remark': '— ज़रूरी, उस दिन की टिप्पणी के रूप में सेव होगी',
  'Save paid leave': 'पेड छुट्टी सेव करें', 'e.g. Diwali, festival holiday, family function': 'जैसे दिवाली, त्योहार की छुट्टी, घर का कार्यक्रम',
  'e.g. No work, came late, village visit…': 'जैसे काम नहीं था, देर से आए, गाँव गए…', 'Close': 'बंद करें',

  // ── Settings ──
  'Your account, appearance and app information.': 'आपका खाता, दिखावट और ऐप की जानकारी।', 'Business': 'बिज़नेस', 'Business name': 'बिज़नेस का नाम',
  'City': 'शहर', 'Staff can mark till': 'स्टाफ़ कब तक हाज़िरी लगा सकता है',
  'Business code — staff type it when they sign in': 'बिज़नेस कोड — स्टाफ़ साइन इन करते समय इसे लिखता है', 'Save business settings': 'बिज़नेस सेटिंग्स सेव करें',
  '(optional for you)': '(आपके लिए ज़रूरी नहीं)', 'Midnight (whole day)': 'आधी रात तक (पूरा दिन)', 'No weekly off': 'कोई साप्ताहिक छुट्टी नहीं',
  'Appearance': 'दिखावट', 'Theme': 'थीम', "Auto follows this device's light / dark setting": '‘ऑटो’ इस डिवाइस की लाइट / डार्क सेटिंग के हिसाब से चलता है',
  'Auto': 'ऑटो', 'Light': 'लाइट', 'Dark': 'डार्क', 'Workload sharing': 'काम का सारांश साझा करना', 'Share a workload summary': 'काम का सारांश साझा करें',
  "Lets your other apps, such as an order tracker, see how many staff you have and how many are present on each weekday, to plan how busy you are. Counts only: no names, wages or anyone's days.": 'आपके दूसरे ऐप (जैसे ऑर्डर ट्रैकर) देख सकते हैं कि आपके पास कितना स्टाफ़ है और हफ़्ते के हर दिन औसतन कितने लोग हाज़िर रहते हैं, ताकि काम की योजना बन सके। सिर्फ़ गिनती: न नाम, न मज़दूरी, न किसी के दिन।',
  'Off': 'बंद', 'On': 'चालू', 'Off: nothing is shared.': 'बंद: कुछ भी साझा नहीं होता।', 'Workload summary shared': 'काम का सारांश साझा हो रहा है',
  'Workload summary no longer shared': 'काम का सारांश अब साझा नहीं होता', 'Account': 'खाता', 'Secure all staff logins': 'सभी स्टाफ़ लॉगिन सुरक्षित करें',
  'Create secure logins for staff added before v1.1.0': 'v1.1.0 से पहले जोड़े गए स्टाफ़ के सुरक्षित लॉगिन बनाएँ', 'Set up the seller dashboard': 'सेलर डैशबोर्ड सेट करें',
  'Once, for the company that sells the app — create and manage businesses': 'एक बार, ऐप बेचने वाली कंपनी के लिए — बिज़नेस बनाएँ और सँभालें',
  'Change password': 'पासवर्ड बदलें', 'Update the admin password': 'एडमिन का पासवर्ड बदलें', 'How every page, feature and shortcut works': 'हर पेज, सुविधा और शॉर्टकट कैसे काम करता है',
  "What's new": 'नया क्या है', 'See what changed in each version': 'हर वर्ज़न में क्या बदला', 'Log out': 'लॉग आउट',
  'Sign out of HazriPro on this device': 'इस डिवाइस पर HazriPro से लॉग आउट करें', 'Business settings saved': 'बिज़नेस सेटिंग्स सेव हो गईं',
  'Enter the business name': 'बिज़नेस का नाम डालें', 'Not saved — publish the latest security rules first': 'सेव नहीं हुआ — पहले नए सिक्योरिटी नियम पब्लिश करें',
  'Could not set it up — publish the latest security rules first': 'सेट नहीं हो सका — पहले नए सिक्योरिटी नियम पब्लिश करें',
  'Could not change it — publish the latest security rules first': 'बदल नहीं सका — पहले नए सिक्योरिटी नियम पब्लिश करें',
  'Business space not set up yet — publish the new security rules in Firebase, then sign in again': 'बिज़नेस की जगह अभी सेट नहीं हुई — Firebase में नए सिक्योरिटी नियम पब्लिश करें, फिर दोबारा साइन इन करें',
  'Your business': 'आपका बिज़नेस', 'Hide for today': 'आज के लिए छिपाएँ', 'WhatsApp': 'WhatsApp',
  'Your free trial ends today': 'आपका फ़्री ट्रायल आज ख़त्म होगा', 'Your plan ends today': 'आपका प्लान आज ख़त्म होगा',
  'Your plan has ended': 'आपका प्लान ख़त्म हो गया', 'Your free trial has ended': 'आपका फ़्री ट्रायल ख़त्म हो गया',
  'Payment due': 'भुगतान बाक़ी', 'Trial ended': 'ट्रायल ख़त्म', 'Paused': 'रुका हुआ',

  // ── Setup wizard ──
  'Welcome to HazriPro': 'HazriPro में आपका स्वागत है',
  "Let's set up your business — it takes a minute. You can change all of this later in Settings → Business.": 'आइए आपका बिज़नेस सेट करें — बस एक मिनट लगेगा। यह सब बाद में सेटिंग्स → बिज़नेस में बदल सकते हैं।',
  'Skip': 'छोड़ें', 'Next': 'आगे', 'Back': 'पीछे', 'How it works': 'यह कैसे काम करता है', 'Every day': 'हर दिन',
  'Mark each person Full, Half, Overtime, Double or Absent, with one tap (or one key on a computer).': 'हर व्यक्ति को पूरा, आधा, ओवरटाइम, डबल या ग़ैरहाज़िर लगाएँ — एक टैप से (कंप्यूटर पर एक बटन से)।',
  'Staff can mark themselves': 'स्टाफ़ ख़ुद भी हाज़िरी लगा सकता है', 'on their own phone, once a day, before': 'अपने फ़ोन से, दिन में एक बार, आख़िरी समय:',
  'You can always correct it': 'आप इसे कभी भी ठीक कर सकते हैं', 'Advances and month end': 'एडवांस और महीने का अंत',
  "Add advances as you give them. Hisab works out each person's pay at the end of the month, with a PDF to share.": 'एडवांस देते ही जोड़ें। महीने के अंत में हिसाब हर व्यक्ति की तनख़्वाह निकाल देता है, साथ में भेजने लायक PDF भी।',
  'Add your team': 'अपनी टीम जोड़ें', 'Add each staff member with their daily wage. Each one gets a user ID and password, and signs in with your business code': 'हर स्टाफ़ सदस्य को उसकी रोज़ की मज़दूरी के साथ जोड़ें। हर एक को यूज़र आईडी और पासवर्ड मिलता है, और वह आपके इस बिज़नेस कोड से साइन इन करता है:',
  "I'll do it later": 'बाद में करूँगा', 'Add first staff member': 'पहला स्टाफ़ सदस्य जोड़ें', 'Close — set up later': 'बंद करें — बाद में सेट करें',
  'Enter your business name': 'अपने बिज़नेस का नाम डालें', 'All set — add your staff any time from Staff': 'सब तैयार — स्टाफ़ पेज से कभी भी स्टाफ़ जोड़ें',

  // ── Seller ──
  'Every business using the app — trials, payments and accounts.': 'ऐप इस्तेमाल करने वाले सभी बिज़नेस — ट्रायल, भुगतान और खाते।', 'New business': 'नया बिज़नेस',
  'Per month': 'हर महीने', 'Last active': 'आख़िरी बार सक्रिय', 'Your contact details': 'आपकी संपर्क जानकारी',
  'Businesses see these on their trial and payment reminders': 'बिज़नेस इन्हें ट्रायल और भुगतान की याद में देखते हैं', 'Company name': 'कंपनी का नाम',
  'WhatsApp number': 'WhatsApp नंबर', 'Save contact details': 'संपर्क जानकारी सेव करें', '10-digit mobile number': '10 अंकों का मोबाइल नंबर',
  'Could not load the businesses': 'बिज़नेस लोड नहीं हो सके', 'Check internet, or publish the latest security rules': 'इंटरनेट जाँचें, या नए सिक्योरिटी नियम पब्लिश करें',
  '+15 days trial': '+15 दिन ट्रायल', 'Payment': 'भुगतान', 'No businesses yet': 'अभी कोई बिज़नेस नहीं', 'Create the first one with “New business”': '“नया बिज़नेस” से पहला बनाएँ',
  'Businesses': 'बिज़नेस', 'customers': 'ग्राहक', 'On trial': 'ट्रायल पर', 'free trial running': 'फ़्री ट्रायल चल रहा है', 'Paying': 'भुगतान करने वाले',
  'paid up': 'भुगतान हो चुका', 'Need attention': 'ध्यान चाहिए', 'trial ended / due / paused': 'ट्रायल ख़त्म / बाक़ी / रुका हुआ',
  'Monthly revenue': 'महीने की कमाई', 'paying businesses, before GST': 'भुगतान करने वाले बिज़नेस, GST से पहले',
  'Free trial (days)': 'फ़्री ट्रायल (दिन)', 'Owner name': 'मालिक का नाम', 'Owner phone': 'मालिक का फ़ोन', 'Admin user ID': 'एडमिन यूज़र आईडी',
  'Admin password': 'एडमिन पासवर्ड', 'Create business': 'बिज़नेस बनाएँ', 'Business ready': 'बिज़नेस तैयार है', '— staff type it to sign in': '— स्टाफ़ साइन इन के लिए इसे लिखता है',
  'Send this to the owner — it has everything they need to sign in.': 'यह मालिक को भेजें — इसमें साइन इन के लिए सब कुछ है।', 'Copy': 'कॉपी करें', 'Copied': 'कॉपी हो गया',
  'Send on WhatsApp': 'WhatsApp पर भेजें', 'Record payment': 'भुगतान दर्ज करें', 'Period': 'अवधि', '1 month': '1 महीना', '3 months': '3 महीने',
  '6 months': '6 महीने', '1 year (2 months free)': '1 साल (2 महीने फ़्री)', 'Active staff': 'सक्रिय स्टाफ़', 'Amount received (₹, before GST)': 'मिली रक़म (₹, GST से पहले)',
  'Save payment': 'भुगतान सेव करें', 'Becomes the admin': 'यही एडमिन बनेगा', 'Enter the business name and the owner': 'बिज़नेस का नाम और मालिक डालें',
  'Business code: 3–20 letters or digits': 'बिज़नेस कोड: 3–20 अक्षर या अंक', 'Enter the admin user ID and a password (4+ characters)': 'एडमिन यूज़र आईडी और पासवर्ड (4+ अक्षर) डालें',
  'That business code is taken — choose another': 'यह बिज़नेस कोड पहले से है — दूसरा चुनें', 'Enter the amount received': 'मिली रक़म डालें',
  'That admin login already exists for this code': 'इस कोड के लिए यह एडमिन लॉगिन पहले से है', 'Could not create the business': 'बिज़नेस नहीं बन सका',
  'Resume': 'फिर शुरू करें', 'Pause': 'रोकें', 'Enter the company name': 'कंपनी का नाम डालें', 'Enter the WhatsApp number with 10 digits': '10 अंकों का WhatsApp नंबर डालें',
  'Contact details saved': 'संपर्क जानकारी सेव हो गई', 'Resumed': 'फिर शुरू हुआ',

  // ── Keyboard shortcuts dialog ──
  'Anywhere': 'कहीं भी', 'Search staff or go to a page': 'स्टाफ़ ढूँढें या किसी पेज पर जाएँ', '…then a letter + Enter': '…फिर एक अक्षर + Enter',
  '…on a person': '…किसी व्यक्ति पर', 'details': 'ब्योरा', 'Undo the last attendance change': 'हाज़िरी का आख़िरी बदलाव वापस लें', 'This help': 'यह मदद',
  'Close a dialog / menu': 'डायलॉग / मेनू बंद करें', 'Dialogs': 'डायलॉग',
  'The cursor is inside the dialog; move between buttons': 'कर्सर डायलॉग के अंदर रहता है; बटनों के बीच जाएँ', 'presses': 'दबाता है',
  "A person's details: advance · deduct · ledger · edit": 'किसी व्यक्ति का ब्योरा: एडवांस · कटौती · खाता · बदलें',
  'Opens on the first person not marked yet': 'उस पहले व्यक्ति पर खुलता है जिसकी हाज़िरी नहीं लगी',
  'Mark & go to the next person: Full · Half · OT 1.5 · Double · Absent · L = paid leave tick': 'लगाएँ और अगले व्यक्ति पर जाएँ: पूरा · आधा · OT 1.5 · डबल · ग़ैरहाज़िर · L = पेड छुट्टी का निशान',
  'Clear this person': 'इस व्यक्ति की हाज़िरी हटाएँ', '+ the same key': '+ वही बटन', 'Clear the whole day': 'पूरे दिन की हाज़िरी हटाएँ',
  'Move between values': 'वैल्यू के बीच जाएँ', 'choose it': 'चुनें', 'Previous / next person (no change)': 'पिछला / अगला व्यक्ति (बिना बदले)',
  'Next field: values → ✕ → Advance ₹ → Note → Remark → next person': 'अगला ख़ाना: वैल्यू → ✕ → एडवांस ₹ → नोट → टिप्पणी → अगला व्यक्ति',
  'Back one field': 'एक ख़ाना पीछे', 'After the last person': 'आख़िरी व्यक्ति के बाद',
  'Previous / next day (also from the Advance / Note / Remark boxes)': 'पिछला / अगला दिन (एडवांस / नोट / टिप्पणी के ख़ानों से भी)',
  'then': 'फिर', 'Save all advances & remarks': 'सभी एडवांस और टिप्पणियाँ सेव करें', 'Open the full Help & guide': 'पूरी मदद और गाइड खोलें',

  // ── Help page ──
  'How HazriPro works — every page, feature and shortcut.': 'HazriPro कैसे काम करता है — हर पेज, सुविधा और शॉर्टकट।', 'Print / Save as PDF': 'प्रिंट / PDF सेव करें',
  'Search the guide': 'गाइड में ढूँढें', 'Guide contents': 'गाइड की सूची', 'Jump to a topic…': 'किसी विषय पर जाएँ…',
  'Try another word, or clear the search': 'कोई दूसरा शब्द आज़माएँ, या खोज हटाएँ',
  'Getting started': 'शुरुआत', 'Daily work': 'रोज़ का काम', 'Team': 'टीम', 'App & account': 'ऐप और खाता', 'Reference': 'जानकारी',
  'Signing in & installing the app': 'साइन इन और ऐप इंस्टॉल करना', 'Finding your way around': 'ऐप में रास्ता', 'Your business: setup, settings & plan': 'आपका बिज़नेस: सेटअप, सेटिंग्स और प्लान',
  'Today (the dashboard)': 'आज (डैशबोर्ड)', 'Fast marking with the keyboard': 'कीबोर्ड से तेज़ हाज़िरी', 'Register (whole month)': 'रजिस्टर (पूरा महीना)',
  'Calendar (one person)': 'कैलेंडर (एक व्यक्ति)', 'Marking your own attendance': 'अपनी हाज़िरी ख़ुद लगाना', 'Advance & leave requests': 'एडवांस और छुट्टी के अनुरोध',
  'Advances, deductions & opening balance': 'एडवांस, कटौती और शुरुआती बैलेंस', 'Hisab (salary account)': 'हिसाब (तनख़्वाह का खाता)',
  'Ledger & paying salary': 'खाता और तनख़्वाह देना', 'Staff, wages & logins': 'स्टाफ़, मज़दूरी और लॉगिन', 'Updates & live sync': 'अपडेट और लाइव सिंक',
  'Settings & your account': 'सेटिंग्स और आपका खाता', 'Privacy & security': 'प्राइवेसी और सुरक्षा', 'Troubleshooting & FAQ': 'समस्या और सवाल-जवाब',
  'The guide is in English for now.': 'गाइड अभी अंग्रेज़ी में है।',

  // ── Notifications, night summary ──
  'Attendance Marked': 'हाज़िरी लगी', "Today's Attendance Summary": 'आज की हाज़िरी का सार',

  // ── Confirmations (each line of a confirm() is looked up on its own) ──
  '(You can undo this.)': '(इसे वापस ले सकते हैं।)', 'This cannot be undone.': 'यह वापस नहीं हो सकता।',
  'Remarks and advances stay. You can undo this.': 'टिप्पणियाँ और एडवांस रहेंगे। इसे वापस ले सकते हैं।',
  'Mark everyone as paid leave?': 'क्या सबको पेड छुट्टी पर कर दें?',
  'Their values stay (anyone at 0 becomes 1). You can undo this.': 'उनकी वैल्यू वही रहेगी (0 वाले 1 हो जाएँगे)। इसे वापस ले सकते हैं।',
  'They have no attendance or ledger records.': 'उनकी कोई हाज़िरी या खाते का रिकॉर्ड नहीं है।',
  'Their login will be removed. This cannot be undone.': 'उनका लॉगिन हट जाएगा। यह वापस नहीं हो सकता।',
  'This cannot be undone after saving.': 'सेव करने के बाद यह वापस नहीं हो सकता।', 'Delete this opening balance entry?': 'क्या यह शुरुआती बैलेंस हटाएँ?',
  "They will be hidden from Daily Mark and active staff list, and won't be able to log in.": 'वे रोज़ की हाज़िरी और सक्रिय स्टाफ़ की सूची से छिप जाएँगे, और लॉग इन नहीं कर पाएँगे।',
  'All their data and ledger will remain intact.': 'उनका सारा डेटा और खाता बचा रहेगा।',
  'They will appear in Daily Mark and active staff list again.': 'वे रोज़ की हाज़िरी और सक्रिय स्टाफ़ की सूची में फिर दिखेंगे।',
  'Everyone keeps the same User ID and password.': 'सबकी यूज़र आईडी और पासवर्ड वही रहेंगे।',
  'Set up the seller dashboard with this login?': 'क्या इस लॉगिन से सेलर डैशबोर्ड सेट करें?',
  'Only the company that sells the app should do this — it can then create and manage businesses.': 'यह सिर्फ़ ऐप बेचने वाली कंपनी को करना चाहिए — फिर वह बिज़नेस बना और सँभाल सकती है।',
  "Its staff won't be able to sign in until you resume it. Nothing is deleted.": 'फिर शुरू करने तक इसका स्टाफ़ साइन इन नहीं कर पाएगा। कुछ भी मिटाया नहीं जाता।',
  'Check your connection and try again.': 'इंटरनेट जाँचकर फिर कोशिश करें।',
  'Next step: publish the new Firestore security rules.': 'अगला क़दम: Firestore के नए सिक्योरिटी नियम पब्लिश करें।',
  'Fix these (e.g. edit duplicate User IDs) and tap the button again.': 'इन्हें ठीक करें (जैसे एक जैसी यूज़र आईडी बदलें) और फिर से बटन दबाएँ।',
  'Failed:': 'नहीं हुआ:'
};

// Patterns for text with numbers, dates or names (tried in order, after the exact list)
var HI_RX = [
  [/^(\d{1,2}) PM$/, function (m, h) { h = +h; return (h === 12 ? 'दोपहर ' : h <= 7 ? 'शाम ' : 'रात ') + h + ' बजे'; }],
  [/^(\d{1,2}) AM$/, 'सुबह $1 बजे'],
  [/^e\.g\. (.+)$/, function (m, x) { return 'जैसे ' + T(x); }],
  [/^(\d+) not marked yet$/, '$1 की हाज़िरी अभी नहीं लगी'],
  [/^(\d+) of (\d+) present today$/, '$2 में से $1 आज हाज़िर'],
  [/^(\d+) of (\d+) not marked$/, '$2 में से $1 की हाज़िरी नहीं लगी'],
  [/^(\d+(?:\.\d+)?) d$/, '$1 दिन'],
  [/^Cleared (\d+) (?:person|people) \((.+)\)$/, '$1 लोगों की हाज़िरी हटी ($2)'],
  [/^Cleared (.+) \((.+)\)$/, '$1 की हाज़िरी हटी ($2)'],
  [/^Paid leave for (\d+) (?:person|people) — (.+) \((.+)\)$/, '$1 लोगों को पेड छुट्टी — $2 ($3)'],
  [/^Paid leave \((.+)\)$/, function (m, v) { return 'पेड छुट्टी (' + T(v) + ')'; }],
  [/^Marked (\d+) (?:person|people) (.+)$/, function (m, n, v) { return n + ' लोगों को ' + T(v) + ' लगाया'; }],
  [/^(\d+)% of staff$/, 'स्टाफ़ का $1%'],
  [/^(\d+) entr(?:y|ies)$/, '$1 एंट्री'],
  [/^Trial · (\d+) days? left$/, 'ट्रायल · $1 दिन बाक़ी'],
  [/^Free trial · (\d+) days? left$/, 'फ़्री ट्रायल · $1 दिन बाक़ी'],
  [/^Free trial — (\d+) days? left$/, 'फ़्री ट्रायल — $1 दिन बाक़ी'],
  [/^Your plan ends in (\d+) days?$/, 'आपका प्लान $1 दिन में ख़त्म होगा'],
  [/^Paid till (\S+)$/, '$1 तक भुगतान हो चुका'],
  [/^Runs till (\S+)\. To keep using the app after that: (.+)$/, function (m, d, p) { return d + ' तक चलेगा। उसके बाद ऐप चालू रखने के लिए: ' + T(p); }],
  [/^Paid till (\S+)\. Renew to keep using the app: (.+)$/, function (m, d, p) { return d + ' तक भुगतान हो चुका। ऐप चालू रखने के लिए दोबारा भुगतान करें: ' + T(p); }],
  [/^(?:It ended on (\S+)\. )?Pay to keep using the app: (.+)$/, function (m, d, p) { return (d ? d + ' को ख़त्म हुआ। ' : '') + 'ऐप चालू रखने के लिए भुगतान करें: ' + T(p); }],
  [/^(₹[\d,]+) per employee a month \(minimum (₹[\d,]+)\) — for your (\d+) staff that's (₹[\d,]+) a month \+ GST\.?$/, '$1 प्रति कर्मचारी हर महीने (कम से कम $2) — आपके $3 स्टाफ़ के लिए $4 हर महीने + GST।'],
  [/^Price after the free trial: (₹[\d,]+) per active employee per month, minimum (₹[\d,]+); yearly (₹[\d,]+) per employee \(2 months free\)\. Plus GST\. New businesses get a (\d+)-day free trial\.?$/, 'फ़्री ट्रायल के बाद क़ीमत: $1 प्रति सक्रिय कर्मचारी हर महीने, कम से कम $2; सालाना $3 प्रति कर्मचारी (2 महीने फ़्री)। GST अलग। नए बिज़नेस को $4 दिन का फ़्री ट्रायल मिलता है।'],
  [/^WhatsApp (.+)$/, 'WhatsApp $1'],
  [/^Contact (.+) to pay\.?$/, 'भुगतान के लिए $1 से संपर्क करें।'],
  [/^This business account is paused\. Please contact (.+?)( \(WhatsApp [\d\s+]+\))?\.?$/, function (m, who, ph) { return 'इस बिज़नेस का खाता रोका गया है। ' + T(who) + (ph || '') + ' से संपर्क करें।'; }],
  [/^the company that provides the app$/, 'ऐप देने वाली कंपनी'],
  [/^Attendance window is closed \((.+)\) — contact admin$/, function (m, t) { return 'हाज़िरी का समय ख़त्म (' + T(t) + ') — एडमिन से बात करें'; }],
  [/^Please mark today's attendance — before (.+)$/, function (m, t) { return 'आज की हाज़िरी लगाएँ — ' + T(t) + ' से पहले'; }],
  [/^Weekly off · (\w+)$/, function (m, d) { return 'साप्ताहिक छुट्टी · ' + (HI_DATE[d] || d); }],
  [/^Joined (.+)$/, function (m, x) { return 'जुड़े ' + T(x); }],
  [/^(₹[\d,]+)\/day$/, '$1/दिन'],
  [/^(.+)\/day · Joined (.+)$/, '$1/दिन · जुड़े $2'],
  [/^Balance: (.+)$/, 'बैलेंस: $1'],
  [/^as of (.+)$/i, '$1 तक'],
  [/^Before (.+)$/, '$1 से पहले'],
  [/^from (.+)$/, '$1 से'],
  [/^\+ (\d+) more$/, '+ $1 और'],
  [/^(\d+) active$/, '$1 सक्रिय'],
  [/^Inactive staff \((\d+)\)$/, 'निष्क्रिय स्टाफ़ ($1)'],
  [/^(Full|OT|Half|Absent|Present|Not Marked|Paid leave|Unmarked|Double): (.+)$/, function (m, k, v) { return T(k) + ': ' + (v === 'None' ? 'कोई नहीं' : v); }],
  [/^(\d+(?:\.\d+)?) days?$/, '$1 दिन'],
  [/^(\d+) staff$/, '$1 स्टाफ़'],
  [/^(\d+) people$/, '$1 लोग'],
  [/^(\d+) PL$/, '$1 PL'],
  [/^Saved (.+)$/, function (m, x) { return 'सेव हो गया: ' + x.split(' + ').map(T).join(' + '); }],
  [/^attendance for (\d+)$/, '$1 की हाज़िरी'],
  [/^(\d+) advances?$/, '$1 एडवांस'],
  [/^(\d+) remarks?$/, '$1 टिप्पणी'],
  [/^(.+) \(no paid leave\)$/, function (m, v) { return T(v) + ' (पेड छुट्टी नहीं)'; }],
  [/^Undone: (.+)$/, function (m, x) { return 'वापस लिया: ' + T(x); }],
  [/^Trial till (.+)$/, '$1 तक ट्रायल'],
  [/^(₹[\d,]+) recorded · paid till (.+)$/, '$1 दर्ज · $2 तक भुगतान'],
  [/^(₹[\d,]+) \+ GST · paid till (.+)$/, '$1 + GST · $2 तक भुगतान'],
  [/^Payment — (.+)$/, 'भुगतान — $1'],
  [/^(₹[\d,]+) advance saved for (.+)$/, '$2 का $1 एडवांस सेव हो गया'],
  [/^Added: (₹[\d,]+)\/day from (.+)$/, 'जोड़ा: $2 से $1/दिन'],
  [/^(.+) deactivated$/, '$1 निष्क्रिय'],
  [/^(.+) reactivated$/, '$1 फिर चालू'],
  [/^(.+) and their records deleted$/, '$1 और उनके रिकॉर्ड हट गए'],
  [/^Request (approved|rejected)$/, function (m, s) { return 'अनुरोध ' + T(s); }],
  [/^(.+)'s Ledger$/, '$1 का खाता'],
  [/^Delete (.+) and all records$/, '$1 और सारे रिकॉर्ड हटाएँ'],
  [/^Paid leave needs a reason — kept it for (\d+) (?:person|people)$/, 'पेड छुट्टी के लिए वजह चाहिए — $1 लोगों की पुरानी हाज़िरी रखी'],
  [/^Nothing in the guide matches “(.+)”$/, 'गाइड में “$1” से कुछ नहीं मिला'],
  [/^Current wage (₹[\d,]+)\/day applies to all dates \(no history set yet\)$/, 'मौजूदा मज़दूरी $1/दिन सभी तारीख़ों पर लागू है (अभी कोई इतिहास नहीं)'],
  [/^(.+) recovered from salary \(info only\)$/, '$1 तनख़्वाह से वसूल (सिर्फ़ जानकारी)'],
  [/^(.+?) \((\d\d\/\d\d\/\d{4})\)$/, function (m, a, d) { return T(a) + ' (' + d + ')'; }],
  [/^([^→]+) → ([^→]+)$/, function (m, a, b) { return T(a) + ' → ' + T(b); }],
  // notifications (saved in English, shown in each person's language)
  [/^(.+) marked attendance: (.+)$/, function (m, n, v) { return n + ' ने हाज़िरी लगाई: ' + T(v); }],
  [/^Your request has been (approved|rejected)\.?$/, function (m, st) { return 'आपका अनुरोध ' + T(st) + ' हो गया।'; }],
  [/^(₹[\d,]+) has been added to your account\.?$/, '$1 आपके खाते में जुड़ गए।'],
  [/^(.+) requested (₹[\d,]+)\.?$/, '$1 ने $2 माँगे।'],
  [/^(.+) requested leave from (\S+) to (\S+)\.?$/, '$1 ने $2 से $3 तक छुट्टी माँगी।'],
  // confirmations
  [/^Clear (.+)'s attendance for (.+)\?$/, '$1 की $2 की हाज़िरी हटाएँ?'],
  [/^Everyone already has attendance for (.+)\.?$/, '$1 के लिए सबकी हाज़िरी पहले से लगी है।'],
  [/^Change everyone to (.+)\?$/, function (m, v) { return 'क्या सबको ' + T(v) + ' कर दें?'; }],
  [/^Clear attendance for all (\d+) people on (.+)\?$/, '$2 को सभी $1 लोगों की हाज़िरी हटाएँ?'],
  [/^Delete (₹[\d,]+) advance for (.+)\?$/, '$2 का $1 का एडवांस हटाएँ?'],
  [/^You typed advances \/ remarks for (.+) on (.+) that aren't saved yet\.?$/, function (m, who, d) { return d + ' को ' + T(who) + ' के लिए लिखे एडवांस / टिप्पणियाँ अभी सेव नहीं हुए।'; }],
  [/^OK — save them, then go to (.+)$/, 'OK — उन्हें सेव करके $1 पर जाएँ'],
  [/^Cancel — stay on (.+)$/, 'Cancel — $1 पर ही रहें'],
  [/^Save wage changes for (.+)\?$/, '$1 की मज़दूरी के बदलाव सेव करें?'],
  [/^Last check: permanently delete (.+) and ALL their attendance, ledger entries and requests\?$/, 'आख़िरी बार पूछ रहे हैं: $1 और उनकी सारी हाज़िरी, खाते की एंट्री और अनुरोध हमेशा के लिए हटाएँ?'],
  [/^Record settlement of (₹[\d,]+) paid to (.+) on (.+)\?$/, '$3 को $2 को $1 का भुगतान दर्ज करें?'],
  [/^Remove wage entry from (.+)\?$/, '$1 से वाली मज़दूरी की एंट्री हटाएँ?'],
  [/^Deactivate (.+)\?$/, '$1 को निष्क्रिय करें?'],
  [/^Reactivate (.+)\?$/, '$1 को फिर चालू करें?'],
  [/^Create secure logins for (\d+) account\(s\)\?$/, '$1 खातों के सुरक्षित लॉगिन बनाएँ?'],
  [/^Extend (.+)'s free trial to (.+)\?$/, '$1 का फ़्री ट्रायल $2 तक बढ़ाएँ?'],
  [/^Pause (.+)\?$/, '$1 को रोकें?'],
  [/^Resume (.+)\?$/, '$1 को फिर शुरू करें?'],
  [/^Delete (.+)\?$/, '$1 को हटाएँ?'],
  [/^(.+) was removed, but some items could not be deleted:$/, '$1 हट गए, पर कुछ चीज़ें नहीं हट सकीं:'],
  [/^Secured (\d+) of (\d+) logins\.?$/, '$2 में से $1 लॉगिन सुरक्षित हुए।'],
  [/^All (\d+) logins secured\.?$/, 'सभी $1 लॉगिन सुरक्षित हो गए।'],
  [/^Request (approved|rejected)!?$/, function (m, s) { return 'अनुरोध ' + T(s); }],
  [/^(.+) · HazriPro(.*)$/, function (m, t, rest) { return T(t) + ' · HazriPro' + rest; }],
  [/^(.+) — what was owed when they joined \(or when you started using the app\)\.?$/, function (m, t) { return T(t) + ' — जुड़ते समय (या ऐप शुरू करते समय) कितना बाक़ी था।'; }],
  [/^(.+) · (.+) — no work that day, still paid\.?$/, function (m, a, b) { return T(a) + ' · ' + T(b) + ' — उस दिन काम नहीं, फिर भी भुगतान।'; }]
];
