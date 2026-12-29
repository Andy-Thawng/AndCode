#!/usr/bin/env bash
# Optional developer check only. Uses disposable loopback emulators.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cli=${FIREBASE_BIN:-firebase}
jar=${FIRESTORE_EMULATOR_JAR:?Set FIRESTORE_EMULATOR_JAR to an absolute path}
test -f "$jar"
command -v "$cli" >/dev/null
tmp=$(mktemp -d)
cleanup(){
 if [[ -n "${fire:-}" ]]; then kill "$fire" 2>/dev/null || true; fi
 if [[ -n "${auth:-}" ]]; then kill "$auth" 2>/dev/null || true; fi
 rm -rf -- "$tmp"
}
trap cleanup EXIT
cd "$tmp"
echo '{"emulators":{"auth":{"host":"127.0.0.1","port":9099},"ui":{"enabled":false}}}' >firebase.json
export CI=1
"$cli" emulators:start --only auth --project demo-andcode --config firebase.json >auth.log 2>&1 &
auth=$!
for i in $(seq 1 90); do grep -q 'All emulators ready' auth.log && break; sleep 0.5; done
grep -q 'All emulators ready' auth.log || { tail -20 auth.log; exit 1; }
owner=$(node - <<'JS'
(async()=>{
 const resp=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'owner@example.test',password:'local-test-fixture',returnSecureToken:true})})
 const j=await resp.json()
 if(!resp.ok||!j.localId)throw Error(JSON.stringify(j.error))
 console.log(j.localId)
})()
JS
)
sed "s/REPLACE_WITH_YOUR_FIREBASE_AUTH_UID/$owner/g" "$root/firestore.rules" > test.rules
java -XX:ActiveProcessorCount=3 -Xmx480m -jar "$jar" --host 127.0.0.1 --port 8080 --project_id demo-andcode --rules test.rules > firestore.log 2>&1 &
fire=$!
for i in $(seq 1 40); do grep -q 'Dev App Server is now running' firestore.log && break; sleep .4; done
grep -q 'Dev App Server is now running' firestore.log || { tail -20 firestore.log; exit 1; }
cd "$root"
ANDCODE_EMULATORS=1 npm run test:e2e -- "${ANDCODE_SYNC_TEST_FILE:-tests/sync.spec.ts}" --output "${ANDCODE_SYNC_TEST_OUTPUT:-test-results-sync}" --trace off
