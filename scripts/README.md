# 🔧 Служебные скрипты проекта

Скрипты для разработки, тестирования, деплоя и обслуживания проекта.

---

## 🚀 **БЫСТРЫЙ СТАРТ - ДЕПЛОЙ НА PRODUCTION**

### 1. Первоначальная настройка (один раз)

```bash
# Создать конфигурацию
cp .env.example .env

# Отредактировать .env - добавить IP сервера
nano .env  # или vim, code и т.д.
```

### 2. Деплой на production

```bash
# Полный деплой
./quick-deploy.sh YOUR_SERVER_IP

# Деплой только контроллеров (быстрее!)
./quick-deploy.sh YOUR_SERVER_IP controllers
```

### 3. Просмотр логов

```bash
./server-logs.sh YOUR_SERVER_IP
```

### 📚 Полная документация по деплою

**См. [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - подробное руководство по работе с production сервером

---

## 📁 Структура

```
scripts/          # Bash и JS скрипты
  ├── Deployment скрипты (для работы с production)
  ├── Backup скрипты
  └── Development скрипты (mobile)
sql/             # SQL скрипты
tests/           # Тестовые PHP скрипты
```

---

## 🛠 Основные скрипты

### 🌐 Deployment (Деплой на Production)

#### `quick-deploy.sh` ⭐ **САМЫЙ ИСПОЛЬЗУЕМЫЙ**
Быстрый деплой изменений на production сервер

```bash
./quick-deploy.sh <server_ip> [component]

# Примеры:
./quick-deploy.sh 1.2.3.4              # весь бэкенд
./quick-deploy.sh 1.2.3.4 controllers  # только контроллеры
./quick-deploy.sh 1.2.3.4 models       # только модели
./quick-deploy.sh 1.2.3.4 services     # только сервисы
./quick-deploy.sh 1.2.3.4 config       # только конфиги
```

#### `server-logs.sh`
Просмотр логов с production сервера в реальном времени

```bash
./server-logs.sh <server_ip> [log_type]

# Примеры:
./server-logs.sh 1.2.3.4           # Laravel логи
./server-logs.sh 1.2.3.4 nginx     # Nginx логи
./server-logs.sh 1.2.3.4 queue     # Queue worker логи
./server-logs.sh 1.2.3.4 all       # Все логи
```

#### `server-exec.sh`
Выполнение команд на production сервере

```bash
./server-exec.sh <server_ip> <command>

# Примеры:
./server-exec.sh 1.2.3.4 "php artisan route:list"
./server-exec.sh 1.2.3.4 "php artisan cache:clear"
./server-exec.sh 1.2.3.4 "php artisan migrate"
./server-exec.sh 1.2.3.4 shell  # открыть SSH сессию
```

#### `dev-to-prod.sh`
Полный цикл разработки: тест → деплой → проверка

```bash
# Настроить SERVER_IP в .env, затем:
./dev-to-prod.sh
```

#### `watch-and-deploy.sh`
Автоматический деплой при изменении файлов (для быстрой итерации)

```bash
# Требует: brew install fswatch (macOS)
./watch-and-deploy.sh <server_ip>
```

---

### 💾 Резервное копирование

#### `create_backup.sh`
Создание полного бэкапа проекта (база данных + файлы)

```bash
./create_backup.sh
```

#### `create_backup_to_backups.sh`
Создание бэкапа с сохранением в директорию `/backup`

```bash
./create_backup_to_backups.sh
```

---

### 📱 Разработка Mobile

#### `switch-env.sh`
Переключение между dev/production окружениями

```bash
# В директории mobile/
./switch-env.sh production
./switch-env.sh development
```

#### `start-dev.js`
Запуск dev окружения

```bash
node start-dev.js
```

#### `restart-metro.sh`
Перезапуск Metro bundler

```bash
./restart-metro.sh
```

#### `build-app.js`
Сборка приложения

```bash
node build-app.js
```

---

## 💾 SQL скрипты

### Очистка данных
- `cleanup_commission.sql` - Очистка старых комиссий

```bash
# Использование:
psql -U buildify -d buildlify_production < sql/cleanup_commission.sql
```

---

## 🧪 Тестовые скрипты

### API тесты
- `test_api_response_24.php` - Тест API отклика
- `test_api_response_24_simple.php` - Упрощенный тест

### Подписки и лимиты
- `test_leads_limit.php` - Тест лимита лидов
- `test_leads_limit_paid.php` - Тест платных лидов
- `test_leads_limit_positive.php` - Позитивный тест
- `test_orders_limit.php` - Тест лимита заказов
- `test_ui_response_limit.php` - Тест UI лимитов

### Функциональность
- `test_stripe_backend.php` - Тест Stripe интеграции
- `test_mediator_commission.php` - Тест комиссии медиатора
- `test_work_direction_change.php` - Тест смены направления
- `test_review_completion.php` - Тест завершения отзыва
- `test_reviews_completion.php` - Тест множественных отзывов
- `test_sequential_reviews.php` - Тест последовательных отзывов

```bash
# Запуск тестов:
php tests/test_stripe_backend.php
php tests/test_leads_limit.php
```

---

## 💡 Рекомендуемый workflow для работы с Production

### Вариант A: Работа через чат с AI

```
1. Описываешь проблему
2. AI делает изменения в коде
3. AI запускает: ./quick-deploy.sh YOUR_IP
4. Проверяешь в приложении
5. Даешь feedback → повторяем 2-4
```

### Вариант B: Самостоятельная разработка с автодеплоем

```bash
# Терминал 1: Логи в реальном времени
./server-logs.sh YOUR_IP

# Терминал 2: Автодеплой при изменениях
./watch-and-deploy.sh YOUR_IP

# Теперь просто редактируй код → он автоматически деплоится
```

### Вариант C: Классический подход

```bash
# 1. Разработка локально (Docker)
cd backend
# ... делаешь изменения ...

# 2. Деплой на production
cd ../scripts
./quick-deploy.sh YOUR_IP

# 3. Проверка
./server-logs.sh YOUR_IP
```

---

## 🔧 Troubleshooting

### Проблема: Permission denied при деплое

```bash
./server-exec.sh YOUR_IP "chown -R www-data:www-data /var/www/buildlify"
./server-exec.sh YOUR_IP "chmod -R 755 /var/www/buildlify"
```

### Проблема: Изменения не применяются

```bash
# Очистить все кеши
./server-exec.sh YOUR_IP "php artisan cache:clear && php artisan config:clear && php artisan route:clear && php artisan view:clear"

# Перезапустить PHP-FPM
./server-exec.sh YOUR_IP "systemctl restart php8.2-fpm"
```

### Проблема: Queue не работает

```bash
# Проверить статус
./server-exec.sh YOUR_IP "systemctl status buildlify-queue"

# Перезапустить
./server-exec.sh YOUR_IP "systemctl restart buildlify-queue"

# Логи
./server-logs.sh YOUR_IP queue
```

---

## 📚 Дополнительная документация

- **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - Полное руководство по деплою
- **[.env.example](./.env.example)** - Пример конфигурации для скриптов

---

## 🎯 Быстрая шпаргалка

```bash
# === ЧАСТЫЕ КОМАНДЫ ===

# Деплой всего
./quick-deploy.sh IP

# Деплой только контроллеров
./quick-deploy.sh IP controllers

# Логи Laravel
./server-logs.sh IP

# Очистка кеша
./server-exec.sh IP "php artisan cache:clear"

# SSH на сервер
./server-exec.sh IP shell

# Создать бэкап
./create_backup_to_backups.sh
```

---

**Примечание:** Deployment скрипты используются для production сервера. Для локальной разработки используй Docker (см. `backend/docker-compose.yml`).
