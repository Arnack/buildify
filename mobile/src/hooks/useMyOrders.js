import {useState, useEffect, useCallback, useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {useSelector, useDispatch} from 'react-redux';
import {api, retryApiCall} from '../services/index';
import {
  setNewResponsesCount,
  setUnreadCount,
  setUnreadOrdersCount,
} from '../redux/reducers/notifications';
import useOrderViewTracker from './useOrderViewTracker';
import {logger} from '../utils/logger';

export const useMyOrders = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const auth = useSelector(state => state.auth);
  const user_type = auth?.userData?.type || 0; // 0 - исполнитель, 1 - заказчик

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newResponsesCount, setLocalNewResponsesCount] = useState(0);
  const [unreadCount, setLocalUnreadCount] = useState(0);
  
  // Хук для отслеживания просмотра заказов
  const {markOrderAsViewedOnTap} = useOrderViewTracker();
  
  // Получаем просмотренные заказы из Redux
  const notifications = useSelector(state => state.notifications);
  // Защита от старого формата (Set) - конвертируем в массив с мемоизацией
  const viewedOrdersRaw = notifications?.viewed_orders || [];
  const viewedOrdersArray = useMemo(() => 
    Array.isArray(viewedOrdersRaw) 
      ? viewedOrdersRaw 
      : Array.from(viewedOrdersRaw),
    [viewedOrdersRaw]
  );
  const viewedOrdersTimestamps = useMemo(() => 
    notifications?.viewed_orders_timestamps || {},
    [notifications?.viewed_orders_timestamps]
  );

  const fetchData = useCallback(async () => {
    try {
      // Проверяем авторизацию перед загрузкой данных
      if (!auth.logged) {
        setLoading(false);
        setOrders([]);
        setError(null);
        // Устанавливаем счетчик уведомлений в 0 для неавторизованных пользователей
        setLocalUnreadCount(0);
        dispatch(setUnreadCount(0));
        return;
      }

      setLoading(true);
      setError(null);

      let response;
      if (user_type === '1' || user_type === 1) {
        // Заказчик - получаем созданные им заказы
        response = await retryApiCall(() => api.orders.activeList());
      } else if (user_type === '2' || user_type === 2) {
        // Посредник - получаем активные сделки
        response = await retryApiCall(() => api.mediator.getActiveDeals());
      } else {
        // Исполнитель - получаем принятые им заказы
        response = await retryApiCall(() => api.orders.workerActiveList());
      }

      if (response.success && response.result) {
        // Сортируем заказы от новых к старым по дате создания
        const sortedOrders = response.result.sort((a, b) => {
          const dateA = new Date(a.created_at || 0);
          const dateB = new Date(b.created_at || 0);
          return dateB.getTime() - dateA.getTime(); // Убывающий порядок (новые первые)
        });
        setOrders(sortedOrders);

        // Подсчитываем количество заказов с непрочитанными изменениями
        const unreadOrdersCount = sortedOrders.filter(order => {
          // Проверяем, был ли заказ просмотрен
          const wasViewed = viewedOrdersArray.includes(order.id);
          const viewedTimestamp = viewedOrdersTimestamps[order.id];
          
          // Логика для заказчиков: показываем badge если есть отклики
          if (user_type === 1 || user_type === '1') {
            const responsesCount = order.responses_count || order.order_responses_count || 0;
            const hasResponses = responsesCount > 0;
            const canHaveNewResponses = [0, 2].includes(order.status);
            
            // Если нет действий - не показываем badge
            if (!hasResponses || !canHaveNewResponses) {
              return false;
            }
            
            // Если заказ был просмотрен и есть timestamp
            if (wasViewed && viewedTimestamp) {
              const orderUpdatedAt = new Date(order.updated_at).getTime();
              
              // Показываем badge только если заказ обновился после просмотра
              const isUpdatedAfterView = orderUpdatedAt > viewedTimestamp;
              
              console.log(`Customer Order ${order.id}:`, {
                status: order.status,
                responsesCount,
                hasResponses,
                canHaveNewResponses,
                wasViewed: true,
                orderUpdatedAt: new Date(orderUpdatedAt).toISOString(),
                viewedTimestamp: new Date(viewedTimestamp).toISOString(),
                isUpdatedAfterView,
                showBadge: isUpdatedAfterView
              });
              
              return isUpdatedAfterView;
            } else if (wasViewed && !viewedTimestamp) {
              // Старый формат без временной метки - считаем просмотренным
              return false;
            }
            
            // Заказ не был просмотрен - показываем badge
            console.log(`Customer Order ${order.id}:`, {
              status: order.status,
              responsesCount,
              wasViewed: false,
              showBadge: true
            });
            
            return true;
          }
          
          // Логика для исполнителей: показываем badge при изменениях от заказчика
          if (user_type === 0 || user_type === '0') {
            // Отображаем badge только при действиях ЗАКАЗЧИКА:
            // 1. completed_by_customer === true - заказчик подтвердил завершение
            // 2. contacts_received === true - заказчик отправил контакты
            // 3. Статус 1 (Cancelled) - заказчик отменил заказ
            // 4. Статус 6 (Rejected) - заказчик отклонил
            const completedByCustomer = order.completed_by_customer === true || order.completed_by_customer === 1;
            const contactsReceived = order.contacts_received === true || order.contacts_received === 1;
            const cancelledOrRejected = [1, 6].includes(order.status);
            
            const hasCustomerAction = completedByCustomer || contactsReceived || cancelledOrRejected;
            
            // Если нет действий заказчика - не показываем badge
            if (!hasCustomerAction) {
              return false;
            }
            
            // Если заказ был просмотрен и есть timestamp
            if (wasViewed && viewedTimestamp) {
              const orderUpdatedAt = new Date(order.updated_at).getTime();
              
              // Показываем badge только если заказ обновился после просмотра
              const isUpdatedAfterView = orderUpdatedAt > viewedTimestamp;
              
              console.log(`Executor Order ${order.id}:`, {
                status: order.status,
                completed_by_customer: order.completed_by_customer,
                contacts_received: order.contacts_received,
                completedByCustomer,
                contactsReceived,
                cancelledOrRejected,
                hasCustomerAction,
                wasViewed: true,
                orderUpdatedAt: new Date(orderUpdatedAt).toISOString(),
                viewedTimestamp: new Date(viewedTimestamp).toISOString(),
                isUpdatedAfterView,
                showBadge: isUpdatedAfterView
              });
              
              return isUpdatedAfterView;
            } else if (wasViewed && !viewedTimestamp) {
              // Старый формат без временной метки - считаем просмотренным
              return false;
            }
            
            // Заказ не был просмотрен - показываем badge
            console.log(`Executor Order ${order.id}:`, {
              status: order.status,
              completed_by_customer: order.completed_by_customer,
              contacts_received: order.contacts_received,
              hasCustomerAction,
              wasViewed: false,
              showBadge: true
            });
            
            return true;
          }
          
          return false;
        }).length;

        console.log(`User type ${user_type}: Found ${unreadOrdersCount} unread orders out of ${sortedOrders.length} total`);

        // Обновляем счетчик в Redux store
        dispatch(setUnreadOrdersCount(unreadOrdersCount));
      } else {
        throw new Error(
          response.message || 'Не удалось получить список заказов',
        );
      }

      // 🔧 ОПТИМИЗАЦИЯ: Больше НЕ запрашиваем /notification/get-count-notifications
      // WebSocket автоматически обновляет Redux при получении новых уведомлений
      // Loading.js загружает начальное значение при старте приложения
      // Здесь просто читаем актуальное значение из Redux
      const currentUnreadCount = notifications?.unread_count || 0;
      setLocalUnreadCount(currentUnreadCount);
      
      logger.optimization('NOTIFICATIONS_COUNT', {
        source: 'useMyOrders',
        action: 'read_from_redux',
        count: currentUnreadCount,
        note: 'No API call - using WebSocket + Redux',
      });
      
      // ✅ УДАЛЕНО: Дублирующий API запрос к /notification/get-count-notifications
      // Ранее здесь был запрос: api.notification.getCountNotifications()
      // Теперь WebSocket обновляет счетчик автоматически

      // Оставляем получение откликов только для заказчиков
      if (user_type === '1' || user_type === 1) {
        try {
          const responsesCountResponse = await retryApiCall(() =>
            api.getNewResponsesCount(),
          );
          if (responsesCountResponse.success) {
            const count =
              responsesCountResponse.result?.count ||
              responsesCountResponse.count ||
              0;
            setLocalNewResponsesCount(count);
            dispatch(setNewResponsesCount(count));
          }
        } catch (error) {
          console.error('Ошибка при загрузке количества откликов:', error);
          setLocalNewResponsesCount(0);
        }
      }
    } catch (error) {
      console.error('Ошибка при загрузке моих заказов:', error);
      setError(error.message || 'Произошла ошибка при загрузке заказов');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user_type, auth.logged, dispatch]);

  const navigateToOrder = useCallback(
    orderId => {
      // Находим заказ в списке и отмечаем как просмотренный
      const order = orders.find(o => o.id === orderId);
      if (order) {
        markOrderAsViewedOnTap(order);
      }
      
      if (user_type === 1 || user_type === '1') {
        // Заказчик - используем Order (как с главного экрана)
        navigation.navigate('Order', {orderId});
      } else if (user_type === 2 || user_type === '2') {
        // Посредник - используем MediatorOrderSteps (экран управления заказом посредника)
        navigation.navigate('MediatorOrderSteps', {orderId});
      } else {
        // Исполнитель - используем OrderWorker (специальная деталка для исполнителя)
        navigation.navigate('OrderWorker', {orderId});
      }
    },
    [navigation, user_type, orders, markOrderAsViewedOnTap],
  );

  const retryFetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  // Подписываемся на флаг обновления из WebSocket
  const websocket = useSelector(state => state.websocket);
  const shouldRefreshOrders = websocket?.shouldRefreshOrders || false;

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Обновляем данные при получении WebSocket уведомления
  useEffect(() => {
    if (shouldRefreshOrders) {
      console.log('[useMyOrders] WebSocket requested refresh - updating orders');
      fetchData();
      // Помечаем обновление как завершенное
      dispatch({type: 'REFRESH_ORDERS_COMPLETED'});
    }
  }, [shouldRefreshOrders, fetchData, dispatch]);

  // Обновляем данные при фокусе экрана
  useFocusEffect(
    useCallback(() => {
      console.log('OrdersList screen focused - updating data');
      fetchData();
    }, [fetchData])
  );

  // Пересчитываем счетчик непрочитанных заказов когда меняются просмотренные заказы
  useEffect(() => {
    if (orders.length === 0) return;

    const unreadOrdersCount = orders.filter(order => {
      // Проверяем, был ли заказ просмотрен
      const wasViewed = viewedOrdersArray.includes(order.id);
      const viewedTimestamp = viewedOrdersTimestamps[order.id];
      
      // Логика для заказчиков: показываем badge если есть отклики
      if (user_type === 1 || user_type === '1') {
        const responsesCount = order.responses_count || order.order_responses_count || 0;
        const hasResponses = responsesCount > 0;
        const canHaveNewResponses = [0, 2].includes(order.status);
        
        // Если нет действий - не показываем badge
        if (!hasResponses || !canHaveNewResponses) {
          return false;
        }
        
        // Если заказ был просмотрен и есть timestamp
        if (wasViewed && viewedTimestamp) {
          const orderUpdatedAt = new Date(order.updated_at).getTime();
          const isUpdatedAfterView = orderUpdatedAt > viewedTimestamp;
          return isUpdatedAfterView;
        } else if (wasViewed && !viewedTimestamp) {
          // Старый формат без временной метки - считаем просмотренным
          return false;
        }
        
        // Заказ не был просмотрен - показываем badge
        return true;
      }
      
      // Логика для исполнителей
      if (user_type === 0 || user_type === '0') {
        const completedByCustomer = order.completed_by_customer === true || order.completed_by_customer === 1;
        const contactsReceived = order.contacts_received === true || order.contacts_received === 1;
        const cancelledOrRejected = [1, 6].includes(order.status);
        const hasCustomerAction = completedByCustomer || contactsReceived || cancelledOrRejected;
        
        if (!hasCustomerAction) {
          return false;
        }
        
        if (wasViewed && viewedTimestamp) {
          const orderUpdatedAt = new Date(order.updated_at).getTime();
          const isUpdatedAfterView = orderUpdatedAt > viewedTimestamp;
          return isUpdatedAfterView;
        } else if (wasViewed && !viewedTimestamp) {
          return false;
        }
        
        return true;
      }
      
      return false;
    }).length;

    console.log(`[useMyOrders] Recalculated unread count: ${unreadOrdersCount} (viewed orders changed)`);
    dispatch(setUnreadOrdersCount(unreadOrdersCount));
  }, [orders, viewedOrdersArray, viewedOrdersTimestamps, user_type, dispatch]);

  return {
    orders,
    loading,
    error,
    newResponsesCount,
    unreadCount,
    fetchData,
    retryFetch,
    navigateToOrder,
  };
};

export default useMyOrders;
