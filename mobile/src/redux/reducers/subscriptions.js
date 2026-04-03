// Типы действий
export const SUBSCRIPTION_TYPES = {
  SET_SUBSCRIPTION: 'SET_SUBSCRIPTION',
  SET_AVAILABLE_SUBSCRIPTIONS: 'SET_AVAILABLE_SUBSCRIPTIONS',
  CLEAR_SUBSCRIPTION: 'CLEAR_SUBSCRIPTION',
};

// Начальное состояние
const initialState = {
  current: null,
  tariff: null,
  available: [],
  loading: false,
  error: null,
  subscription_started_at: null,
  subscription_ends_at: null,
  is_active: true,
  days_until_expiration: null,
  // Поля следующей подписки
  next_tariff: null,
  next_subscription_starts_at: null,
  next_subscription_ends_at: null,
  // ⚠️ НОВАЯ ЛОГИКА: Данные об использовании лимитов
  used_leads_count: 0,              // Использовано лидов (контактов)
  available_leads: 0,               // Доступно лидов
  active_response_slots: 0,         // Активных слотов откликов (безответные)
  available_response_slots: 0,      // Доступно слотов откликов
  // Старые поля для обратной совместимости (deprecated)
  used_orders_count: 0,
  used_contacts_count: 0,
  remaining_orders: 0,
  remaining_contacts: 0,
};

// Редюсер
export const subscriptions = (state = initialState, action) => {
  switch (action.type) {
    case SUBSCRIPTION_TYPES.SET_SUBSCRIPTION:
      return {
        ...state,
        current: action.payload.subscription || null,
        tariff: action.payload.tariff || null,
        subscription_started_at: action.payload.subscription_started_at || null,
        subscription_ends_at: action.payload.subscription_ends_at || null,
        is_active:
          action.payload.is_active !== undefined
            ? action.payload.is_active
            : true,
        days_until_expiration: action.payload.days_until_expiration || null,
        // Поля следующей подписки
        next_tariff: action.payload.next_tariff || null,
        next_subscription_starts_at:
          action.payload.next_subscription_starts_at || null,
        next_subscription_ends_at:
          action.payload.next_subscription_ends_at || null,
        // ⚠️ НОВАЯ ЛОГИКА: Данные об использовании лимитов
        used_leads_count: action.payload.used_leads_count !== undefined ? action.payload.used_leads_count : 0,
        available_leads: action.payload.available_leads !== undefined ? action.payload.available_leads : 0,
        active_response_slots: action.payload.active_response_slots !== undefined ? action.payload.active_response_slots : 0,
        available_response_slots: action.payload.available_response_slots !== undefined ? action.payload.available_response_slots : 0,
        // Старые поля для обратной совместимости (deprecated)
        used_orders_count: action.payload.used_orders_count !== undefined ? action.payload.used_orders_count : (action.payload.used_leads_count !== undefined ? action.payload.used_leads_count : 0),
        used_contacts_count: action.payload.used_contacts_count !== undefined ? action.payload.used_contacts_count : 0,
        remaining_orders: action.payload.remaining_orders !== undefined ? action.payload.remaining_orders : (action.payload.available_leads !== undefined ? action.payload.available_leads : 0),
        remaining_contacts: action.payload.remaining_contacts !== undefined ? action.payload.remaining_contacts : (action.payload.available_response_slots !== undefined ? action.payload.available_response_slots : 0),
        error: null,
      };
    case SUBSCRIPTION_TYPES.SET_AVAILABLE_SUBSCRIPTIONS:
      return {
        ...state,
        available: action.payload || [],
        error: null,
      };
    case SUBSCRIPTION_TYPES.CLEAR_SUBSCRIPTION:
      return {
        ...state,
        current: null,
        tariff: null,
        subscription_started_at: null,
        subscription_ends_at: null,
        is_active: true,
        days_until_expiration: null,
        // Очищаем поля следующей подписки
        next_tariff: null,
        next_subscription_starts_at: null,
        next_subscription_ends_at: null,
        // Сбрасываем данные об использовании лимитов
        used_leads_count: 0,
        available_leads: 0,
        active_response_slots: 0,
        available_response_slots: 0,
        used_orders_count: 0,
        used_contacts_count: 0,
        remaining_orders: 0,
        remaining_contacts: 0,
      };
    default:
      return state;
  }
};

// Action creators
export const setSubscription = data => ({
  type: SUBSCRIPTION_TYPES.SET_SUBSCRIPTION,
  payload: data,
});

export const setAvailableSubscriptions = subscriptions => ({
  type: SUBSCRIPTION_TYPES.SET_AVAILABLE_SUBSCRIPTIONS,
  payload: subscriptions,
});

export const clearSubscription = () => ({
  type: SUBSCRIPTION_TYPES.CLEAR_SUBSCRIPTION,
});
