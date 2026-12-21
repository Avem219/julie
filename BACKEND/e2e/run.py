# Starts a fresh seeded dev server on :3111, runs one browser script against it, stops the server.
#   python3 e2e/run.py browser-e2e.py            (needs Playwright + Chromium)
#   python3 e2e/run.py role-dashboards.py withpay  (also sets a test PAYMENT_WEBHOOK_SECRET)
import os, subprocess, sys, time, urllib.request, glob, shutil, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); B = 'http://localhost:3111'
script = sys.argv[1]; tmp = tempfile.mkdtemp(prefix='julie-e2e-')
env = dict(os.environ, DATABASE_PATH=f'{tmp}/e2e.db', API_KEY_HASH_PEPPER='e2e-pepper-value-1234567890', JULIE_DEV_SEED_PASSWORD='sample-password-1234', STORAGE_LOCAL_DIR=f'{tmp}/uploads', PORT='3111')
if len(sys.argv) > 2: env['PAYMENT_WEBHOOK_SECRET'] = 'e2e-webhook-secret-123456'
os.makedirs('/tmp/shots', exist_ok=True)
subprocess.run(['node', 'server/cli.ts', 'seed-dev'], cwd=ROOT, env=env, capture_output=True)
srv = subprocess.Popen(['node', 'server/index.ts'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(40):
        try: urllib.request.urlopen(B + '/api/health'); break
        except Exception: time.sleep(.5)
    r = subprocess.run(['python3', script], cwd=os.path.join(ROOT, 'e2e'), capture_output=True, text=True, timeout=300)
    print((r.stdout + r.stderr)[-1200:])
finally:
    srv.terminate(); shutil.rmtree(tmp, ignore_errors=True)
