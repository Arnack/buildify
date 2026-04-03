# ============================================
# Production image
# ============================================
FROM php:8.2-fpm

# Аргументы сборки
ARG APP_ENV=production
ARG BUILD_DATE
ARG VCS_REF

# Метаданные
LABEL maintainer="Buildlify Team" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.title="Buildlify Backend" \
      org.opencontainers.image.description="Laravel backend for Buildlify application"

# Устанавливаем переменные окружения
ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_NO_INTERACTION=1 \
    APP_ENV=${APP_ENV}

# ---- Установка системных пакетов и PHP расширений за один шаг ----
RUN apt-get update && apt-get install -y --no-install-recommends \
        # Базовые утилиты
        curl \
        git \
        unzip \
        zip \
        # Библиотеки для PHP расширений
        libpq-dev \
        libzip-dev \
        libpng-dev \
        libjpeg-dev \
        libfreetype6-dev \
        libonig-dev \
        libxml2-dev \
        # ImageMagick для конвертации AVIF/HEIC/WebP
        libmagickwand-dev \
        imagemagick \
    # Настраиваем и устанавливаем PHP расширения
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-configure zip \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_pgsql \
        mbstring \
        bcmath \
        exif \
        pcntl \
        gd \
        zip \
    # Устанавливаем Redis и Imagick расширения через PECL
    && pecl install redis imagick \
    && docker-php-ext-enable redis imagick \
    # Очищаем кэш apt и pecl
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/* /tmp/pear

# Устанавливаем Composer напрямую (обход Docker Hub rate limit)
RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer \
    && chmod +x /usr/local/bin/composer

# Устанавливаем рабочую директорию
WORKDIR /var/www/html

# ---- Копируем entrypoint скрипт ----
COPY service/entrypoint.sh /etc/entrypoint.sh
RUN chmod +x /etc/entrypoint.sh

# ---- Создаем оптимизированный php.ini для production ----
RUN echo "memory_limit = 512M" > /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "upload_max_filesize = 40M" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "post_max_size = 40M" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "max_execution_time = 60" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "; OPcache optimization" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.enable=1" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.enable_cli=1" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.memory_consumption=256" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.interned_strings_buffer=16" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.max_accelerated_files=20000" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.validate_timestamps=1" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.revalidate_freq=2" >> /usr/local/etc/php/conf.d/buildlify.ini \
    && echo "opcache.fast_shutdown=1" >> /usr/local/etc/php/conf.d/buildlify.ini

# ---- Копируем файлы приложения (используйте .dockerignore для исключения ненужных файлов) ----
COPY --chown=www-data:www-data . .

# ---- Устанавливаем зависимости Composer ----
RUN composer install \
    --no-interaction \
    --no-dev \
    --prefer-dist \
    --optimize-autoloader \
    --no-scripts \
    --no-progress

# ---- Удаляем symlink storage если существует ----
RUN rm -rf public/storage

# ---- Оптимизация Laravel ----
RUN composer dump-autoload --optimize --no-dev

# Копируем PHP-FPM конфигурацию
COPY docker/php-fpm/www.conf /usr/local/etc/php-fpm.d/www.conf

# Создаём необходимые директории и устанавливаем права
RUN mkdir -p storage/app/public \
    && mkdir -p storage/app/designs/init_images \
    && mkdir -p storage/app/designs/generated \
    && mkdir -p storage/framework/cache \
    && mkdir -p storage/framework/sessions \
    && mkdir -p storage/framework/views \
    && mkdir -p storage/logs \
    && mkdir -p bootstrap/cache \
    # Устанавливаем права
    && chown -R www-data:www-data /var/www/html \
    && find storage bootstrap/cache -type d -exec chmod 775 {} \; \
    && find storage bootstrap/cache -type f -exec chmod 664 {} \;

# Переключаемся на пользователя www-data для безопасности
USER www-data

# Открываем порт
EXPOSE 9000

# Переключаемся обратно на root для entrypoint
USER root

# Точка входа
ENTRYPOINT ["/etc/entrypoint.sh"]
