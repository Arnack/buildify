#!/bin/bash

# ============================================================================
# DEV TO PROD - Полный цикл: локальное изменение → тест → деплой на прод
# ============================================================================
# Этот скрипт помогает быстро:
# 1. Протестировать изменения локально
# 2. Задеплоить на production
# 3. Проверить логи
# ============================================================================

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[!]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }

# Конфигурация (можно переопределить через переменные окружения)
SERVER_IP="${SERVER_IP:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")/backend"

# Проверка конфигурации
if [ -z "$SERVER_IP" ]; then
    log_error "Установите переменную SERVER_IP!"
    echo ""
    echo "Варианты:"
    echo "  1. export SERVER_IP=1.2.3.4"
    echo "  2. SERVER_IP=1.2.3.4 $0"
    echo "  3. Создайте файл .env в scripts/ с SERVER_IP=1.2.3.4"
    exit 1
fi

# Загрузка .env если есть
if [ -f "$SCRIPT_DIR/.env" ]; then
    source "$SCRIPT_DIR/.env"
fi

echo "╔════════════════════════════════════════════╗"
echo "║   DEV → PROD Deployment Workflow          ║"
echo "╚════════════════════════════════════════════╝"
echo ""
log_info "🎯 Сервер: $SERVER_IP"
echo ""

# Шаг 1: Проверка изменений
log_info "📝 Шаг 1: Проверка локальных изменений"
cd "$BACKEND_DIR"

if ! git diff --quiet; then
    log_warning "Есть несохраненные изменения:"
    git status --short
    echo ""
    read -p "Продолжить? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
else
    log_success "Нет несохраненных изменений"
fi

# Шаг 2: Локальное тестирование (опционально)
echo ""
log_info "🧪 Шаг 2: Локальное тестирование"
read -p "Запустить локальные тесты? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log_info "Запуск тестов..."
    docker exec buildify-php php artisan test || {
        log_error "Тесты провалились!"
        read -p "Продолжить деплой? (y/n) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    }
    log_success "Тесты пройдены"
fi

# Шаг 3: Деплой
echo ""
log_info "🚀 Шаг 3: Деплой на production"
"$SCRIPT_DIR/quick-deploy.sh" "$SERVER_IP" all

# Шаг 4: Проверка
echo ""
log_info "🔍 Шаг 4: Проверка работоспособности"

# Проверка HTTP
log_info "Проверка HTTP доступности..."
if curl -f -s "http://$SERVER_IP/api/health" > /dev/null 2>&1; then
    log_success "API доступен"
else
    log_warning "API не отвечает или нет /api/health endpoint"
fi

# Показать последние логи
echo ""
log_info "📋 Последние 20 строк логов:"
ssh "root@$SERVER_IP" "tail -n 20 /var/www/buildlify/storage/logs/laravel.log" || log_warning "Не удалось получить логи"

# Шаг 5: Мониторинг
echo ""
log_info "📊 Шаг 5: Мониторинг"
echo ""
echo "Деплой завершен! Варианты дальнейших действий:"
echo ""
echo "  1. Просмотр логов в реальном времени:"
echo "     $SCRIPT_DIR/server-logs.sh $SERVER_IP"
echo ""
echo "  2. Открыть SSH сессию:"
echo "     $SCRIPT_DIR/server-exec.sh $SERVER_IP shell"
echo ""
echo "  3. Выполнить команду на сервере:"
echo "     $SCRIPT_DIR/server-exec.sh $SERVER_IP \"php artisan route:list\""
echo ""
read -p "Открыть логи в реальном времени? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    "$SCRIPT_DIR/server-logs.sh" "$SERVER_IP" laravel
fi




