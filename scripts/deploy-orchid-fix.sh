#!/bin/bash

# ============================================================================
# DEPLOY TO PRODUCTION - Деплой изменений на production сервер
# ============================================================================
# Использование: ./deploy-orchid-fix.sh
# ============================================================================

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Функции логирования
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }

# Данные сервера
SERVER_IP="your_server_ip"
SERVER_USER="root"
SERVER_DIR="/var/www/buildlify"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")/backend"

log_info "🔧 Деплой изменений на сервер $SERVER_IP"

cd "$BACKEND_DIR"

# Синхронизация Orchid Screens
log_info "Синхронизация Orchid Screens..."
rsync -avz \
    -e "ssh -o StrictHostKeyChecking=no" \
    app/Orchid/Screens/ \
    "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/app/Orchid/Screens/"

log_success "Файлы синхронизированы"

# Выполнение команд на сервере
log_info "Очистка кеша и перезапуск сервисов на сервере..."

ssh -o StrictHostKeyChecking=no "${SERVER_USER}@${SERVER_IP}" << 'ENDSSH'
    set -e
    
    cd /var/www/buildlify
    
    # Права доступа
    chown -R www-data:www-data app/Orchid/
    chmod -R 755 app/Orchid/
    
    # Очистка кеша
    php artisan config:clear
    php artisan cache:clear
    php artisan route:clear
    php artisan view:clear
    
    # Перезапуск PHP-FPM
    systemctl restart php8.2-fpm
    
    echo "✓ Исправление применено успешно!"
ENDSSH

log_success "🎉 Деплой завершен!"
log_info "Теперь можно проверить аналитику в админке"
