#!/bin/bash

# ============================================================================
# WATCH AND DEPLOY - Автоматический деплой при изменении файлов
# ============================================================================
# Отслеживает изменения в файлах и автоматически деплоит их на сервер
# Полезно для быстрой итерации при дебаге на production
# 
# Использование: ./watch-and-deploy.sh [server_ip]
# ============================================================================

set -e

SERVER_IP="${1:-}"
SERVER_USER="${SERVER_USER:-root}"
SERVER_DIR="/var/www/buildlify"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")/backend"

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[!]${NC} $1"; }

if [ -z "$SERVER_IP" ]; then
    echo "Использование: $0 <server_ip>"
    exit 1
fi

# Проверка наличия fswatch
if ! command -v fswatch &> /dev/null; then
    log_warning "fswatch не установлен!"
    echo ""
    echo "Установка:"
    echo "  macOS:   brew install fswatch"
    echo "  Linux:   apt install fswatch"
    exit 1
fi

log_info "👀 Отслеживание изменений в $BACKEND_DIR"
log_info "🚀 Автоматический деплой на $SERVER_IP"
log_info "Нажмите Ctrl+C для остановки"
echo ""

cd "$BACKEND_DIR"

# Директории для отслеживания
WATCH_DIRS=(
    "app/Http/Controllers"
    "app/Models"
    "app/Services"
    "routes"
    "config"
)

# Функция деплоя измененного файла
deploy_file() {
    local file=$1
    local rel_path="${file#$BACKEND_DIR/}"
    
    log_info "📝 Изменен: $rel_path"
    
    # Определяем директорию файла
    local dir_path=$(dirname "$rel_path")
    
    # Копируем файл на сервер
    scp -o StrictHostKeyChecking=no "$file" \
        "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/$rel_path" 2>/dev/null || {
        log_warning "Не удалось скопировать $rel_path"
        return
    }
    
    # Очищаем кеш на сервере
    ssh "${SERVER_USER}@${SERVER_IP}" \
        "cd $SERVER_DIR && php artisan cache:clear > /dev/null 2>&1" || true
    
    log_success "Задеплоен: $rel_path [$(date '+%H:%M:%S')]"
}

# Отслеживание изменений
fswatch -r "${WATCH_DIRS[@]}" | while read file; do
    # Игнорируем временные файлы
    if [[ "$file" == *"~"* ]] || [[ "$file" == *".swp"* ]] || [[ "$file" == *".tmp"* ]]; then
        continue
    fi
    
    # Деплоим только PHP файлы
    if [[ "$file" == *.php ]]; then
        deploy_file "$file"
    fi
done




