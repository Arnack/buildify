import {useState, useEffect, useCallback} from 'react';
import {useSelector, useDispatch, shallowEqual} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import {api, retryApiCall} from '../../../services';
import unifiedApi from '../../../services/unified-api';
import subscriptionsService from '../../../services/subscriptionsService';
import dataCache from '../../../services/dataCache';
import {setUnreadCount} from '../../../redux/reducers/notifications';
import {logger} from '../../../utils/logger';

/**
 * Hook для главного экрана исполнителя
 * Управляет загрузкой данных, кешированием и состоянием
 */
export function useWorkerMainScreen(navigation) {
  const dispatch = useDispatch();

  // Redux state
  // 🔧 ОПТИМИЗАЦИЯ: Используем shallowEqual для объектов чтобы избежать лишних ре-рендеров
  const userData = useSelector(state => state.auth.userData, shallowEqual);
  const notificationsCount = useSelector(
    state => state.notifications.unread_count, // Примитивный селектор - shallowEqual не нужен
  );
  const auth = useSelector(state => state.auth, shallowEqual);

  // Local state
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Данные экрана
  const [subscription, setSubscription] = useState(null);
  const [availableOrders, setAvailableOrders] = useState([]);
  const initialStats = {
    profileViews: 0,
    rating: 0,
    availableOrdersCount: 0,
    pendingResponsesCount: 0,
    activeOrdersCount: 0,
  };

  const [stats, setStats] = useState(initialStats);
  const [portfolioCount, setPortfolioCount] = useState(0);
  const [isVerified, setIsVerified] = useState(true);
  const [licenseStatus, setLicenseStatus] = useState(null);
  const [hasWorkDirection, setHasWorkDirection] = useState(false); // Выбрано ли направление работы
  const [workDirectionKey, setWorkDirectionKey] = useState(null); // Ключ направления

  /**
   * 🔄 Real-time: Реагируем на изменения userData из Redux (через WebSocket)
   * Обновляем локальные состояния когда WebSocket обновляет Redux
   */
  useEffect(() => {
    if (!userData) return;

    // 📊 DEBUG: Подробное логирование userData из Redux
    console.log('🔄 [useWorkerMainScreen] useEffect triggered - userData changed');
    console.log('📥 [useWorkerMainScreen] FULL userData from Redux:', {
      user_id: userData.id,
      verification_status: userData.verification_status,
      license_file_path: userData.license_file_path,
      verification_comment: userData.verification_comment,
      verified_at: userData.verified_at,
      portfolio_count: userData.portfolio_count,
      portfolios_length: userData.portfolios?.length,
      executor_portfolios_length: userData.executor_portfolios?.length,
    });

    // Обновляем verification status
    const verificationStatus = userData.verification_status ?? null;
    setIsVerified(verificationStatus === 1);
    setLicenseStatus(verificationStatus);

    // Обновляем portfolio count
    const portfolioWorks = 
      userData.portfolio_count || 
      userData.portfolios?.length || 
      userData.executor_portfolios?.length || 
      0;
    setPortfolioCount(portfolioWorks);

    console.log('✅ [useWorkerMainScreen] Local state updated:', {
      verification_status: verificationStatus,
      isVerified: verificationStatus === 1,
      licenseStatus: verificationStatus,
      portfolioCount: portfolioWorks,
      license_file_path: userData.license_file_path,
    });
    
    logger.debug('🔄 [useWorkerMainScreen] Updated from Redux:', {
      verification_status: verificationStatus,
      isVerified: verificationStatus === 1,
      portfolioCount: portfolioWorks,
    });
  }, [userData?.verification_status, userData?.portfolio_count, userData?.portfolios?.length, userData?.executor_portfolios?.length]);

  /**
   * 🔄 Real-time: Реагируем на изменения subscription в Redux (через WebSocket)
   * Перезагружаем данные подписки когда WebSocket обновляет tariff_id
   */
  useEffect(() => {
    if (!userData) return;

    // Перезагружаем подписку при изменении tariff_id или subscription_ends_at
    const loadSubscription = async () => {
      try {
        // ✅ ИСПРАВЛЕНИЕ: Используем правильный сервис subscriptionsService
        // Он автоматически загружает данные и диспатчит в Redux, а также возвращает данные
        const subscriptionData = await subscriptionsService.getCurrentSubscription();
        
        // Обновляем локальное состояние если данные получены
        if (subscriptionData) {
          setSubscription(subscriptionData);
        }
        
        logger.debug('🔄 [useWorkerMainScreen] Subscription reloaded from WebSocket trigger:', {
          tariff_id: userData.current_tariff_id,
          is_active: subscriptionData?.is_active,
        });
      } catch (error) {
        logger.warn('⚠️ Failed to reload subscription after WebSocket update:', error);
      }
    };

    loadSubscription();
  }, [userData?.current_tariff_id, userData?.subscription_ends_at]);

  /**
   * Загрузка всех данных для главного экрана
   */
  const fetchData = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) setLoading(true);
        setError(null);

        const userId = userData?.id;
        if (!userId) {
          setLoading(false);
          return;
        }

        // Проверяем кеш для мгновенного отображения
        const cachedData = dataCache.get(`worker_main_screen_${userId}`);
        if (cachedData && !showLoader) {
          setSubscription(cachedData.subscription);
          setAvailableOrders(cachedData.availableOrders || []);
          setStats({
            ...initialStats,
            ...(cachedData.stats || {}),
          });
          setPortfolioCount(cachedData.portfolioCount || 0);
          setIsVerified(cachedData.isVerified ?? true);
          setLicenseStatus(cachedData.licenseStatus);
        }

        // Получаем направление работы исполнителя для фильтрации заказов
        let workDirection = null;
        let workSettingsPayload = [];
        try {
          const workSettingsRes = await retryApiCall(() =>
            api.user.getWorkSettings(),
          );
          if (workSettingsRes.success && workSettingsRes.result && workSettingsRes.result.length > 0) {
            workDirection = workSettingsRes.result[0].direction;
            workSettingsPayload = workSettingsRes.result;
            setHasWorkDirection(true); // ✅ Направление выбрано
            setWorkDirectionKey(workDirection);
            console.log('📋 Worker direction for filtering orders:', workDirection);
          } else {
            setHasWorkDirection(false); // ❌ Направление НЕ выбрано
            setWorkDirectionKey(null);
            console.log('⚠️ No work direction selected');
          }
        } catch (error) {
          console.warn('⚠️ Could not load work settings for order filtering:', error);
          setHasWorkDirection(false);
          setWorkDirectionKey(null);
        }

        // Параллельная загрузка данных с сервера
        const [
          subscriptionRes,
          availableOrdersRes,
          notificationsRes,
          userProfileRes,
          activeOrdersRes,
        ] = await Promise.all([
          retryApiCall(() => api.subscriptionsGetMy()).catch(
            () => ({success: false}),
          ),
          // Фильтруем заказы по направлению работы исполнителя
          retryApiCall(() =>
            api.orders.ordersList({
              limit: 10,
              status: 0,
              ...(workDirection && {direction: workDirection}), // Добавляем фильтр если есть направление
            }),
          ).catch(() => ({success: false})),
          retryApiCall(() => api.notification.getCountNotifications()).catch(
            () => ({success: false}),
          ),
          retryApiCall(() => api.user.apiUserMe()).catch(() => ({
            success: false,
          })),
          retryApiCall(() => unifiedApi.orders.activeList()).catch(() => ({
            success: false,
          })),
        ]);

        // Обновляем состояние
        if (subscriptionRes.success) {
          // Backend возвращает поля на верхнем уровне: is_active, tariff, subscription_ends_at и т.д.
          // Сохраняем весь ответ (кроме success), чтобы иметь доступ ко всем полям
          const subData = {
            subscription: subscriptionRes.subscription,
            tariff: subscriptionRes.tariff,
            is_active: subscriptionRes.is_active,
            expired: !subscriptionRes.is_active, // Если не активна - значит истекла
            subscription_started_at: subscriptionRes.subscription_started_at,
            subscription_ends_at: subscriptionRes.subscription_ends_at,
            days_until_expiration: subscriptionRes.days_until_expiration,
            used_orders_count: subscriptionRes.used_orders_count,
            used_contacts_count: subscriptionRes.used_contacts_count,
            remaining_orders: subscriptionRes.remaining_orders,
            remaining_contacts: subscriptionRes.remaining_contacts,
          };
          console.log('📱 Subscription data:', JSON.stringify(subData, null, 2));
          setSubscription(subData);
        } else {
          console.log('⚠️ No subscription found or error:', subscriptionRes);
        }

        if (availableOrdersRes.success) {
          const orders = availableOrdersRes.data || availableOrdersRes.result || [];
          console.log('=== Available Orders Response ===');
          console.log('Full response:', JSON.stringify(availableOrdersRes, null, 2));
          console.log('Extracted orders:', orders);
          console.log('Orders count:', orders.length);
          console.log('================================');
          setAvailableOrders(orders);
          setStats(prev => ({
            ...prev,
            availableOrdersCount: orders.length,
          }));
        } else {
          console.log('=== Available Orders Failed ===');
          console.log('Response:', availableOrdersRes);
          console.log('==============================');
        }

        if (notificationsRes.success) {
          const count =
            notificationsRes.result?.count || notificationsRes.count || 0;
          dispatch(setUnreadCount(count));
        }

        if (activeOrdersRes.success && Array.isArray(activeOrdersRes.result)) {
          const activeOrders = activeOrdersRes.result;
          const pendingResponsesOrders = activeOrders.filter(
            order =>
              order.hasResponded === true &&
              order.user_response_status === 0,
          );
          const inWorkOrders = activeOrders.filter(
            order =>
              order.hasResponded === true &&
              (order.user_response_status === 2 ||
                order.user_response_status === 3 ||
                order.user_response_status === 4 ||
                [3, 4, 5].includes(order.status)),
          );

          setStats(prev => ({
            ...prev,
            pendingResponsesCount: pendingResponsesOrders.length,
            activeOrdersCount: inWorkOrders.length,
          }));
        } else {
          console.log('⚠️ Active orders response invalid:', activeOrdersRes);
          setStats(prev => ({
            ...prev,
            pendingResponsesCount: 0,
            activeOrdersCount: 0,
          }));
        }

        // Обновляем статус верификации из профиля
        if (userProfileRes.success) {
          const profile = userProfileRes.user || userProfileRes.result || userProfileRes.data;
          const profileWithWorkSettings = {
            ...profile,
            work_settings: workSettingsPayload.length > 0
              ? workSettingsPayload
              : profile?.work_settings || [],
          };
          
          // Проверяем verification_status: 1 = Approved/Verified
          const verificationStatus = profileWithWorkSettings?.verification_status ?? null;
          setIsVerified(verificationStatus === 1);
          setLicenseStatus(verificationStatus);

          console.log('📋 Verification status updated:', {
            verification_status: verificationStatus,
            isVerified: verificationStatus === 1,
          });

          // Вычисляем статистику на основе данных
          const newStats = {
            profileViews: profileWithWorkSettings?.profile_views || 0,
            rating: profileWithWorkSettings?.rating || 0,
          };
          setStats(prev => ({
            ...prev,
            ...newStats,
          }));

          // Получаем количество работ в портфолио
          const portfolioWorks = profileWithWorkSettings?.portfolio_count || profileWithWorkSettings?.portfolios?.length || 0;
          setPortfolioCount(portfolioWorks);
          
          console.log('📊 Portfolio count updated:', portfolioWorks);
        }

        // Кешируем данные (60 секунд)
        dataCache.set(
          `worker_main_screen_${userId}`,
          {
            subscription: subscriptionRes.data || subscriptionRes.result,
            availableOrders:
              availableOrdersRes.data || availableOrdersRes.result || [],
            stats: {
              profileViews: userProfileRes.success
                ? (userProfileRes.data || userProfileRes.result)
                    ?.profile_views || 0
                : 0,
              rating: userProfileRes.success
                ? (userProfileRes.data || userProfileRes.result)?.rating || 0
                : 0,
              availableOrdersCount:
                availableOrdersRes.success && Array.isArray(availableOrdersRes.data || availableOrdersRes.result)
                  ? (availableOrdersRes.data || availableOrdersRes.result).length
                  : 0,
              pendingResponsesCount:
                activeOrdersRes.success && Array.isArray(activeOrdersRes.result)
                  ? activeOrdersRes.result.filter(
                      order =>
                        order.hasResponded === true &&
                        order.user_response_status === 0,
                    ).length
                  : 0,
              activeOrdersCount:
                activeOrdersRes.success && Array.isArray(activeOrdersRes.result)
                  ? activeOrdersRes.result.filter(
                      order =>
                        order.hasResponded === true &&
                        (order.user_response_status === 2 ||
                          order.user_response_status === 3 ||
                          order.user_response_status === 4 ||
                          [3, 4, 5].includes(order.status)),
                    ).length
                  : 0,
            },
            portfolioCount: userProfileRes.success
              ? (userProfileRes.user || userProfileRes.result || userProfileRes.data)
                  ?.portfolio_count || 
                  (userProfileRes.user || userProfileRes.result || userProfileRes.data)
                  ?.portfolios?.length || 0
              : 0,
            isVerified: userProfileRes.success
              ? (userProfileRes.user || userProfileRes.result || userProfileRes.data)?.verification_status === 1
              : false,
            licenseStatus: userProfileRes.success
              ? (userProfileRes.user || userProfileRes.result || userProfileRes.data)
                  ?.verification_status || null
              : null,
            timestamp: Date.now(),
          },
          60,
        );
      } catch (err) {
        console.error('Error fetching worker main screen data:', err);
        setError(err.message || 'Ошибка загрузки данных');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [dispatch, userData?.id],
  );

  /**
   * Обработчик pull-to-refresh
   * ✅ Возвращает Promise для корректной обработки в async контексте
   */
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData(false);
    } catch (error) {
      console.error('⚠️ handleRefresh error:', error);
    }
  }, [fetchData]);

  /**
   * Обновление счетчика уведомлений
   * 🔧 ОПТИМИЗАЦИЯ: Используется ТОЛЬКО при pull-to-refresh (ручное обновление)
   * WebSocket автоматически обновляет счетчик при получении новых уведомлений
   */
  const refreshNotificationsCount = useCallback(async () => {
    try {
      logger.optimization('NOTIFICATIONS_REFRESH', {
        source: 'useWorkerMainScreen',
        trigger: 'manual_pull_to_refresh',
      });
      
      const response = await retryApiCall(() =>
        api.notification.getCountNotifications(),
      );
      if (response.success) {
        const count = response.result?.count || response.count || 0;
        dispatch(setUnreadCount(count));
      }
    } catch (error) {
      console.error('Error updating notifications count:', error);
    }
  }, [dispatch]);

  /**
   * Загрузка данных при фокусе экрана
   * 
   * 🎯 ОПТИМИЗАЦИЯ: Увеличен интервал кеша с 30 до 120 секунд
   * Теперь WebSocket обновляет данные моментально, поэтому частые API запросы не нужны
   */
  useFocusEffect(
    useCallback(() => {
      const userId = userData?.id;
      if (!userId) return;

      // Проверяем кеш
      const cachedData = dataCache.get(`worker_main_screen_${userId}`);
      const cacheAge = cachedData ? Date.now() - cachedData.timestamp : null;
      const shouldUpdate = !cachedData || cacheAge > 120000; // 120 секунд (2 минуты)

      logger.optimization('WORKER_MAIN_SCREEN_CACHE', {
        userId,
        hasCachedData: !!cachedData,
        cacheAgeSeconds: cacheAge ? Math.floor(cacheAge / 1000) : null,
        shouldUpdate,
      });

      if (shouldUpdate) {
        fetchData();
      }

      // 🔧 ОПТИМИЗАЦИЯ: УДАЛЕНО - refreshNotificationsCount() больше НЕ вызывается при фокусе
      // WebSocket автоматически обновляет счетчик при получении новых уведомлений
      // Loading.js загружает начальное значение при старте приложения
      // refreshNotificationsCount() вызывается только при pull-to-refresh в handleRefresh()

      return () => {};
    }, [fetchData, userData?.id]),
  );

  return {
    loading,
    refreshing,
    error,
    userData, // ✅ ИСПРАВЛЕНИЕ: Всегда из Redux (реактивно)
    subscription,
    availableOrders,
    stats,
    portfolioCount,
    notificationsCount,
    isVerified,
    licenseStatus,
    hasWorkDirection,
    workDirectionKey,
    handleRefresh,
    fetchData,
    refreshNotificationsCount,
  };
}

export default useWorkerMainScreen;

