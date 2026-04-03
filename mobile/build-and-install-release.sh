#!/bin/bash

# ============================================================================
# BUILD & INSTALL RELEASE APK - Сборка и установка production APK
# ============================================================================

set -e

# Цвета
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   📱 Сборка Production APK                ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Переход в директорию проекта
cd "$(dirname "$0")"

# Шаг 1: Очистка предыдущих сборок
echo -e "${BLUE}[1/5]${NC} Очистка предыдущих сборок..."
cd android
./gradlew clean
cd ..

# Шаг 2: Сборка release APK
echo ""
echo -e "${BLUE}[2/5]${NC} Сборка release APK..."
echo -e "${YELLOW}Это может занять 2-5 минут...${NC}"
cd android
./gradlew assembleRelease
cd ..

# Шаг 3: Поиск APK
echo ""
echo -e "${BLUE}[3/5]${NC} Поиск собранного APK..."
APK_PATH="android/app/build/outputs/apk/release/app-release.apk"

if [ ! -f "$APK_PATH" ]; then
    # Поиск APK с разными архитектурами
    APK_PATH=$(find android/app/build/outputs/apk/release -name "*.apk" | grep -v "unsigned" | head -1)
fi

if [ -z "$APK_PATH" ] || [ ! -f "$APK_PATH" ]; then
    echo "❌ APK не найден!"
    exit 1
fi

echo -e "${GREEN}✓${NC} APK найден: $APK_PATH"

# Получение размера
APK_SIZE=$(du -h "$APK_PATH" | cut -f1)
echo -e "${GREEN}✓${NC} Размер: $APK_SIZE"

# Шаг 4: Проверка эмулятора
echo ""
echo -e "${BLUE}[4/5]${NC} Проверка эмулятора..."

# Получаем список устройств
DEVICES=$(adb devices | grep -v "List" | grep "device$" | wc -l)

if [ "$DEVICES" -eq 0 ]; then
    echo -e "${YELLOW}⚠️  Эмулятор не запущен!${NC}"
    echo ""
    echo "Запустите эмулятор:"
    echo "  1. Откройте Android Studio"
    echo "  2. Device Manager → Запустите эмулятор"
    echo "  3. Запустите этот скрипт снова"
    echo ""
    read -p "Нажмите Enter когда эмулятор будет готов..."
    
    # Проверяем снова
    DEVICES=$(adb devices | grep -v "List" | grep "device$" | wc -l)
    if [ "$DEVICES" -eq 0 ]; then
        echo "❌ Эмулятор все еще не найден"
        exit 1
    fi
fi

echo -e "${GREEN}✓${NC} Эмулятор найден"

# Шаг 5: Установка APK
echo ""
echo -e "${BLUE}[5/5]${NC} Установка APK на эмулятор..."

# Удаляем старую версию (если есть)
adb uninstall com.buildify 2>/dev/null || true

# Устанавливаем новую
adb install "$APK_PATH"

echo ""
echo "════════════════════════════════════════════"
echo -e "${GREEN}✅ Production APK установлен!${NC}"
echo "════════════════════════════════════════════"
echo ""
echo "📱 Приложение установлено на эмулятор"
echo "📦 Файл: $APK_PATH"
echo "💾 Размер: $APK_SIZE"
echo ""
echo "🚀 Запустите приложение на эмуляторе!"
echo ""
echo "💡 Теперь приложение работает в production режиме:"
echo "   - Подключается к https://buildlify.site"
echo "   - Оптимизированный код"
echo "   - Без Metro bundler"
echo ""




