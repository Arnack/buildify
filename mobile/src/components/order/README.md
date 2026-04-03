# Компоненты заказа

Переиспользуемые UI компоненты для работы с заказами. Извлечены из `CreateOrder.js`, `Order.js` и `MyOrderCard_Premium.js`.

---

## 📋 Содержание
1. [Компоненты создания заказа](#-компоненты-создания-заказа)
2. [Компоненты просмотра деталей заказа](#-компоненты-просмотра-деталей-заказа)
3. [Компоненты списка заказов](#-компоненты-списка-заказов)
4. [Старые компоненты (карточный стиль)](#-старые-компоненты-карточный-стиль)

---

## 📦 Компоненты создания заказа

### 1. CategorySelector
Шаг 1: Выбор категории работ

**Props:**
- `categories` (array) - список категорий
- `selectedCategory` (object) - текущая выбранная категория
- `onSelectCategory` (function) - обработчик выбора категории

**Использование:**
```jsx
<CategorySelector
  categories={categories}
  selectedCategory={formData.category}
  onSelectCategory={(item) => handleInputChange('category', item)}
/>
```

---

### 2. SubcategorySelector
Шаг 2: Выбор подкатегории (типа работ)

**Props:**
- `subcategories` (array) - список подкатегорий
- `selectedSubcategory` (object) - текущая выбранная подкатегория
- `onSelectSubcategory` (function) - обработчик выбора подкатегории
- `onBack` (function) - обработчик возврата к выбору категории

**Использование:**
```jsx
<SubcategorySelector
  subcategories={subcategories}
  selectedSubcategory={formData.subcategory}
  onSelectSubcategory={(item) => handleInputChange('subcategory', item)}
  onBack={stepBack}
/>
```

---

### 3. OrderBasicInfoStep
Шаг 3: Основная информация о заказе

**Props:**
- `formData` (object) - данные формы
- `handleInputChange` (function) - обработчик изменения полей
- `errors` (array) - массив ошибок валидации
- `hasMapApiKey` (boolean) - наличие API ключа для карты

**Поля formData:**
- `name` - название заказа
- `housing_type` - тип жилья (apartment/house/commercial)
- `total_area` - площадь
- `ceiling_height` - высота потолков
- `city` - город
- `address` - адрес
- `latitude` - широта (для карты)
- `longitude` - долгота (для карты)

**Использование:**
```jsx
<OrderBasicInfoStep
  formData={formData}
  handleInputChange={handleInputChange}
  errors={errors}
  hasMapApiKey={false}
/>
```

---

### 4. OrderDetailsStep
Шаг 4: Детали и финализация заказа

**Props:**
- `formData` (object) - данные формы
- `handleInputChange` (function) - обработчик изменения полей
- `handleDescriptionChange` (function) - обработчик изменения описания
- `errors` (array) - массив ошибок валидации
- `attachments` (array) - список прикрепленных файлов
- `loadGalleryAndDocuments` (function) - функция загрузки файлов
- `removeFile` (function) - функция удаления файла
- `viewFile` (function) - функция просмотра файла

**Поля formData:**
- `work_date` - дата начала работ
- `description` - описание заказа
- `maximum_price` - бюджет

**Использование:**
```jsx
<OrderDetailsStep
  formData={formData}
  handleInputChange={handleInputChange}
  handleDescriptionChange={handleDescriptionChange}
  errors={errors}
  attachments={attachments}
  loadGalleryAndDocuments={loadGalleryAndDocuments}
  removeFile={removeFile}
  viewFile={viewFile}
/>
```

---

## 📋 Компоненты просмотра деталей заказа

### 5. OrderStatusCard
Отображение статуса заказа

**Props:**
- `status` (number) - статус заказа
- `getStatusColor` (function) - функция получения цвета статуса
- `getStatusBg` (function) - функция получения фона статуса
- `getStatusText` (function) - функция получения текста статуса

**Использование:**
```jsx
<OrderStatusCard
  status={orderData.status}
  getStatusColor={getStatusColor}
  getStatusBg={getStatusBg}
  getStatusText={getStatusInfo}
/>
```

---

### 6. OrderBudgetCard
Отображение бюджета заказа

**Props:**
- `maxAmount` (number) - максимальная сумма заказа

**Использование:**
```jsx
<OrderBudgetCard maxAmount={orderData.max_amount} />
```

---

### 7. OrderCategoriesCard
Отображение категорий работ

**Props:**
- `workDirection` (string) - ID направления работ
- `workDirectionLabel` (string) - название направления работ
- `workDirectionIcon` (string) - иконка направления работ
- `workType` (string) - ID типа работ
- `workTypeLabel` (string) - название типа работ

**Использование:**
```jsx
<OrderCategoriesCard
  workDirection={orderData.work_direction}
  workDirectionLabel={orderData.work_direction_label}
  workDirectionIcon={orderData.work_direction_icon}
  workType={orderData.work_type}
  workTypeLabel={orderData.work_type_label}
/>
```

---

### 8. OrderTitleCard
Отображение названия заказа

**Props:**
- `title` (string) - название заказа

**Использование:**
```jsx
<OrderTitleCard title={orderData.title} />
```

---

### 9. OrderPropertyDetails
Отображение деталей помещения

**Props:**
- `housingType` (string) - тип жилья
- `housingTypeLabel` (string) - название типа жилья
- `totalArea` (string) - площадь
- `ceilingHeight` (string) - высота потолков

**Использование:**
```jsx
<OrderPropertyDetails
  housingType={orderData.housing_type}
  housingTypeLabel={orderData.housing_type_label}
  totalArea={orderData.total_area}
  ceilingHeight={orderData.ceiling_height}
/>
```

---

### 10. OrderDateCard
Отображение даты начала работ

**Props:**
- `workDate` (string) - дата начала работ
- `formatDate` (function) - функция форматирования даты

**Использование:**
```jsx
<OrderDateCard
  workDate={orderData.work_date}
  formatDate={formatDate}
/>
```

---

### 11. OrderLocationCard
Отображение местоположения заказа

**Props:**
- `city` (string) - город
- `address` (string) - адрес
- `latitude` (number) - широта (для карты)
- `longitude` (number) - долгота (для карты)

**Использование:**
```jsx
<OrderLocationCard
  city={orderData.city}
  address={orderData.address}
  latitude={orderData.latitude}
  longitude={orderData.longitude}
/>
```

---

### 12. OrderDescriptionCard
Отображение описания заказа

**Props:**
- `description` (string) - описание заказа

**Использование:**
```jsx
<OrderDescriptionCard description={orderData.description} />
```

---

### 13. OrderFilesCarousel
Карусель изображений заказа

**Props:**
- `imageFiles` (array) - массив файлов изображений
- `getImageUrl` (function) - функция получения URL изображения
- `onViewFile` (function) - обработчик просмотра файла

**Использование:**
```jsx
<OrderFilesCarousel
  imageFiles={imageFiles}
  getImageUrl={getImageUrl}
  onViewFile={viewFile}
/>
```

---

## 🔄 Переиспользование

Эти компоненты можно использовать в:

1. **CreateOrder.js** - создание заказа
2. **Order.js** - просмотр деталей заказа
3. **EditOrder.js** - редактирование заказа (будущая функция)
4. **OrdersList.js** - превью заказов в списке
5. **Админ-панель** - управление заказами

---

## 📐 Структура данных

### formData (для создания)
```javascript
{
  // Шаг 1-2
  category: {id: 1, name: 'Электрика', icon: 'hammer-outline'},
  subcategory: {id: 10, name: 'Установка розеток'},
  
  // Шаг 3
  name: 'Установка розеток',
  housing_type: 'apartment',
  total_area: '100',
  ceiling_height: '2.5',
  city: 'Dubai',
  address: 'Sheikh Zayed Road, 123',
  latitude: 25.2048,
  longitude: 55.2708,
  
  // Шаг 4
  work_date: '18.08.2024',
  description: 'Нужно установить 5 розеток...',
  maximum_price: '5000',
  attachment_ids: [123, 124],
  
  // Автоматически
  date_type: 'single',
}
```

### orderData (для просмотра)
```javascript
{
  id: 123,
  title: 'Установка розеток',
  status: 0,
  max_amount: 5000,
  
  work_direction: 1,
  work_direction_label: 'Электрика',
  work_direction_icon: 'hammer-outline',
  work_type: 10,
  work_type_label: 'Установка розеток',
  
  housing_type: 'apartment',
  housing_type_label: 'Квартира',
  total_area: '100',
  ceiling_height: '2.5',
  
  city: 'Dubai',
  address: 'Sheikh Zayed Road, 123',
  latitude: 25.2048,
  longitude: 55.2708,
  
  work_date: '2024-08-18',
  description: 'Нужно установить 5 розеток...',
  
  files: [
    {id: 123, name: 'photo.jpg', path: '/storage/...', url: '...'},
    // ...
  ],
  
  responses: [...],
  selectedPerformer: {...},
}
```

---

## 🃏 Компоненты списка заказов

Компоненты для отображения карточек заказов в списке (Premium дизайн). Извлечены из `MyOrderCard_Premium.js`.

### 1. OrderCardPremium
Полная карточка заказа с анимацией появления

**Props:**
- `order` (object) - объект заказа
- `onPress` (function) - обработчик нажатия
- `index` (number) - индекс для анимации (по умолчанию 0)

**Использование:**
```jsx
<OrderCardPremium
  order={order}
  onPress={() => navigation.navigate('Order', {orderId: order.id})}
  index={index}
/>
```

---

### 2. OrderStatusBadge
Бейдж статуса заказа с градиентом и иконкой

**Props:**
- `status` (number) - статус заказа (0-13)

**Использование:**
```jsx
<OrderStatusBadge status={order.status} />
```

---

### 3. OrderCardHeader
Шапка карточки (статус + дата создания)

**Props:**
- `status` (number) - статус заказа
- `createdAt` (string) - дата создания

**Использование:**
```jsx
<OrderCardHeader status={order.status} createdAt={order.created_at} />
```

---

### 4. OrderCardTitle
Название заказа с градиентным фоном

**Props:**
- `title` (string) - название заказа

**Использование:**
```jsx
<OrderCardTitle title={order.name || order.title} />
```

---

### 5. OrderCardMetaInfo
Блок мета-информации (категория, отклики, адрес, дата)

**Props:**
- `workDirection` (number) - ID направления работ
- `categoryName` (string) - название категории
- `categoryIcon` (string) - иконка категории (Ionicons)
- `responsesCount` (number) - количество откликов
- `hasNewResponses` (boolean) - есть ли новые отклики
- `address` (string) - адрес
- `city` (string) - город
- `workDate` (string) - дата работ

**Использование:**
```jsx
<OrderCardMetaInfo
  workDirection={order.work_direction}
  categoryName="Ремонт и строительство"
  categoryIcon="hammer-outline"
  responsesCount={order.responses_count}
  hasNewResponses={true}
  address={order.address}
  city={order.city}
  workDate={order.work_date}
/>
```

---

### 6. OrderCardFooter
Подвал карточки (бюджет + кнопка действия)

**Props:**
- `maxAmount` (number) - максимальная сумма
- `onPress` (function) - обработчик нажатия кнопки

**Использование:**
```jsx
<OrderCardFooter
  maxAmount={order.max_amount}
  onPress={() => navigation.navigate('Order', {orderId: order.id})}
/>
```

---

## 🎨 Дизайн

Все компоненты используют единый современный дизайн:

- **Цвета:** Белые карточки на светло-сером фоне (#F9FAFB)
- **Скругления:** borderRadius: 12px
- **Границы:** borderWidth: 1px, borderColor: #E5E7EB
- **Тени:** Легкие (shadowOpacity: 0.05)
- **Отступы:** gap: 16-20px между блоками
- **Типографика:** 
  - Заголовки секций: fontSize: 17, fontWeight: '700'
  - Значения полей: fontSize: 15, fontWeight: '500'
  - Лейблы: fontSize: 13, color: '#6B7280'

---

## 📝 Следующие шаги

1. ✅ Компоненты создания заказа извлечены
2. ✅ Компоненты просмотра заказа извлечены
3. ✅ Компоненты списка заказов извлечены
4. 🔄 Рефакторить CreateOrder.js для использования компонентов
5. 🔄 Рефакторить Order.js для использования компонентов
6. 🔄 Рефакторить OrdersList.js для использования компонентов
7. ⏳ Создать компонент OrderResponsesCard (отклики)
8. ⏳ Создать компонент OrderExecutorCard (информация об исполнителе)
9. ⏳ Добавить режим редактирования для компонентов просмотра
