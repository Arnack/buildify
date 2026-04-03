const initialState = {
  modal_visible: false,
  unread_count: 0,
  new_responses_count: 0,
  unread_orders_count: 0,
  viewed_orders: [], // Массив для хранения ID просмотренных заказов
  viewed_orders_timestamps: {}, // Объект для хранения времени просмотра {order_id: timestamp}
};

export const notifications = (state = initialState, action) => {
  switch (action.type) {
    case 'SHOW_MODAL':
      return {
        ...state,
        modal_visible: true,
      };
    case 'HIDE_MODAL':
      return {
        ...state,
        modal_visible: false,
      };
    case 'SET_UNREAD_COUNT':
      return {
        ...state,
        unread_count: action.payload || 0,
      };
    case 'SET_NEW_RESPONSES_COUNT':
      return {
        ...state,
        new_responses_count: action.payload || 0,
      };
    case 'SET_UNREAD_ORDERS_COUNT':
      return {
        ...state,
        unread_orders_count: action.payload || 0,
      };
    case 'INCREMENT_UNREAD_COUNT':
      return {
        ...state,
        unread_count: state.unread_count + 1,
      };
    case 'INCREMENT_UNREAD_ORDERS_COUNT':
      return {
        ...state,
        unread_orders_count: state.unread_orders_count + 1,
      };
    case 'MARK_ORDER_AS_VIEWED':
      // Конвертируем старый формат Set в массив если нужно
      const currentViewedOrders = Array.isArray(state.viewed_orders) 
        ? state.viewed_orders 
        : Array.from(state.viewed_orders || []);
      
      // Получаем текущее время для отметки просмотра
      const viewTimestamp = Date.now();
      
      // Проверяем, есть ли уже этот заказ в массиве
      if (currentViewedOrders.includes(action.payload)) {
        return {
          ...state,
          viewed_orders: currentViewedOrders,
          viewed_orders_timestamps: {
            ...state.viewed_orders_timestamps,
            [action.payload]: viewTimestamp, // Обновляем время просмотра
          },
        };
      }
      
      return {
        ...state,
        viewed_orders: [...currentViewedOrders, action.payload],
        viewed_orders_timestamps: {
          ...state.viewed_orders_timestamps,
          [action.payload]: viewTimestamp,
        },
      };
    case 'DECREMENT_UNREAD_COUNT':
      return {
        ...state,
        unread_count: Math.max(0, state.unread_count - 1),
      };
    case 'RESET_UNREAD_COUNT':
      return {
        ...state,
        unread_count: 0,
      };
    case 'RESET_VIEWED_ORDERS':
      return {
        ...state,
        viewed_orders: [],
        viewed_orders_timestamps: {},
      };

    case 'MARK_ORDER_AS_UNREAD':
      // Удаляем заказ из просмотренных
      const currentOrders = Array.isArray(state.viewed_orders) 
        ? state.viewed_orders 
        : Array.from(state.viewed_orders || []);
      
      const updatedOrders = currentOrders.filter(id => id !== action.payload);
      
      // Удаляем timestamp для этого заказа
      const updatedTimestamps = {...state.viewed_orders_timestamps};
      delete updatedTimestamps[action.payload];
      
      return {
        ...state,
        viewed_orders: updatedOrders,
        viewed_orders_timestamps: updatedTimestamps,
      };

    default:
      return state;
  }
};

// Action creators
export const setNewResponsesCount = count => ({
  type: 'SET_NEW_RESPONSES_COUNT',
  payload: count,
});

export const setUnreadCount = count => ({
  type: 'SET_UNREAD_COUNT',
  payload: count,
});

export const setUnreadOrdersCount = count => ({
  type: 'SET_UNREAD_ORDERS_COUNT',
  payload: count,
});

export const incrementUnreadCount = () => ({
  type: 'INCREMENT_UNREAD_COUNT',
});

export const incrementUnreadOrdersCount = () => ({
  type: 'INCREMENT_UNREAD_ORDERS_COUNT',
});

export const markOrderAsViewed = (orderId) => ({
  type: 'MARK_ORDER_AS_VIEWED',
  payload: orderId,
});

export const decrementUnreadCount = () => ({
  type: 'DECREMENT_UNREAD_COUNT',
});

export const resetUnreadCount = () => ({
  type: 'RESET_UNREAD_COUNT',
});

export const resetViewedOrders = () => ({
  type: 'RESET_VIEWED_ORDERS',
});

export const markOrderAsUnread = (orderId) => ({
  type: 'MARK_ORDER_AS_UNREAD',
  payload: orderId,
});
