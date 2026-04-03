#!/bin/bash

# Быстрая очистка только Safari

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🧹 Очищаю Safari...${NC}"
echo ""

# Закрываем Safari если открыт
killall Safari 2>/dev/null || true
sleep 1

# Очистка Safari
echo "Очищаю историю..."
rm -rf ~/Library/Safari/LocalStorage/*
rm -rf ~/Library/Safari/Databases/*
rm -rf ~/Library/Safari/Favicon\ Cache/*
rm -rf ~/Library/Safari/History.db*
rm -rf ~/Library/Safari/TopSites.plist
rm -rf ~/Library/Safari/LastSession.plist
rm -rf ~/Library/Caches/com.apple.Safari/*
rm -rf ~/Library/Caches/CloudKit/com.apple.Safari/*
rm -rf ~/Library/Saved\ Application\ State/com.apple.Safari.savedState/*

# Очистка базы данных истории
if [ -f ~/Library/Safari/History.db ]; then
    sqlite3 ~/Library/Safari/History.db "DELETE FROM history_items;" 2>/dev/null || true
    sqlite3 ~/Library/Safari/History.db "DELETE FROM history_visits;" 2>/dev/null || true
    sqlite3 ~/Library/Safari/History.db "VACUUM;" 2>/dev/null || true
fi

# Очистка cookies через команду Safari (если Safari закрыт)
defaults delete com.apple.Safari RecentSearchStrings 2>/dev/null || true
defaults delete com.apple.Safari RecentWebSearches 2>/dev/null || true

echo -e "${GREEN}✅ Safari очищен!${NC}"
echo ""
echo -e "${YELLOW}ℹ️  Откройте Safari и:${NC}"
echo "   1. Safari → Настройки → Конфиденциальность"
echo "   2. Нажмите 'Управлять данными веб-сайтов...'"
echo "   3. Удалите все данные веб-сайтов"
echo "   4. Или используйте: Safari → История → Очистить историю..."
echo ""


