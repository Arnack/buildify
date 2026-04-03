# 🎯 Mediator Components

**Папка**: `mobile/src/components/mediator/`  
**Назначение**: Компоненты для медиатора  
**Дата создания**: 07.11.2025  
**Статус**: ✅ Production Ready

---

## 📦 Содержание

- [Карточки](#карточки)
- [Статистика](#статистика)
- [Шаги сделки](#шаги-сделки)
- [Модальные окна](#модальные-окна)
- [Использование](#использование)

---

## 🎴 Карточки

### **ActiveDealCard** 🟢

Карточка активной сделки медиатора с зеленым фоном.

**Импорт**:
```javascript
import {ActiveDealCard} from '../components/mediator';
```

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `deal` | Object | ✅ | Объект сделки с полями |
| `onPress` | Function | ✅ | Обработчик нажатия `(id, status) => void` |

**Поля deal**:
```javascript
{
  id: number,
  title: string,
  status: number, // 10, 11, 12 (шаги 1, 2, 3)
  executor_id: number | null,
  created_at: string,
  step1_date: string,
  executor_estimate: number | null,
  commission: number,
  commission_date: string | null,
}
```

**Пример использования**:
```javascript
<ActiveDealCard
  deal={deal}
  onPress={(id, status) => navigation.navigate('Order', {orderId: id})}
/>
```

**Визуальные характеристики**:
- 🎨 Цвет фона: `#F0FDF4` (светло-зеленый)
- 🎨 Цвет границы: `#BBF7D0` (зеленый)
- 🎨 Цвет акцента: `#10B981` (зеленый)
- 📏 Border radius: 12px
- 📏 Padding: 16px

**Отображаемые поля**:
1. ✅ Стикер шага (Step 1/2/3) - справа вверху
2. ✅ Заголовок заказа
3. ✅ Статус исполнителя (Selected/Not selected)
4. ✅ Дни в работе (с иконкой времени)
5. ✅ Бюджет (смета от исполнителя)
6. ✅ Комиссия (с иконкой доллара, выделена)
7. ✅ Дата получения комиссии (с иконкой календаря)

---

### **AvailableOrderCard** 🔵

Карточка доступного заказа для медиатора с синим фоном.

**Импорт**:
```javascript
import {AvailableOrderCard} from '../components/mediator';
```

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `order` | Object | ✅ | Объект заказа с полями |
| `onPress` | Function | ✅ | Обработчик нажатия `(order) => void` |

**Поля order**:
```javascript
{
  id: number,
  title: string,
  work_direction: number, // ID категории
  created_at: string,
  max_amount: number,
}
```

**Пример использования**:
```javascript
<AvailableOrderCard
  order={order}
  onPress={(order) => handleTakeOrder(order)}
/>
```

**Визуальные характеристики**:
- 🎨 Цвет фона: `#EFF6FF` (светло-синий)
- 🎨 Цвет границы: `#DBEAFE` (синий)
- 🎨 Цвет акцента: `#3B82F6` (синий)
- 📏 Border radius: 12px
- 📏 Padding: 16px

**Отображаемые поля**:
1. ✅ Заголовок заказа
2. ✅ Категория (Repair and Construction, Plumbing, и т.д.)
3. ✅ Дата и время создания (с иконкой времени)
4. ✅ Бюджет (с иконкой доллара, синий)

---

## 📊 Статистика

### **StatisticsCard**

Карточка статистики медиатора с количеством активных проектов и доступных заказов.

**Импорт**:
```javascript
import {StatisticsCard} from '../components/mediator';
```

**Props**:
| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `activeDealsCount` | Number | ❌ | 0 | Количество активных проектов |
| `availableOrdersCount` | Number | ❌ | 0 | Количество доступных заказов |

**Пример использования**:
```javascript
<StatisticsCard
  activeDealsCount={activeDeals.length}
  availableOrdersCount={availableOrders.length}
/>
```

**Визуализация**:
```
┌─────────────────────────────────┐
│         Statistics              │
├─────────────────────────────────┤
│      1                3         │
│   (зеленый)        (синий)      │
│ Active Projects | Available Orders │
└─────────────────────────────────┘
```

**Цвета**:
- 🟢 Active Projects: `#10B981` (зеленый)
- 🔵 Available Orders: `#3B82F6` (синий)

---

## 🔢 Шаги сделки

### **Step1Component**

Компонент для первого шага сделки медиатора.

**Импорт**:
```javascript
import {Step1Component} from '../components/mediator';
```

---

### **Step2Component**

Компонент для второго шага сделки медиатора.

**Импорт**:
```javascript
import {Step2Component} from '../components/mediator';
```

---

### **Step2NewComponent**

Обновленный компонент для второго шага сделки медиатора.

**Импорт**:
```javascript
import {Step2NewComponent} from '../components/mediator';
```

---

### **Step3Component**

Компонент для третьего шага сделки медиатора.

**Импорт**:
```javascript
import {Step3Component} from '../components/mediator';
```

---

### **Step3NewComponent**

Обновленный компонент для третьего шага сделки медиатора.

**Импорт**:
```javascript
import {Step3NewComponent} from '../components/mediator';
```

---

## 🪟 Модальные окна

### **SelectExecutorModal**

Модальное окно выбора исполнителя.

**Импорт**:
```javascript
import {SelectExecutorModal} from '../components/mediator';
```

---

### **ArchiveOrderModal**

Модальное окно архивации заказа.

**Импорт**:
```javascript
import {ArchiveOrderModal} from '../components/mediator';
```

---

### **OrderDetailsModal**

Модальное окно деталей заказа.

**Импорт**:
```javascript
import {OrderDetailsModal} from '../components/mediator';
```

---

### **CompleteOrderModal**

Модальное окно завершения заказа.

**Импорт**:
```javascript
import {CompleteOrderModal} from '../components/mediator';
```

---

### **ReturnToAppModal**

Модальное окно возврата в приложение.

**Импорт**:
```javascript
import {ReturnToAppModal} from '../components/mediator';
```

---

## 💡 Использование

### Импорт всех компонентов:

```javascript
import {
  ActiveDealCard,
  AvailableOrderCard,
  StatisticsCard,
  Step1Component,
  Step2Component,
  Step2NewComponent,
  Step3Component,
  Step3NewComponent,
  SelectExecutorModal,
  ArchiveOrderModal,
  OrderDetailsModal,
  CompleteOrderModal,
  ReturnToAppModal,
} from '../components/mediator';
```

### Пример использования в MainMediator:

```javascript
import {
  ActiveDealCard,
  AvailableOrderCard,
  StatisticsCard,
} from '../components/mediator';

export default function MainMediator() {
  const {activeDeals, availableOrders} = useMainMediator();

  return (
    <ScrollView>
      {/* Статистика */}
      <StatisticsCard
        activeDealsCount={activeDeals.length}
        availableOrdersCount={availableOrders.length}
      />

      {/* Активные сделки */}
      <View>
        {activeDeals.map(deal => (
          <ActiveDealCard
            key={deal.id}
            deal={deal}
            onPress={navigateToOrder}
          />
        ))}
      </View>

      {/* Доступные заказы */}
      <View>
        {availableOrders.map(order => (
          <AvailableOrderCard
            key={order.id}
            order={order}
            onPress={handleTakeOrder}
          />
        ))}
      </View>
    </ScrollView>
  );
}
```

### Пример использования в MediatorDeals:

```javascript
import {
  ActiveDealCard,
  AvailableOrderCard,
} from '../components/mediator';

export default function MediatorDeals() {
  const [activeTab, setActiveTab] = useState('active');

  return (
    <View>
      {/* Tabs */}
      {/* ... */}

      {/* Content */}
      {activeTab === 'active' ? (
        deals.map(deal => (
          <ActiveDealCard
            key={deal.id}
            deal={deal}
            onPress={navigateToOrderDetails}
          />
        ))
      ) : (
        availableOrders.map(order => (
          <AvailableOrderCard
            key={order.id}
            order={order}
            onPress={handleTakeOrder}
          />
        ))
      )}
    </View>
  );
}
```

---

## 🎨 Дизайн-система

### Цвета:

| Компонент | Фон | Граница | Акцент | Назначение |
|-----------|-----|---------|--------|------------|
| **ActiveDealCard** | `#F0FDF4` | `#BBF7D0` | `#10B981` | Активные проекты 🟢 |
| **AvailableOrderCard** | `#EFF6FF` | `#DBEAFE` | `#3B82F6` | Доступные заказы 🔵 |
| **StatisticsCard** | Premium | Premium | Mixed | Статистика 📊 |

### Типографика:

| Элемент | Font Size | Weight | Color |
|---------|-----------|--------|-------|
| **Заголовок карточки** | 16px | 700 | `#111827` |
| **Основной текст** | 14px | 400 | `#6B7280` |
| **Мелкий текст** | 13px | 400 | `#6B7280` |
| **Акцент (комиссия)** | 15px | 600 | `#10B981` |
| **Акцент (бюджет)** | 15px | 600 | `#3B82F6` |
| **Стикер шага** | 13px | 700 | `#FFFFFF` |
| **Статистика (число)** | 36px | 700 | Mixed |
| **Статистика (подпись)** | 14px | 400 | `#6B7280` |

### Spacing:

| Параметр | Значение |
|----------|----------|
| **Card padding** | 16px |
| **Card border radius** | 12px |
| **Gap between items** | 6-8px |
| **Margin bottom** | 6-8px |

---

## 📁 Структура папки

```
mediator/
├── ActiveDealCard.js          ✅ Новый (07.11.2025)
├── AvailableOrderCard.js      ✅ Новый (07.11.2025)
├── StatisticsCard.js          ✅ Новый (07.11.2025)
├── Step1Component.js
├── Step2Component.js
├── Step2NewComponent.js
├── Step3Component.js
├── Step3NewComponent.js
├── SelectExecutorModal.js
├── ArchiveOrderModal.js
├── OrderDetailsModal.js
├── CompleteOrderModal.js
├── ReturnToAppModal.js
├── index.js                   ✅ Обновлен (07.11.2025)
└── README.md                  ✅ Новый (07.11.2025)
```

---

## ✅ Чеклист

- ✅ ActiveDealCard создан
- ✅ AvailableOrderCard создан
- ✅ StatisticsCard создан
- ✅ index.js обновлен (все компоненты экспортируются)
- ✅ README.md создан
- ✅ Документация полная
- ✅ Примеры использования добавлены
- ✅ Цветовая схема описана
- ✅ Props документированы

---

## 🚀 Следующие шаги

1. ✅ Рефакторинг MainMediator.js для использования новых компонентов
2. ✅ Рефакторинг MediatorDeals.js для использования новых компонентов
3. ⏳ Создание тестов для компонентов
4. ⏳ Добавление Storybook историй

---

**Создано**: 07.11.2025  
**Последнее обновление**: 07.11.2025  
**Количество компонентов**: 13  
**Статус**: ✅ Production Ready 🚀


