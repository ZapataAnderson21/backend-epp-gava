const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const root = join(__dirname, '..', '..');
const workflow = readFileSync(join(root, '.github/workflows/deploy.yml'), 'utf8');
const publisherPath = join(__dirname, 'sir-gava-backend-auto-publish.sh');
const publisher = readFileSync(publisherPath, 'utf8');

test('push a main valida y publica; PR solo valida', () => {
  assert.match(workflow, /push:\s*\n\s+branches:\s*\n\s+- main/);
  assert.match(workflow, /pull_request:\s*\n\s+branches:\s*\n\s+- main/);
  assert.doesNotMatch(workflow, /pull_request_target:/);
  assert.match(workflow, /github\.event_name == 'push' \|\| github\.event_name == 'workflow_dispatch'/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /needs: verify/);
  assert.match(workflow, /environment:\s*\n\s+name: production/);
});

test('manual mantiene verificación del SHA y push no requiere aprobación SHA', () => {
  assert.match(workflow, /if \[ "\$GITHUB_EVENT_NAME" = 'workflow_dispatch' \]/);
  assert.match(workflow, /test "\$AUTHORIZED_COMMIT" = "\$GITHUB_SHA"/);
});

test('release incluye migraciones, binario, configuración y publicador', () => {
  assert.match(workflow, /npm run build/);
  assert.match(workflow, /tar -czf sir-gava-backend-release\.tar\.gz/);
  assert.match(workflow, /dist prisma prisma\.config\.ts package\.json package-lock\.json/);
  assert.match(workflow, /sir-gava-backend-auto-publish\.sh/);
  assert.match(workflow, /migrations\/20261123170000_reconcile_fall_protection_group_foreign_keys/);
});

test('publicador hace backup antes de migrar, con bloqueo de escritores', () => {
  const maintenance = publisher.indexOf("set_maintenance\nwait_codes 503 503");
  const stop = publisher.indexOf('pm2 stop backend-epp-gava');
  const backup = publisher.indexOf('sudo -u postgres pg_dump -Fc -d requestsgava');
  const migrate = publisher.indexOf('npm run prisma:migrate:deploy');
  const activate = publisher.indexOf('pm2 start "$RELEASE/dist/main.js"');
  assert.ok(maintenance > 0 && stop > maintenance);
  assert.ok(backup > stop && migrate > backup && activate > migrate);
  assert.match(publisher, /tar -C \/var\/lib\/gava -czf .*ssoma-evidence\.tar\.gz/);
  assert.match(publisher, /sha256sum -c SHA256SUMS/);
  assert.match(publisher, /flock -w 1800 9/);
});

test('no reinicia backend antiguo después de empezar migraciones', () => {
  assert.match(publisher, /if \(\( MIGRATIONS_STARTED == 0 \)\)/);
  assert.match(publisher, /MANTENER MANTENIMIENTO; NO iniciar backend antiguo/);
});

test('Bash del publicador pasa verificación de sintaxis', () => {
  const r = spawnSync('bash', ['-n', publisherPath], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
