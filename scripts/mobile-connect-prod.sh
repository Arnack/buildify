#!/bin/bash

# ============================================================================
# MOBILE CONNECT PROD - Переключение мобильного приложения на production API
# ============================================================================
# Помогает быстро переключить React Native приложение между:
# - Локальным API (для разработки)
# - Production API (для тестирования на реальном сервере)
# ============================================================================

set -e

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[!]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
MOBILE_DIR="$PROJECT_ROOT/mobile"

# Загрузить конфигурацию если есть
if [ -f "$SCRIPT_DIR/.env" ]; then
    source "$SCRIPT_DIR/.env"
fi

echo ""
echo "╔═══════════════════════════════════════════════╗"
echo "║   📱 Mobile App - Production API Setup       ║"
echo "╚═══════════════════════════════════════════════╝"
echo ""

# Проверка директории mobile
if [ ! -d "$MOBILE_DIR" ]; then
    log_error "Директория mobile не найдена: $MOBILE_DIR"
    exit 1
fi

cd "$MOBILE_DIR"

# Поиск конфигурационного файла API
API_CONFIG_FILES=(
    "src/config/api.js"
    "src/config/config.js"
    "src/constants/api.js"
    ".env"
    "env.production"
)

CONFIG_FILE=""
for file in "${API_CONFIG_FILES[@]}"; do
    if [ -f "$file" ]; then
        CONFIG_FILE="$file"
        break
    fi
done

if [ -z "$CONFIG_FILE" ]; then
    log_warning "Конфигурационный файл API не найден автоматически"
    echo ""
    echo "Возможные файлы:"
    for file in "${API_CONFIG_FILES[@]}"; do
        echo "  - $file"
    done
    echo ""
    read -p "Введите путь к конфигурационному файлу: " CONFIG_FILE
    
    if [ ! -f "$CONFIG_FILE" ]; then
        log_error "Файл не найден: $CONFIG_FILE"
        exit 1
    fi
fi

log_info "Найден конфигурационный файл: $CONFIG_FILE"
echo ""

# Меню выбора
echo "Выберите режим:"
echo ""
echo "  ${CYAN}1${NC} - ${GREEN}Production API${NC} (использовать сервер $SERVER_IP)"
echo "  ${CYAN}2${NC} - ${YELLOW}Local API${NC} (localhost:3000 для разработки)"
echo "  ${CYAN}3${NC} - ${BLUE}Custom API${NC} (указать свой URL)"
echo ""
read -p "Ваш выбор (1-3): " choice

case $choice in
    1)
        if [ -z "$SERVER_IP" ]; then
            log_warning "SERVER_IP не настроен в .env"
            read -p "Введите IP production сервера: " SERVER_IP
        fi
        
        API_URL="http://$SERVER_IP/api"
        MODE="production"
        ;;
    2)
        # Определить URL для локального API
        if [ "$(uname)" == "Darwin" ]; then
            # macOS - эмулятор iOS использует localhost
            API_URL="http://localhost:3000/api"
        else
            # Android эмулятор использует 10.0.2.2
            API_URL="http://10.0.2.2:3000/api"
        fi
        MODE="local"
        ;;
    3)
        read -p "Введите URL API (без /api на конце): " CUSTOM_URL
        API_URL="$CUSTOM_URL/api"
        MODE="custom"
        ;;
    *)
        log_error "Неверный выбор"
        exit 1
        ;;
esac

log_info "Настройка API URL: $API_URL"

# Создание бэкапа
if [ ! -f "$CONFIG_FILE.backup" ]; then
    cp "$CONFIG_FILE" "$CONFIG_FILE.backup"
    log_info "Создан бэкап: $CONFIG_FILE.backup"
fi

# Обновление конфигурации в зависимости от типа файла
if [[ "$CONFIG_FILE" == *.env* ]]; then
    # .env файл
    if grep -q "API_URL" "$CONFIG_FILE"; then
        sed -i.tmp "s|API_URL=.*|API_URL=$API_URL|" "$CONFIG_FILE"
        rm -f "$CONFIG_FILE.tmp"
    else
        echo "API_URL=$API_URL" >> "$CONFIG_FILE"
    fi
else
    # JavaScript файл
    if grep -q "API_URL" "$CONFIG_FILE" || grep -q "baseURL" "$CONFIG_FILE"; then
        # Обновить существующую строку
        sed -i.tmp "s|API_URL.*=.*['\"].*['\"]|API_URL: '$API_URL'|" "$CONFIG_FILE"
        sed -i.tmp "s|baseURL.*:.*['\"].*['\"]|baseURL: '$API_URL'|" "$CONFIG_FILE"
        rm -f "$CONFIG_FILE.tmp"
    else
        log_warning "Не найдена строка с API_URL или baseURL"
        log_info "Добавьте вручную: API_URL: '$API_URL'"
    fi
fi

log_success "Конфигурация обновлена!"
echo ""

# Перезапуск Metro bundler
log_info "Перезапуск Metro bundler..."
if [ -f "metro.pid" ]; then
    METRO_PID=$(cat metro.pid)
    if ps -p $METRO_PID > /dev/null 2>&1; then
        kill $METRO_PID
        log_info "Metro bundler остановлен (PID: $METRO_PID)"
    fi
fi

# Очистка кеша
log_info "Очистка кеша..."
rm -rf node_modules/.cache
rm -rf .metro

log_success "Готово!"
echo ""
echo "════════════════════════════════════════════"
echo "✅ Мобильное приложение настроено"
echo "════════════════════════════════════════════"
echo ""
echo "📱 Режим: ${CYAN}$MODE${NC}"
echo "🌐 API URL: ${GREEN}$API_URL${NC}"
echo ""
echo "📋 Следующие шаги:"
echo ""
if [ "$MODE" == "production" ]; then
    echo "  1. Убедитесь, что сервер доступен:"
    echo "     ${CYAN}curl $API_URL/health${NC}"
    echo ""
    echo "  2. Перезапустите приложение:"
    echo "     ${CYAN}npm start${NC}"
    echo "     ${CYAN}npx react-native run-android${NC}"
    echo ""
    echo "  3. Для просмотра логов сервера:"
    echo "     ${CYAN}cd $SCRIPT_DIR && ./server-logs.sh $SERVER_IP${NC}"
else
    echo "  1. Убедитесь, что локальный сервер запущен:"
    echo "     ${CYAN}cd ../backend && docker-compose up${NC}"
    echo ""
    echo "  2. Перезапустите приложение:"
    echo "     ${CYAN}npm start${NC}"
    echo "     ${CYAN}npx react-native run-android${NC}"
fi
echo ""
echo "💡 Для возврата к предыдущей конфигурации:"
echo "   ${CYAN}cp $CONFIG_FILE.backup $CONFIG_FILE${NC}"
echo ""
echo "════════════════════════════════════════════"




