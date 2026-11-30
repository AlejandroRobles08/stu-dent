#!/bin/sh
# Arranque del contenedor en Render.
set -e
cd /var/www/html

# Apache escucha en el puerto que asigna Render.
sed -i "s/Listen 80$/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# El disco del plan gratuito se borra en cada reinicio: se recrean las carpetas.
mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs storage/app/private
chown -R www-data:www-data storage bootstrap/cache

# Descubre paquetes y cachea configuración, rutas y vistas con las variables de Render.
php artisan package:discover --ansi
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Crea o actualiza las tablas (sin borrar datos).
php artisan migrate --force

exec apache2-foreground
