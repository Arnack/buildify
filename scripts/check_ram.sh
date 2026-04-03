#!/bin/bash

# Скрипт для проверки RAM после увеличения
# Выполните на сервере после изменения конфигурации

echo "🔍 Проверка RAM сервера..."
echo ""

echo "📊 Текущая конфигурация памяти:"
free -h

echo ""
echo "📈 Детальная информация:"
cat /proc/meminfo | grep -E "MemTotal|MemFree|MemAvailable|SwapTotal|SwapFree"

echo ""
echo "💾 Информация о процессоре:"
lscpu | grep -E "CPU\(s\)|Model name|MHz"

echo ""
echo "✅ Если видите 4GB (4096MB) в MemTotal - всё правильно!"


