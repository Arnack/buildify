#!/usr/bin/env sh
set -e

# Wait for database to be ready (Postgres by default)
DB_CONNECTION="${DB_CONNECTION:-pgsql}"
DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_DATABASE="${DB_DATABASE:-laravel}"
DB_USERNAME="${DB_USERNAME:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"

if [ "$DB_CONNECTION" = "pgsql" ]; then
  echo "Waiting for PostgreSQL at ${DB_HOST}:${DB_PORT}..."
  i=0
  until php -r "new PDO('pgsql:host=${DB_HOST};port=${DB_PORT};dbname=${DB_DATABASE}','${DB_USERNAME}','${DB_PASSWORD}');" 2>/dev/null; do
    i=$((i+1))
    if [ $i -ge 60 ]; then
      echo "Database not ready after 60s, continuing anyway..."
      break
    fi
    sleep 1
  done
fi

# Run migrations (non-fatal in dev)
set +e
yes | php artisan migrate --force
set -e

# Start queue worker in background
php artisan queue:work --daemon --tries=3 --timeout=300 &

# Start PHP-FPM in foreground
php-fpm -F
