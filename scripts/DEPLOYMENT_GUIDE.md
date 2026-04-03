# 🚀 Руководство по деплою на Production

## 📋 Оглавление

1. [Первоначальная настройка](#первоначальная-настройка)
2. [Ежедневный workflow](#ежедневный-workflow)
3. [Быстрые команды](#быстрые-команды)
4. [Отладка на production](#отладка-на-production)
5. [Troubleshooting](#troubleshooting)

---

## Первоначальная настройка

### 1. Настройка SSH доступа (один раз)

```bash
# Генерация SSH ключа (если еще нет)
ssh-keygen -t ed25519 -C "your_email@example.com"

# Копирование ключа на сервер
ssh-copy-id root@YOUR_SERVER_IP

# Проверка доступа
ssh root@YOUR_SERVER_IP "echo 'SSH работает!'"
```

### 2. Настройка скриптов

```bash
cd /Users/evgenijglusenko/Downloads/buildlify/scripts

# Создать конфигурацию
cp .env.example .env

# Отредактировать .env
nano .env  # или vim, code и т.д.
```

Заполнить `.env`:
```env
SERVER_IP=1.2.3.4        # ваш IP сервера
SERVER_USER=root
SERVER_DIR=/var/www/buildlify
```

### 3. Сделать скрипты исполняемыми

```bash
chmod +x *.sh
```

---

## Ежедневный workflow

### Вариант A: Локальная разработка → Деплой (Рекомендуется)

```bash
# 1. Работаешь локально с Docker
cd backend
# ... делаешь изменения в коде ...
# ... проверяешь на эмуляторе ...

# 2. Деплоишь на сервер одной командой
cd ../scripts
./quick-deploy.sh YOUR_SERVER_IP

# 3. Проверяешь в мобильном приложении
# (мобилка подключена к production API)
```

### Вариант B: Быстрая итерация с автодеплоем

```bash
# В одном терминале - следишь за логами
./server-logs.sh YOUR_SERVER_IP

# В другом терминале - автодеплой при изменениях
./watch-and-deploy.sh YOUR_SERVER_IP

# Теперь просто редактируй файлы - они автоматически деплоятся!
```

### Вариант C: Работа через чат (со мной)

1. **Ты говоришь мне что нужно исправить**
2. **Я делаю изменения в коде**
3. **Я запускаю**: `./quick-deploy.sh YOUR_SERVER_IP`
4. **Ты проверяешь в приложении**

---

## Быстрые команды

### Деплой

```bash
# Полный деплой всего бэкенда
./quick-deploy.sh YOUR_SERVER_IP

# Деплой только контроллеров (быстрее!)
./quick-deploy.sh YOUR_SERVER_IP controllers

# Деплой только моделей
./quick-deploy.sh YOUR_SERVER_IP models

# Деплой только сервисов
./quick-deploy.sh YOUR_SERVER_IP services

# Деплой только конфигов
./quick-deploy.sh YOUR_SERVER_IP config
```

### Просмотр логов

```bash
# Laravel логи (основные)
./server-logs.sh YOUR_SERVER_IP

# Nginx логи
./server-logs.sh YOUR_SERVER_IP nginx

# Queue worker логи
./server-logs.sh YOUR_SERVER_IP queue

# Все логи сразу
./server-logs.sh YOUR_SERVER_IP all
```

### Выполнение команд на сервере

```bash
# Очистка кеша
./server-exec.sh YOUR_SERVER_IP "php artisan cache:clear"

# Список роутов
./server-exec.sh YOUR_SERVER_IP "php artisan route:list"

# Запуск миграций
./server-exec.sh YOUR_SERVER_IP "php artisan migrate"

# Открыть shell на сервере
./server-exec.sh YOUR_SERVER_IP shell
```

### Полный цикл Dev→Prod

```bash
# Автоматизированный pipeline: тест → деплой → проверка
./dev-to-prod.sh
```

---

## Отладка на production

### Метод 1: Логи в реальном времени

```bash
# Открываешь логи в одном терминале
./server-logs.sh YOUR_SERVER_IP

# В приложении воспроизводишь баг
# Смотришь что происходит в логах
```

### Метод 2: Включить DEBUG режим (временно!)

```bash
# Подключаешься к серверу
./server-exec.sh YOUR_SERVER_IP shell

# Включаешь debug
nano /var/www/buildlify/.env
# Меняешь: APP_DEBUG=false → APP_DEBUG=true
# Сохраняешь (Ctrl+O, Enter, Ctrl+X)

# Очищаешь кеш
php artisan config:clear

# Воспроизводишь баг - увидишь полные error stack traces

# ВАЖНО: После дебага ВЕРНИ APP_DEBUG=false!
```

### Метод 3: Добавление Log::info() в код

```php
// В контроллере или сервисе
use Illuminate\Support\Facades\Log;

public function someMethod($request)
{
    Log::info('Начало метода someMethod', [
        'request_data' => $request->all()
    ]);
    
    // ... твой код ...
    
    Log::info('Результат обработки', [
        'result' => $result
    ]);
}
```

Деплой и смотрим логи:
```bash
./quick-deploy.sh YOUR_SERVER_IP controllers
./server-logs.sh YOUR_SERVER_IP
```

### Метод 4: Laravel Tinker на production

```bash
# Подключаешься к серверу
./server-exec.sh YOUR_SERVER_IP shell

# Запускаешь Tinker
php artisan tinker

# Выполняешь код прямо на проде
>>> $user = User::find(1);
>>> $user->email
>>> Order::where('status', 'pending')->count()
```

---

## Troubleshooting

### Проблема: "Permission denied" при деплое

**Решение**:
```bash
# На сервере
./server-exec.sh YOUR_SERVER_IP shell
chown -R www-data:www-data /var/www/buildlify
chmod -R 755 /var/www/buildlify
chmod -R 775 /var/www/buildlify/storage
chmod -R 775 /var/www/buildlify/bootstrap/cache
```

### Проблема: Изменения не применяются после деплоя

**Причина**: Кеширование Laravel

**Решение**:
```bash
# Очистка всех кешей
./server-exec.sh YOUR_SERVER_IP "php artisan cache:clear"
./server-exec.sh YOUR_SERVER_IP "php artisan config:clear"
./server-exec.sh YOUR_SERVER_IP "php artisan route:clear"
./server-exec.sh YOUR_SERVER_IP "php artisan view:clear"

# Перезапуск PHP-FPM
./server-exec.sh YOUR_SERVER_IP "systemctl restart php8.2-fpm"
```

### Проблема: Queue не обрабатывает задачи

**Решение**:
```bash
# Проверить статус queue worker
./server-exec.sh YOUR_SERVER_IP "systemctl status buildlify-queue"

# Перезапустить
./server-exec.sh YOUR_SERVER_IP "systemctl restart buildlify-queue"

# Посмотреть логи
./server-logs.sh YOUR_SERVER_IP queue
```

### Проблема: 500 Internal Server Error

**Шаги диагностики**:

```bash
# 1. Смотрим Laravel логи
./server-logs.sh YOUR_SERVER_IP

# 2. Смотрим Nginx логи
./server-logs.sh YOUR_SERVER_IP nginx

# 3. Проверяем права доступа
./server-exec.sh YOUR_SERVER_IP shell
ls -la /var/www/buildlify/storage

# 4. Проверяем .env файл
cat /var/www/buildlify/.env

# 5. Очищаем кеш
php artisan config:clear
php artisan cache:clear
```

### Проблема: Медленный деплой

**Решение**: Используй компонентный деплой
```bash
# Вместо полного деплоя:
./quick-deploy.sh YOUR_SERVER_IP          # ~30-60 секунд

# Деплой только нужных файлов:
./quick-deploy.sh YOUR_SERVER_IP controllers  # ~5-10 секунд
```

---

## Рекомендуемый workflow для работы со мной через чат

### Схема работы:

```
1. [ТЫ] Описываешь проблему/задачу
      ↓
2. [Я] Делаю изменения в коде
      ↓
3. [Я] Запускаю: ./quick-deploy.sh YOUR_SERVER_IP controllers
      ↓
4. [ТЫ] Проверяешь в мобильном приложении
      ↓
5. [ТЫ] Даешь feedback
      ↓
   (повторяем 2-5 пока не заработает)
```

### Пример диалога:

**ТЫ**: "При создании заказа вылетает ошибка 500"

**Я**: 
- Смотрю логи
- Нахожу проблему в OrderController
- Исправляю код
- Деплою: `./quick-deploy.sh YOUR_SERVER_IP controllers`
- "Готово! Проверь теперь, должно работать"

**ТЫ**: "Ок, теперь работает, спасибо!"

---

## Советы

### ✅ DO (Делай):

1. **Держи открытым терминал с логами** пока тестируешь
2. **Используй компонентный деплой** для скорости
3. **Коммить изменения в Git** перед деплоем
4. **Проверяй на локалке** перед деплоем на прод (когда возможно)

### ❌ DON'T (Не делай):

1. **Не редактируй файлы прямо на проде** (только через деплой)
2. **Не держи APP_DEBUG=true** на проде постоянно
3. **Не деплой прямо в БД** - используй миграции
4. **Не забывай очищать кеш** после изменений в конфигах

---

## Быстрая шпаргалка

```bash
# === ДЕПЛОЙ ===
./quick-deploy.sh IP               # Полный деплой
./quick-deploy.sh IP controllers   # Только контроллеры

# === ЛОГИ ===
./server-logs.sh IP                # Laravel логи
./server-logs.sh IP nginx          # Nginx логи

# === КОМАНДЫ ===
./server-exec.sh IP "php artisan cache:clear"
./server-exec.sh IP shell          # SSH на сервер

# === AUTO-DEPLOY ===
./watch-and-deploy.sh IP           # Автодеплой при изменениях

# === ПОЛНЫЙ ЦИКЛ ===
./dev-to-prod.sh                   # Тест → Деплой → Проверка
```

---

**Вопросы?** Спрашивай прямо в чате! 🚀

