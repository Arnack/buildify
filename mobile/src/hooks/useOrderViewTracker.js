import {useCallback} from 'react';
import {useSelector, useDispatch} from 'react-redux';
import {setUnreadOrdersCount, markOrderAsViewed as markOrderAsViewedAction} from '../redux/reducers/notifications';

/**
 * Универсальная функция для определения, является ли заказ непрочитанным
 * @param {Object} order - объект заказа
 * @param {Set} viewedOrders - Set просмотренных заказов
 * @param {number|string} userType - тип пользователя (0 - исполнитель, 1 - заказчик)
 * @returns {boolean} - true если заказ непрочитанный
 */
export const isOrderUnread = (order, viewedOrders = new Set(), userType = null) => {
  if (!order) return false;

  // Если заказ уже был просмотрен, он не непрочитанный
  if (viewedOrders.has(order.id)) {
    return false;
  }

  // Логика для заказчиков: показываем бейдж если есть отклики
  if (userType === 1 || userType === '1') {
    const responsesCount = order.responses_count || order.order_responses_count || 0;
    const hasResponses = responsesCount > 0;
    const canHaveNewResponses = [0, 2].includes(order.status);
    return hasResponses && canHaveNewResponses;
  }
  
  // Логика для исполнителей: показываем бейдж только при действиях ЗАКАЗЧИКА
  if (userType === 0 || userType === '0') {
    const completedByCustomer = order.completed_by_customer === true || order.completed_by_customer === 1;
    const contactsReceived = order.contacts_received === true || order.contacts_received === 1;
    const cancelledOrRejected = [1, 6].includes(order.status);
    return completedByCustomer || contactsReceived || cancelledOrRejected;
  }
  
  return false;
};

/**
 * Хук для отслеживания просмотра заказов и обновления счетчика непрочитанных заказов
 */
export const useOrderViewTracker = () => {
  const dispatch = useDispatch();
  const notifications = useSelector(state => state.notifications);
  const auth = useSelector(state => state.auth);
  const userType = auth?.userData?.type;
  const currentUnreadCount = notifications?.unread_orders_count || 0;
  // Защита от старого формата (Set) - конвертируем в массив
  const viewedOrdersRaw = notifications?.viewed_orders || [];
  const viewedOrdersArray = Array.isArray(viewedOrdersRaw) 
    ? viewedOrdersRaw 
    : Array.from(viewedOrdersRaw);

  /**
   * Отмечает заказ как просмотренный и обновляет счетчик
   * @param {Object} order - объект заказа
   */
  const markOrderAsViewed = useCallback((order) => {
    if (!order) return;

    // Создаем Set для быстрой проверки
    const viewedOrdersSet = new Set(viewedOrdersArray);
    const wasUnread = isOrderUnread(order, viewedOrdersSet, userType);

    // Если заказ был непрочитанным, уменьшаем счетчик
    if (wasUnread && currentUnreadCount > 0) {
      dispatch(setUnreadOrdersCount(Math.max(0, currentUnreadCount - 1)));
    }
  }, [dispatch, currentUnreadCount, viewedOrdersArray, userType]);

  /**
   * Обновляет счетчик непрочитанных заказов на основе списка заказов
   * @param {Array} orders - массив заказов
   */
  const updateUnreadOrdersCount = useCallback((orders) => {
    if (!orders || !Array.isArray(orders)) return;

    const viewedOrdersSet = new Set(viewedOrdersArray);
    const unreadCount = orders.filter(order => isOrderUnread(order, viewedOrdersSet, userType)).length;

    dispatch(setUnreadOrdersCount(unreadCount));
  }, [dispatch, viewedOrdersArray, userType]);

  /**
   * Отмечает заказ как просмотренный и уменьшает счетчик (для использования при нажатии на заказ)
   * @param {Object} order - объект заказа
   */
  const markOrderAsViewedOnTap = useCallback((order) => {
    if (!order) return;

    // Создаем Set для быстрой проверки
    const viewedOrdersSet = new Set(viewedOrdersArray);
    const wasUnread = isOrderUnread(order, viewedOrdersSet, userType);

    console.log(`Marking order ${order.id} as viewed:`, {
      wasUnread,
      currentUnreadCount,
      willDecrement: wasUnread && currentUnreadCount > 0,
      viewedOrders: viewedOrdersArray,
      orderStatus: order.status,
      responsesCount: order.responses_count || order.order_responses_count || 0,
      contactsReceived: order.contacts_received,
      completedByCustomer: order.completed_by_customer,
      userType
    });

    // Отмечаем заказ как просмотренный в Redux
    dispatch(markOrderAsViewedAction(order.id));

    // Если заказ был непрочитанным, уменьшаем счетчик
    if (wasUnread && currentUnreadCount > 0) {
      const newCount = Math.max(0, currentUnreadCount - 1);
      console.log(`Decrementing unread orders count from ${currentUnreadCount} to ${newCount}`);
      dispatch(setUnreadOrdersCount(newCount));
    }
  }, [dispatch, currentUnreadCount, viewedOrdersArray, userType]);

  /**
   * Добавляет отметку на заказ при изменении статуса
   * @param {Object} order - объект заказа
   */
  const markOrderAsUnreadOnStatusChange = useCallback((order) => {
    if (!order) return;

    // Создаем Set для быстрой проверки
    const viewedOrdersSet = new Set(viewedOrdersArray);
    const shouldBeUnread = isOrderUnread(order, viewedOrdersSet, userType);

    // Если заказ должен быть непрочитанным, увеличиваем счетчик
    if (shouldBeUnread) {
      dispatch(setUnreadOrdersCount(currentUnreadCount + 1));
    }
  }, [dispatch, currentUnreadCount, viewedOrdersArray, userType]);

  return {
    markOrderAsViewed,
    updateUnreadOrdersCount,
    markOrderAsViewedOnTap,
    markOrderAsUnreadOnStatusChange,
    currentUnreadCount,
  };
};

export default useOrderViewTracker;
