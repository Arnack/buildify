#!/bin/bash

# ============================================================================
# SERVER EXEC - Выполнение команд на production сервере
# ============================================================================
# Использование: ./server-exec.sh [server_ip] [command]
# Примеры:
#   ./server-exec.sh 1.2.3.4 "php artisan route:list"
#   ./server-exec.sh 1.2.3.4 "php artisan cache:clear"
#   ./server-exec.sh 1.2.3.4 "php artisan migrate"
#   ./server-exec.sh 1.2.3.4 shell  - открыть интерактивную оболочку
# ============================================================================

set -e

SERVER_IP="${1:-}"
COMMAND="${2:-}"
SERVER_USER="${SERVER_USER:-root}"
SERVER_DIR="/var/www/buildlify"

# Цвета
BLUE='\033[0;34m'
GREEN='\033[0;32m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }

if [ -z "$SERVER_IP" ]; then
    echo "Использование: $0 <server_ip> <command>"
    echo ""
    echo "Примеры команд:"
    echo "  \"php artisan route:list\"     - Список всех роутов"
    echo "  \"php artisan cache:clear\"    - Очистка кеша"
    echo "  \"php artisan config:clear\"   - Очистка конфига"
    echo "  \"php artisan migrate\"        - Запуск миграций"
    echo "  \"php artisan tinker\"         - Запуск tinker"
    echo "  \"systemctl status php8.2-fpm\" - Статус PHP-FPM"
    echo "  shell                         - Открыть shell на сервере"
    exit 1
fi

if [ "$COMMAND" = "shell" ]; then
    log_info "Подключение к серверу $SERVER_IP..."
    ssh -t "${SERVER_USER}@${SERVER_IP}" "cd $SERVER_DIR && bash"
else
    if [ -z "$COMMAND" ]; then
        echo "Укажите команду для выполнения!"
        exit 1
    fi
    
    log_info "Выполнение команды на сервере $SERVER_IP"
    log_info "Команда: $COMMAND"
    echo "---"
    
    ssh "${SERVER_USER}@${SERVER_IP}" "cd $SERVER_DIR && $COMMAND"
    
    log_success "Команда выполнена"
fi




