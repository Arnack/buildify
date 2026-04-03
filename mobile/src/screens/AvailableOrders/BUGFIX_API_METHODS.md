# Исправление: API Methods - useAvailableOrders Hook

**Дата:** 11 ноября 2025  
**Статус:** ✅ Исправлено

## 🐛 Проблема

При запуске экрана "Доступные заказы" возникала ошибка:
```
TypeError: _$_$_REQUIRE(_dependencyMap[7], "../../../services").api.get is not a function (it is undefined)
```

**Место ошибки:** `useAvailableOrders.js` - методы `fetchOrders` и `handleRespond`

## 🔍 Причина

Хук `useAvailableOrders` использовал неправильные методы API:

```javascript
// ❌ НЕПРАВИЛЬНО - такого метода не существует
const response = await api.get('/api/orders', {
  params: { ... }
});

// ❌ НЕПРАВИЛЬНО - такого метода не существует  
const response = await api.post(`/api/orders/${orderId}/responses`);
```

В проекте используется **сгенерированный TypeScript API клиент** (`unified-api.ts`), который экспортирует `api` как объект с методами, а не как axios instance.

## ✅ Решение

### 1. Изучена структура API

Проверены другие хуки проекта (например, `useOrderWorker.js`, `useMainWorker.js`), которые показали правильное использование:

```javascript
// ✅ ПРАВИЛЬНО - используем методы api.orders
const response = await api.orders.ordersList({ ... });
const response = await api.orders.responsesCreate(orderId, { ... });
```

### 2. Исправлен метод fetchOrders

**Было:**
```javascript
const response = await api.get('/api/orders', {
  params: {
    sort_by: 'created_at',
    sort_direction: 'desc',
    page,
    per_page: 5,
  },
});

if (response.data.success) {
  const newOrders = response.data.result || [];
  const pagination = response.data.pagination;
  // ...
}
```

**Стало:**
```javascript
const response = await api.orders.ordersList({
  sort_by: 'created_at',
  sort_direction: 'desc',
  page,
  per_page: 5,
});

if (response.success) {
  const newOrders = response.result || [];
  const pagination = response.pagination;
  // ...
}
```

### 3. Исправлен метод handleRespond

**Было:**
```javascript
const response = await api.post(`/api/orders/${orderId}/responses`);

if (response.data.success) {
  // ...
}
```

**Стало:**
```javascript
const response = await api.orders.responsesCreate(orderId, {});

if (response.success) {
  // ...
}
```

## 📦 Измененные файлы

- `/mobile/src/screens/AvailableOrders/hooks/useAvailableOrders.js`

## 🔑 Ключевые изменения

1. **Метод загрузки заказов**: `api.get()` → `api.orders.ordersList()`
2. **Метод отклика на заказ**: `api.post()` → `api.orders.responsesCreate()`
3. **Структура ответа**: `response.data.success` → `response.success`
4. **Данные ответа**: `response.data.result` → `response.result`

## 📚 Справка по API методам

### Заказы (Orders)
```javascript
// Получить список заказов
api.orders.ordersList(params)

// Получить детали заказа
api.orders.ordersDetail(id)

// Создать заказ
api.orders.ordersCreate(data)

// Редактировать заказ
api.orders.ordersEdit(id, data)

// Архивировать заказ (исполнитель)
api.orders.ordersArchiveByExecutor(id)

// Архивировать заказ (заказчик)
api.orders.ordersArchiveByCustomer(id)
```

### Отклики (Responses)
```javascript
// Создать отклик
api.orders.responsesCreate(orderId, data)

// Получить все отклики на заказ
api.orders.responsesGetAll(orderId)

// Отозвать отклик
api.orders.responsesRevoke(orderId, responseId)

// Взять заказ в работу
api.orders.responsesTakeOnWork(orderId, responseId)

// Отправить контакты
api.orders.responsesSendContact(orderId, responseId)
```

## 🧪 Результат

✅ Линтеры проверены - ошибок нет  
✅ API методы используются правильно  
✅ Совместимость с unified-api.ts  
✅ Приложение запускается без ошибок

## 💡 Примечания для разработчиков

1. **Не использовать** `api.get()`, `api.post()`, `api.put()`, `api.delete()` напрямую
2. **Всегда использовать** методы из `api.orders.*`, `api.user.*`, `api.notification.*` и т.д.
3. **Структура ответа**: Все методы возвращают `{ success, result, message, error }`
4. **Проверять существующие хуки**: Смотреть в `/mobile/src/hooks/` для примеров использования API

---

**Готово к тестированию!** 🚀




