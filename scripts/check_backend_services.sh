#!/bin/bash

# Скрипт для проверки всех сервисов бекенда
# Использование: ./check_backend_services.sh

SERVER_IP="your_server_ip"
SERVER_USER="root"

echo "🔍 Проверка состояния сервера $SERVER_IP..."
echo ""

# Функция для выполнения команды на сервере
run_remote() {
    ssh $SERVER_USER@$SERVER_IP "$1"
}

echo "═══════════════════════════════════════════════════════════"
echo "📊 1. ИСПОЛЬЗОВАНИЕ РЕСУРСОВ"
echo "═══════════════════════════════════════════════════════════"
run_remote "echo '=== Память ===' && free -h && echo '' && echo '=== Диск ===' && df -h | head -5 && echo '' && echo '=== CPU Load ===' && uptime"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔧 2. СТАТУС ВЕБ-СЕРВЕРА (Nginx)"
echo "═══════════════════════════════════════════════════════════"
run_remote "systemctl status nginx --no-pager | head -15"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🐘 3. СТАТУС PHP-FPM"
echo "═══════════════════════════════════════════════════════════"
run_remote "systemctl status php-fpm --no-pager | head -15"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🗄️  4. СТАТУС MySQL/MariaDB"
echo "═══════════════════════════════════════════════════════════"
run_remote "systemctl status mysql --no-pager 2>/dev/null | head -15 || systemctl status mariadb --no-pager 2>/dev/null | head -15 || echo 'MySQL/MariaDB не найден'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔌 5. СТАТУС WebSocket сервера (Soketi)"
echo "═══════════════════════════════════════════════════════════"
run_remote "systemctl status soketi-server --no-pager 2>/dev/null | head -15 || ps aux | grep soketi | grep -v grep || echo 'Soketi не найден'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📡 6. СТАТУС Laravel Queue Worker"
echo "═══════════════════════════════════════════════════════════"
run_remote "ps aux | grep 'queue:work' | grep -v grep || echo 'Queue worker не запущен'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🌐 7. ПРОВЕРКА ПОРТОВ"
echo "═══════════════════════════════════════════════════════════"
run_remote "netstat -tlnp 2>/dev/null | grep -E ':(80|443|3306|6001)' || ss -tlnp 2>/dev/null | grep -E ':(80|443|3306|6001)' || echo 'netstat/ss недоступны'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📝 8. ПОСЛЕДНИЕ ОШИБКИ В ЛОГАХ"
echo "═══════════════════════════════════════════════════════════"
run_remote "journalctl -p err -n 10 --no-pager 2>/dev/null || tail -20 /var/log/syslog 2>/dev/null | grep -i error || echo 'Логи недоступны'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ 9. ПРОВЕРКА ДОСТУПНОСТИ API"
echo "═══════════════════════════════════════════════════════════"
run_remote "curl -s -o /dev/null -w 'HTTP Status: %{http_code}\nTime: %{time_total}s\n' http://localhost/api/health 2>/dev/null || echo 'API недоступен локально'"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔍 10. ПРОЦЕССЫ PHP-FPM"
echo "═══════════════════════════════════════════════════════════"
run_remote "ps aux | grep php-fpm | grep -v grep | wc -l && echo 'активных процессов PHP-FPM'"

echo ""
echo "✅ Проверка завершена!"


