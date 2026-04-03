#!/bin/bash

# ============================================================================
# SETUP DEPLOYMENT - Первоначальная настройка deployment инструментов
# ============================================================================
# Этот скрипт помогает настроить все необходимое для работы с production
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
log_step() { echo -e "${CYAN}[STEP]${NC} $1"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   🚀 Production Deployment Setup          ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Шаг 1: Проверка зависимостей
log_step "1. Проверка зависимостей"

# SSH
if command -v ssh &> /dev/null; then
    log_success "SSH установлен"
else
    log_error "SSH не найден! Установите OpenSSH."
    exit 1
fi

# rsync
if command -v rsync &> /dev/null; then
    log_success "rsync установлен"
else
    log_warning "rsync не найден. Рекомендуется установить: brew install rsync"
fi

# fswatch (опционально, для watch-and-deploy)
if command -v fswatch &> /dev/null; then
    log_success "fswatch установлен (для auto-deploy)"
else
    log_warning "fswatch не найден (нужен для watch-and-deploy.sh)"
    log_info "Установка: brew install fswatch (macOS)"
fi

echo ""

# Шаг 2: Настройка конфигурации
log_step "2. Настройка конфигурации"

if [ -f "$SCRIPT_DIR/.env" ]; then
    log_warning ".env файл уже существует"
    read -p "Пересоздать? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log_info "Пропускаем создание .env"
    else
        CREATE_ENV=true
    fi
else
    CREATE_ENV=true
fi

if [ "$CREATE_ENV" = true ]; then
    log_info "Создание .env файла..."
    
    # Запрос IP сервера
    read -p "Введите IP адрес вашего production сервера: " SERVER_IP
    
    # Запрос SSH пользователя
    read -p "SSH пользователь (по умолчанию root): " SERVER_USER
    SERVER_USER=${SERVER_USER:-root}
    
    # Директория на сервере
    read -p "Директория приложения на сервере (по умолчанию /var/www/buildlify): " SERVER_DIR
    SERVER_DIR=${SERVER_DIR:-/var/www/buildlify}
    
    # Создание .env
    cat > "$SCRIPT_DIR/.env" << EOF
# ============================================================================
# Production Deployment Configuration
# ============================================================================
# Сгенерировано автоматически: $(date)

# IP адрес production сервера
SERVER_IP=$SERVER_IP

# SSH пользователь
SERVER_USER=$SERVER_USER

# Директория приложения на сервере
SERVER_DIR=$SERVER_DIR

# Опционально: путь к SSH ключу (если не используете стандартный)
# SSH_KEY=~/.ssh/id_rsa
EOF
    
    log_success ".env файл создан"
fi

echo ""

# Шаг 3: Настройка SSH ключа
log_step "3. Настройка SSH доступа"

if [ -f ~/.ssh/id_rsa ] || [ -f ~/.ssh/id_ed25519 ]; then
    log_success "SSH ключ найден"
else
    log_warning "SSH ключ не найден"
    read -p "Создать новый SSH ключ? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        read -p "Ваш email: " USER_EMAIL
        ssh-keygen -t ed25519 -C "$USER_EMAIL"
        log_success "SSH ключ создан"
    fi
fi

# Копирование ключа на сервер
if [ -n "$SERVER_IP" ]; then
    read -p "Скопировать SSH ключ на сервер $SERVER_IP? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        ssh-copy-id ${SERVER_USER}@${SERVER_IP} && log_success "SSH ключ скопирован на сервер" || log_warning "Не удалось скопировать ключ"
    fi
fi

echo ""

# Шаг 4: Проверка доступа к серверу
if [ -n "$SERVER_IP" ]; then
    log_step "4. Проверка доступа к серверу"
    
    if ssh -o ConnectTimeout=5 -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_IP} "echo 'SSH OK'" &> /dev/null; then
        log_success "SSH подключение к серверу работает!"
        
        # Проверка директории приложения
        if ssh ${SERVER_USER}@${SERVER_IP} "[ -d $SERVER_DIR ]"; then
            log_success "Директория приложения найдена: $SERVER_DIR"
        else
            log_warning "Директория $SERVER_DIR не найдена на сервере"
            log_info "Убедитесь, что приложение задеплоено на сервере"
        fi
    else
        log_error "Не удалось подключиться к серверу $SERVER_IP"
        log_info "Проверьте:"
        log_info "  1. IP адрес правильный"
        log_info "  2. Сервер запущен"
        log_info "  3. Порт SSH (22) открыт"
        log_info "  4. SSH ключ настроен"
    fi
fi

echo ""

# Шаг 5: Готово!
log_step "5. Завершение настройки"
log_success "Настройка завершена!"

echo ""
echo "════════════════════════════════════════════"
echo "✅ Все готово для работы с production!"
echo "════════════════════════════════════════════"
echo ""
echo "📋 Конфигурация:"
echo "   Сервер: ${SERVER_IP:-не указан}"
echo "   Пользователь: ${SERVER_USER:-root}"
echo "   Директория: ${SERVER_DIR:-/var/www/buildlify}"
echo ""
echo "🚀 Быстрый старт:"
echo ""
echo "   # Деплой на production"
echo "   ./quick-deploy.sh $SERVER_IP"
echo ""
echo "   # Просмотр логов"
echo "   ./server-logs.sh $SERVER_IP"
echo ""
echo "   # Выполнение команд"
echo "   ./server-exec.sh $SERVER_IP \"php artisan route:list\""
echo ""
echo "📚 Документация:"
echo "   - DEPLOYMENT_GUIDE.md - Полное руководство"
echo "   - README.md - Описание всех скриптов"
echo ""
echo "════════════════════════════════════════════"
echo ""

# Опционально: показать конфигурацию
read -p "Показать содержимое .env? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    cat "$SCRIPT_DIR/.env"
fi

echo ""
log_info "Готово! Можете начинать работу 🎉"




