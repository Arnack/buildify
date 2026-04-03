#!/bin/bash

# ============================================================================
# PULL FROM PROD (INTERACTIVE) - С интерактивным вводом пароля
# ============================================================================

set -e

SERVER_IP="${1:-your_server_ip}"
SERVER_USER="root"
SERVER_DIR="/var/www/buildlify"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")/backend"

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   📥 Синхронизация с Production сервера   ║"
echo "╚════════════════════════════════════════════╝"
echo ""
echo "🌐 Сервер: $SERVER_IP"
echo "📦 Скачиваем актуальный код..."
echo ""

# Создание бэкапа
echo "📦 Создание бэкапа..."
BACKUP_DIR="$SCRIPT_DIR/../backup_before_pull_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
rsync -a \
    --exclude='.git' \
    --exclude='node_modules' \
    --exclude='vendor' \
    --exclude='storage/logs/*' \
    "$BACKEND_DIR/" "$BACKUP_DIR/" 2>/dev/null || true
echo "✓ Бэкап создан: $BACKUP_DIR"
echo ""

# Синхронизация (будет спрашивать пароль)
echo "📥 Синхронизация файлов (введите пароль сервера)..."
echo ""

rsync -avz \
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

echo ""
echo "════════════════════════════════════════════"
echo "✅ Синхронизация завершена!"
echo "════════════════════════════════════════════"
echo ""
echo "📦 Бэкап: $BACKUP_DIR"
echo ""
echo "💡 Проверь изменения:"
echo "   cd $BACKEND_DIR"
echo "   git status"
echo "   git diff"
echo ""




