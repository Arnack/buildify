#!/bin/bash

# ============================================================================
# QUICK DEPLOY - Быстрый деплой изменений на production сервер
# ============================================================================
# Использование: ./quick-deploy.sh [server_ip] [optional: component]
# Примеры:
#   ./quick-deploy.sh 1.2.3.4              - деплой всего бэкенда
#   ./quick-deploy.sh 1.2.3.4 controllers  - только контроллеры
#   ./quick-deploy.sh 1.2.3.4 models       - только модели
#   ./quick-deploy.sh 1.2.3.4 config       - только конфиги
# ============================================================================

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Переменные
SERVER_IP="${1:-your_server_ip}"
SERVER_USER="${SERVER_USER:-root}"
SERVER_DIR="${SERVER_DIR:-/var/www/buildlify}"
COMPONENT="${2:-all}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")/backend"

# Функции логирования
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[!]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }

# Справка
show_help() {
    echo "Использование: $0 [server_ip] [component]"
    echo ""
    echo "По умолчанию: server_ip=your_server_ip, component=all"
    echo ""
    echo "Компоненты:"
    echo "  all         - весь бэкенд (по умолчанию)"
    echo "  controllers - только контроллеры"
    echo "  models      - только модели"
    echo "  services    - только сервисы"
    echo "  config      - только конфиги"
    echo "  views       - только views"
    echo "  routes      - только routes"
    echo "  orchid      - только Orchid экраны"
}

if [[ "$1" == "-h" ]] || [[ "$1" == "--help" ]]; then
    show_help
    exit 0
fi

log_info "🚀 Быстрый деплой на сервер $SERVER_IP"
log_info "📦 Компонент: $COMPONENT"

cd "$BACKEND_DIR"

# Функция для синхронизации определенной директории
sync_dir() {
    local dir=$1
    local description=$2
    
    log_info "Синхронизация: $description..."
    rsync -avz --delete \
        -e "ssh -o StrictHostKeyChecking=no" \
        "$dir/" \
        "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/$dir/" \
        --exclude='.git' \
        --exclude='node_modules' \
        --exclude='vendor' \
        --exclude='storage' \
        --exclude='.env'
    
    log_success "$description синхронизирована"
}

# Деплой в зависимости от компонента
case $COMPONENT in
    "controllers")
        sync_dir "app/Http/Controllers" "Контроллеры"
        ;;
    "models")
        sync_dir "app/Models" "Модели"
        sync_dir "app/Observers" "Observers"
        ;;
    "services")
        sync_dir "app/Services" "Сервисы"
        ;;
    "config")
        sync_dir "config" "Конфигурация"
        ;;
    "views")
        sync_dir "resources/views" "Views"
        ;;
    "routes")
        sync_dir "routes" "Routes"
        ;;
    "orchid")
        sync_dir "app/Orchid/Screens" "Orchid Screens"
        ;;
    "all")
        log_info "Полная синхронизация бэкенда..."
        rsync -avz --delete \
            -e "ssh -o StrictHostKeyChecking=no" \
            --exclude='.git' \
            --exclude='node_modules' \
            --exclude='vendor' \
            --exclude='storage/logs/*' \
            --exclude='storage/framework/cache/*' \
            --exclude='storage/framework/sessions/*' \
            --exclude='storage/framework/views/*' \
            --exclude='storage/app/public/designs/*' \
            --exclude='.env' \
            --exclude='docker-compose.yml' \
            --exclude='Dockerfile' \
            ./ \
            "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/"
        
        log_success "Файлы синхронизированы"
        ;;
    *)
        log_error "Неизвестный компонент: $COMPONENT"
        exit 1
        ;;
esac

# Выполнение команд на сервере
log_info "Выполнение команд на сервере..."

ssh -o StrictHostKeyChecking=no "${SERVER_USER}@${SERVER_IP}" << 'ENDSSH'
    set -e
    
    cd /var/www/buildlify
    
    # Права доступа
    chown -R www-data:www-data .
    chmod -R 755 .
    chmod -R 775 storage bootstrap/cache
    
    # Очистка кеша
    php artisan config:clear
    php artisan cache:clear
    php artisan route:clear
    php artisan view:clear
    
    # Кеширование (опционально, можно закомментировать для дебага)
    # php artisan config:cache
    # php artisan route:cache
    # php artisan view:cache
    
    # Перезапуск сервисов
    systemctl restart php8.2-fpm
    systemctl restart buildlify-queue
    
    echo "✓ Деплой завершен успешно!"
ENDSSH

log_success "🎉 Деплой завершен!"
log_info "Проверьте работу на сервере: http://$SERVER_IP"

# Опционально: показать последние логи
read -p "Показать последние логи? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    ssh "${SERVER_USER}@${SERVER_IP}" "tail -n 50 /var/www/buildlify/storage/logs/laravel.log"
fi




