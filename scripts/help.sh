#!/bin/bash

# ============================================================================
# HELP - Быстрая справка по deployment командам
# ============================================================================

# Цвета
BOLD='\033[1m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

clear

echo -e "${BOLD}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║           🚀 Buildlify Production Deployment Helper           ║${NC}"
echo -e "${BOLD}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Проверка .env
if [ -f .env ]; then
    source .env
    echo -e "${GREEN}✓${NC} Конфигурация загружена: ${CYAN}$SERVER_IP${NC}"
    echo ""
fi

echo -e "${BOLD}${BLUE}📦 ДЕПЛОЙ${NC}"
echo ""
echo -e "  ${GREEN}Быстрый деплой всего:${NC}"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP${NC}"
echo ""
echo -e "  ${GREEN}Деплой компонентов (быстрее!):${NC}"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP controllers${NC}  # Контроллеры"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP models${NC}       # Модели"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP services${NC}     # Сервисы"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP config${NC}       # Конфиги"
echo -e "    ${CYAN}./quick-deploy.sh $SERVER_IP routes${NC}       # Routes"
echo ""

echo -e "${BOLD}${BLUE}📋 ЛОГИ${NC}"
echo ""
echo -e "  ${GREEN}Просмотр логов:${NC}"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP${NC}         # Laravel (основное)"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP nginx${NC}   # Nginx"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP queue${NC}   # Queue Worker"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP all${NC}     # Все сразу"
echo ""

echo -e "${BOLD}${BLUE}⚙️  КОМАНДЫ НА СЕРВЕРЕ${NC}"
echo ""
echo -e "  ${GREEN}Очистка кеша:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"php artisan cache:clear\"${NC}"
echo ""
echo -e "  ${GREEN}Список роутов:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"php artisan route:list\"${NC}"
echo ""
echo -e "  ${GREEN}Миграции:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"php artisan migrate\"${NC}"
echo ""
echo -e "  ${GREEN}Перезапуск сервисов:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"systemctl restart php8.2-fpm\"${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"systemctl restart buildlify-queue\"${NC}"
echo ""
echo -e "  ${GREEN}SSH на сервер:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP shell${NC}"
echo ""

echo -e "${BOLD}${BLUE}🔥 АВТОДЕПЛОЙ (для быстрой итерации)${NC}"
echo ""
echo -e "  ${GREEN}Терминал 1 - Автодеплой при изменениях:${NC}"
echo -e "    ${CYAN}./watch-and-deploy.sh $SERVER_IP${NC}"
echo ""
echo -e "  ${GREEN}Терминал 2 - Логи:${NC}"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP${NC}"
echo ""

echo -e "${BOLD}${BLUE}🚨 TROUBLESHOOTING${NC}"
echo ""
echo -e "  ${GREEN}Изменения не применяются:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"php artisan cache:clear && php artisan config:clear\"${NC}"
echo ""
echo -e "  ${GREEN}Ошибка 500:${NC}"
echo -e "    ${CYAN}./server-logs.sh $SERVER_IP${NC}  # Смотри логи - там причина"
echo ""
echo -e "  ${GREEN}Queue не работает:${NC}"
echo -e "    ${CYAN}./server-exec.sh $SERVER_IP \"systemctl restart buildlify-queue\"${NC}"
echo ""

echo -e "${BOLD}${BLUE}📚 ДОКУМЕНТАЦИЯ${NC}"
echo ""
echo -e "  ${CYAN}cat DEPLOYMENT_GUIDE.md${NC}              # Полное руководство"
echo -e "  ${CYAN}cat README.md${NC}                         # Описание скриптов"
echo -e "  ${CYAN}cat ../PRODUCTION_WORKFLOW.md${NC}         # Workflow примеры"
echo ""

echo -e "${BOLD}${BLUE}💡 БЫСТРЫЕ СЦЕНАРИИ${NC}"
echo ""
echo -e "  ${YELLOW}Сценарий 1: Исправил баг в контроллере${NC}"
echo -e "    1. Редактируешь код"
echo -e "    2. ${CYAN}./quick-deploy.sh $SERVER_IP controllers${NC}"
echo -e "    3. Проверяешь в приложении"
echo ""
echo -e "  ${YELLOW}Сценарий 2: Дебаг ошибки 500${NC}"
echo -e "    1. ${CYAN}./server-logs.sh $SERVER_IP${NC}  # Открываешь логи"
echo -e "    2. Воспроизводишь баг в приложении"
echo -e "    3. Смотришь причину в логах"
echo -e "    4. Исправляешь → деплоишь → проверяешь"
echo ""
echo -e "  ${YELLOW}Сценарий 3: Работа через AI чат${NC}"
echo -e "    1. Описываешь проблему в чате"
echo -e "    2. AI исправляет код и деплоит"
echo -e "    3. Проверяешь в приложении"
echo ""

echo -e "${BOLD}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║  Запуск: ${CYAN}./help.sh${NC}${BOLD}  |  Настройка: ${CYAN}./setup-deployment.sh${NC}${BOLD}  ║${NC}"
echo -e "${BOLD}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ -z "$SERVER_IP" ]; then
    echo -e "${YELLOW}⚠️  Конфигурация не найдена!${NC}"
    echo -e "   Запустите: ${CYAN}./setup-deployment.sh${NC}"
    echo ""
fi




