#!/bin/bash
# bash tests/run.sh smoke hindi scan  — builds the site, serves it on 127.0.0.1:8099, runs each suite in a fresh emulator
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund
./build_site.sh
if ! curl -s -o /dev/null http://127.0.0.1:8099/; then
  (cd site && nohup python3 -m http.server 8099 --bind 127.0.0.1 > ../server.log 2>&1 &); sleep 1
fi
status=0
for t in "${@:-smoke hindi}"; do
  for s in $t; do
    echo "=== $s"
    timeout 600 npx firebase emulators:exec --only firestore,auth --project demo-attendpro "node $s.cjs" 2>&1 \
      | grep -E "^(ok|FAIL)|passed|errors:|timing|Error" | grep -v "MetadataLookupWarning" | cut -c1-260
    [ "${PIPESTATUS[0]}" = 0 ] || status=1
  done
done
exit $status
