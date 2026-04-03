#!/bin/bash
echo "🧹 Очистка кэша Metro..."

# Останавливаем Metro (если запущен)
lsof -ti:8081 | xargs kill -9 2>/dev/null || true

# Очищаем все кэши
rm -rf node_modules/.cache
rm -rf /tmp/metro-*
rm -rf /tmp/haste-map-*
rm -rf $TMPDIR/react-*
rm -rf $TMPDIR/metro-*

# Очищаем кэш watchman
watchman watch-del-all 2>/dev/null || true

echo "✅ Кэш очищен!"
echo "🚀 Запускаем Metro..."

# Запускаем Metro с очисткой кэша
npm start -- --reset-cache
