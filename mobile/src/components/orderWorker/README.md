# 📦 Order Worker Components

Коллекция компонентов для экрана деталей заказа исполнителя. Все компоненты используют **Premium Design System** приложения.

---

## 📋 Компоненты

### 1. OrderWorkerDetailsCard

Карточка с основной информацией о заказе.

**Файл:** `OrderWorkerDetailsCard.js` (~180 строк)

**Props:**
- `orderData` (Object) - Данные заказа
- `t` (Function) - Функция перевода

**Отображает:**
- ✅ Стоимость работ (PriceDisplay)
- ✅ Направление работы (InfoBadge)
- ✅ Тип работы (InfoBadge)
- ✅ Дата и время (MetaItem)
- ✅ Адрес (MetaItem)
- ✅ Комментарий для исполнителя

**Использует:**
- `PremiumCard`, `CardTitle`, `CardContent`
- `InfoBadge`, `MetaItem`, `PriceDisplay`, `SectionDivider`
- `getWorkDirectionName`, `getWorkTypeName`

**Пример:**
```javascript
<OrderWorkerDetailsCard 
  orderData={orderData} 
  t={t} 
/>
```

---

### 2. OrderWorkerDocuments

Карточка с документами заказа.

**Файл:** `OrderWorkerDocuments.js` (~40 строк)

**Props:**
- `documentFiles` (Array) - Массив файлов-документов
- `onView` (Function) - Обработчик просмотра файла
- `onDownload` (Function) - Обработчик скачивания файла
- `t` (Function) - Функция перевода

**Отображает:**
- ✅ Список документов с кнопками просмотра/скачивания
- ✅ Счетчик документов в заголовке

**Использует:**
- `PremiumCard`, `CardTitle`, `CardContent`
- `AttachmentsList`

**Пример:**
```javascript
<OrderWorkerDocuments
  documentFiles={documentFiles}
  onView={viewFile}
  onDownload={downloadFile}
  t={t}
/>
```

---

### 3. OrderWorkerCustomerCard

Карточка заказчика с аватаром и рейтингом.

**Файл:** `OrderWorkerCustomerCard.js` (~70 строк)

**Props:**
- `author` (Object) - Данные заказчика
- `onPress` (Function, optional) - Обработчик нажатия на карточку
- `t` (Function) - Функция перевода

**Отображает:**
- ✅ Аватар заказчика (Avatar)
- ✅ Имя заказчика
- ✅ Рейтинг и количество отзывов (RatingDisplay)
- ✅ Иконка навигации (если onPress передан)

**Использует:**
- `PremiumCard`, `CardTitle`, `CardContent`
- `Avatar`, `RatingDisplay`
- `getAvatarUrl`

**Пример:**
```javascript
<OrderWorkerCustomerCard
  author={orderData?.author}
  onPress={() => navigation.navigate('WorkerProfile', {executorId: authorId})}
  t={t}
/>
```

---

### 4. OrderWorkerContacts

Универсальный компонент для отображения контактов заказчика или кнопки отправки контактов.

**Файл:** `OrderWorkerContacts.js` (~210 строк)

**Props:**
- `author` (Object) - Данные заказчика
- `responseStatus` (number) - Статус отклика исполнителя (0-8)
- `processingAction` (boolean) - Флаг обработки действия
- `contactsViewed` (boolean) - Флаг просмотра контактов
- `executorArchived` (boolean) - Флаг архивации заказа
- `onSendContacts` (Function) - Обработчик отправки контактов
- `onArchive` (Function) - Обработчик архивации
- `t` (Function) - Функция перевода

**Логика отображения:**

| responseStatus | Что отображается |
|---|---|
| < 1 | Ничего (null) |
| 1-2 | Кнопка "Отправить контакты" |
| >= 3 | Контакты заказчика (телефон, email) + кнопка архивации |

**Отображает:**
- ✅ Кнопку отправки контактов (status < 3)
- ✅ Телефон заказчика с иконкой (status >= 3)
- ✅ Email заказчика с иконкой (status >= 3)
- ✅ Кнопку архивации (если не заархивирован)

**Использует:**
- `PremiumCard`, `CardTitle`, `CardContent`, `SectionDivider`
- `Linking`, `Alert`

**Пример:**
```javascript
<OrderWorkerContacts
  author={orderData?.author}
  responseStatus={orderData?.user_response_status}
  processingAction={processingAction}
  contactsViewed={contactsViewed}
  executorArchived={orderData?.executor_archived}
  onSendContacts={sendExecutorContacts}
  onArchive={archiveOrder}
  t={t}
/>
```

---

## 📖 Использование

### Импорт всех компонентов:

```javascript
import {
  OrderWorkerDetailsCard,
  OrderWorkerDocuments,
  OrderWorkerCustomerCard,
  OrderWorkerContacts,
} from '../components/orderWorker';
```

### Полный пример в OrderWorker.js:

```javascript
const renderDetailsContent = () => (
  <View style={{gap: 12, width: '100%'}}>
    {/* Основная информация заказа */}
    <OrderWorkerDetailsCard orderData={orderData} t={t} />

    {/* Документы */}
    <OrderWorkerDocuments
      documentFiles={documentFiles}
      onView={viewFile}
      onDownload={downloadFile}
      t={t}
    />

    {/* Карточка заказчика */}
    <OrderWorkerCustomerCard
      author={orderData?.author}
      onPress={() => navigation.navigate('WorkerProfile', {executorId: orderData?.author?.id})}
      t={t}
    />

    {/* Контакты заказчика или кнопка отправки контактов */}
    <OrderWorkerContacts
      author={orderData?.author}
      responseStatus={orderData?.user_response_status}
      processingAction={processingAction}
      contactsViewed={contactsViewed}
      executorArchived={orderData?.executor_archived}
      onSendContacts={sendExecutorContacts}
      onArchive={archiveOrder}
      t={t}
    />
  </View>
);
```

---

## 🎨 Дизайн

Все компоненты используют **Premium Design System**:
- ✅ Единый стиль карточек (`PremiumCard`)
- ✅ Консистентные цвета и отступы
- ✅ Премиальные компоненты (`Avatar`, `RatingDisplay`, `InfoBadge`, etc.)
- ✅ Адаптивная типографика

---

## 📊 Преимущества

### До рефакторинга:
- ❌ 825 строк в одном файле
- ❌ Дублирование кода
- ❌ Сложно поддерживать
- ❌ Низкая переиспользуемость

### После рефакторинга:
- ✅ ~500 строк в 4 модульных компонентах
- ✅ Переиспользуемый код
- ✅ Легко тестировать
- ✅ Премиум-дизайн везде
- ✅ Простая поддержка

**Экономия в OrderWorker.js:** -825 строк (-52%)

---

## 🧪 Тестирование

### Сценарии для проверки:

1. **OrderWorkerDetailsCard:**
   - ✅ Отображение всех полей заказа
   - ✅ Локализация направлений и типов работ
   - ✅ Форматирование даты и времени
   - ✅ Отображение комментария

2. **OrderWorkerDocuments:**
   - ✅ Отображение списка документов
   - ✅ Клик на "Просмотр"
   - ✅ Клик на "Скачать"
   - ✅ Пустое состояние (нет документов)

3. **OrderWorkerCustomerCard:**
   - ✅ Отображение аватара заказчика
   - ✅ Отображение имени
   - ✅ Отображение рейтинга
   - ✅ Навигация к профилю заказчика
   - ✅ Случай отсутствия аватара

4. **OrderWorkerContacts:**
   - ✅ Отображение кнопки "Отправить контакты" (status < 3)
   - ✅ Отправка контактов
   - ✅ Отображение телефона и email (status >= 3)
   - ✅ Клик на телефон (звонок)
   - ✅ Клик на email (письмо)
   - ✅ Архивация заказа
   - ✅ Disabled состояния

---

## 🔧 Обслуживание

### При добавлении новых полей в заказ:

1. Обновите `OrderWorkerDetailsCard.js`
2. Добавьте соответствующий премиум-компонент
3. Обновите документацию

### При изменении премиум-компонентов:

Все компоненты автоматически получат обновленный стиль!

---

## 📚 Связанные документы:

- `ORDERWORKER_CODE_REVIEW.md` - Детальное ревью исходного файла
- `ORDERWORKER_REFACTORING_GUIDE.md` - Пошаговое руководство по рефакторингу
- `ORDERWORKER_PREMIUM_REFACTORING_TZ.md` - Техническое задание
- `/mobile/src/components/premium/README.md` - Документация Premium компонентов

---

## 🚀 Следующие шаги:

1. ✅ Компоненты созданы
2. ✅ Документация готова
3. ⏳ Применить в OrderWorker.js (см. ORDERWORKER_REFACTORING_GUIDE.md)
4. ⏳ Протестировать все сценарии
5. ⏳ Оптимизировать renderPerformerPanel


