# Исправление: PlatformInfoBanner - Redux Integration

**Дата:** 11 ноября 2025  
**Статус:** ✅ Исправлено

## 🐛 Проблема

При запуске приложения возникала ошибка:
```
TypeError: Cannot read property 'subscriptions' of undefined
```

**Место ошибки:** `PlatformInfoBanner.js:9`

## 🔍 Причина

Компонент `PlatformInfoBanner` пытался получить данные по неправильному пути Redux:
```javascript
// ❌ НЕПРАВИЛЬНО
const subscriptions = useSelector(state => state.user.subscriptions);
```

В Redux подписки хранятся по пути `state.subscriptions`, а не `state.user.subscriptions`.

## ✅ Решение

### 1. Исправлен путь к данным Redux

Изучена структура Redux (`mobile/src/redux/reducers/subscriptions.js`):

```javascript
const initialState = {
  current: null,
  tariff: null,
  available: [],
  // ...
  used_orders_count: 0,
  used_contacts_count: 0,
  remaining_orders: 0,
  remaining_contacts: 0,
};
```

### 2. Обновлен компонент PlatformInfoBanner

```javascript
// ✅ ПРАВИЛЬНО
const subscription = useSelector(state => state?.subscriptions);

// Безопасное получение данных
const remainingOrders = subscription?.remaining_orders ?? 0;
const tariff = subscription?.tariff;
const maxOrders = tariff?.max_orders ?? 0;
const usedOrders = maxOrders > 0 ? maxOrders - remainingOrders : 0;
```

### 3. Ключевые изменения

1. **Путь Redux**: `state.subscriptions` вместо `state.user.subscriptions`
2. **Поля данных**:
   - `remaining_orders` вместо `available_orders`
   - `tariff.max_orders` вместо `max_orders`
3. **Безопасные проверки**: Использование optional chaining (`?.`) и nullish coalescing (`??`)
4. **Условие отображения**: Добавлена проверка `maxOrders > 0` для предупреждения о нулевых откликах

## 📦 Измененные файлы

- `/mobile/src/screens/AvailableOrders/components/PlatformInfoBanner.js`

## 🧪 Результат

✅ Линтеры проверены - ошибок нет  
✅ Компонент корректно получает данные из Redux  
✅ Безопасная обработка undefined/null значений  
✅ Приложение запускается без ошибок

## 📝 Дополнительные улучшения

1. Добавлена проверка `maxOrders > 0` перед показом предупреждения о нулевых откликах
2. Использован оператор `??` вместо `||` для более точного определения fallback значений
3. Добавлены комментарии для ясности структуры данных

---

**Готово к тестированию!** 🚀




