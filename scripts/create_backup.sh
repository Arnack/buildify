#!/bin/bash

###############################################################################
#                      BUILDLIFY PROJECT BACKUP SCRIPT
###############################################################################
#
# Скрипт для создания полного бекапа проекта Buildlify
# Включает: PostgreSQL базу данных + все файлы проекта
#
# Использование:
#   ./create_backup.sh
#
# Автор: Auto-generated
# Дата: 2025-11-11
#
###############################################################################

set -e  # Остановка при любой ошибке

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для вывода с цветом
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Заголовок
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "           🔄 BUILDLIFY PROJECT BACKUP SCRIPT"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Конфигурация
PROJECT_ROOT="/Users/evgenijglusenko/Downloads/buildlify"
BACKUP_DIR="${PROJECT_ROOT}/backup"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Параметры БД (можно переопределить через переменные окружения)
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5433}"
DB_NAME="${DB_NAME:-buildify_new}"
DB_USER="${DB_USER:-buildify}"
DB_PASSWORD="${DB_PASSWORD:-secret}"

# Проверка существования директории проекта
if [ ! -d "$PROJECT_ROOT" ]; then
    print_error "Директория проекта не найдена: $PROJECT_ROOT"
    exit 1
fi

print_status "Директория проекта: $PROJECT_ROOT"
print_status "Директория бекапов: $BACKUP_DIR"
print_status "Временная метка: $TIMESTAMP"
echo ""

# Создание директории для бекапов (если не существует)
mkdir -p "$BACKUP_DIR"

# Шаг 1: Удаление старых бекапов (опционально)
print_status "Шаг 1/5: Очистка старых бекапов..."
read -p "Удалить старые бекапы? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf "$BACKUP_DIR"/*
    print_success "Старые бекапы удалены"
else
    print_warning "Старые бекапы сохранены"
fi
echo ""

# Шаг 2: Бекап базы данных
print_status "Шаг 2/5: Создание бекапа базы данных..."
DB_BACKUP_FILE="$BACKUP_DIR/database_backup_${TIMESTAMP}.dump"

PGPASSWORD="$DB_PASSWORD" pg_dump \
    -h "$DB_HOST" \
    -p "$DB_PORT" \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    -F c \
    -f "$DB_BACKUP_FILE"

if [ $? -eq 0 ]; then
    DB_SIZE=$(du -h "$DB_BACKUP_FILE" | cut -f1)
    print_success "База данных сохранена: database_backup_${TIMESTAMP}.dump ($DB_SIZE)"
else
    print_error "Ошибка при создании бекапа базы данных"
    exit 1
fi
echo ""

# Шаг 3: Бекап файлов проекта
print_status "Шаг 3/5: Создание архива файлов проекта..."
FILES_BACKUP_FILE="$BACKUP_DIR/project_files_${TIMESTAMP}.tar.gz"

cd "$PROJECT_ROOT"
tar -czf "$FILES_BACKUP_FILE" \
    --exclude='node_modules' \
    --exclude='vendor' \
    --exclude='.git' \
    --exclude='storage/app/public' \
    --exclude='storage/framework/cache' \
    --exclude='storage/framework/sessions' \
    --exclude='storage/framework/views' \
    --exclude='storage/logs' \
    --exclude='mobile/android/app/build' \
    --exclude='mobile/android/.gradle' \
    --exclude='mobile/ios/build' \
    --exclude='mobile/ios/Pods' \
    --exclude='mobile/.expo' \
    --exclude='backup' \
    --exclude='backups' \
    --exclude='.idea' \
    --exclude='.vscode' \
    --exclude='*.log' \
    .

if [ $? -eq 0 ]; then
    FILES_SIZE=$(du -h "$FILES_BACKUP_FILE" | cut -f1)
    print_success "Файлы проекта сохранены: project_files_${TIMESTAMP}.tar.gz ($FILES_SIZE)"
else
    print_error "Ошибка при создании архива файлов"
    exit 1
fi
echo ""

# Шаг 4: Создание информационного файла
print_status "Шаг 4/5: Создание информационного файла..."
INFO_FILE="$BACKUP_DIR/BACKUP_INFO_${TIMESTAMP}.txt"

cat > "$INFO_FILE" << EOF
═══════════════════════════════════════════════════════════════
                    BUILDLIFY PROJECT BACKUP
═══════════════════════════════════════════════════════════════

📅 ДАТА СОЗДАНИЯ: $(date '+%d.%m.%Y %H:%M:%S')
🏗️  ПРОЕКТ: Buildlify - Платформа для строительных услуг
📌 ВЕРСИЯ: v1.0
🖥️  СЕРВЕР: $(hostname)
👤 ПОЛЬЗОВАТЕЛЬ: $(whoami)

═══════════════════════════════════════════════════════════════
                         СОДЕРЖИМОЕ
═══════════════════════════════════════════════════════════════

1. database_backup_${TIMESTAMP}.dump ($DB_SIZE)
   - База: $DB_NAME
   - Хост: $DB_HOST:$DB_PORT
   - Пользователь: $DB_USER
   - Формат: Custom (pg_dump -F c)

2. project_files_${TIMESTAMP}.tar.gz ($FILES_SIZE)
   - Все исходные файлы проекта
   - Backend (Laravel)
   - Mobile (React Native)
   - Конфигурации, миграции

═══════════════════════════════════════════════════════════════
                    БЫСТРОЕ ВОССТАНОВЛЕНИЕ
═══════════════════════════════════════════════════════════════

# База данных
PGPASSWORD=$DB_PASSWORD pg_restore -h $DB_HOST -p $DB_PORT \\
  -U $DB_USER -d $DB_NAME -F c \\
  backup/database_backup_${TIMESTAMP}.dump

# Файлы проекта
tar -xzf backup/project_files_${TIMESTAMP}.tar.gz

═══════════════════════════════════════════════════════════════
EOF

print_success "Информационный файл создан: BACKUP_INFO_${TIMESTAMP}.txt"
echo ""

# Шаг 5: Вычисление контрольных сумм
print_status "Шаг 5/5: Вычисление контрольных сумм (MD5)..."
CHECKSUMS_FILE="$BACKUP_DIR/CHECKSUMS_${TIMESTAMP}.txt"

cd "$BACKUP_DIR"
md5 "database_backup_${TIMESTAMP}.dump" > "$CHECKSUMS_FILE"
md5 "project_files_${TIMESTAMP}.tar.gz" >> "$CHECKSUMS_FILE"

print_success "Контрольные суммы сохранены: CHECKSUMS_${TIMESTAMP}.txt"
echo ""

# Итоговая статистика
echo "═══════════════════════════════════════════════════════════"
echo "                    ✅ БЕКАП ЗАВЕРШЁН"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📊 Статистика:"
echo "   • База данных: $DB_SIZE"
echo "   • Файлы проекта: $FILES_SIZE"
echo "   • Общий размер: $(du -sh "$BACKUP_DIR" | cut -f1)"
echo ""
echo "📁 Местоположение:"
echo "   $BACKUP_DIR"
echo ""
echo "📋 Файлы бекапа:"
ls -lh "$BACKUP_DIR" | grep "$TIMESTAMP"
echo ""
echo "═══════════════════════════════════════════════════════════"

# Опциональное удаление старых бекапов (старше N дней)
print_status "Очистка старых бекапов (старше 7 дней)..."
read -p "Удалить бекапы старше 7 дней? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    find "$BACKUP_DIR" -name "*.dump" -mtime +7 -delete
    find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete
    find "$BACKUP_DIR" -name "BACKUP_INFO_*.txt" -mtime +7 -delete
    find "$BACKUP_DIR" -name "CHECKSUMS_*.txt" -mtime +7 -delete
    print_success "Старые бекапы удалены"
else
    print_warning "Старые бекапы сохранены"
fi

echo ""
print_success "🎉 Бекап успешно завершён!"
echo ""

exit 0
