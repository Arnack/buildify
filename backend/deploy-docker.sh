#!/bin/bash

# =============================================================================
# 🐳 Buildify Docker Production Deployment Script
# =============================================================================
# Автоматическое развертывание Laravel через Docker Compose
# =============================================================================

set -e  # Остановка при ошибке

# =============================================================================
# 🎨 ЦВЕТА
# =============================================================================
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

# =============================================================================
# 📝 ФУНКЦИИ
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
# 🔒 ПРОВЕРКА ROOT ПРАВ
# =============================================================================
check_root() {
    if [[ $EUID -ne 0 ]]; then
        log_error "Этот скрипт должен быть запущен с правами root"
        echo "Используйте: sudo ./deploy-docker.sh"
        exit 1
    fi
}

# =============================================================================
# 🔍 ПРОВЕРКА DOCKER
# =============================================================================
check_docker() {
    log_step "🔍 Проверка Docker"
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker не установлен!"
        log_info "Устанавливаем Docker..."
        
        # Установка Docker
        curl -fsSL https://get.docker.com -o get-docker.sh
        sh get-docker.sh
        rm get-docker.sh
        
        # Добавление пользователя в группу docker
        usermod -aG docker $SUDO_USER || true
        
        systemctl enable docker
        systemctl start docker
        
        log_success "Docker установлен"
    else
        log_success "Docker уже установлен"
        docker --version
    fi
    
    # Проверка Docker Compose
    if ! docker compose version &> /dev/null; then
        log_error "Docker Compose не установлен!"
        exit 1
    else
        log_success "Docker Compose установлен"
        docker compose version
    fi
}

# =============================================================================
# 📂 ПРОВЕРКА .ENV ФАЙЛА
# =============================================================================
check_env_file() {
    log_step "📂 Проверка .env файла"
    
    if [ ! -f ".env" ]; then
        log_error ".env файл не найден!"
        log_error "Создайте .env файл перед запуском деплоя"
        log_info "Скопируйте .env.example и настройте его:"
        log_info "cp .env.example .env"
        log_info "nano .env"
        exit 1
    fi
    
    log_success ".env файл найден"
    
    # Проверка важных переменных для Docker
    log_info "Проверка критических переменных..."
    
    # DB_HOST должен быть postgres для Docker
    if ! grep -q "^DB_HOST=postgres" .env; then
        log_warning "⚠️  DB_HOST должен быть 'postgres' для Docker!"
        log_info "Текущее значение: $(grep ^DB_HOST= .env)"
        log_info "Исправляю автоматически..."
        sed -i 's/^DB_HOST=.*/DB_HOST=postgres/' .env
    fi
    
    # REDIS_HOST должен быть redis для Docker
    if ! grep -q "^REDIS_HOST=redis" .env; then
        log_warning "⚠️  REDIS_HOST должен быть 'redis' для Docker!"
        log_info "Текущее значение: $(grep ^REDIS_HOST= .env)"
        log_info "Исправляю автоматически..."
        sed -i 's/^REDIS_HOST=.*/REDIS_HOST=redis/' .env
    fi
    
    # Проверка APP_ENV
    if ! grep -q "^APP_ENV=production" .env; then
        log_warning "⚠️  APP_ENV не установлен в production"
    fi
    
    log_success "Проверка .env завершена"
}

# =============================================================================
# 🏗️ СБОРКА И ЗАПУСК КОНТЕЙНЕРОВ
# =============================================================================
deploy_containers() {
    log_step "🏗️ Сборка и запуск Docker контейнеров"
    
    # Проверка Docker Hub rate limit
    log_info "Проверка Docker Hub rate limit..."
    
    # Опциональная авторизация в Docker Hub (для обхода rate limit)
    if [ -n "${DOCKER_HUB_USERNAME}" ] && [ -n "${DOCKER_HUB_TOKEN}" ]; then
        log_info "Авторизация в Docker Hub..."
        echo "${DOCKER_HUB_TOKEN}" | docker login -u "${DOCKER_HUB_USERNAME}" --password-stdin
    else
        log_warning "Docker Hub credentials не указаны, используем анонимный доступ"
        log_warning "Если возникнут ошибки rate limit, установите:"
        log_warning "export DOCKER_HUB_USERNAME=your_username"
        log_warning "export DOCKER_HUB_TOKEN=your_token"
    fi
    
    # Остановка старых контейнеров
    log_info "Остановка старых контейнеров..."
    docker compose -f docker-compose.production.yml down || true
    
    # Сборка образов (с кэшем для повторного использования слоёв)
    log_info "Сборка Docker образов..."
    log_info "Это может занять несколько минут при первом запуске..."
    docker compose -f docker-compose.production.yml build
    
    # Запуск контейнеров
    log_info "Запуск контейнеров..."
    docker compose -f docker-compose.production.yml up -d
    
    # Ожидание готовности
    log_info "Ожидание готовности контейнеров..."
    sleep 15
    
    log_success "Контейнеры запущены"
}

# =============================================================================
# 🔑 ГЕНЕРАЦИЯ APP_KEY
# =============================================================================
generate_app_key() {
    log_step "🔑 Генерация APP_KEY"
    
    if grep -q "APP_KEY=base64:" .env 2>/dev/null; then
        log_warning "APP_KEY уже установлен, пропускаем"
        return
    fi
    
    docker compose -f docker-compose.production.yml exec -T php php artisan key:generate --force
    log_success "APP_KEY сгенерирован"
}

# =============================================================================
# 🗄️ МИГРАЦИИ БД
# =============================================================================
run_migrations() {
    log_step "🗄️ Запуск миграций базы данных"
    
    log_info "Очистка кэша..."
    docker compose -f docker-compose.production.yml exec -T php php artisan config:clear
    docker compose -f docker-compose.production.yml exec -T php php artisan cache:clear
    
    log_info "Запуск миграций..."
    docker compose -f docker-compose.production.yml exec -T php php artisan migrate --force
    
    log_success "Миграции выполнены"
}

# =============================================================================
# 🔗 СОЗДАНИЕ STORAGE LINK
# =============================================================================
create_storage_link() {
    log_step "🔗 Создание storage link"
    
    docker compose -f docker-compose.production.yml exec -T php php artisan storage:link || true
    log_success "Storage link создан"
}

# =============================================================================
# ⚡ ОПТИМИЗАЦИЯ
# =============================================================================
optimize_app() {
    log_step "⚡ Оптимизация приложения"
    
    log_info "Кэширование конфигурации..."
    docker compose -f docker-compose.production.yml exec -T php php artisan config:cache
    docker compose -f docker-compose.production.yml exec -T php php artisan route:cache
    docker compose -f docker-compose.production.yml exec -T php php artisan view:cache
    docker compose -f docker-compose.production.yml exec -T php php artisan event:cache
    
    log_success "Оптимизация завершена"
}

# =============================================================================
# 👤 СОЗДАНИЕ ADMIN
# =============================================================================
create_admin() {
    log_step "👤 Создание администратора"
    
    log_info "Создайте администратора вручную командой:"
    echo ""
    echo "  docker compose -f docker-compose.production.yml exec php php artisan orchid:admin admin@buildlify.com Admin password123"
    echo ""
}

# =============================================================================
# 🔥 FIREWALL
# =============================================================================
setup_firewall() {
    log_step "🔥 Настройка Firewall"
    
    if ! command -v ufw &> /dev/null; then
        log_warning "UFW не установлен, устанавливаем..."
        apt install -y ufw
    fi
    
    ufw --force reset
    ufw default deny incoming
    ufw default allow outgoing
    
    ufw allow ssh
    ufw allow 80/tcp
    ufw allow 6001/tcp
    
    ufw --force enable
    
    log_success "Firewall настроен"
}

# =============================================================================
# 🧪 HEALTH CHECK
# =============================================================================
health_check() {
    log_step "🧪 Проверка здоровья системы"
    
    log_info "Статус контейнеров:"
    docker compose -f docker-compose.production.yml ps
    
    echo ""
    log_info "Проверка доступности приложения..."
    
    if curl -s -o /dev/null -w "%{http_code}" http://localhost | grep -q "200\|301\|302"; then
        log_success "Приложение доступно"
    else
        log_warning "Приложение может быть недоступно, проверьте логи"
    fi
}

# =============================================================================
# 📋 ИТОГОВАЯ ИНФОРМАЦИЯ
# =============================================================================
print_info() {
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
║           🎉 DOCKER DEPLOYMENT ЗАВЕРШЁН УСПЕШНО! 🎉             ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    
    echo ""
    echo -e "${BLUE}🌐 Приложение:${NC} http://your_server_ip"
    echo -e "${BLUE}👤 Админ панель:${NC} http://your_server_ip/admin"
    echo -e "${BLUE}📡 API:${NC} http://your_server_ip/api"
    echo -e "${BLUE}🔌 WebSocket:${NC} ws://your_server_ip:6001"
    echo ""
    echo -e "${YELLOW}📝 ВАЖНЫЕ КОМАНДЫ:${NC}"
    echo ""
    echo -e "${BLUE}# Просмотр логов${NC}"
    echo "docker compose -f docker-compose.production.yml logs -f"
    echo ""
    echo -e "${BLUE}# Просмотр логов конкретного контейнера${NC}"
    echo "docker compose -f docker-compose.production.yml logs -f php"
    echo ""
    echo -e "${BLUE}# Перезапуск контейнеров${NC}"
    echo "docker compose -f docker-compose.production.yml restart"
    echo ""
    echo -e "${BLUE}# Остановка${NC}"
    echo "docker compose -f docker-compose.production.yml down"
    echo ""
    echo -e "${BLUE}# Создание админа${NC}"
    echo "docker compose -f docker-compose.production.yml exec php php artisan orchid:admin admin@buildlify.com Admin password123"
    echo ""
    echo -e "${BLUE}# Выполнение команд в контейнере${NC}"
    echo "docker compose -f docker-compose.production.yml exec php php artisan [command]"
    echo ""
    echo -e "${RED}⚠️  НЕ ЗАБУДЬТЕ:${NC}"
    echo "1. Настроить API ключи в .env (OPENAI_API_KEY, STABILITY_API_KEY, STRIPE)"
    echo "2. Создать первого администратора"
    echo "3. После изменения .env: docker compose -f docker-compose.production.yml restart"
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
║              🐳 DOCKER PRODUCTION DEPLOYMENT 🐳                   ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}\n"
    
    check_root
    check_docker
    check_env_file
    deploy_containers
    generate_app_key
    run_migrations
    create_storage_link
    optimize_app
    setup_firewall
    health_check
    create_admin
    print_info
}

# =============================================================================
# 🎬 ЗАПУСК
# =============================================================================
main "$@"

