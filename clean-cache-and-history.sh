#!/bin/bash

# Скрипт для полной очистки кэша и истории на macOS
# Удаляет все следы старого IP адреса

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}🧹 Начинаю очистку кэша и истории...${NC}"
echo ""

# Проверяем, что прокси работает
echo -e "${BLUE}1. Проверяю статус прокси...${NC}"
if ! nc -zv 127.0.0.1 1080 2>/dev/null; then
    echo -e "${RED}⚠️  Прокси не запущен! Запустите: ./start-proxy-with-auth.sh start${NC}"
    read -p "Продолжить очистку без прокси? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 1. Очистка DNS кэша
echo -e "${GREEN}2. Очищаю DNS кэш...${NC}"
sudo dscacheutil -flushcache
sudo killall -HUP mDNSResponder
echo -e "${GREEN}   ✅ DNS кэш очищен${NC}"

# 2. Очистка системного кэша
echo -e "${GREEN}3. Очищаю системный кэш...${NC}"
sudo rm -rf /Library/Caches/*
sudo rm -rf /System/Library/Caches/*
sudo rm -rf ~/Library/Caches/*
echo -e "${GREEN}   ✅ Системный кэш очищен${NC}"

# 3. Очистка кэша приложений
echo -e "${GREEN}4. Очищаю кэш приложений...${NC}"
rm -rf ~/Library/Caches/com.apple.*
rm -rf ~/Library/Caches/Google/*
rm -rf ~/Library/Caches/Mozilla/*
rm -rf ~/Library/Caches/org.mozilla.*
rm -rf ~/Library/Caches/com.microsoft.*
rm -rf ~/Library/Caches/com.spotify.*
rm -rf ~/Library/Caches/com.discord.*
rm -rf ~/Library/Caches/com.slack.*
echo -e "${GREEN}   ✅ Кэш приложений очищен${NC}"

# 4. Очистка Safari
echo -e "${GREEN}5. Очищаю Safari (история, кэш, cookies)...${NC}"
rm -rf ~/Library/Safari/LocalStorage/*
rm -rf ~/Library/Safari/Databases/*
rm -rf ~/Library/Safari/Favicon\ Cache/*
rm -rf ~/Library/Safari/History.db*
rm -rf ~/Library/Safari/TopSites.plist
rm -rf ~/Library/Safari/LastSession.plist
rm -rf ~/Library/Caches/com.apple.Safari/*
rm -rf ~/Library/Caches/CloudKit/com.apple.Safari/*
rm -rf ~/Library/Saved\ Application\ State/com.apple.Safari.savedState/*
sqlite3 ~/Library/Safari/History.db "DELETE FROM history_items;" 2>/dev/null || true
sqlite3 ~/Library/Safari/History.db "DELETE FROM history_visits;" 2>/dev/null || true
sqlite3 ~/Library/Safari/History.db "VACUUM;" 2>/dev/null || true
echo -e "${GREEN}   ✅ Safari очищен${NC}"

# 5. Очистка Chrome
echo -e "${GREEN}6. Очищаю Chrome (если установлен)...${NC}"
if [ -d ~/Library/Application\ Support/Google/Chrome ]; then
    rm -rf ~/Library/Application\ Support/Google/Chrome/Default/Cache/*
    rm -rf ~/Library/Application\ Support/Google/Chrome/Default/Code\ Cache/*
    rm -rf ~/Library/Application\ Support/Google/Chrome/Default/GPUCache/*
    rm -rf ~/Library/Caches/com.google.Chrome/*
    echo -e "${GREEN}   ✅ Chrome очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Chrome не найден${NC}"
fi

# 6. Очистка Firefox
echo -e "${GREEN}7. Очищаю Firefox (если установлен)...${NC}"
if [ -d ~/Library/Application\ Support/Firefox ]; then
    rm -rf ~/Library/Application\ Support/Firefox/Profiles/*/cache2/*
    rm -rf ~/Library/Application\ Support/Firefox/Profiles/*/OfflineCache/*
    rm -rf ~/Library/Caches/Firefox/*
    echo -e "${GREEN}   ✅ Firefox очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Firefox не найден${NC}"
fi

# 7. Очистка логов системы
echo -e "${GREEN}8. Очищаю системные логи...${NC}"
sudo rm -rf /private/var/log/*
sudo rm -rf ~/Library/Logs/*
echo -e "${GREEN}   ✅ Логи очищены${NC}"

# 8. Очистка временных файлов
echo -e "${GREEN}9. Очищаю временные файлы...${NC}"
rm -rf /tmp/*
rm -rf /var/tmp/*
rm -rf ~/Library/Application\ Support/CrashReporter/*
echo -e "${GREEN}   ✅ Временные файлы очищены${NC}"

# 9. Очистка кэша локаций
echo -e "${GREEN}10. Очищаю кэш геолокации...${NC}"
sudo rm -rf /var/db/locationd/*
rm -rf ~/Library/Preferences/com.apple.locationd.plist
echo -e "${GREEN}   ✅ Кэш геолокации очищен${NC}"

# 10. Очистка кэша сетевых подключений
echo -e "${GREEN}11. Очищаю кэш сетевых подключений...${NC}"
sudo rm -rf /Library/Preferences/SystemConfiguration/com.apple.network.identification.plist
sudo rm -rf /Library/Preferences/SystemConfiguration/NetworkInterfaces.plist
echo -e "${GREEN}   ✅ Кэш сетевых подключений очищен${NC}"

# 11. Очистка Spotlight индекса
echo -e "${GREEN}12. Переиндексирую Spotlight...${NC}"
sudo mdutil -E /
echo -e "${GREEN}   ✅ Spotlight переиндексирован${NC}"

# 12. Очистка кэша приложений из App Store
echo -e "${GREEN}13. Очищаю кэш App Store...${NC}"
rm -rf ~/Library/Caches/com.apple.appstore/*
rm -rf ~/Library/Caches/com.apple.storeagent/*
echo -e "${GREEN}   ✅ Кэш App Store очищен${NC}"

# 13. Очистка кэша Xcode (если установлен)
echo -e "${GREEN}14. Очищаю кэш Xcode (если установлен)...${NC}"
if [ -d ~/Library/Developer/Xcode ]; then
    rm -rf ~/Library/Developer/Xcode/DerivedData/*
    rm -rf ~/Library/Developer/Xcode/Archives/*
    rm -rf ~/Library/Caches/com.apple.dt.Xcode/*
    echo -e "${GREEN}   ✅ Кэш Xcode очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Xcode не найден${NC}"
fi

# 14. Очистка кэша Homebrew (если установлен)
echo -e "${GREEN}15. Очищаю кэш Homebrew...${NC}"
if command -v brew &> /dev/null; then
    brew cleanup --prune=all 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш Homebrew очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Homebrew не найден${NC}"
fi

# 15. Очистка кэша npm (если установлен)
echo -e "${GREEN}16. Очищаю кэш npm...${NC}"
if command -v npm &> /dev/null; then
    npm cache clean --force 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш npm очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  npm не найден${NC}"
fi

# 16. Очистка кэша pip (если установлен)
echo -e "${GREEN}17. Очищаю кэш pip...${NC}"
if command -v pip3 &> /dev/null; then
    pip3 cache purge 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш pip очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  pip не найден${NC}"
fi

# 17. Очистка истории команд терминала
echo -e "${GREEN}18. Очищаю историю команд терминала...${NC}"
rm -f ~/.zsh_history
rm -f ~/.bash_history
history -c 2>/dev/null || true
echo -e "${GREEN}   ✅ История команд очищена${NC}"

# 18. Очистка кэша Docker (если установлен)
echo -e "${GREEN}19. Очищаю кэш Docker...${NC}"
if command -v docker &> /dev/null; then
    docker system prune -af --volumes 2>/dev/null || true
    echo -e "${GREEN}   ✅ Кэш Docker очищен${NC}"
else
    echo -e "${YELLOW}   ⚠️  Docker не найден${NC}"
fi

echo ""
echo -e "${GREEN}✅ Очистка завершена!${NC}"
echo ""
echo -e "${BLUE}📋 Что было очищено:${NC}"
echo "   ✅ DNS кэш"
echo "   ✅ Системный кэш"
echo "   ✅ Кэш приложений"
echo "   ✅ Safari (история, кэш, cookies)"
echo "   ✅ Chrome и Firefox"
echo "   ✅ Системные логи"
echo "   ✅ Временные файлы"
echo "   ✅ Кэш геолокации"
echo "   ✅ Кэш сетевых подключений"
echo "   ✅ История команд терминала"
echo ""
echo -e "${YELLOW}⚠️  ВАЖНО:${NC}"
echo "   1. Перезагрузите MacBook для полной очистки"
echo "   2. Убедитесь, что прокси запущен: ./start-proxy-with-auth.sh start"
echo "   3. Проверьте IP: curl --socks5-hostname 127.0.0.1:1080 https://api.ipify.org"
echo ""


