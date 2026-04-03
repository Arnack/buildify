# ⚡ Production Deployment - Шпаргалка

> Краткая справка по всем командам

---

## 🚀 SETUP (один раз)

```bash
cd scripts
./setup-deployment.sh
```

---

## 📦 DEPLOY (деплой)

```bash
# Полный деплой
./quick-deploy.sh IP

# Компонентный (быстрее!)
./quick-deploy.sh IP controllers
./quick-deploy.sh IP models
./quick-deploy.sh IP services
./quick-deploy.sh IP config
./quick-deploy.sh IP routes
```

---

## 📋 LOGS (логи)

```bash
./server-logs.sh IP              # Laravel
./server-logs.sh IP nginx        # Nginx
./server-logs.sh IP queue        # Queue
./server-logs.sh IP all          # Все
```

---

## ⚙️ COMMANDS (команды)

```bash
# Очистка кеша
./server-exec.sh IP "php artisan cache:clear"

# Очистка всех кешей
./server-exec.sh IP "php artisan cache:clear && php artisan config:clear && php artisan route:clear"

# Список роутов
./server-exec.sh IP "php artisan route:list"

# Миграции
./server-exec.sh IP "php artisan migrate"

# Статус queue
./server-exec.sh IP "systemctl status buildlify-queue"

# Перезапуск PHP-FPM
./server-exec.sh IP "systemctl restart php8.2-fpm"

# Перезапуск Queue
./server-exec.sh IP "systemctl restart buildlify-queue"

# SSH на сервер
./server-exec.sh IP shell
```

---

## 🔥 AUTO-DEPLOY (автодеплой)

```bash
# Терминал 1
./watch-and-deploy.sh IP

# Терминал 2
./server-logs.sh IP
```

---

## 📱 MOBILE SETUP

```bash
./mobile-connect-prod.sh
```

---

## 💡 HELP (справка)

```bash
./help.sh
```

---

## 🚨 TROUBLESHOOTING

### Изменения не применяются

```bash
./server-exec.sh IP "php artisan cache:clear && php artisan config:clear"
./server-exec.sh IP "systemctl restart php8.2-fpm"
```

### Ошибка 500

```bash
./server-logs.sh IP    # Смотри логи
```

### Queue не работает

```bash
./server-exec.sh IP "systemctl restart buildlify-queue"
./server-logs.sh IP queue
```

### Permission denied

```bash
./server-exec.sh IP "chown -R www-data:www-data /var/www/buildlify"
./server-exec.sh IP "chmod -R 775 /var/www/buildlify/storage"
```

---

## 🎯 ЧАСТЫЕ СЦЕНАРИИ

### Исправил баг в контроллере

```bash
# 1. Редактируешь код
# 2. Деплой
./quick-deploy.sh IP controllers
# 3. Проверяешь
```

### Дебаг ошибки 500

```bash
# 1. Открыть логи
./server-logs.sh IP

# 2. Воспроизвести баг

# 3. Смотреть stack trace

# 4. Исправить → деплой → проверить
```

### Добавил новое поле в БД

```bash
# 1. Создать миграцию локально
php artisan make:migration add_field

# 2. Деплой
./quick-deploy.sh IP

# 3. Запустить миграцию
./server-exec.sh IP "php artisan migrate"
```

---

## 📚 ДОКУМЕНТАЦИЯ

- `QUICK_START_PRODUCTION.md` - Быстрый старт
- `PRODUCTION_WORKFLOW.md` - Рабочие процессы
- `scripts/DEPLOYMENT_GUIDE.md` - Детальное руководство
- `DEPLOYMENT_TOOLS_SUMMARY.md` - Полная сводка

---

## 💻 РАБОТА ЧЕРЕЗ AI

```
ТЫ: "При создании заказа ошибка 500"
AI: [исправляет] → [деплоит] → "Готово!"
ТЫ: [проверяет] ✅
```

**Самый быстрый способ!** 🚀

---

## 🔑 ПЕРЕМЕННЫЕ ОКРУЖЕНИЯ

Файл: `scripts/.env`

```env
SERVER_IP=1.2.3.4
SERVER_USER=root
SERVER_DIR=/var/www/buildlify
```

---

## ⚡ TOP-5 КОМАНД

```bash
1. ./quick-deploy.sh IP controllers    # Деплой
2. ./server-logs.sh IP                 # Логи
3. ./server-exec.sh IP "..."           # Команды
4. ./server-exec.sh IP shell           # SSH
5. ./help.sh                           # Справка
```

---

**Версия:** 1.0 | **Дата:** 2025-11-22




