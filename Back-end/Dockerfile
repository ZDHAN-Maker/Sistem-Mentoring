# syntax=docker/dockerfile:1

# ---- Dependensi PHP -------------------------------------------------------
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative --no-scripts

# ---- Aplikasi -------------------------------------------------------------
# FrankenPHP = server web + PHP dalam satu proses. composer.lock menuntut PHP >= 8.4.
FROM dunglas/frankenphp:1-php8.4-bookworm

RUN install-php-extensions pdo_mysql pdo_pgsql redis opcache pcntl intl zip bcmath gmp \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php.ini "$PHP_INI_DIR/conf.d/99-maccalos.ini"
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY docker/entrypoint.sh /usr/local/bin/maccalos-entrypoint

WORKDIR /app
COPY --from=vendor /app /app

RUN chmod +x /usr/local/bin/maccalos-entrypoint \
    && rm -f bootstrap/cache/*.php \
    && mkdir -p storage/app/public storage/app/private storage/logs \
        storage/framework/cache/data storage/framework/sessions storage/framework/views \
    && ln -sfn /app/storage/app/public public/storage \
    && chown -R www-data:www-data storage bootstrap/cache /data /config

USER www-data
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s \
    CMD curl -fsS http://127.0.0.1:8080/up || exit 1

ENTRYPOINT ["maccalos-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]
