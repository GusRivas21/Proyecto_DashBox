# Dependencias PHP para producción
FROM serversideup/php:8.3-fpm-nginx AS vendor

WORKDIR /var/www/html

COPY --chown=www-data:www-data composer.json composer.lock ./

RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --no-scripts \
    --no-autoloader


# Compilación de los recursos React y Vite
FROM node:22-bookworm-slim AS assets

WORKDIR /app

# Usa aquí la versión exacta que te muestre `pnpm --version` en Zorin.
ARG PNPM_VERSION=10

RUN corepack enable \
    && corepack prepare pnpm@${PNPM_VERSION} --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

# Ziggy se importa desde vendor/tightenco/ziggy durante la compilación.
COPY --from=vendor /var/www/html/vendor ./vendor

ARG VITE_APP_NAME=DashBox
ENV VITE_APP_NAME=${VITE_APP_NAME}

RUN pnpm build


# Imagen final: PHP, Nginx y la aplicación compilada
FROM serversideup/php:8.3-fpm-nginx

WORKDIR /var/www/html

ENV PHP_OPCACHE_ENABLE=1

COPY --from=vendor --chown=www-data:www-data \
    /var/www/html/vendor ./vendor

COPY --chown=www-data:www-data . .

COPY --from=assets --chown=www-data:www-data \
    /app/public/build ./public/build

RUN composer dump-autoload \
    --no-dev \
    --optimize \
    --no-interaction