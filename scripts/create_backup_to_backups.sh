#!/bin/bash

###############################################################################
#                      BUILDLIFY PROJECT BACKUP SCRIPT
###############################################################################
#
# Скрипт для создания полного бекапа проекта Buildlify
# Включает: PostgreSQL базу данных + все файлы проекта
# Сохраняет в папку backups/ и удаляет старые бэкапы
#
# Использование:
#   ./scripts/create_backup_to_backups.sh
#
# Автор: Auto-generated
# Дата: 2025-11-19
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
BACKUP_DIR="${PROJECT_ROOT}/backups"
OLD_BACKUP_DIR="${PROJECT_ROOT}/backup"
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

# Шаг 1: Удаление старых бекапов из обеих папок
print_status "Шаг 1/6: Очистка старых бекапов..."

# Удаляем старые бекапы из папки backups
if [ -d "$BACKUP_DIR" ]; then
    rm -f "$BACKUP_DIR"/*.tar.gz
    rm -f "$BACKUP_DIR"/*.dump
    rm -f "$BACKUP_DIR"/BACKUP_INFO_*.txt
    rm -f "$BACKUP_DIR"/CHECKSUMS_*.txt
    print_success "Старые бекапы из backups/ удалены"
fi

# Удаляем старые бекапы из папки backup
if [ -d "$OLD_BACKUP_DIR" ]; then
    rm -f "$OLD_BACKUP_DIR"/*.tar.gz
    rm -f "$OLD_BACKUP_DIR"/*.dump
    rm -f "$OLD_BACKUP_DIR"/BACKUP_INFO_*.txt
    rm -f "$OLD_BACKUP_DIR"/CHECKSUMS_*.txt
    print_success "Старые бекапы из backup/ удалены"
fi

echo ""

# Шаг 2: Бекап базы данных
print_status "Шаг 2/6: Создание бекапа базы данных..."
DB_BACKUP_FILE="$BACKUP_DIR/database_backup_${TIMESTAMP}.dump"

PGPASSWORD="$DB_PASSWORD" pg_dump \
    -h "$DB_HOST" \
    -p "$DB_PORT" \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    -F c \
    -f "$DB_BACKUP_FILE" 2>/dev/null

if [ $? -eq 0 ]; then
    DB_SIZE=$(du -h "$DB_BACKUP_FILE" | cut -f1)
    print_success "База данных сохранена: database_backup_${TIMESTAMP}.dump ($DB_SIZE)"
else
    print_error "Ошибка при создании бекапа базы данных"
    exit 1
fi
echo ""

# Шаг 3: Бекап файлов проекта
print_status "Шаг 3/6: Создание архива файлов проекта..."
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
    . 2>/dev/null

if [ $? -eq 0 ]; then
    FILES_SIZE=$(du -h "$FILES_BACKUP_FILE" | cut -f1)
    print_success "Файлы проекта сохранены: project_files_${TIMESTAMP}.tar.gz ($FILES_SIZE)"
else
    print_error "Ошибка при создании архива файлов"
    exit 1
fi
echo ""

# Шаг 4: Создание объединенного архива
print_status "Шаг 4/6: Создание единого архива..."
FULL_BACKUP_FILE="$BACKUP_DIR/buildlify_full_backup_${TIMESTAMP}.tar.gz"

cd "$BACKUP_DIR"
tar -czf "$FULL_BACKUP_FILE" \
    "database_backup_${TIMESTAMP}.dump" \
    "project_files_${TIMESTAMP}.tar.gz" \
    2>/dev/null

if [ $? -eq 0 ]; then
    FULL_SIZE=$(du -h "$FULL_BACKUP_FILE" | cut -f1)
    print_success "Единый архив создан: buildlify_full_backup_${TIMESTAMP}.tar.gz ($FULL_SIZE)"
    
    # Удаляем отдельные файлы, оставляем только единый архив
    rm -f "database_backup_${TIMESTAMP}.dump"
    rm -f "project_files_${TIMESTAMP}.tar.gz"
else
    print_error "Ошибка при создании единого архива"
    exit 1
fi
echo ""

# Шаг 5: Создание информационного файла
print_status "Шаг 5/6: Создание информационного файла..."
INFO_FILE="$BACKUP_DIR/BACKUP_INFO.txt"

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

buildlify_full_backup_${TIMESTAMP}.tar.gz ($FULL_SIZE)
   Содержит:
   - База данных: $DB_NAME ($DB_SIZE)
     • Хост: $DB_HOST:$DB_PORT
     • Пользователь: $DB_USER
     • Формат: Custom (pg_dump -F c)
   
   - Файлы проекта ($FILES_SIZE)
     • Backend (Laravel)
     • Mobile (React Native)
     • Конфигурации, миграции, документация

═══════════════════════════════════════════════════════════════
                    БЫСТРОЕ ВОССТАНОВЛЕНИЕ
═══════════════════════════════════════════════════════════════

# 1. Распаковка архива
tar -xzf buildlify_full_backup_${TIMESTAMP}.tar.gz

# 2. База данных
PGPASSWORD=$DB_PASSWORD pg_restore -h $DB_HOST -p $DB_PORT \\
  -U $DB_USER -d $DB_NAME -F c \\
  database_backup_${TIMESTAMP}.dump

# 3. Файлы проекта
tar -xzf project_files_${TIMESTAMP}.tar.gz

═══════════════════════════════════════════════════════════════

✅ Последние изменения в проекте:
   • Исправлена проблема с 4-м шагом онбординга
   • Добавлен резервный механизм обновления Redux
   • Улучшена стабильность WebSocket событий

═══════════════════════════════════════════════════════════════
EOF

print_success "Информационный файл создан: BACKUP_INFO.txt"
echo ""

# Шаг 6: Вычисление контрольных сумм
print_status "Шаг 6/6: Вычисление контрольных сумм (MD5)..."
CHECKSUMS_FILE="$BACKUP_DIR/CHECKSUMS.txt"

cd "$BACKUP_DIR"
md5 "buildlify_full_backup_${TIMESTAMP}.tar.gz" > "$CHECKSUMS_FILE" 2>/dev/null

print_success "Контрольные суммы сохранены: CHECKSUMS.txt"
echo ""

# Итоговая статистика
echo "═══════════════════════════════════════════════════════════"
echo "                    ✅ БЕКАП ЗАВЕРШЁН"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📊 Статистика:"
echo "   • База данных: $DB_SIZE"
echo "   • Файлы проекта: $FILES_SIZE"
echo "   • Единый архив: $FULL_SIZE"
echo "   • Общий размер директории: $(du -sh "$BACKUP_DIR" | cut -f1)"
echo ""
echo "📁 Местоположение:"
echo "   $BACKUP_DIR"
echo ""
echo "📋 Содержимое папки backups/:"
ls -lh "$BACKUP_DIR"
echo ""
echo "═══════════════════════════════════════════════════════════"
echo ""
print_success "🎉 Бекап успешно завершён и сохранён в backups/!"
print_success "🗑️  Старые бекапы из backup/ и backups/ удалены"
echo ""

exit 0

