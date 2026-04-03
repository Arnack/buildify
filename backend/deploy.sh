#!/bin/bash

# =============================================================================
# 🏗️ Buildify Backend Production Deployment Script
# =============================================================================
# Автоматическое развертывание Laravel бэкенда на облачном сервере Ubuntu 22.04+
# Включает: PHP 8.2, PostgreSQL, Redis, Nginx, SSL, Queue Worker, Soketi, Orchid
# =============================================================================

set -e  # Остановка при ошибке

# =============================================================================
# 🎨 ЦВЕТА ДЛЯ ЛОГИРОВАНИЯ
# =============================================================================
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# =============================================================================
# 📝 ФУНКЦИИ ЛОГИРОВАНИЯ
# =============================================================================
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓ SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[⚠ WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗ ERROR]${NC} $1"
}

log_step() {
    echo -e "\n${PURPLE}╔═══════════════════════════════════════════════════════════╗${NC}"
    echo -e "${PURPLE}║${NC} $1"
    echo -e "${PURPLE}╚═══════════════════════════════════════════════════════════╝${NC}\n"
}

# =============================================================================
# ⚙️ КОНФИГУРАЦИОННЫЕ ПЕРЕМЕННЫЕ
# =============================================================================
APP_NAME="buildlify"
APP_USER="www-data"
APP_DIR="/var/www/${APP_NAME}"
DOMAIN="${DOMAIN:-buildlify.site}"
DB_NAME="${DB_NAME:-buildify_production}"
DB_USER="${DB_USER:-buildlify_user}"
DB_PASSWORD="${DB_PASSWORD:-$(openssl rand -base64 32)}"
REDIS_PASSWORD="${REDIS_PASSWORD:-$(openssl rand -base64 32)}"

# Версии компонентов
PHP_VERSION="8.2"
NODE_VERSION="20"
POSTGRES_VERSION="15"

# =============================================================================
# 🔒 ПРОВЕРКА ROOT ПРАВ
# =============================================================================
check_root() {
    if [[ $EUID -ne 0 ]]; then
        log_error "Этот скрипт должен быть запущен с правами root"
        echo "Используйте: sudo ./deploy.sh"
        exit 1
    fi
}

# =============================================================================
# 🔍 ПРОВЕРКА ТРЕБОВАНИЙ СИСТЕМЫ
# =============================================================================
check_system_requirements() {
    log_step "🔍 Проверка системных требований"
    
    # Проверка версии Ubuntu
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        if [[ "$ID" != "ubuntu" ]]; then
            log_warning "Этот скрипт оптимизирован для Ubuntu. Вы используете: $ID"
        fi
        log_info "ОС: $PRETTY_NAME"
    fi
    
    # Проверка доступной памяти
    TOTAL_RAM=$(free -m | awk '/^Mem:/{print $2}')
    if [ "$TOTAL_RAM" -lt 2048 ]; then
        log_warning "Рекомендуется минимум 2GB RAM. Доступно: ${TOTAL_RAM}MB"
    else
        log_success "Доступная память: ${TOTAL_RAM}MB"
    fi
    
    # Проверка доступного места на диске
    AVAILABLE_DISK=$(df -BG / | awk 'NR==2 {print $4}' | sed 's/G//')
    if [ "$AVAILABLE_DISK" -lt 10 ]; then
        log_warning "Рекомендуется минимум 10GB свободного места. Доступно: ${AVAILABLE_DISK}GB"
    else
        log_success "Доступное место на диске: ${AVAILABLE_DISK}GB"
    fi
}

# =============================================================================
# 📦 ОБНОВЛЕНИЕ СИСТЕМЫ
# =============================================================================
update_system() {
    log_step "📦 Обновление системных пакетов"
    
    export DEBIAN_FRONTEND=noninteractive
    apt update
    apt upgrade -y
    apt autoremove -y
    
    log_success "Система обновлена"
}

# =============================================================================
# 🔧 УСТАНОВКА БАЗОВЫХ ПАКЕТОВ
# =============================================================================
install_base_packages() {
    log_step "🔧 Установка базовых инструментов"
    
    apt install -y \
        curl \
        wget \
        git \
        unzip \
        zip \
        software-properties-common \
        apt-transport-https \
        ca-certificates \
        gnupg \
        lsb-release \
        supervisor \
        htop \
        nano \
        vim \
        fail2ban \
        ufw \
        net-tools \
        dnsutils \
        certbot \
        python3-certbot-nginx
    
    log_success "Базовые пакеты установлены"
}

# =============================================================================
# 🐘 УСТАНОВКА PHP 8.2
# =============================================================================
install_php() {
    log_step "🐘 Установка PHP ${PHP_VERSION}"
    
    # Добавление репозитория Ondřej Surý (более надежный способ)
    export DEBIAN_FRONTEND=noninteractive
    
    # Установка необходимых пакетов для добавления репозитория
    apt install -y software-properties-common
    
    # Добавление GPG ключа
    LC_ALL=C.UTF-8 add-apt-repository ppa:ondrej/php -y 2>/dev/null || {
        log_warning "Ошибка add-apt-repository, используем альтернативный метод..."
        
        # Альтернативный способ через прямое добавление
        wget -qO /tmp/ondrej.gpg.key https://packages.sury.org/php/apt.gpg
        gpg --dearmor -o /etc/apt/trusted.gpg.d/ondrej-php.gpg /tmp/ondrej.gpg.key
        echo "deb https://packages.sury.org/php/ $(lsb_release -sc) main" > /etc/apt/sources.list.d/ondrej-php.list
        rm /tmp/ondrej.gpg.key
    }
    
    apt update
    
    # Установка PHP и всех необходимых расширений
    apt install -y \
        php${PHP_VERSION} \
        php${PHP_VERSION}-fpm \
        php${PHP_VERSION}-cli \
        php${PHP_VERSION}-common \
        php${PHP_VERSION}-mysql \
        php${PHP_VERSION}-pgsql \
        php${PHP_VERSION}-xml \
        php${PHP_VERSION}-xmlrpc \
        php${PHP_VERSION}-curl \
        php${PHP_VERSION}-gd \
        php${PHP_VERSION}-imagick \
        php${PHP_VERSION}-dev \
        php${PHP_VERSION}-imap \
        php${PHP_VERSION}-mbstring \
        php${PHP_VERSION}-opcache \
        php${PHP_VERSION}-soap \
        php${PHP_VERSION}-zip \
        php${PHP_VERSION}-intl \
        php${PHP_VERSION}-bcmath \
        php${PHP_VERSION}-redis \
        php${PHP_VERSION}-memcached
    
    # Настройка PHP-FPM
    log_info "Настройка PHP-FPM..."
    
    # Оптимизация php.ini для production
    PHP_INI="/etc/php/${PHP_VERSION}/fpm/php.ini"
    sed -i 's/upload_max_filesize = .*/upload_max_filesize = 350M/' $PHP_INI
    sed -i 's/post_max_size = .*/post_max_size = 350M/' $PHP_INI
    sed -i 's/memory_limit = .*/memory_limit = 512M/' $PHP_INI
    sed -i 's/max_execution_time = .*/max_execution_time = 300/' $PHP_INI
    sed -i 's/max_input_time = .*/max_input_time = 300/' $PHP_INI
    sed -i 's/;date.timezone =.*/date.timezone = UTC/' $PHP_INI
    sed -i 's/;cgi.fix_pathinfo=1/cgi.fix_pathinfo=0/' $PHP_INI
    
    # Включение OPcache для production
    sed -i 's/;opcache.enable=.*/opcache.enable=1/' $PHP_INI
    sed -i 's/;opcache.memory_consumption=.*/opcache.memory_consumption=256/' $PHP_INI
    sed -i 's/;opcache.interned_strings_buffer=.*/opcache.interned_strings_buffer=16/' $PHP_INI
    sed -i 's/;opcache.max_accelerated_files=.*/opcache.max_accelerated_files=10000/' $PHP_INI
    sed -i 's/;opcache.validate_timestamps=.*/opcache.validate_timestamps=0/' $PHP_INI
    
    # Настройка PHP-FPM pool
    FPM_POOL="/etc/php/${PHP_VERSION}/fpm/pool.d/www.conf"
    sed -i 's/;pm.max_requests = .*/pm.max_requests = 500/' $FPM_POOL
    sed -i 's/pm.max_children = .*/pm.max_children = 50/' $FPM_POOL
    sed -i 's/pm.start_servers = .*/pm.start_servers = 10/' $FPM_POOL
    sed -i 's/pm.min_spare_servers = .*/pm.min_spare_servers = 5/' $FPM_POOL
    sed -i 's/pm.max_spare_servers = .*/pm.max_spare_servers = 15/' $FPM_POOL
    
    systemctl enable php${PHP_VERSION}-fpm
    systemctl start php${PHP_VERSION}-fpm
    
    log_success "PHP ${PHP_VERSION} установлен и настроен"
    php -v
}

# =============================================================================
# 🎼 УСТАНОВКА COMPOSER
# =============================================================================
install_composer() {
    log_step "🎼 Установка Composer"
    
    # Проверка если composer уже установлен
    if command -v composer &> /dev/null; then
        log_warning "Composer уже установлен, пропускаем"
        composer --version
        return
    fi
    
    EXPECTED_CHECKSUM="$(php -r 'copy("https://composer.github.io/installer.sig", "php://stdout");' 2>/dev/null)" || {
        log_error "Не удалось получить checksum composer, используем прямую установку"
        wget -q https://getcomposer.org/composer-stable.phar -O /usr/local/bin/composer
        chmod +x /usr/local/bin/composer
        log_success "Composer установлен (альтернативный метод)"
        composer --version
        return
    }
    
    php -r "copy('https://getcomposer.org/installer', 'composer-setup.php');" || {
        log_error "Не удалось скачать installer composer"
        exit 1
    }
    
    ACTUAL_CHECKSUM="$(php -r "echo hash_file('sha384', 'composer-setup.php');")"
    
    if [ "$EXPECTED_CHECKSUM" != "$ACTUAL_CHECKSUM" ]; then
        log_error "Ошибка проверки Composer installer"
        rm composer-setup.php
        exit 1
    fi
    
    php composer-setup.php --quiet --install-dir=/usr/local/bin --filename=composer
    rm composer-setup.php
    
    log_success "Composer установлен"
    composer --version
}

# =============================================================================
# 📗 УСТАНОВКА NODE.JS
# =============================================================================
install_nodejs() {
    log_step "📗 Установка Node.js ${NODE_VERSION}"
    
    # Проверка если Node.js уже установлен
    if command -v node &> /dev/null; then
        CURRENT_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$CURRENT_VERSION" -ge "$NODE_VERSION" ]; then
            log_warning "Node.js версии $CURRENT_VERSION уже установлен, пропускаем"
            node --version
            npm --version
            return
        fi
    fi
    
    # Установка с таймаутом
    curl -fsSL --connect-timeout 30 --max-time 60 https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash - || {
        log_error "Ошибка при добавлении репозитория Node.js"
        exit 1
    }
    
    apt install -y nodejs
    
    # Установка глобальных пакетов
    npm install -g npm@latest --no-audit --no-fund
    npm install -g pm2 --no-audit --no-fund
    
    log_success "Node.js установлен"
    node --version
    npm --version
}

# =============================================================================
# 🌐 УСТАНОВКА NGINX
# =============================================================================
install_nginx() {
    log_step "🌐 Установка Nginx"
    
    apt install -y nginx
    
    # Настройка nginx.conf для оптимизации
    NGINX_CONF="/etc/nginx/nginx.conf"
    
    # Добавляем rate limiting зоны
    if ! grep -q "limit_req_zone" $NGINX_CONF; then
        sed -i '/http {/a \    # Rate Limiting\n    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;\n    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;' $NGINX_CONF
    fi
    
    systemctl enable nginx
    systemctl start nginx
    
    log_success "Nginx установлен"
    nginx -v
}

# =============================================================================
# 🐘 УСТАНОВКА POSTGRESQL
# =============================================================================
install_postgresql() {
    log_step "🐘 Установка PostgreSQL ${POSTGRES_VERSION}"
    
    apt install -y postgresql postgresql-contrib
    systemctl enable postgresql
    systemctl start postgresql
    
    # Ожидание запуска PostgreSQL
    sleep 3
    
    log_info "Создание базы данных и пользователя..."
    
    # Проверка и создание базы данных
    if sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw ${DB_NAME}; then
        log_warning "База данных ${DB_NAME} уже существует"
    else
        sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME};"
        log_success "База данных ${DB_NAME} создана"
    fi
    
    # Проверка и создание пользователя
    if sudo -u postgres psql -t -c "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
        log_warning "Пользователь ${DB_USER} уже существует, обновляем пароль"
        sudo -u postgres psql -c "ALTER USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"
    else
        sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"
        log_success "Пользователь ${DB_USER} создан"
    fi
    
    # Назначение прав
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};"
    sudo -u postgres psql -c "ALTER USER ${DB_USER} CREATEDB;"
    sudo -u postgres psql -d ${DB_NAME} -c "GRANT ALL ON SCHEMA public TO ${DB_USER};"
    
    log_success "PostgreSQL установлен и настроен"
}

# =============================================================================
# 🔴 УСТАНОВКА REDIS
# =============================================================================
install_redis() {
    log_step "🔴 Установка Redis"
    
    apt install -y redis-server
    
    # Настройка Redis
    REDIS_CONF="/etc/redis/redis.conf"
    sed -i "s|# requirepass foobared|requirepass ${REDIS_PASSWORD}|" $REDIS_CONF
    sed -i "s|bind 127.0.0.1 ::1|bind 127.0.0.1|" $REDIS_CONF
    sed -i "s|# maxmemory <bytes>|maxmemory 256mb|" $REDIS_CONF
    sed -i "s|# maxmemory-policy noeviction|maxmemory-policy allkeys-lru|" $REDIS_CONF
    
    systemctl enable redis-server
    systemctl restart redis-server
    
    log_success "Redis установлен и настроен"
    redis-cli --version
}

# =============================================================================
# 📂 КЛОНИРОВАНИЕ И НАСТРОЙКА ПРИЛОЖЕНИЯ
# =============================================================================
setup_application() {
    log_step "📂 Настройка приложения Buildify"
    
    # Создание директории приложения
    mkdir -p ${APP_DIR}
    
    # Копирование файлов
    if [ -f "composer.json" ]; then
        log_info "Копирование файлов приложения..."
        rsync -av --exclude='node_modules' --exclude='vendor' --exclude='.git' . ${APP_DIR}/
    else
        log_error "Файлы приложения не найдены. Запустите скрипт из директории backend/"
        exit 1
    fi
    
    cd ${APP_DIR}
    
    # Установка зависимостей Composer
    log_info "Установка PHP зависимостей..."
    COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --optimize-autoloader --no-interaction || {
        log_error "Ошибка установки Composer зависимостей"
        exit 1
    }
    
    # Установка зависимостей Node.js (если есть)
    if [ -f "package.json" ]; then
        log_info "Установка Node.js зависимостей..."
        
        # Используем npm install если node_modules нет, иначе пропускаем
        if [ ! -d "node_modules" ]; then
            npm install --production --no-audit --no-fund || log_warning "Ошибка установки npm зависимостей"
        else
            log_warning "node_modules уже существует, пропускаем установку"
        fi
        
        npm run build 2>/dev/null || log_warning "Build script не найден или завершился с ошибкой"
    fi
    
    # Создание необходимых директорий
    mkdir -p storage/app/public/designs/generated
    mkdir -p storage/app/private/licenses
    mkdir -p storage/framework/{sessions,views,cache}
    mkdir -p storage/logs
    mkdir -p bootstrap/cache
    
    # Создание .env файла
    if [ ! -f ".env" ]; then
        log_info "Создание .env файла..."
        create_env_file
    else
        log_warning ".env файл уже существует, пропускаем создание"
        log_warning "Проверьте что все настройки актуальны!"
    fi
    
    # Генерация ключа приложения (только если APP_KEY пустой)
    if ! grep -q "APP_KEY=base64:" .env 2>/dev/null; then
        log_info "Генерация APP_KEY..."
        php artisan key:generate --force
    else
        log_warning "APP_KEY уже установлен, пропускаем генерацию"
    fi
    
    # Создание символической ссылки для storage
    if [ ! -L "public/storage" ]; then
        log_info "Создание символической ссылки для storage..."
        php artisan storage:link
    else
        log_warning "Символическая ссылка storage уже существует"
    fi
    
    # Настройка прав доступа
    chown -R ${APP_USER}:${APP_USER} ${APP_DIR}
    chmod -R 755 ${APP_DIR}
    chmod -R 775 ${APP_DIR}/storage
    chmod -R 775 ${APP_DIR}/bootstrap/cache
    
    log_success "Приложение настроено"
}

# =============================================================================
# 📝 СОЗДАНИЕ .ENV ФАЙЛА
# =============================================================================
create_env_file() {
    cat > ${APP_DIR}/.env << EOF
# =============================================================================
# 🏗️ Buildify Production Configuration
# =============================================================================

APP_NAME=Buildify
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://${DOMAIN}

# Логирование
LOG_CHANNEL=stack
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=warning

# База данных (Production настройки)
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=${DB_NAME}
DB_USERNAME=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}

# Кэш и очереди
BROADCAST_DRIVER=pusher
CACHE_DRIVER=redis
FILESYSTEM_DISK=public
QUEUE_CONNECTION=redis
SESSION_DRIVER=redis
SESSION_LIFETIME=120

# Redis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=${REDIS_PASSWORD}
REDIS_PORT=6379
REDIS_PREFIX=buildify_

# Email (настройте свой SMTP)
MAIL_MAILER=smtp
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="noreply@${DOMAIN}"
MAIL_FROM_NAME="\${APP_NAME}"

# OpenAI Configuration (ОБЯЗАТЕЛЬНО НАСТРОИТЬ!)
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_ORGANIZATION=
OPENAI_REQUEST_TIMEOUT=120

# Stability AI Configuration (ОБЯЗАТЕЛЬНО НАСТРОИТЬ!)
STABILITY_API_KEY=your_stability_api_key_here
STABILITY_API_HOST=https://api.stability.ai
STABILITY_ENGINE_ID=stable-diffusion-xl-1024-v1-0

# Stripe Configuration (ОБЯЗАТЕЛЬНО НАСТРОИТЬ!)
STRIPE_KEY=pk_live_your_stripe_public_key
STRIPE_SECRET=sk_live_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
CASHIER_CURRENCY=aed
CASHIER_CURRENCY_LOCALE=ar_AE

# Soketi WebSocket Configuration
PUSHER_APP_ID=buildify-app
PUSHER_APP_KEY=buildify-key
PUSHER_APP_SECRET=buildify-secret
PUSHER_HOST=127.0.0.1
PUSHER_PORT=6001
PUSHER_SCHEME=https
PUSHER_APP_CLUSTER=mt1

# Vite (для фронтенда админки)
VITE_APP_NAME="\${APP_NAME}"
VITE_PUSHER_APP_KEY="\${PUSHER_APP_KEY}"
VITE_PUSHER_HOST="\${PUSHER_HOST}"
VITE_PUSHER_PORT="\${PUSHER_PORT}"
VITE_PUSHER_SCHEME="\${PUSHER_SCHEME}"
VITE_PUSHER_APP_CLUSTER="\${PUSHER_APP_CLUSTER}"

# Orchid Admin Panel
ORCHID_DOMAIN=${DOMAIN}/admin
EOF

    log_success ".env файл создан"
    log_warning "⚠️  ВАЖНО: Необходимо настроить API ключи в .env файле!"
}

# =============================================================================
# 🌐 НАСТРОЙКА NGINX
# =============================================================================
setup_nginx() {
    log_step "🌐 Настройка Nginx для ${DOMAIN}"
    
    cat > /etc/nginx/sites-available/${APP_NAME} << 'NGINX_EOF'
# Buildify Nginx Configuration
server {
    listen 80;
    listen [::]:80;
    server_name DOMAIN_PLACEHOLDER www.DOMAIN_PLACEHOLDER;
    
    # Для Let's Encrypt
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    # Редирект на HTTPS будет настроен certbot автоматически
    
    root APP_DIR_PLACEHOLDER/public;
    index index.php index.html;
    
    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # File Upload Limits
    client_max_body_size 350M;
    client_body_timeout 300s;
    client_header_timeout 60s;
    
    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss application/atom+xml image/svg+xml;
    
    # Main Location
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    # Static Files Caching
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
    
    # PHP Processing
    location ~ \.php$ {
        try_files $uri =404;
        fastcgi_split_path_info ^(.+\.php)(/.+)$;
        fastcgi_pass unix:/var/run/php/PHP_VERSION_PLACEHOLDER-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        
        fastcgi_connect_timeout 60s;
        fastcgi_send_timeout 300s;
        fastcgi_read_timeout 300s;
        
        fastcgi_buffer_size 128k;
        fastcgi_buffers 256 16k;
        fastcgi_busy_buffers_size 256k;
    }
    
    # Orchid Admin Protection
    location /admin {
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    # API Rate Limiting
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        try_files $uri $uri/ /index.php?$query_string;
    }
    
    # Hide Sensitive Files
    location ~ /\.(env|git) {
        deny all;
        return 404;
    }
    
    location ~ /(composer\.(json|lock)|package\.(json|lock))$ {
        deny all;
        return 404;
    }
    
    # Logging
    access_log /var/log/nginx/buildlify-access.log;
    error_log /var/log/nginx/buildlify-error.log;
}

# Soketi WebSocket Proxy (SSL будет настроен certbot автоматически)
upstream soketi {
    server 127.0.0.1:6001;
    keepalive 32;
}

server {
    listen 6001;
    listen [::]:6001;
    server_name DOMAIN_PLACEHOLDER;
    
    location / {
        proxy_pass http://soketi;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_connect_timeout 7d;
        proxy_send_timeout 7d;
        proxy_read_timeout 7d;
    }
}
NGINX_EOF
    
    # Замена плейсхолдеров
    sed -i "s|DOMAIN_PLACEHOLDER|${DOMAIN}|g" /etc/nginx/sites-available/${APP_NAME}
    sed -i "s|APP_DIR_PLACEHOLDER|${APP_DIR}|g" /etc/nginx/sites-available/${APP_NAME}
    sed -i "s|PHP_VERSION_PLACEHOLDER|${PHP_VERSION}|g" /etc/nginx/sites-available/${APP_NAME}
    
    # Активация сайта
    ln -sf /etc/nginx/sites-available/${APP_NAME} /etc/nginx/sites-enabled/
    rm -f /etc/nginx/sites-enabled/default
    
    # Тестирование конфигурации
    nginx -t
    systemctl reload nginx
    
    log_success "Nginx настроен"
}

# =============================================================================
# 🔌 УСТАНОВКА И НАСТРОЙКА SOKETI
# =============================================================================
setup_soketi() {
    log_step "🔌 Установка Soketi WebSocket Server"
    
    # Создание конфигурационного файла
    cat > ${APP_DIR}/soketi.config.json << EOF
{
    "debug": false,
    "port": 6001,
    "appManager.array.apps": [
        {
            "id": "buildify-app",
            "key": "buildify-key",
            "secret": "buildify-secret",
            "maxConnections": 1000,
            "enableClientMessages": true,
            "enabled": true,
            "maxBackendEventsPerSecond": 100,
            "maxClientEventsPerSecond": 100,
            "maxReadRequestsPerSecond": 100
        }
    ],
    "cors.credentials": true,
    "cors.origin": ["*"],
    "cors.methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    "cors.allowedHeaders": ["Origin", "Content-Type", "X-Auth-Token", "X-Requested-With", "Accept", "Authorization", "X-CSRF-TOKEN", "XSRF-TOKEN", "X-Socket-Id"]
}
EOF
    
    # Установка Soketi через npm
    if ! command -v soketi &> /dev/null; then
        log_info "Установка Soketi..."
        npm install -g @soketi/soketi --no-audit --no-fund
    else
        log_warning "Soketi уже установлен"
        soketi --version 2>/dev/null || true
    fi
    
    # Создание systemd сервиса для Soketi
    cat > /etc/systemd/system/soketi.service << EOF
[Unit]
Description=Soketi WebSocket Server
After=network.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}
ExecStart=/usr/bin/soketi start --config=${APP_DIR}/soketi.config.json
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
    
    systemctl daemon-reload
    systemctl enable soketi
    systemctl start soketi
    
    log_success "Soketi установлен и запущен"
}

# =============================================================================
# ⚙️ НАСТРОЙКА SYSTEMD СЕРВИСОВ
# =============================================================================
setup_systemd_services() {
    log_step "⚙️ Настройка systemd сервисов"
    
    # Laravel Queue Worker
    cat > /etc/systemd/system/${APP_NAME}-queue.service << EOF
[Unit]
Description=${APP_NAME} Queue Worker
After=network.target redis-server.service postgresql.service

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
Restart=always
RestartSec=5s
ExecStart=/usr/bin/php ${APP_DIR}/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600 --timeout=240
WorkingDirectory=${APP_DIR}
StandardOutput=append:/var/log/${APP_NAME}/queue-worker.log
StandardError=append:/var/log/${APP_NAME}/queue-worker-error.log

[Install]
WantedBy=multi-user.target
EOF
    
    # Laravel Scheduler (через cron)
    echo "* * * * * ${APP_USER} cd ${APP_DIR} && php artisan schedule:run >> /dev/null 2>&1" > /etc/cron.d/${APP_NAME}-scheduler
    chmod 0644 /etc/cron.d/${APP_NAME}-scheduler
    
    # Создание директории для логов
    mkdir -p /var/log/${APP_NAME}
    chown ${APP_USER}:${APP_USER} /var/log/${APP_NAME}
    
    # Активация сервисов
    systemctl daemon-reload
    systemctl enable ${APP_NAME}-queue
    systemctl start ${APP_NAME}-queue
    
    log_success "Systemd сервисы настроены"
}

# =============================================================================
# 🗄️ ЗАПУСК МИГРАЦИЙ И СИДЕРОВ
# =============================================================================
run_migrations() {
    log_step "🗄️ Запуск миграций базы данных"
    
    cd ${APP_DIR}
    
    # Очистка кэша перед миграциями
    php artisan config:clear
    php artisan cache:clear
    
    # Проверка есть ли уже миграции в базе
    MIGRATION_CHECK=$(php artisan migrate:status 2>&1 | grep -c "Migration table not found" || true)
    
    if [ "$MIGRATION_CHECK" -gt 0 ]; then
        log_info "Миграции ещё не выполнялись, запускаем первый раз..."
        php artisan migrate --force
    else
        log_info "Таблица миграций существует, выполняем обновление..."
        
        # Спросить пользователя о fresh migrate только если указано
        if [ "${FRESH_MIGRATE:-false}" = "true" ]; then
            log_warning "⚠️  ВНИМАНИЕ: будет выполнен migrate:fresh (удаление всех данных)!"
            php artisan migrate:fresh --force
        else
            log_info "Выполняем обычный migrate (безопасно)"
            php artisan migrate --force
        fi
    fi
    
    # Запуск сидеров (если указано)
    if [ "${RUN_SEEDERS:-false}" = "true" ]; then
        log_info "Запуск сидеров..."
        php artisan db:seed --force
    fi
    
    log_success "Миграции выполнены"
}

# =============================================================================
# 👤 СОЗДАНИЕ ADMIN ПОЛЬЗОВАТЕЛЯ ДЛЯ ORCHID
# =============================================================================
create_admin_user() {
    log_step "👤 Создание администратора для Orchid"
    
    cd ${APP_DIR}
    
    # Проверка наличия команды для создания админа
    if php artisan list | grep -q "orchid:admin"; then
        log_info "Создание администратора через Orchid..."
        
        # Используем переменные окружения или значения по умолчанию
        ADMIN_EMAIL="${ADMIN_EMAIL:-admin@${DOMAIN}}"
        
        # Генерируем пароль только если не указан
        if [ -z "$ADMIN_PASSWORD" ]; then
            ADMIN_PASSWORD=$(openssl rand -base64 12)
            log_warning "Сгенерирован случайный пароль: ${ADMIN_PASSWORD}"
        fi
        
        # Создание админа (только если ещё не существует)
        php artisan orchid:admin "${ADMIN_EMAIL}" "Admin" "${ADMIN_PASSWORD}" --force 2>/dev/null || {
            log_warning "Администратор возможно уже существует или произошла ошибка"
        }
        
        log_success "Администратор настроен"
        log_info "Email: ${ADMIN_EMAIL}"
        log_info "Пароль: ${ADMIN_PASSWORD}"
        log_info "Панель: https://${DOMAIN}/admin"
    else
        log_warning "Команда orchid:admin не найдена, создайте админа вручную после деплоя"
        log_info "Команда: php artisan orchid:admin admin@${DOMAIN} Admin password123"
    fi
}

# =============================================================================
# 🔒 НАСТРОЙКА SSL С LET'S ENCRYPT
# =============================================================================
setup_ssl() {
    if [ "${SKIP_SSL:-false}" = "true" ]; then
        log_warning "Пропуск настройки SSL (SKIP_SSL=true)"
        return
    fi
    
    if [ "${DOMAIN}" = "localhost" ] || [ "${DOMAIN}" = "127.0.0.1" ]; then
        log_warning "Пропуск SSL для localhost"
        return
    fi
    
    log_step "🔒 Настройка SSL сертификата"
    
    # Проверка DNS с таймаутом
    log_info "Проверка DNS записи для ${DOMAIN}..."
    if ! timeout 10 host ${DOMAIN} > /dev/null 2>&1; then
        log_warning "DNS запись для ${DOMAIN} не найдена или недоступна. Пропуск SSL."
        log_warning "Настройте DNS и запустите вручную:"
        log_warning "certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --non-interactive --agree-tos --email admin@${DOMAIN} --redirect"
        return
    fi
    
    # Используем переменную окружения или значение по умолчанию
    SSL_EMAIL="${SSL_EMAIL:-admin@${DOMAIN}}"
    
    # Получение сертификата
    log_info "Попытка получить SSL сертификат для ${DOMAIN}..."
    certbot --nginx \
        -d ${DOMAIN} \
        -d www.${DOMAIN} \
        --non-interactive \
        --agree-tos \
        --email "${SSL_EMAIL}" \
        --redirect \
        --no-eff-email 2>&1 | tee /tmp/certbot.log || {
        
        log_warning "Не удалось получить SSL сертификат автоматически"
        log_warning "Возможные причины:"
        log_warning "  - DNS ещё не распространился"
        log_warning "  - Порты 80/443 недоступны"
        log_warning "  - Достигнут лимит запросов Let's Encrypt"
        log_warning ""
        log_warning "Запустите вручную после настройки DNS:"
        log_warning "certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
        return
    }
    
    # Автоматическое обновление сертификата
    if ! crontab -l 2>/dev/null | grep -q "certbot renew"; then
        (crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -
    fi
    
    log_success "SSL сертификат установлен"
}

# =============================================================================
# 🔥 НАСТРОЙКА FIREWALL
# =============================================================================
setup_firewall() {
    log_step "🔥 Настройка UFW Firewall"
    
    ufw --force reset
    ufw default deny incoming
    ufw default allow outgoing
    
    # Разрешаем необходимые порты
    ufw allow ssh
    ufw allow 'Nginx Full'
    ufw allow 6001/tcp  # Soketi WebSocket
    
    # Включаем firewall
    ufw --force enable
    
    log_success "Firewall настроен"
    ufw status
}

# =============================================================================
# 📊 НАСТРОЙКА МОНИТОРИНГА
# =============================================================================
setup_monitoring() {
    log_step "📊 Настройка мониторинга и логирования"
    
    # Настройка logrotate
    cat > /etc/logrotate.d/${APP_NAME} << EOF
${APP_DIR}/storage/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0644 ${APP_USER} ${APP_USER}
    sharedscripts
    postrotate
        systemctl reload php${PHP_VERSION}-fpm > /dev/null 2>&1 || true
    endscript
}

/var/log/${APP_NAME}/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0644 ${APP_USER} ${APP_USER}
}

/var/log/nginx/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data adm
    sharedscripts
    postrotate
        nginx -s reload > /dev/null 2>&1 || true
    endscript
}
EOF
    
    log_success "Мониторинг настроен"
}

# =============================================================================
# 💾 СОЗДАНИЕ СКРИПТА РЕЗЕРВНОГО КОПИРОВАНИЯ
# =============================================================================
create_backup_script() {
    log_step "💾 Создание скрипта резервного копирования"
    
    mkdir -p /opt/backups/${APP_NAME}
    
    cat > /opt/backups/backup-${APP_NAME}.sh << 'BACKUP_EOF'
#!/bin/bash
# Buildify Backup Script

APP_NAME="buildlify"
APP_DIR="/var/www/${APP_NAME}"
BACKUP_DIR="/opt/backups/${APP_NAME}"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=30

# Создание директории для бэкапа
mkdir -p ${BACKUP_DIR}/${DATE}

echo "[$(date)] Starting backup..."

# Бэкап базы данных PostgreSQL
echo "Backing up database..."
sudo -u postgres pg_dump DB_NAME_PLACEHOLDER | gzip > ${BACKUP_DIR}/${DATE}/database.sql.gz

# Бэкап файлов приложения (без vendor и node_modules)
echo "Backing up application files..."
tar -czf ${BACKUP_DIR}/${DATE}/app_files.tar.gz \
    --exclude='vendor' \
    --exclude='node_modules' \
    --exclude='storage/logs' \
    --exclude='storage/framework/cache' \
    -C /var/www ${APP_NAME}

# Бэкап конфигурации Nginx
echo "Backing up nginx config..."
cp /etc/nginx/sites-available/${APP_NAME} ${BACKUP_DIR}/${DATE}/nginx.conf

# Бэкап .env файла
echo "Backing up .env file..."
cp ${APP_DIR}/.env ${BACKUP_DIR}/${DATE}/.env

# Размер бэкапа
BACKUP_SIZE=$(du -sh ${BACKUP_DIR}/${DATE} | cut -f1)
echo "Backup size: ${BACKUP_SIZE}"

# Удаление старых бэкапов
echo "Cleaning old backups..."
find ${BACKUP_DIR} -type d -name "20*" -mtime +${RETENTION_DAYS} -exec rm -rf {} \; 2>/dev/null

echo "[$(date)] Backup completed: ${DATE}"
BACKUP_EOF
    
    # Замена плейсхолдеров
    sed -i "s|DB_NAME_PLACEHOLDER|${DB_NAME}|g" /opt/backups/backup-${APP_NAME}.sh
    
    chmod +x /opt/backups/backup-${APP_NAME}.sh
    
    # Добавление в cron (ежедневно в 2:00 ночи)
    (crontab -l 2>/dev/null; echo "0 2 * * * /opt/backups/backup-${APP_NAME}.sh >> /var/log/backup.log 2>&1") | crontab -
    
    log_success "Скрипт резервного копирования создан"
    log_info "Путь: /opt/backups/backup-${APP_NAME}.sh"
}

# =============================================================================
# ⚡ ФИНАЛЬНАЯ ОПТИМИЗАЦИЯ
# =============================================================================
final_optimization() {
    log_step "⚡ Финальная оптимизация"
    
    cd ${APP_DIR}
    
    log_info "Кэширование конфигурации..."
    php artisan config:cache || log_warning "Ошибка кэширования config"
    php artisan route:cache || log_warning "Ошибка кэширования routes"
    php artisan view:cache || log_warning "Ошибка кэширования views"
    php artisan event:cache || log_warning "Ошибка кэширования events"
    
    log_info "Оптимизация автозагрузчика..."
    if [ -f "composer.json" ]; then
        composer dump-autoload --optimize --no-dev || log_warning "Ошибка оптимизации autoload"
    fi
    
    log_info "Перезапуск сервисов..."
    
    # Перезапуск только активных сервисов
    if systemctl is-active --quiet php${PHP_VERSION}-fpm; then
        systemctl restart php${PHP_VERSION}-fpm && log_success "PHP-FPM перезапущен"
    fi
    
    if systemctl is-active --quiet nginx; then
        systemctl restart nginx && log_success "Nginx перезапущен"
    fi
    
    if systemctl is-active --quiet ${APP_NAME}-queue 2>/dev/null; then
        systemctl restart ${APP_NAME}-queue && log_success "Queue Worker перезапущен"
    fi
    
    if systemctl is-active --quiet soketi 2>/dev/null; then
        systemctl restart soketi && log_success "Soketi перезапущен"
    fi
    
    log_success "Оптимизация завершена"
}

# =============================================================================
# 🧪 ПРОВЕРКА РАБОТОСПОСОБНОСТИ
# =============================================================================
health_check() {
    log_step "🧪 Проверка работоспособности системы"
    
    local all_ok=true
    
    # Проверка PHP-FPM
    if systemctl is-active --quiet php${PHP_VERSION}-fpm; then
        log_success "PHP-FPM работает"
    else
        log_error "PHP-FPM не запущен"
        all_ok=false
    fi
    
    # Проверка Nginx
    if systemctl is-active --quiet nginx; then
        log_success "Nginx работает"
    else
        log_error "Nginx не запущен"
        all_ok=false
    fi
    
    # Проверка PostgreSQL
    if systemctl is-active --quiet postgresql; then
        log_success "PostgreSQL работает"
    else
        log_error "PostgreSQL не запущен"
        all_ok=false
    fi
    
    # Проверка Redis
    if systemctl is-active --quiet redis-server; then
        log_success "Redis работает"
    else
        log_error "Redis не запущен"
        all_ok=false
    fi
    
    # Проверка Queue Worker
    if systemctl is-active --quiet ${APP_NAME}-queue; then
        log_success "Queue Worker работает"
    else
        log_error "Queue Worker не запущен"
        all_ok=false
    fi
    
    # Проверка Soketi
    if systemctl is-active --quiet soketi; then
        log_success "Soketi работает"
    else
        log_error "Soketi не запущен"
        all_ok=false
    fi
    
    # Проверка доступности приложения
    if curl -s -o /dev/null -w "%{http_code}" http://localhost | grep -q "200\|301\|302"; then
        log_success "Приложение доступно"
    else
        log_warning "Приложение может быть недоступно"
    fi
    
    if [ "$all_ok" = false ]; then
        log_warning "Некоторые сервисы не запущены. Проверьте логи."
    fi
}

# =============================================================================
# 📋 ВЫВОД ИТОГОВОЙ ИНФОРМАЦИИ
# =============================================================================
print_deployment_info() {
    clear
    
    echo -e "${GREEN}"
    cat << "EOF"
╔═══════════════════════════════════════════════════════════════════╗
║                                                                   ║
║   ██████╗ ██╗   ██╗██╗██╗     ██████╗ ██╗███████╗██╗   ██╗      ║
║   ██╔══██╗██║   ██║██║██║     ██╔══██╗██║██╔════╝╚██╗ ██╔╝     ║
║   ██████╔╝██║   ██║██║██║     ██║  ██║██║█████╗   ╚████╔╝      ║
║   ██╔══██╗██║   ██║██║██║     ██║  ██║██║██╔══╝    ╚██╔╝       ║
║   ██████╔╝╚██████╔╝██║███████╗██████╔╝██║██║        ██║        ║
║   ╚═════╝  ╚═════╝ ╚═╝╚══════╝╚═════╝ ╚═╝╚═╝        ╚═╝        ║
║                                                                   ║
║             🎉 РАЗВЕРТЫВАНИЕ ЗАВЕРШЕНО УСПЕШНО! 🎉              ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}📊 ИНФОРМАЦИЯ О РАЗВЕРТЫВАНИИ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}🌐 Приложение:${NC} ${APP_NAME}"
    echo -e "${BLUE}🔗 Домен:${NC} https://${DOMAIN}"
    echo -e "${BLUE}📂 Директория:${NC} ${APP_DIR}"
    echo -e "${BLUE}👤 Пользователь:${NC} ${APP_USER}"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}🗄️  БАЗА ДАННЫХ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}База данных:${NC} ${DB_NAME}"
    echo -e "${BLUE}Пользователь:${NC} ${DB_USER}"
    echo -e "${BLUE}Пароль:${NC} ${DB_PASSWORD}"
    echo -e "${BLUE}Хост:${NC} localhost:5432"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}🔴 REDIS${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}Пароль Redis:${NC} ${REDIS_PASSWORD}"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}🎛️  ПАНЕЛИ УПРАВЛЕНИЯ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}🌟 Orchid Admin:${NC} https://${DOMAIN}/admin"
    echo -e "${BLUE}📡 API Endpoint:${NC} https://${DOMAIN}/api"
    echo -e "${BLUE}🔌 WebSocket:${NC} wss://${DOMAIN}:6001"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}⚙️  СЕРВИСЫ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}• PHP-FPM:${NC} systemctl status php${PHP_VERSION}-fpm"
    echo -e "${BLUE}• Nginx:${NC} systemctl status nginx"
    echo -e "${BLUE}• PostgreSQL:${NC} systemctl status postgresql"
    echo -e "${BLUE}• Redis:${NC} systemctl status redis-server"
    echo -e "${BLUE}• Queue Worker:${NC} systemctl status ${APP_NAME}-queue"
    echo -e "${BLUE}• Soketi:${NC} systemctl status soketi"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}📝 ЛОГИ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}• Laravel:${NC} tail -f ${APP_DIR}/storage/logs/laravel.log"
    echo -e "${BLUE}• Queue:${NC} tail -f /var/log/${APP_NAME}/queue-worker.log"
    echo -e "${BLUE}• Nginx:${NC} tail -f /var/log/nginx/buildlify-error.log"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${RED}⚠️  ВАЖНЫЕ ДЕЙСТВИЯ ПОСЛЕ РАЗВЕРТЫВАНИЯ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${YELLOW}1.${NC} Отредактируйте .env файл:"
    echo -e "   ${BLUE}nano ${APP_DIR}/.env${NC}"
    echo ""
    echo -e "   Настройте следующие параметры:"
    echo -e "   ${RED}✗${NC} OPENAI_API_KEY (обязательно!)"
    echo -e "   ${RED}✗${NC} STABILITY_API_KEY (обязательно!)"
    echo -e "   ${RED}✗${NC} STRIPE_KEY и STRIPE_SECRET (обязательно!)"
    echo -e "   ${RED}✗${NC} MAIL_* настройки (для email уведомлений)"
    echo ""
    echo -e "${YELLOW}2.${NC} После изменения .env очистите кэш:"
    echo -e "   ${BLUE}cd ${APP_DIR} && php artisan config:cache${NC}"
    echo ""
    echo -e "${YELLOW}3.${NC} Настройте Stripe Webhook:"
    echo -e "   URL: ${BLUE}https://${DOMAIN}/api/stripe/webhook${NC}"
    echo -e "   Events: checkout.session.completed, payment_intent.succeeded"
    echo ""
    echo -e "${YELLOW}4.${NC} Создайте первого администратора:"
    echo -e "   ${BLUE}cd ${APP_DIR} && php artisan orchid:admin admin@${DOMAIN} Admin password123${NC}"
    echo ""
    echo -e "${YELLOW}5.${NC} Запустите первый backup:"
    echo -e "   ${BLUE}/opt/backups/backup-${APP_NAME}.sh${NC}"
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC} ${YELLOW}🔧 ПОЛЕЗНЫЕ КОМАНДЫ${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${BLUE}# Перезапуск всех сервисов${NC}"
    echo -e "systemctl restart php${PHP_VERSION}-fpm nginx ${APP_NAME}-queue soketi"
    echo ""
    echo -e "${BLUE}# Очистка кэша Laravel${NC}"
    echo -e "cd ${APP_DIR} && php artisan cache:clear && php artisan config:clear"
    echo ""
    echo -e "${BLUE}# Просмотр логов Queue Worker${NC}"
    echo -e "journalctl -u ${APP_NAME}-queue -f"
    echo ""
    echo -e "${BLUE}# Мониторинг Queue${NC}"
    echo -e "cd ${APP_DIR} && php artisan queue:monitor"
    echo ""
    echo -e "${BLUE}# Создание backup${NC}"
    echo -e "/opt/backups/backup-${APP_NAME}.sh"
    echo ""
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║          🎉 Buildify успешно развёрнут и готов к работе! 🎉      ║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

# =============================================================================
# 🚀 ГЛАВНАЯ ФУНКЦИЯ
# =============================================================================
main() {
    echo -e "${PURPLE}"
    cat << "EOF"
╔═══════════════════════════════════════════════════════════════════╗
║                                                                   ║
║   ██████╗ ██╗   ██╗██╗██╗     ██████╗ ██╗███████╗██╗   ██╗      ║
║   ██╔══██╗██║   ██║██║██║     ██╔══██╗██║██╔════╝╚██╗ ██╔╝     ║
║   ██████╔╝██║   ██║██║██║     ██║  ██║██║█████╗   ╚████╔╝      ║
║   ██╔══██╗██║   ██║██║██║     ██║  ██║██║██╔══╝    ╚██╔╝       ║
║   ██████╔╝╚██████╔╝██║███████╗██████╔╝██║██║        ██║        ║
║   ╚═════╝  ╚═════╝ ╚═╝╚══════╝╚═════╝ ╚═╝╚═╝        ╚═╝        ║
║                                                                   ║
║              🚀 PRODUCTION DEPLOYMENT SCRIPT 🚀                   ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}\n"
    
    log_info "Начало развертывания Buildify Backend..."
    log_info "Домен: ${DOMAIN}"
    
    # Выполнение всех шагов развертывания
    check_root
    check_system_requirements
    update_system
    install_base_packages
    install_php
    install_composer
    install_nodejs
    install_nginx
    install_postgresql
    install_redis
    setup_application
    setup_nginx
    setup_soketi
    setup_systemd_services
    run_migrations
    create_admin_user
    setup_ssl
    setup_firewall
    setup_monitoring
    create_backup_script
    final_optimization
    health_check
    print_deployment_info
}

# =============================================================================
# 🎬 ЗАПУСК СКРИПТА
# =============================================================================
main "$@"
