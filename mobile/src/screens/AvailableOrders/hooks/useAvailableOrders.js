import {useState, useCallback} from 'react';
import {useSelector, useDispatch} from 'react-redux';
import {store} from '../../../redux/store/dev';
import {useFocusEffect} from '@react-navigation/native';
import {api, subscriptionsService} from '../../../services';
import {notifySuccess, notifyError} from '../../../services/notify';
import {useTranslation} from 'react-i18next';
import {checkIsFirstResponse, markFirstResponseCompleted} from '../../../utils/onboardingProgress';

/**
 * Хук для управления экраном "Доступные заказы"
 * Содержит логику загрузки заказов с пагинацией, откликов и обработки ошибок
 */
export const useAvailableOrders = () => {
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const userData = useSelector(state => state.auth.userData);

  // Состояния данных
  const [orders, setOrders] = useState([]);
  const [respondedOrders, setRespondedOrders] = useState(new Set());

  // Состояния загрузки
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [respondingOrderId, setRespondingOrderId] = useState(null);

  // Состояния пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Состояния ошибок
  const [error, setError] = useState(null);
  const [respondError, setRespondError] = useState(null);

  // Вычисляемые значения для тарифа
  const currentTariff = userData?.currentTariff || {};
  const totalLeads = currentTariff.max_leads || 0;
  const usedLeads = userData?.used_contacts_count || 0;
  const remainingLeads = Math.max(0, totalLeads - usedLeads);
  const tariffName = currentTariff.name || 'Free';

  /**
   * Загрузка заказов с пагинацией
   * @param {number} page - Номер страницы
   * @param {boolean} append - Добавить к существующим или заменить
   */
  const fetchOrders = useCallback(
    async (page = 1, append = false) => {
      try {
        // Устанавливаем соответствующий индикатор загрузки
        if (page === 1) {
          setLoading(true);
        } else {
          setIsLoadingMore(true);
        }

        setError(null);

        // Загружаем данные подписки параллельно с заказами
        const [ordersResponse, subscriptionData] = await Promise.all([
          api.orders.ordersList({
            sort_by: 'created_at',
            sort_direction: 'desc',
            page,
            per_page: 5,
          }),
          subscriptionsService.getCurrentSubscription(),
        ]);

        console.log('[useAvailableOrders] Subscription data loaded:', subscriptionData);

        if (ordersResponse.success) {
          const newOrders = ordersResponse.result || [];
          const pagination = ordersResponse.pagination;

          console.log('[useAvailableOrders] Loaded orders:', {
            page,
            count: newOrders.length,
            hasMore: pagination?.has_more,
          });

          // Обновляем список заказов
          if (append) {
            setOrders(prev => [...prev, ...newOrders]);
          } else {
            setOrders(newOrders);
          }

          // Обновляем данные пагинации
          setHasMore(pagination?.has_more || false);
          setCurrentPage(page);
        } else {
          throw new Error('Failed to load orders');
        }
      } catch (err) {
        console.error('[useAvailableOrders] Error fetching orders:', err);
        setError(t('availableOrders.errors.loadFailed'));

        // Показываем уведомление об ошибке
        notifyError(t('availableOrders.errors.loadFailed'));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [t],
  );

  /**
   * Обновление списка (Pull-to-refresh)
   */
  const handleRefresh = useCallback(async () => {
    console.log('[useAvailableOrders] Refreshing orders...');
    setRefreshing(true);
    await fetchOrders(1, false);
  }, [fetchOrders]);

  /**
   * Загрузка следующей страницы
   */
  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore && !loading) {
      console.log('[useAvailableOrders] Loading more orders...', {
        currentPage,
        nextPage: currentPage + 1,
      });
      fetchOrders(currentPage + 1, true);
    }
  }, [isLoadingMore, hasMore, loading, currentPage, fetchOrders]);

  /**
   * Отклик на заказ
   * @param {number} orderId - ID заказа
   * @param {object} navigation - Объект навигации для перехода на экран откликов
   */
  const handleRespond = useCallback(
    async (orderId, navigation) => {
      try {
        console.log('[useAvailableOrders] Responding to order:', orderId);
        setRespondingOrderId(orderId);
        setRespondError(null);

        // 1. Проверяем первый ли это отклик
        // Проверяем и локальный флаг, и данные с сервера (executor_orders_count)
        const localIsFirst = await checkIsFirstResponse();
        const serverHasOrders = (userData?.executor_orders_count || 0) > 0;
        const isFirstResponse = localIsFirst && !serverHasOrders;
        console.log('[useAvailableOrders] Is first response:', {
          localIsFirst,
          serverHasOrders,
          executor_orders_count: userData?.executor_orders_count,
          finalDecision: isFirstResponse
        });

        // 2. Отправляем отклик используя правильный метод API
        const response = await api.orders.responsesCreate(orderId, {});

        if (response.success) {
          console.log(
            '[useAvailableOrders] Successfully responded to order:',
            orderId,
          );

          // 3. Локально скрываем заказ из списка для ТЕКУЩЕГО исполнителя
          // (для других исполнителей он остается доступным на бэкенде)
          setOrders(prev => prev.filter(order => order.id !== orderId));

          // Дополнительно помечаем ID как откликнувшийся (на будущее, если понадобится)
          setRespondedOrders(prev => new Set([...prev, orderId]));

          // 4. Если первый отклик - отмечаем в AsyncStorage
          if (isFirstResponse) {
            await markFirstResponseCompleted();
            console.log('[useAvailableOrders] First response marked as completed');
            
            // 🎯 КРИТИЧНО: Обновляем Redux СРАЗУ (не ждем WebSocket)
            // Это гарантирует переключение на MainWorker2 даже если WebSocket не сработает
            const currentAuth = store.getState().auth;
            dispatch({
              type: 'SET_USERDATA',
              payload: {
                ...currentAuth.userData,
                onboarding_completed: true,
                onboarding_completed_at: new Date().toISOString(),
              },
            });
            console.log('✅ [useAvailableOrders] Redux updated: onboarding_completed = true');
          }

          // 5. Обновляем данные подписки (слоты)
          await subscriptionsService.getCurrentSubscription();
          console.log('[useAvailableOrders] Subscription data refreshed');

          // 6. Показываем уведомление об успехе
          notifySuccess(t('availableOrders.orderCard.respondedButton'));

          // 7. Навигация на экран откликов
          if (navigation) {
            console.log('🧭 [useAvailableOrders] Navigating to OrdersList with params:', {
              activeTab: 'responses',
              showFirstResponseModal: isFirstResponse,
              highlightOrderId: orderId,
            });
            
            // Идём через корневой стек/табы: MainStack → OrdersList,
            // чтобы нижнее меню (табы) оставалось видно
            navigation.navigate('MainStack', {
              screen: 'OrdersList',
              params: {
                activeTab: 'responses',
                showFirstResponseModal: isFirstResponse,
                highlightOrderId: orderId,
              },
            });
          }
        } else {
          throw new Error('Response failed');
        }
      } catch (err) {
        console.error('[useAvailableOrders] Error responding to order:', err);

        // Обрабатываем специфичные ошибки
        const errorMessage =
          err.response?.data?.error ||
          err.response?.data?.message ||
          t('availableOrders.errors.respondFailed');

        setRespondError(errorMessage);
        notifyError(errorMessage);
      } finally {
        setRespondingOrderId(null);
      }
    },
    [t],
  );

  /**
   * Проверка, откликнулся ли пользователь на заказ
   * @param {number} orderId - ID заказа
   * @returns {boolean}
   */
  const hasRespondedToOrder = useCallback(
    orderId => {
      return respondedOrders.has(orderId);
    },
    [respondedOrders],
  );

  /**
   * Повторная попытка загрузки
   */
  const retryLoad = useCallback(() => {
    console.log('[useAvailableOrders] Retrying to load orders...');
    fetchOrders(1, false);
  }, [fetchOrders]);

  // Загрузка/обновление данных при первом монтировании
  // и каждый раз при возврате на экран
  useFocusEffect(
    useCallback(() => {
      console.log('[useAvailableOrders] Focused - fetching orders');
    fetchOrders(1, false);
      return () => {};
    }, [fetchOrders]),
  );

  // Возвращаем данные и методы
  return {
    // Данные
    orders,
    userData,
    remainingLeads,
    totalLeads,
    tariffName,

    // Состояния загрузки
    loading,
    refreshing,
    isLoadingMore,

    // Состояния откликов
    respondingOrderId,
    respondedOrders,

    // Пагинация
    currentPage,
    hasMore,

    // Ошибки
    error,
    respondError,

    // Методы
    loadMore,
    handleRefresh,
    handleRespond,
    hasRespondedToOrder,
    retryLoad,
  };
};

