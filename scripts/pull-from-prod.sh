#!/bin/bash

# ============================================================================
# PULL FROM PROD - Скачивание актуального кода с production сервера
# ============================================================================
# Использование: ./pull-from-prod.sh [server_ip] [optional: component]
# Примеры:
#   ./pull-from-prod.sh 1.2.3.4              - весь бэкенд
#   ./pull-from-prod.sh 1.2.3.4 controllers  - только контроллеры
#   ./pull-from-prod.sh 1.2.3.4 models       - только модели
# ============================================================================

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Переменные
SERVER_IP="${1:-}"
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

# Загрузка .env если есть
if [ -f "$SCRIPT_DIR/.env" ]; then
    source "$SCRIPT_DIR/.env"
    SERVER_IP="${1:-$SERVER_IP}"
fi

# Проверка аргументов
if [ -z "$SERVER_IP" ]; then
    log_error "Укажите IP сервера!"
    echo "Использование: $0 <server_ip> [component]"
    echo ""
    echo "Компоненты:"
    echo "  all         - весь бэкенд (по умолчанию)"
    echo "  controllers - только контроллеры"
    echo "  models      - только модели"
    echo "  services    - только сервисы"
    echo "  config      - только конфиги"
    echo "  views       - только views"
    echo "  routes      - только routes"
    exit 1
fi

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   📥 Синхронизация с Production сервера   ║"
echo "╚════════════════════════════════════════════╝"
echo ""
log_info "🌐 Сервер: $SERVER_IP"
log_info "📦 Компонент: $COMPONENT"
echo ""

# Предупреждение
log_warning "⚠️  ВНИМАНИЕ!"
echo "Это действие перезапишет локальные файлы файлами с production сервера."
echo ""

# Проверка несохраненных изменений
cd "$BACKEND_DIR"
if ! git diff --quiet 2>/dev/null || ! git diff --cached --quiet 2>/dev/null; then
    log_error "У вас есть несохраненные изменения в Git!"
    echo ""
    git status --short
    echo ""
    read -p "Продолжить? Локальные изменения будут потеряны! (yes/no) " -r
    if [[ ! $REPLY == "yes" ]]; then
        log_info "Отменено пользователем"
        exit 0
    fi
else
    read -p "Продолжить синхронизацию? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log_info "Отменено пользователем"
        exit 0
    fi
fi

echo ""

# Создание бэкапа перед синхронизацией
log_info "📦 Создание локального бэкапа..."
BACKUP_DIR="$SCRIPT_DIR/../backup_before_pull_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

if [ "$COMPONENT" == "all" ]; then
    # Бэкап всего проекта
    rsync -a \
        --exclude='.git' \
        --exclude='node_modules' \
        --exclude='vendor' \
        --exclude='storage/logs/*' \
        --exclude='storage/framework/cache/*' \
        "$BACKEND_DIR/" "$BACKUP_DIR/"
else
    # Бэкап только конкретного компонента
    case $COMPONENT in
        "controllers")
            mkdir -p "$BACKUP_DIR/app/Http/"
            rsync -a "$BACKEND_DIR/app/Http/Controllers/" "$BACKUP_DIR/app/Http/Controllers/" 2>/dev/null || true
            ;;
        "models")
            mkdir -p "$BACKUP_DIR/app/"
            rsync -a "$BACKEND_DIR/app/Models/" "$BACKUP_DIR/app/Models/" 2>/dev/null || true
            rsync -a "$BACKEND_DIR/app/Observers/" "$BACKUP_DIR/app/Observers/" 2>/dev/null || true
            ;;
        "services")
            mkdir -p "$BACKUP_DIR/app/"
            rsync -a "$BACKEND_DIR/app/Services/" "$BACKUP_DIR/app/Services/" 2>/dev/null || true
            ;;
        "config")
            rsync -a "$BACKEND_DIR/config/" "$BACKUP_DIR/config/" 2>/dev/null || true
            ;;
        "views")
            mkdir -p "$BACKUP_DIR/resources/"
            rsync -a "$BACKEND_DIR/resources/views/" "$BACKUP_DIR/resources/views/" 2>/dev/null || true
            ;;
        "routes")
            rsync -a "$BACKEND_DIR/routes/" "$BACKUP_DIR/routes/" 2>/dev/null || true
            ;;
    esac
fi

log_success "Бэкап создан: $BACKUP_DIR"
echo ""

# Функция для синхронизации определенной директории
sync_from_server() {
    local dir=$1
    local description=$2
    
    log_info "📥 Скачивание: $description..."
    rsync -avz \
        -e "ssh -o StrictHostKeyChecking=no" \
        "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/$dir/" \
        "$BACKEND_DIR/$dir/" \
        --exclude='.git' \
        --exclude='node_modules' \
        --exclude='vendor' \
        --exclude='storage/logs/*' \
        --exclude='storage/framework/cache/*' \
        --exclude='storage/framework/sessions/*' \
        --exclude='storage/framework/views/*' \
        --exclude='.env'
    
    log_success "$description скачаны"
}

# Синхронизация в зависимости от компонента
case $COMPONENT in
    "controllers")
        sync_from_server "app/Http/Controllers" "Контроллеры"
        ;;
    "models")
        sync_from_server "app/Models" "Модели"
        sync_from_server "app/Observers" "Observers"
        ;;
    "services")
        sync_from_server "app/Services" "Сервисы"
        ;;
    "config")
        sync_from_server "config" "Конфигурация"
        ;;
    "views")
        sync_from_server "resources/views" "Views"
        ;;
    "routes")
        sync_from_server "routes" "Routes"
        ;;
    "all")
        log_info "📥 Полная синхронизация с сервера..."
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
            "${SERVER_USER}@${SERVER_IP}:${SERVER_DIR}/" \
            "$BACKEND_DIR/"
        
        log_success "Весь проект синхронизирован"
        ;;
    *)
        log_error "Неизвестный компонент: $COMPONENT"
        exit 1
        ;;
esac

echo ""
log_success "🎉 Синхронизация завершена!"
echo ""
echo "════════════════════════════════════════════"
echo "✅ Локальный код обновлен с production"
echo "════════════════════════════════════════════"
echo ""
echo "📦 Бэкап сохранен в:"
echo "   $BACKUP_DIR"
echo ""
echo "💡 Следующие шаги:"
echo ""
echo "   1. Проверить изменения:"
echo "      cd $BACKEND_DIR"
echo "      git status"
echo "      git diff"
echo ""
echo "   2. Если нужно, закоммитить изменения:"
echo "      git add ."
echo "      git commit -m 'Синхронизация с production'"
echo ""
echo "   3. Если что-то пошло не так, восстановить из бэкапа:"
echo "      rsync -a $BACKUP_DIR/ $BACKEND_DIR/"
echo ""
echo "════════════════════════════════════════════"




