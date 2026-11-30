#!/usr/bin/env bash
# Auto deploy SIR GAVA backend: only for verified pushes to main.
# Never restore code alone after starting database migrations.
set -Eeuo pipefail
umask 077

# GitHub Actions SSH is non-interactive: load the same Node/PM2 runtime as PuTTY.
export NVM_DIR="${NVM_DIR:-/root/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  . "$NVM_DIR/nvm.sh"
fi
for cmd in node npm pm2 nginx pg_dump pg_restore flock python3; do
  command -v "$cmd" >/dev/null || { echo "Falta herramienta: $cmd" >&2; exit 1; }
done

STAGING="${1:-}"
SHA="${2:-}"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo 'SHA de release inválido' >&2; exit 1; }
[[ "$STAGING" == "/tmp/sir-gava-backend-$SHA/extract" ]] || { echo 'Staging inválido' >&2; exit 1; }
[[ -s "$STAGING/dist/main.js" && -d "$STAGING/dist/generated/prisma" ]] || { echo 'Build incompleto' >&2; exit 1; }
[[ -f "$STAGING/prisma/migrations/20261123170000_reconcile_fall_protection_group_foreign_keys/migration.sql" ]] || {
  echo 'La rama main aún no incluye la versión base desplegada. Publicación bloqueada.' >&2
  exit 1
}

exec 9>/var/lock/sir-gava-deploy.lock
flock -w 1800 9 || { echo 'Otro despliegue está en curso' >&2; exit 1; }

NGINX=/etc/nginx/sites-available/app
SSOMA=/var/lib/gava/ssoma-evidence
RELEASE_ROOT=/opt/sir-gava-releases/backend
RELEASE="$RELEASE_ROOT/$SHA"
BACKUP="/var/backups/sir-gava/auto-$(date -u +%Y%m%dT%H%M%SZ)-${SHA:0:8}"
MAINTENANCE=0
BACKEND_STOPPED=0
MIGRATIONS_STARTED=0
REOPEN_STARTED=0

# The existing service is the source of the protected runtime configuration.
OLD_CWD="$(pm2 jlist | node -e '
let s=""; process.stdin.on("data", c=>s+=c);
process.stdin.on("end",()=>{
const p=JSON.parse(s).find(x=>x.name==="backend-epp-gava");
if(!p || !p.pm2_env.pm_cwd) process.exit(1);
process.stdout.write(p.pm2_env.pm_cwd);
});')"
[[ -f "$OLD_CWD/.env" ]] || { echo 'No se encontró .env del backend activo' >&2; exit 1; }
[[ -f "$NGINX" && -d "$SSOMA" ]] || { echo 'Falta configuración de producción' >&2; exit 1; }
nginx -t
install -d -m 0700 "$RELEASE_ROOT" /var/backups/sir-gava
[[ ! -e "$RELEASE" ]] || { echo 'Esta versión ya fue preparada. No se despliega dos veces.' >&2; exit 1; }
install -d -m 0700 "$RELEASE"
cp -a "$STAGING"/. "$RELEASE"/
cp -p "$OLD_CWD/.env" "$RELEASE/.env"
chmod 0600 "$RELEASE/.env"
if ! grep -q '^SSOMA_RETENTION_SCHEDULER_ENABLED=' "$RELEASE/.env"; then
  printf '\nSSOMA_RETENTION_SCHEDULER_ENABLED=false\n' >> "$RELEASE/.env"
fi

# Install before maintenance so downtime is kept short.
echo '== PREPARANDO DEPENDENCIAS DE PRODUCCIÓN =='
(cd "$RELEASE" && npm ci --omit=dev --no-audit --no-fund && test -s dist/main.js)

install -d -m 0700 "$BACKUP"
cp -p "$NGINX" "$BACKUP/nginx-app.before"
printf 'old_cwd=%s\nnew_cwd=%s\nsha=%s\n' "$OLD_CWD" "$RELEASE" "$SHA" > "$BACKUP/release-info.txt"

set_maintenance() {
  python3 - "$NGINX" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1]); s = p.read_text()
a = '    server_name sir.gavacyc.com www.sir.gavacyc.com;\n\n    root /var/www/frontend-epp-gava;'
b = '    server_name sir.gavacyc.com www.sir.gavacyc.com;\n    return 503;\n\n    root /var/www/frontend-epp-gava;'
if s.count(a) != 1: raise SystemExit('Nginx cambió: no coincide el bloque del SIR')
p.write_text(s.replace(a, b, 1))
PY
  nginx -t && systemctl reload nginx
}

code() {
  curl --noproxy '*' -ksS --connect-timeout 2 --max-time 5 \
    --resolve sir.gavacyc.com:443:127.0.0.1 \
    -o /dev/null -w '%{http_code}' "https://sir.gavacyc.com$1" || true
}

wait_codes() {
  local expected_front="$1" expected_api="$2" i
  for i in $(seq 1 25); do
    if [[ "$(code '/')" == "$expected_front" && "$(code '/api/documentation')" == "$expected_api" ]]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

restore_nginx() {
  cp -p "$BACKUP/nginx-app.before" "$NGINX"
  nginx -t && systemctl reload nginx
}

on_exit() {
  local rc=$?
  trap - EXIT
  if (( rc != 0 )); then
    echo "PUBLICACIÓN FALLIDA (código $rc). BACKUP=$BACKUP" >&2
    if (( MIGRATIONS_STARTED == 0 )); then
      # No schema changes: the old backend can safely be restarted.
      if (( BACKEND_STOPPED == 1 )); then pm2 restart backend-epp-gava --update-env || true; fi
      if (( MAINTENANCE == 1 )); then restore_nginx || true; fi
      echo 'No se modificó el esquema; servicio anterior recuperado cuando fue posible.' >&2
    else
      # There may be non-reversible schema changes. Keep writers blocked.
      if (( REOPEN_STARTED == 1 )); then
        set_maintenance || echo 'ALERTA: verificar mantenimiento Nginx manualmente' >&2
      fi
      echo 'MANTENER MANTENIMIENTO; NO iniciar backend antiguo sobre esquema nuevo.' >&2
      echo "Respaldo de recuperación: $BACKUP" >&2
    fi
  fi
  exit "$rc"
}
trap on_exit EXIT

echo '== MANTENIMIENTO EXCLUSIVO DEL SIR =='
MAINTENANCE=1
set_maintenance
wait_codes 503 503 || { echo 'Mantenimiento no confirmado, cancelando.' >&2; exit 1; }
pm2 stop backend-epp-gava
BACKEND_STOPPED=1

sessions=999
for i in $(seq 1 10); do
  sessions=$(sudo -u postgres psql -d postgres -Atc \
    "SELECT count(*) FROM pg_stat_activity WHERE datname='requestsgava' AND pid <> pg_backend_pid()")
  [[ "$sessions" == '0' ]] && break
  sleep 1
done
[[ "$sessions" == '0' ]] || { echo "Sesiones PostgreSQL activas: $sessions" >&2; exit 1; }

echo '== RESPALDO COORDINADO =='
sudo -u postgres pg_dump -Fc -d requestsgava > "$BACKUP/requestsgava.dump"
test -s "$BACKUP/requestsgava.dump"
pg_restore --list "$BACKUP/requestsgava.dump" >/dev/null
tar -C /var/lib/gava -czf "$BACKUP/ssoma-evidence.tar.gz" ssoma-evidence
tar -tzf "$BACKUP/ssoma-evidence.tar.gz" >/dev/null
(cd "$BACKUP" && sha256sum requestsgava.dump ssoma-evidence.tar.gz > SHA256SUMS && sha256sum -c SHA256SUMS)

echo '== APLICANDO MIGRACIONES =='
MIGRATIONS_STARTED=1
(cd "$RELEASE" && npm run prisma:migrate:deploy && npx prisma migrate status)

echo '== ACTIVANDO BACKEND =='
pm2 delete backend-epp-gava
pm2 start "$RELEASE/dist/main.js" --name backend-epp-gava --cwd "$RELEASE"
healthy=0
for i in $(seq 1 30); do
  if [[ "$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' --max-time 3 http://127.0.0.1:3001/documentation || true)" == '204' ]]; then
    healthy=1; break
  fi
  sleep 2
done
[[ "$healthy" -eq 1 ]] || { echo 'Backend no respondió HTTP 204' >&2; exit 1; }
pm2 save

echo '== REABRIENDO EL SIR =='
REOPEN_STARTED=1
restore_nginx
wait_codes 200 204 || { echo 'Reapertura no confirmada' >&2; exit 1; }
MAINTENANCE=0
REOPEN_STARTED=0
trap - EXIT
echo "DESPLIEGUE BACKEND COMPLETADO: $SHA. BACKUP=$BACKUP"
