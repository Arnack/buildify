# 📋 Полный список Premium компонентов

**Обновлено**: 07.11.2025  
**Всего компонентов**: 30  
**Категорий**: 7

Краткий справочник по всем доступным компонентам в дизайн-системе.

---

## 🎴 Базовые компоненты карточек (5)

### 1. PremiumCard
**Файл**: `PremiumCard.js`  
**Назначение**: Базовая карточка с тенью и анимацией  
**Props**: `onPress`, `style`, `index`, `children`

```jsx
<PremiumCard onPress={handlePress} index={0}>
  {/* Содержимое */}
</PremiumCard>
```

---

### 2. CardHeader
**Файл**: `CardHeader.js`  
**Назначение**: Шапка карточки с левым и правым контентом  
**Props**: `leftContent`, `rightContent`, `dateText`, `timeAgo`

```jsx
<CardHeader 
  leftContent={<StatusBadge />} 
  dateText="06/11/2025" 
/>
```

---

### 3. CardTitle
**Файл**: `CardTitle.js`  
**Назначение**: Заголовок с градиентным фоном  
**Props**: `title`, `numberOfLines`, `gradient`

```jsx
<CardTitle title="Заголовок" />
```

**⚠️ Примечание**: Не используется в flex-контейнерах с кнопками! Используйте обычный `Text` вместо него.

---

### 4. CardContent
**Файл**: `CardContent.js`  
**Назначение**: Контентная часть карточки  
**Props**: `children`, `noPadding`

```jsx
<CardContent noPadding={false}>
  {/* Контент */}
</CardContent>
```

---

### 5. CardFooter
**Файл**: `CardFooter.js`  
**Назначение**: Подвал с ценой и кнопкой  
**Props**: `leftContent`, `rightContent`, `buttonText`, `onButtonPress`

```jsx
<CardFooter 
  leftContent={<PriceDisplay amount={1500} />} 
  buttonText="View Details"
  onButtonPress={handlePress}
/>
```

---

## 🏷️ Бейджи и индикаторы (4)

### 6. StatusBadge
**Файл**: `StatusBadge.js`  
**Назначение**: Статус с градиентом и иконкой  
**Props**: `text`, `gradient`, `icon`, `iconSize`

```jsx
<StatusBadge 
  text="Active" 
  gradient={['#10B981', '#059669']} 
  icon="checkmark-circle" 
/>
```

---

### 7. InfoBadge
**Файл**: `InfoBadge.js`  
**Назначение**: Информационный бейдж  
**Props**: `text`, `icon`, `iconSize`, `backgroundColor`, `textColor`, `iconColor`

```jsx
<InfoBadge text="Строительство" icon="construct" />
```

---

### 8. CounterBadge
**Файл**: `CounterBadge.js`  
**Назначение**: Счетчик с иконкой  
**Props**: `count`, `icon`, `iconSize`, `backgroundColor`, `textColor`

```jsx
<CounterBadge count={5} icon="chatbubble" />
```

---

### 9. ProgressBar
**Файл**: `ProgressBar.js`  
**Назначение**: Прогресс-бар для статусов заказа  
**Props**: `progress` (0-100), `color`, `backgroundColor`, `height`

```jsx
<ProgressBar progress={60} color="#10B981" />
```

---

## 💬 Premium Dialogs (3) - NEW! 🆕

### 10. PremiumDialog
**Файл**: `PremiumDialog.js`  
**Назначение**: Универсальный диалог с иконкой и кнопками  
**Props**: `visible`, `title`, `message`, `icon`, `iconColor`, `iconBgColor`, `buttons`, `onDismiss`, `dismissable`

```jsx
<PremiumDialog
  visible={showDialog}
  title="Delete Account"
  message="Are you sure?"
  icon="trash-outline"
  iconColor="#EF4444"
  iconBgColor="#FEE2E2"
  buttons={[
    {text: 'Cancel', onPress: handleCancel, style: 'secondary'},
    {text: 'Delete', onPress: handleDelete, style: 'danger'},
  ]}
/>
```

**Button Styles**: `primary`, `danger`, `success`, `secondary`

---

### 11. PremiumConfirmDialog
**Файл**: `PremiumConfirmDialog.js`  
**Назначение**: Диалог подтверждения (Yes/No, OK/Cancel)  
**Props**: `visible`, `title`, `message`, `confirmText`, `cancelText`, `onConfirm`, `onCancel`, `confirmStyle`

```jsx
<PremiumConfirmDialog
  visible={showLogoutDialog}
  title="Log out"
  message="Are you sure you want to log out?"
  icon="log-out-outline"
  iconColor="#EF4444"
  iconBgColor="#FEE2E2"
  confirmText="Log out"
  cancelText="Cancel"
  onConfirm={handleLogout}
  onCancel={() => setShowLogoutDialog(false)}
  confirmStyle="danger"
/>
```

---

### 12. PremiumAlertDialog
**Файл**: `PremiumAlertDialog.js`  
**Назначение**: Диалог уведомления (только OK)  
**Props**: `visible`, `title`, `message`, `buttonText`, `onPress`, `buttonStyle`

```jsx
<PremiumAlertDialog
  visible={showSuccessDialog}
  title="Success"
  message="Your profile has been updated successfully!"
  icon="checkmark-circle"
  iconColor="#10B981"
  iconBgColor="#F0FDF4"
  buttonText="OK"
  onPress={() => setShowSuccessDialog(false)}
  buttonStyle="success"
/>
```

---

## 📊 Информационные элементы (4)

### 13. MetaItem
**Файл**: `MetaItem.js`  
**Назначение**: Элемент метаданных с иконкой  
**Props**: `icon`, `text`, `iconSize`, `iconColor`, `textColor`

```jsx
<MetaItem icon="location" text="Dubai, UAE" />
```

---

### 14. PriceDisplay
**Файл**: `PriceDisplay.js`  
**Назначение**: Отображение цены  
**Props**: `amount`, `currency`, `size`, `color`, `prefix`

```jsx
<PriceDisplay amount={1500} currency="AED" size="large" />
```

**Sizes**: `small`, `medium`, `large`

---

### 15. RatingDisplay
**Файл**: `RatingDisplay.js`  
**Назначение**: Рейтинг и количество отзывов  
**Props**: `rating`, `reviewsCount`, `size`, `showReviews`

```jsx
<RatingDisplay rating={4.8} reviewsCount={24} size={16} />
```

---

### 16. ExecutorInfo
**Файл**: `ExecutorInfo.js`  
**Назначение**: Полная информация об исполнителе  
**Props**: `executor`, `onPress`, `getAvatarUrl`, `t`

```jsx
<ExecutorInfo 
  executor={executorData} 
  onPress={handleExecutorPress}
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

## 🎨 UI элементы (6)

### 17. Avatar
**Файл**: `Avatar.js`  
**Назначение**: Универсальный аватар  
**Props**: `uri`, `size`, `placeholder`, `style`

```jsx
<Avatar uri="https://example.com/avatar.jpg" size={56} />
```

**Sizes**: `32`, `40`, `56`, `80`, `120`, любое число

---

### 18. ActionButton
**Файл**: `ActionButton.js`  
**Назначение**: Кнопка действия с градиентом  
**Props**: `title`, `onPress`, `gradient`, `icon`, `disabled`, `loading`, `style`

```jsx
<ActionButton 
  title="Submit"
  onPress={handleSubmit}
  gradient={['#3B82F6', '#2563EB']}
  icon="checkmark"
/>
```

---

### 19. StatusAlert
**Файл**: `StatusAlert.js`  
**Назначение**: Информационный alert с иконкой  
**Props**: `type`, `title`, `message`, `icon`, `onPress`

```jsx
<StatusAlert 
  type="success" 
  title="Success!"
  message="Order created successfully"
/>
```

**Types**: `success`, `error`, `warning`, `info`

---

### 20. SectionDivider
**Файл**: `SectionDivider.js`  
**Назначение**: Разделитель секций  
**Props**: `marginVertical`, `color`, `height`

```jsx
<SectionDivider marginVertical={16} />
```

---

### 21. EmptyState
**Файл**: `EmptyState.js`  
**Назначение**: Пустое состояние с иконкой и действием  
**Props**: `icon`, `title`, `message`, `actionText`, `onActionPress`, `variant`

```jsx
<EmptyState
  icon="document-text-outline"
  title="No Orders"
  message="You don't have any orders yet"
  actionText="Create Order"
  onActionPress={handleCreateOrder}
/>
```

**Variants**: `default`, `error`, `warning`

---

### 22. AccountProfileCard
**Файл**: `AccountProfileCard.js`  
**Назначение**: Статическая карточка профиля для Account экрана  
**Props**: `userData`, `onPress`, `getAvatarUrl`, `t`

```jsx
<AccountProfileCard
  userData={userData}
  onPress={handleProfilePress}
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

## 📸 Медиа компоненты (2)

### 23. ImageCarousel
**Файл**: `ImageCarousel.js`  
**Назначение**: Карусель изображений с навигацией  
**Props**: `images`, `onImagePress`, `currentIndex`

```jsx
<ImageCarousel 
  images={orderImages}
  onImagePress={(index) => setSelectedImage(index)}
/>
```

---

### 24. ImageViewerModal
**Файл**: `ImageViewerModal.js`  
**Назначение**: Полноэкранный просмотр изображений  
**Props**: `visible`, `images`, `initialIndex`, `onClose`

```jsx
<ImageViewerModal
  visible={isViewerVisible}
  images={orderImages}
  initialIndex={selectedIndex}
  onClose={() => setIsViewerVisible(false)}
/>
```

---

## 🎯 Специализированные компоненты (6)

### 25. OrderCard
**Файл**: `OrderCard.js`  
**Назначение**: Карточка заказа для списков  
**Props**: `order`, `onPress`, `index`, `t`, `hideResponsesCount`

```jsx
<OrderCard 
  order={orderData}
  onPress={handleOrderPress}
  index={0}
  t={t}
  hideResponsesCount={false}
/>
```

---

### 26. ResponseCard
**Файл**: `ResponseCard.js`  
**Назначение**: Карточка обычного отклика исполнителя  
**Props**: `response`, `onPress`, `getAvatarUrl`, `t`

```jsx
<ResponseCard
  response={responseData}
  onPress={handleResponsePress}
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

### 27. MediatorResponseCard
**Файл**: `MediatorResponseCard.js`  
**Назначение**: Карточка отклика медиатора (VIP)  
**Props**: `response`, `onPress`, `getAvatarUrl`, `t`

```jsx
<MediatorResponseCard
  response={mediatorResponse}
  onPress={undefined}  // Не кликабельна
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

**Особенности**: Золотой градиент, бейдж "VIP accompaniment"

---

### 28. ExecutorProfileCard
**Файл**: `ExecutorProfileCard.js`  
**Назначение**: Шапка профиля исполнителя  
**Props**: `userData`, `rating`, `reviewsCount`, `getAvatarUrl`, `t`

```jsx
<ExecutorProfileCard
  userData={executorData}
  rating={4.8}
  reviewsCount={24}
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

### 29. ContactInfoCard
**Файл**: `ContactInfoCard.js`  
**Назначение**: Карточка контактов (locked/unlocked)  
**Props**: `contacts`, `locked`, `onSendContacts`, `onCall`, `onMessage`, `onReport`, `t`

```jsx
<ContactInfoCard
  contacts={{phone: '+123456789', email: 'test@test.com'}}
  locked={false}
  onCall={handleCall}
  onMessage={handleMessage}
  onReport={handleReport}
  t={t}
/>
```

---

### 30. MenuCard
**Файл**: `MenuCard.js`  
**Назначение**: Универсальная карточка меню  
**Props**: `items`, `onItemPress`

```jsx
<MenuCard
  items={[
    {
      id: 'profile',
      icon: 'person-outline',
      label: 'Profile',
      onPress: () => navigate('Profile'),
    },
    {
      id: 'logout',
      icon: 'log-out-outline',
      label: 'Log out',
      gradient: ['#FEE2E2', '#FCA5A5'],
      iconColor: '#EF4444',
      textColor: '#DC2626',
      onPress: handleLogout,
    },
  ]}
  onItemPress={(item) => item.onPress()}
/>
```

---

## 📊 Сводная таблица

| Категория | Компонентов | Файлы |
|-----------|-------------|-------|
| **Базовые карточки** | 5 | PremiumCard, CardHeader, CardTitle, CardContent, CardFooter |
| **Бейджи** | 4 | StatusBadge, InfoBadge, CounterBadge, ProgressBar |
| **Dialogs** | 3 | PremiumDialog, PremiumConfirmDialog, PremiumAlertDialog |
| **Информация** | 4 | MetaItem, PriceDisplay, RatingDisplay, ExecutorInfo |
| **UI элементы** | 6 | Avatar, ActionButton, StatusAlert, SectionDivider, EmptyState, AccountProfileCard |
| **Медиа** | 2 | ImageCarousel, ImageViewerModal |
| **Специализированные** | 6 | OrderCard, ResponseCard, MediatorResponseCard, ExecutorProfileCard, ContactInfoCard, MenuCard |
| **ВСЕГО** | **30** | - |

---

## 🎨 Цветовая палитра

### Primary Colors:
```javascript
'#3B82F6' // Blue
'#2563EB' // Blue Dark
'#10B981' // Green
'#059669' // Green Dark
'#EF4444' // Red
'#DC2626' // Red Dark
'#F59E0B' // Yellow/Orange
'#D97706' // Yellow/Orange Dark
```

### Neutral Colors:
```javascript
'#111827' // Text Primary
'#6B7280' // Text Secondary
'#F9FAFB' // Background
'#FFFFFF' // White
'#E5E7EB' // Border
'#F3F4F6' // Gray Light
```

### Status Colors:
```javascript
// Success
'#10B981' // Green
'#F0FDF4' // Green Light BG
'#BBF7D0' // Green Light Border

// Error
'#EF4444' // Red
'#FEE2E2' // Red Light BG
'#FECACA' // Red Light Border

// Warning
'#F59E0B' // Orange
'#FEF3C7' // Orange Light BG

// Info
'#3B82F6' // Blue
'#EFF6FF' // Blue Light BG
'#DBEAFE' // Blue Light Border
```

---

## 🔧 Использование

### Импорт:
```javascript
import {
  PremiumCard,
  CardTitle,
  CardContent,
  StatusBadge,
  ActionButton,
  EmptyState,
  // ... другие компоненты
} from '../components/premium';
```

### Пример карточки:
```javascript
<PremiumCard onPress={handlePress} index={0}>
  <CardHeader 
    leftContent={<StatusBadge text="Active" />} 
    dateText="06/11/2025" 
  />
  <CardContent>
    <Text style={{fontSize: 18, fontWeight: '700'}}>
      Order Title
    </Text>
    <MetaItem icon="location" text="Dubai, UAE" />
  </CardContent>
  <CardFooter 
    leftContent={<PriceDisplay amount={1500} />}
    buttonText="View Details"
    onButtonPress={handlePress}
  />
</PremiumCard>
```

---

## 📝 Best Practices

1. ✅ **Используйте PremiumCard** как базовый контейнер
2. ✅ **CardTitle** только для заголовков без flex-кнопок
3. ✅ **EmptyState** для пустых состояний
4. ✅ **PremiumDialog** вместо Alert.alert()
5. ✅ **Inline styles** вместо StyleSheet для лучшей производительности
6. ✅ **Gap** для отступов между элементами
7. ✅ **LinearGradient** для кнопок и бейджей
8. ✅ **Safe Area Insets** для headers

---

## 🆕 Недавние обновления

### 07.11.2025:
- ✅ Добавлены 3 Premium Dialog компонента
- ✅ Добавлен ProgressBar для статусов
- ✅ Улучшен EmptyState с вариантами
- ✅ AccountProfileCard для Account экрана
- ✅ Оптимизирован OrderCard с hideResponsesCount

---

**Последнее обновление**: 07.11.2025  
**Версия**: 2.0  
**Статус**: ✅ Production Ready 🚀💎
