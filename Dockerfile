# stu-dent · imagen para Render (Laravel 12 + Inertia/React)
# Tres etapas: dependencias PHP → compilación del frontend → imagen final con Apache.

# ---------- 1. Dependencias de PHP (sin las de desarrollo) ----------
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts

# ---------- 2. Frontend (Vite) ----------
# Necesita vendor/ porque Ziggy (route() en React) vive en vendor/tightenco/ziggy.
FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --from=vendor /app /app
RUN npm run build

# ---------- 3. Imagen final ----------
FROM php:8.3-apache

# Extensiones de PHP: MySQL, zip (Word/PowerPoint), intl (fechas en español) y opcache.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libzip-dev libicu-dev ca-certificates \
    && docker-php-ext-install pdo_mysql zip intl opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Apache sirve la carpeta public/ de Laravel.
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri 's!AllowOverride None!AllowOverride All!g' /etc/apache2/apache2.conf \
    && echo "ServerName localhost" >> /etc/apache2/apache2.conf

# Límites de subida acordes a la sección Documentos (20 MB por archivo, hasta 10 a la vez).
RUN { \
      echo "upload_max_filesize=20M"; \
      echo "post_max_size=210M"; \
      echo "memory_limit=256M"; \
      echo "max_execution_time=120"; \
      echo "opcache.enable=1"; \
      echo "opcache.validate_timestamps=0"; \
    } > /usr/local/etc/php/conf.d/stu-dent.ini

WORKDIR /var/www/html
COPY --from=vendor /app /var/www/html
COPY --from=assets /app/public/build /var/www/html/public/build

RUN rm -f public/hot \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs storage/app/private \
    && chown -R www-data:www-data storage bootstrap/cache

COPY docker/start.sh /usr/local/bin/start.sh
RUN chmod +x /usr/local/bin/start.sh

# Render indica el puerto en $PORT (10000 por defecto).
ENV PORT=10000
EXPOSE 10000
CMD ["/usr/local/bin/start.sh"]
