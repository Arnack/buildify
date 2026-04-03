#!/bin/bash

# Скрипт для восстановления работы сервера
# Выполните на сервере: bash fix_server.sh

echo "🔧 Восстановление работы сервера..."
echo ""

echo "1️⃣ Запуск Nginx..."
systemctl start nginx
systemctl status nginx --no-pager | head -5

echo ""
echo "2️⃣ Запуск PHP-FPM..."
systemctl start php-fpm
systemctl status php-fpm --no-pager | head -5

echo ""
echo "3️⃣ Запуск MySQL..."
systemctl start mysql 2>/dev/null || systemctl start mariadb
systemctl status mysql --no-pager 2>/dev/null | head -5 || systemctl status mariadb --no-pager 2>/dev/null | head -5

echo ""
echo "4️⃣ Проверка Soketi..."
systemctl start soketi-server 2>/dev/null || echo "Soketi не найден как сервис"

echo ""
echo "5️⃣ Проверка памяти после запуска..."
free -h

echo ""
echo "6️⃣ Проверка активных сервисов..."
systemctl is-active nginx php-fpm mysql 2>/dev/null || systemctl is-active nginx php-fpm mariadb 2>/dev/null

echo ""
echo "✅ Готово!"


