#!/bin/bash

# ============================================================================
# SERVER LOGS - Просмотр логов с production сервера в реальном времени
# ============================================================================
# Использование: ./server-logs.sh [server_ip] [optional: log_type]
# Примеры:
#   ./server-logs.sh 1.2.3.4           - Laravel логи
#   ./server-logs.sh 1.2.3.4 nginx     - Nginx логи
#   ./server-logs.sh 1.2.3.4 queue     - Queue worker логи
#   ./server-logs.sh 1.2.3.4 php       - PHP-FPM логи
# ============================================================================

set -e

SERVER_IP="${1:-}"
LOG_TYPE="${2:-laravel}"
SERVER_USER="${SERVER_USER:-root}"

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }

if [ -z "$SERVER_IP" ]; then
    echo "Использование: $0 <server_ip> [log_type]"
    echo ""
    echo "Типы логов:"
    echo "  laravel  - Laravel логи (по умолчанию)"
    echo "  nginx    - Nginx access & error логи"
    echo "  queue    - Queue worker логи"
    echo "  php      - PHP-FPM логи"
    echo "  all      - Все логи одновременно"
    exit 1
fi

log_info "📋 Просмотр логов сервера $SERVER_IP ($LOG_TYPE)"
echo "Нажмите Ctrl+C для выхода"
echo "---"

case $LOG_TYPE in
    "laravel")
        ssh "${SERVER_USER}@${SERVER_IP}" "tail -f /var/www/buildlify/storage/logs/laravel.log"
        ;;
    "nginx")
        ssh "${SERVER_USER}@${SERVER_IP}" "tail -f /var/log/nginx/access.log /var/log/nginx/error.log"
        ;;
    "queue")
        ssh "${SERVER_USER}@${SERVER_IP}" "journalctl -u buildlify-queue -f"
        ;;
    "php")
        ssh "${SERVER_USER}@${SERVER_IP}" "tail -f /var/log/php8.2-fpm.log"
        ;;
    "all")
        ssh "${SERVER_USER}@${SERVER_IP}" "tail -f /var/www/buildlify/storage/logs/laravel.log /var/log/nginx/error.log"
        ;;
    *)
        echo "Неизвестный тип логов: $LOG_TYPE"
        exit 1
        ;;
esac




