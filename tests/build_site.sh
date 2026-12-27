#!/bin/bash
# Copy the app into tests/site/ and point it at the emulators (Firestore 8085, Auth 9099, project demo-attendpro)
cd "$(dirname "$0")"
ROOT=..
mkdir -p site && cp $ROOT/*.html $ROOT/*.js $ROOT/*.json $ROOT/*.png site/ 2>/dev/null
python3 - <<'PY'
p = 'site/index.html'; s = open(p).read()
a = 'const staffAuth = initializeAuth(staffAdminApp, { persistence: inMemoryPersistence });'
assert a in s, 'emulator hook not found in index.html'
s = s.replace(a, a + '''
const { connectFirestoreEmulator } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
const { connectAuthEmulator } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
connectFirestoreEmulator(db, '127.0.0.1', 8085);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectAuthEmulator(staffAuth, 'http://127.0.0.1:9099', { disableWarnings: true });''', 1)
s = s.replace('projectId: "attendpro-amar"', 'projectId: "demo-attendpro"')
open(p, 'w').write(s)
print('site built')
PY
