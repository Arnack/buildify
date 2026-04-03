#!/bin/bash

# Упрощенный скрипт для проверки сервисов
# Запустите: ssh root@your_server_ip, затем выполните команды ниже

echo "═══════════════════════════════════════════════════════════"
echo "📊 1. ПАМЯТЬ И ДИСК"
echo "═══════════════════════════════════════════════════════════"
free -h
df -h | head -5
uptime

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔧 2. СТАТУС ВСЕХ СЕРВИСОВ"
echo "═══════════════════════════════════════════════════════════"
systemctl status nginx --no-pager | head -10
echo "---"
systemctl status php-fpm --no-pager | head -10
echo "---"
systemctl status mysql --no-pager 2>/dev/null | head -10 || systemctl status mariadb --no-pager 2>/dev/null | head -10
echo "---"
systemctl status soketi-server --no-pager 2>/dev/null | head -10 || echo "Soketi не найден как сервис"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔍 3. АКТИВНЫЕ ПРОЦЕССЫ"
echo "═══════════════════════════════════════════════════════════"
ps aux | grep -E 'nginx|php-fpm|mysql|soketi' | grep -v grep

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📡 4. ПРОВЕРКА ПОРТОВ"
echo "═══════════════════════════════════════════════════════════"
ss -tlnp 2>/dev/null | grep -E ':(80|443|3306|6001)' || netstat -tlnp 2>/dev/null | grep -E ':(80|443|3306|6001)'

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📝 5. ПОСЛЕДНИЕ ОШИБКИ"
echo "═══════════════════════════════════════════════════════════"
journalctl -p err -n 5 --no-pager 2>/dev/null || dmesg | tail -10

echo ""
echo "✅ Проверка завершена!"


