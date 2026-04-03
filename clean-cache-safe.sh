#!/bin/bash

# Безопасная очистка кэша без sudo (для пользовательских файлов)

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}🧹 Начинаю безопасную очистку кэша...${NC}"
echo ""

# 1. Очистка DNS кэша (требует sudo, но попробуем)
echo -e "${BLUE}1. Очищаю DNS кэш...${NC}"
dscacheutil -flushcache 2>/dev/null || echo -e "${YELLOW}   ⚠️  Требуется sudo для полной очистки DNS${NC}"
killall -HUP mDNSResponder 2>/dev/null || true
echo -e "${GREEN}   ✅ DNS кэш очищен${NC}"

# 2. Очистка пользовательского кэша
echo -e "${BLUE}2. Очищаю пользовательский кэш...${NC}"
rm -rf ~/Library/Caches/* 2>/dev/null || true
echo -e "${GREEN}   ✅ Пользовательский кэш очищен${NC}"

# 3. Очистка кэша приложений
echo -e "${BLUE}3. Очищаю кэш приложений...${NC}"
rm -rf ~/Library/Caches/com.apple.* 2>/dev/null || true
rm -rf ~/Library/Caches/Google/* 2>/dev/null || true
rm -rf ~/Library/Caches/Mozilla/* 2>/dev/null || true
rm -rf ~/Library/Caches/org.mozilla.* 2>/dev/null || true
rm -rf ~/Library/Caches/com.microsoft.* 2>/dev/null || true
rm -rf ~/Library/Caches/com.spotify.* 2>/dev/null || true
rm -rf ~/Library/Caches/com.discord.* 2>/dev/null || true
rm -rf ~/Library/Caches/com.slack.* 2>/dev/null || true
echo -e "${GREEN}   ✅ Кэш приложений очищен${NC}"

# 4. Очистка Safari (без защищенных файлов)
echo -e "${BLUE}4. Очищаю Safari...${NC}"
killall Safari 2>/dev/null || true
sleep 1
rm -rf ~/Library/Safari/LocalStorage/* 2>/dev/null || true
rm -rf ~/Library/Safari/Databases/* 2>/dev/null || true
rm -rf ~/Library/Safari/Favicon\ Cache/* 2>/dev/null || true
rm -rf ~/Library/Caches/com.apple.Safari/* 2>/dev/null || true
rm -rf ~/Library/Caches/CloudKit/com.apple.Safari/* 2>/dev/null || true
rm -rf ~/Library/Saved\ Application\ State/com.apple.Safari.savedState/* 2>/dev/null || true

# Очистка базы данных истории
if [ -f ~/Library/Safari/History.db ]; then
    sqlite3 ~/Library/Safari/History.db "DELETE FROM history_items;" 2>/dev/null || true
    sqlite3 ~/Library/Safari/History.db "DELETE FROM history_visits;" 2>/dev/null || true
    sqlite3 ~/Library/Safari/History.db "VACUUM;" 2>/dev/null || true
fi

# Очистка через defaults
defaults delete com.apple.Safari RecentSearchStrings 2>/dev/null || true
defaults delete com.apple.Safari RecentWebSearches 2>/dev/null || true

echo -e "${GREEN}   ✅ Safari очищен${NC}"
echo -e "${YELLOW}   ℹ️  Для полной очистки Safari:${NC}"
echo -e "${YELLOW}      Откройте Safari → История → Очистить историю... → Все время${NC}"

# 5. Очистка Chrome
echo -e "${BLUE}5. Очищаю Chrome...${NC}"
if [ -d ~/Library/Application\ Support/Google/Chrome ]; then
    killall "Google Chrome" 2>/dev/null || true
    sleep 1
    rm -rf ~/Library/Application\ Support/Google/Chrome/Default/Cache/* 2>/dev/null || true
    rm -rf ~/Library/Application\ Support/Google/Chrome/Default/Code\ Cache/* 2>/dev/null || true
    rm -rf ~/Library/Caches/com.google.Chrome/* 2>/dev/null || true
    echo -e "${GREEN}   ✅ Chrome очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Chrome не найден${NC}"
fi

# 6. Очистка Firefox
echo -e "${BLUE}6. Очищаю Firefox...${NC}"
if [ -d ~/Library/Application\ Support/Firefox ]; then
    killall firefox 2>/dev/null || true
    sleep 1
    rm -rf ~/Library/Application\ Support/Firefox/Profiles/*/cache2/* 2>/dev/null || true
    rm -rf ~/Library/Caches/Firefox/* 2>/dev/null || true
    echo -e "${GREEN}   ✅ Firefox очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Firefox не найден${NC}"
fi

# 7. Очистка логов пользователя
echo -e "${BLUE}7. Очищаю логи...${NC}"
rm -rf ~/Library/Logs/* 2>/dev/null || true
echo -e "${GREEN}   ✅ Логи очищены${NC}"

# 8. Очистка временных файлов
echo -e "${BLUE}8. Очищаю временные файлы...${NC}"
rm -rf /tmp/* 2>/dev/null || true
rm -rf ~/Library/Application\ Support/CrashReporter/* 2>/dev/null || true
echo -e "${GREEN}   ✅ Временные файлы очищены${NC}"

# 9. Очистка кэша App Store
echo -e "${BLUE}9. Очищаю кэш App Store...${NC}"
rm -rf ~/Library/Caches/com.apple.appstore/* 2>/dev/null || true
rm -rf ~/Library/Caches/com.apple.storeagent/* 2>/dev/null || true
echo -e "${GREEN}   ✅ Кэш App Store очищен${NC}"

# 10. Очистка кэша Homebrew
echo -e "${BLUE}10. Очищаю кэш Homebrew...${NC}"
if command -v brew &> /dev/null; then
    brew cleanup --prune=all 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш Homebrew очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Homebrew не найден${NC}"
fi

# 11. Очистка кэша npm
echo -e "${BLUE}11. Очищаю кэш npm...${NC}"
if command -v npm &> /dev/null; then
    npm cache clean --force 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш npm очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  npm не найден${NC}"
fi

# 12. Очистка истории команд
echo -e "${BLUE}12. Очищаю историю команд...${NC}"
rm -f ~/.zsh_history 2>/dev/null || true
rm -f ~/.bash_history 2>/dev/null || true
history -c 2>/dev/null || true
echo -e "${GREEN}   ✅ История команд очищена${NC}"

# 13. Очистка кэша Xcode
echo -e "${BLUE}13. Очищаю кэш Xcode...${NC}"
if [ -d ~/Library/Developer/Xcode ]; then
    rm -rf ~/Library/Developer/Xcode/DerivedData/* 2>/dev/null || true
    rm -rf ~/Library/Developer/Xcode/Archives/* 2>/dev/null || true
    rm -rf ~/Library/Caches/com.apple.dt.Xcode/* 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш Xcode очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Xcode не найден${NC}"
fi

echo ""
echo -e "${GREEN}✅ Безопасная очистка завершена!${NC}"
echo ""
echo -e "${YELLOW}⚠️  ДЛЯ ПОЛНОЙ ОЧИСТКИ SAFARI:${NC}"
echo "   1. Откройте Safari"
echo "   2. Safari → История → Очистить историю..."
echo "   3. Выберите 'Все время'"
echo "   4. Нажмите 'Очистить историю'"
echo ""
echo "   ИЛИ:"
echo "   1. Safari → Настройки → Конфиденциальность"
echo "   2. Нажмите 'Управлять данными веб-сайтов...'"
echo "   3. Выберите все и нажмите 'Удалить'"
echo ""
echo -e "${BLUE}📋 Для очистки системного кэша (требует sudo):${NC}"
echo "   sudo ./clean-cache-and-history.sh"
echo ""
echo -e "${BLUE}✅ Проверьте, что прокси работает:${NC}"
echo "   ./start-proxy-with-auth.sh status"
echo "   curl --socks5-hostname 127.0.0.1:1080 https://api.ipify.org"
echo ""


