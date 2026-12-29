#!/bin/sh
set -e

if [ -z "$APP_KEY" ]; then
    echo "APP_KEY belum diisi. Buat dengan: docker compose run --rm --no-deps --entrypoint php api artisan key:generate --show" >&2
    exit 1
fi

if [ "$RUN_MIGRATIONS" = "true" ]; then
    php artisan migrate --force
    php artisan db:seed --class=RoleSeeder --force
    if [ "$SEED_PLANS" = "true" ]; then
        php artisan db:seed --class=SubscriptionPlanSeeder --force
    fi
fi

php artisan config:cache
php artisan route:cache
php artisan event:cache

exec "$@"
