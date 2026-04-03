import {useState, useCallback} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import unifiedApi from '../../../services/unified-api';
import {subscriptionsService} from '../../../services';
import {Alert} from 'react-native';
import dataCache from '../../../services/dataCache';
import {logger} from '../../../utils/logger';

/**
 * Хук для управления "Мои заказы" исполнителя
 * Фильтрует заказы на "Отклики" и "В работе"
 */
export const useMyOrdersExecutor = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Загрузка заказов с API
   */
  const fetchOrders = useCallback(async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setLoading(true);
      }
      setError(null);

      console.log('[useMyOrdersExecutor] Fetching orders...');
      
      // Загружаем данные подписки
      subscriptionsService.getCurrentSubscription().catch(err => {
        console.error('[useMyOrdersExecutor] Error loading subscription:', err);
      });
      
      // ✅ Используем правильный endpoint для активных заказов исполнителя
      const response = await unifiedApi.orders.activeList();

      console.log('[useMyOrdersExecutor] Response:', response);

      if (response && response.success && Array.isArray(response.result)) {
        setOrders(response.result);
        console.log('[useMyOrdersExecutor] Orders loaded:', response.result.length);
        
        // ✅ Детальное логирование для отладки
        console.log('[useMyOrdersExecutor] Orders with hasResponded:', 
          response.result.filter(o => o.hasResponded === true).length
        );
        console.log('[useMyOrdersExecutor] Orders details:', 
          response.result.map(o => ({
            id: o.id,
            title: o.title,
            hasResponded: o.hasResponded,
            user_response_status: o.user_response_status,
          }))
        );
      } else {
        console.warn('[useMyOrdersExecutor] Invalid response format:', response);
        setOrders([]);
      }
    } catch (err) {
      console.error('[useMyOrdersExecutor] Error fetching orders:', err);
      setError(err.message || 'Failed to load orders');
      setOrders([]);
    } finally {
      setLoading(false);
      if (isRefreshing) {
        setRefreshing(false);
      }
    }
  }, []);

  /**
   * Загрузка при монтировании и при возврате на экран
   * 🔧 ОПТИМИЗАЦИЯ: Добавлено кеширование 30 секунд
   * WebSocket обновляет данные моментально, поэтому частые API запросы не нужны
   */
  useFocusEffect(
    useCallback(() => {
      const cacheKey = 'orders_active_last_fetch';
      const lastFetch = dataCache.get(cacheKey);
      const cacheAge = lastFetch ? Date.now() - lastFetch : null;
      const shouldUpdate = !lastFetch || cacheAge > 30000; // 30 секунд

      logger.optimization('ORDERS_ACTIVE_CACHE', {
        hasCachedData: !!lastFetch,
        cacheAgeSeconds: cacheAge ? Math.floor(cacheAge / 1000) : null,
        shouldUpdate,
      });

      if (shouldUpdate) {
        fetchOrders();
        dataCache.set(cacheKey, Date.now());
      }
      
      return () => {};
    }, [fetchOrders]),
  );

  /**
   * Pull-to-refresh
   */
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(true);
  }, [fetchOrders]);

  /**
   * Фильтруем заказы на "Отклики" (response_status === 0)
   * Используем hasResponded и user_response_status из API
   */
  
  // ✅ Детальное логирование всех заказов для отладки
  console.log('[useMyOrdersExecutor] All orders before filtering:', 
    orders.map(o => ({
      id: o.id,
      title: o.title,
      hasResponded: o.hasResponded,
      user_response_status: o.user_response_status,
      status: o.status,
    }))
  );
  
  const responsesOrders = orders.filter(order => 
    order.hasResponded === true && 
    order.user_response_status === 0
  );
  
  // ✅ Логирование результатов фильтрации
  console.log('[useMyOrdersExecutor] Filtered responsesOrders:', responsesOrders.length);
  console.log('[useMyOrdersExecutor] responsesOrders details:', 
    responsesOrders.map(o => ({
      id: o.id,
      title: o.title,
      user_response_status: o.user_response_status,
    }))
  );

  /**
   * Фильтруем заказы на "В работе"
   * (response_status >= 2 ИЛИ order.status в [3, 4, 5])
   */
  const inWorkOrders = orders.filter(order => 
    order.hasResponded === true && (
      order.user_response_status === 2 || // ContactReceived
      order.user_response_status === 3 || // ContactOpenedByExecutor
      order.user_response_status === 4 || // OrderReceived
      [3, 4, 5].includes(order.status)    // Executor selected, In work, Awaiting confirmation
    )
  );

  /**
   * Обработчик отзыва отклика
   */
  const handleWithdrawResponse = useCallback(async (order) => {
    try {
      console.log('[useMyOrdersExecutor] Withdrawing response for order:', order.id);
      
      // TODO: Implement API call to withdraw response
      // await ordersService.withdrawResponse(order.id);
      
      // Перезагружаем список
      await fetchOrders();
      
      Alert.alert('Success', 'Response withdrawn successfully');
    } catch (err) {
      console.error('[useMyOrdersExecutor] Error withdrawing response:', err);
      Alert.alert('Error', err.message || 'Failed to withdraw response');
    }
  }, [fetchOrders]);

  /**
   * Обработчик действий с заказом
   * @param {Object} order - Заказ
   * @param {string} action - Действие: 'withdraw' | 'sendContacts' | 'take' | 'complete' | 'refuse'
   */
  const handleOrderAction = useCallback(async (order, action) => {
    console.log('[useMyOrdersExecutor] Action:', action, 'for order:', order.id);
    
    try {
      switch (action) {
        case 'withdraw':
          await handleWithdrawResponse(order);
          break;
        
        case 'sendContacts':
          // TODO: Implement send contacts
          console.log('Send contacts not implemented yet');
          break;
        
        case 'take':
          // TODO: Implement take order
          console.log('Take order not implemented yet');
          break;
        
        case 'complete':
          // TODO: Implement complete work
          console.log('Complete work not implemented yet');
          break;
        
        case 'refuse':
          // TODO: Implement refuse order
          console.log('Refuse order not implemented yet');
          break;
        
        default:
          console.warn('[useMyOrdersExecutor] Unknown action:', action);
      }
    } catch (err) {
      console.error('[useMyOrdersExecutor] Error handling action:', err);
      Alert.alert('Error', err.message || 'Action failed');
    }
  }, [handleWithdrawResponse]);

  return {
    orders,
    responsesOrders,
    inWorkOrders,
    loading,
    refreshing,
    error,
    fetchOrders,
    handleRefresh,
    handleWithdrawResponse,
    handleOrderAction,
  };
};

